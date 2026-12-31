import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

type NormalizedPaymentStatus =
  | "pending"
  | "paid"
  | "challenge"
  | "failed"
  | "expired"
  | "cancelled";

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

async function sha512Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const hashBuffer = await crypto.subtle.digest("SHA-512", data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const serverKey = (Deno.env.get("MIDTRANS_SERVER_KEY") || "").trim();
  if (!serverKey) {
    return new Response(
      JSON.stringify({ error: "MIDTRANS_SERVER_KEY not configured" }),
      {
        status: 503,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }

  let payload: Record<string, string>;
  try {
    payload = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const orderId = String(payload.order_id || "");
  const statusCode = String(payload.status_code || "");
  const grossAmount = String(payload.gross_amount || "");
  const signatureKey = String(payload.signature_key || "").toLowerCase();

  if (!orderId || !statusCode || !grossAmount || !signatureKey) {
    return new Response(
      JSON.stringify({ error: "Missing required notification fields" }),
      {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }

  const expectedSignature = await sha512Hex(
    `${orderId}${statusCode}${grossAmount}${serverKey}`
  );

  if (expectedSignature !== signatureKey) {
    return new Response(JSON.stringify({ error: "Invalid signature" }), {
      status: 403,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const normalizedStatus = mapMidtransStatus(
    payload.transaction_status,
    payload.fraud_status
  );
  const paidAt =
    normalizedStatus === "paid" ? new Date().toISOString() : undefined;

  const adminClient = createClient(
    Deno.env.get("SUPABASE_URL") || "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "",
    { auth: { persistSession: false, autoRefreshToken: false } }
  );

  const { data: txRow } = await adminClient
    .from("payment_transactions")
    .select("payment_type, reference_id")
    .eq("order_id", orderId)
    .maybeSingle();

  await adminClient
    .from("payment_transactions")
    .update({
      status: normalizedStatus,
      midtrans_transaction_id: payload.transaction_id || null,
      midtrans_payment_method: payload.payment_type || null,
      midtrans_status: payload.transaction_status || null,
      ...(paidAt ? { paid_at: paidAt } : {}),
      updated_at: new Date().toISOString(),
    })
    .eq("order_id", orderId);

  if (
    normalizedStatus === "paid" &&
    txRow?.payment_type === "booking" &&
    txRow?.reference_id
  ) {
    await adminClient
      .from("bookings")
      .update({ status: "Dikonfirmasi" })
      .eq("id", txRow.reference_id);
  }

  return new Response(
    JSON.stringify({
      received: true,
      orderId,
      status: normalizedStatus,
    }),
    {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    }
  );
});
