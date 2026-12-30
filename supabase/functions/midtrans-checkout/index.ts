import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

type NormalizedPaymentStatus =
  | "pending"
  | "paid"
  | "challenge"
  | "failed"
  | "expired"
  | "cancelled";

interface IncomingItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  category?: string;
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
    },
  });
}

function mapMidtransStatus(
  transactionStatus?: string,
  fraudStatus?: string
): NormalizedPaymentStatus {
  const tx = (transactionStatus || "").toLowerCase();
  const fraud = (fraudStatus || "").toLowerCase();

  if (tx === "capture") {
    return fraud === "challenge" ? "challenge" : "paid";
  }
  if (tx === "settlement") return "paid";
  if (tx === "pending") return "pending";
  if (tx === "expire") return "expired";
  if (tx === "cancel") return "cancelled";
  if (tx === "deny" || tx === "failure") return "failed";
  return "pending";
}

function getMidtransConfig() {
  const serverKey = (Deno.env.get("MIDTRANS_SERVER_KEY") || "").trim();
  const isProduction =
    Deno.env.get("MIDTRANS_IS_PRODUCTION") === "true" ||
    (serverKey.startsWith("Mid-server-") && !serverKey.startsWith("SB-"));

  return {
    serverKey,
    isProduction,
    environment: isProduction ? "production" : "sandbox",
    snapUrl: isProduction
      ? "https://app.midtrans.com/snap/v1/transactions"
      : "https://app.sandbox.midtrans.com/snap/v1/transactions",
    coreBaseUrl: isProduction
      ? "https://api.midtrans.com"
      : "https://api.sandbox.midtrans.com",
  };
}

function getSupabaseAdmin() {
  const url = Deno.env.get("SUPABASE_URL") || "";
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  return createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

async function resolveOptionalUserId(
  req: Request,
  adminClient: ReturnType<typeof getSupabaseAdmin>
): Promise<string | null> {
  const authHeader = req.headers.get("authorization") || "";
  if (!authHeader.toLowerCase().startsWith("bearer ")) return null;
  const token = authHeader.slice(7).trim();
  if (!token || token.includes("sec_sign_")) return null;
  try {
    const { data, error } = await adminClient.auth.getUser(token);
    if (!error && data?.user?.id) {
      return data.user.id;
    }
  } catch {
    // Ignore non-Supabase JWT (e.g., demo/local session)
  }
  return null;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "METHOD_NOT_ALLOWED", message: "Gunakan POST." }, 405);
  }

  const config = getMidtransConfig();
  if (!config.serverKey) {
    return jsonResponse(
      {
        error: "MIDTRANS_NOT_CONFIGURED",
        message:
          "MIDTRANS_SERVER_KEY belum diatur di Supabase Edge Function Secrets.",
      },
      503
    );
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return jsonResponse(
      { error: "INVALID_JSON", message: "Payload JSON tidak valid." },
      400
    );
  }

  const action = String(body.action || "create");
  const authBasic = `Basic ${btoa(`${config.serverKey}:`)}`;
  const adminClient = getSupabaseAdmin();

  // =========================================================================
  // ACTION: CHECK TRANSACTION STATUS DIRECTLY FROM MIDTRANS CORE API
  // =========================================================================
  if (action === "status") {
    const orderId = String(body.orderId || "").trim();
    if (!orderId) {
      return jsonResponse(
        { error: "MISSING_ORDER_ID", message: "orderId wajib diisi." },
        400
      );
    }

    const statusResp = await fetch(
      `${config.coreBaseUrl}/v2/${encodeURIComponent(orderId)}/status`,
      {
        method: "GET",
        headers: {
          Accept: "application/json",
          Authorization: authBasic,
        },
      }
    );

    const statusData = await statusResp.json().catch(() => ({}));

    if (statusResp.status === 404 || statusData.status_code === "404") {
      return jsonResponse({
        orderId,
        status: "pending" as NormalizedPaymentStatus,
        midtransStatus: "not_started",
        paymentMethod: null,
        transactionId: null,
        environment: config.environment,
        message: "Metode pembayaran belum dipilih di halaman Midtrans.",
      });
    }

    if (!statusResp.ok) {
      return jsonResponse(
        {
          error: "MIDTRANS_STATUS_ERROR",
          message:
            statusData.status_message ||
            "Gagal memeriksa status transaksi di Midtrans.",
          details: statusData,
        },
        502
      );
    }

    const normalizedStatus = mapMidtransStatus(
      statusData.transaction_status,
      statusData.fraud_status
    );
    const paidAt =
      normalizedStatus === "paid" ? new Date().toISOString() : undefined;

    const { data: existingTx } = await adminClient
      .from("payment_transactions")
      .select("payment_type, reference_id")
      .eq("order_id", orderId)
      .maybeSingle();

    await adminClient
      .from("payment_transactions")
      .update({
        status: normalizedStatus,
        midtrans_transaction_id: statusData.transaction_id || null,
        midtrans_payment_method: statusData.payment_type || null,
        midtrans_status: statusData.transaction_status || null,
        ...(paidAt ? { paid_at: paidAt } : {}),
        updated_at: new Date().toISOString(),
      })
      .eq("order_id", orderId);

    if (
      normalizedStatus === "paid" &&
      existingTx?.payment_type === "booking" &&
      existingTx?.reference_id
    ) {
      await adminClient
        .from("bookings")
        .update({ status: "Dikonfirmasi" })
        .eq("id", existingTx.reference_id);
    }

    return jsonResponse({
      orderId,
      status: normalizedStatus,
      midtransStatus: statusData.transaction_status || "pending",
      paymentMethod: statusData.payment_type || null,
      transactionId: statusData.transaction_id || null,
      grossAmount: Number(statusData.gross_amount) || null,
      paidAt: paidAt || null,
      environment: config.environment,
    });
  }

  // =========================================================================
  // ACTION: CREATE MIDTRANS SNAP TRANSACTION
  // =========================================================================
  const paymentType = body.paymentType === "booking" ? "booking" : "cart";
  const rawGross = Math.round(Number(body.grossAmount) || 0);
  if (rawGross <= 0) {
    return jsonResponse(
      { error: "INVALID_AMOUNT", message: "Total pembayaran harus lebih dari Rp 0." },
      400
    );
  }

  const rawItems = Array.isArray(body.items) ? (body.items as IncomingItem[]) : [];
  const sanitizedItems = rawItems
    .filter((it) => it && Number(it.quantity) > 0 && Number.isFinite(Number(it.price)))
    .map((it, idx) => ({
      id: String(it.id || `item-${idx + 1}`).slice(0, 50),
      name: String(it.name || "Item LokalTrip").slice(0, 50),
      price: Math.round(Number(it.price)),
      quantity: Math.max(1, Math.round(Number(it.quantity))),
      ...(it.category ? { category: String(it.category).slice(0, 50) } : {}),
    }));

  const itemsSum = sanitizedItems.reduce(
    (acc, item) => acc + item.price * item.quantity,
    0
  );

  // Midtrans requires gross_amount === sum(item_details.price * quantity)
  let finalItems = sanitizedItems;
  if (sanitizedItems.length > 0 && itemsSum !== rawGross) {
    const diff = rawGross - itemsSum;
    finalItems = [
      ...sanitizedItems,
      {
        id: diff > 0 ? "fee-adj" : "promo-disc",
        name: diff > 0 ? "Biaya Layanan / Pengiriman" : "Potongan Promo LokalTrip",
        price: diff,
        quantity: 1,
      },
    ];
  }

  const prefix = paymentType === "booking" ? "LT-BOOK" : "LT-CART";
  const randomSuffix = Math.random().toString(36).slice(2, 7).toUpperCase();
  const orderId = String(
    body.orderId || `${prefix}-${Date.now()}-${randomSuffix}`
  )
    .replace(/[^A-Za-z0-9-_]/g, "")
    .slice(0, 50);

  const customer = (body.customer || {}) as {
    name?: string;
    email?: string;
    phone?: string;
  };
  const customerName = String(customer.name || "Penjelajah LokalTrip").trim();
  const nameParts = customerName.split(/\s+/);
  const firstName = nameParts[0] || "Penjelajah";
  const lastName = nameParts.slice(1).join(" ") || "LokalTrip";
  const customerEmail = String(
    customer.email || "guest@lokaltrip.id"
  ).trim();
  const customerPhone = String(customer.phone || "081234567890").trim();
  const referenceId = body.referenceId ? String(body.referenceId) : null;
  const finishUrl = String(
    body.finishUrl || "https://lokaltrip.app/payment/finish"
  );

  const snapPayload: Record<string, unknown> = {
    transaction_details: {
      order_id: orderId,
      gross_amount: rawGross,
    },
    customer_details: {
      first_name: firstName.slice(0, 50),
      last_name: lastName.slice(0, 50),
      email: customerEmail.slice(0, 100),
      phone: customerPhone.slice(0, 30),
    },
    callbacks: {
      finish: finishUrl,
    },
    custom_field1: paymentType,
    ...(referenceId ? { custom_field2: referenceId.slice(0, 255) } : {}),
  };

  if (finalItems.length > 0) {
    snapPayload.item_details = finalItems;
  }

  const snapResp = await fetch(config.snapUrl, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: authBasic,
    },
    body: JSON.stringify(snapPayload),
  });

  const snapData = await snapResp.json().catch(() => ({}));

  if (!snapResp.ok || !snapData.token || !snapData.redirect_url) {
    return jsonResponse(
      {
        error: "MIDTRANS_SNAP_ERROR",
        message:
          (Array.isArray(snapData.error_messages) &&
            snapData.error_messages.join("; ")) ||
          snapData.status_message ||
          "Gagal membuat transaksi pembayaran Midtrans Snap.",
        details: snapData,
      },
      502
    );
  }

  const userId = await resolveOptionalUserId(req, adminClient);

  const { error: dbErr } = await adminClient
    .from("payment_transactions")
    .insert({
      order_id: orderId,
      user_id: userId,
      payment_type: paymentType,
      reference_id: referenceId,
      gross_amount: rawGross,
      status: "pending",
      snap_token: snapData.token,
      redirect_url: snapData.redirect_url,
      customer_name: customerName,
      customer_email: customerEmail,
      items: finalItems,
      metadata: (body.metadata && typeof body.metadata === "object"
        ? body.metadata
        : {}) as Record<string, unknown>,
    });

  if (dbErr) {
    console.warn("[midtrans-checkout] DB insert warning:", dbErr.message);
  }

  return jsonResponse({
    orderId,
    token: snapData.token,
    redirectUrl: snapData.redirect_url,
    grossAmount: rawGross,
    environment: config.environment,
    status: "pending" as NormalizedPaymentStatus,
  });
});
