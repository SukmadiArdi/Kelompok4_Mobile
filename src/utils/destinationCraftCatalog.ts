import { ArtisanProduct, BookingCostBreakdown, BookingCraftItem, Experience } from '../types';

export interface DestinationCraftOption {
  id: string;
  productId: string;
  name: string;
  category: string;
  artisanName: string;
  village: string;
  price: number;
  image: string;
  description: string;
  isFromStore: boolean;
}

export interface DestinationTravelEstimateRule {
  transportEstimate: number;
  transportLabel: string;
  additionalPerGuest: number;
  additionalLabel: string;
}

/**
 * Mengambil aturan estimasi biaya perjalanan langsung dari kolom Supabase `public.experiences`
 * (`transport_estimate`, `transport_label`, `additional_estimate`, `additional_label`).
 * Tidak menggunakan angka hardcode per provinsi.
 */
export function getDestinationTravelEstimateRule(
  experience: Experience
): DestinationTravelEstimateRule {
  return {
    transportEstimate:
      typeof experience.transportEstimate === 'number' && !Number.isNaN(experience.transportEstimate)
        ? Math.max(0, experience.transportEstimate)
        : 0,
    transportLabel:
      experience.transportLabel?.trim() ||
      `Estimasi transportasi lokal menuju ${experience.city || experience.location}`,
    additionalPerGuest:
      typeof experience.additionalEstimate === 'number' &&
      !Number.isNaN(experience.additionalEstimate)
        ? Math.max(0, experience.additionalEstimate)
        : 0,
    additionalLabel:
      experience.additionalLabel?.trim() ||
      'Estimasi retribusi lokasi & konsumsi lokal',
  };
}

function mapProductToDestinationCraft(prod: ArtisanProduct): DestinationCraftOption {
  return {
    id: prod.id,
    productId: prod.id,
    name: prod.name,
    category: prod.category,
    artisanName: prod.artisan.name,
    village: `${prod.artisan.village}, ${prod.artisan.city}`,
    price: prod.price,
    image: prod.image,
    description: prod.philosophy,
    isFromStore: true,
  };
}

/**
 * Mengambil daftar kerajinan lokal di tempat wisata 100% dinamis dari Supabase:
 * 1. Mengikuti relasi `public.experience_products` (`experience.craftProductIds`) sesuai `sort_order`.
 * 2. Jika pengalaman baru belum memiliki relasi eksplisit, mencocokkan otomatis dengan
 *    produk dari tabel `public.products` yang berada di kota atau provinsi yang sama.
 */
export function getDestinationCrafts(
  experience: Experience,
  storeProducts: ArtisanProduct[]
): DestinationCraftOption[] {
  if (!storeProducts || storeProducts.length === 0) return [];

  const productById = new Map(storeProducts.map((p) => [p.id, p]));
  const result: DestinationCraftOption[] = [];
  const addedIds = new Set<string>();

  // 1. Prioritas utama: relasi eksplisit dari Supabase `experience_products`
  if (Array.isArray(experience.craftProductIds) && experience.craftProductIds.length > 0) {
    for (const productId of experience.craftProductIds) {
      const prod = productById.get(productId);
      if (prod && !addedIds.has(prod.id)) {
        addedIds.add(prod.id);
        result.push(mapProductToDestinationCraft(prod));
      }
    }
  }

  // 2. Pencocokan dinamis berdasarkan kota / provinsi dari `public.products`
  if (result.length === 0) {
    const expCity = (experience.city || '').toLowerCase().trim();
    const expProvince = (experience.province || '').toLowerCase().trim();

    for (const prod of storeProducts) {
      const prodCity = (prod.artisan?.city || '').toLowerCase().trim();
      const prodProvince = (prod.artisan?.province || '').toLowerCase().trim();
      const sameCity = Boolean(
        expCity && prodCity && (prodCity.includes(expCity) || expCity.includes(prodCity))
      );
      const sameProvince = Boolean(
        expProvince &&
          prodProvince &&
          (prodProvince.includes(expProvince) || expProvince.includes(prodProvince))
      );

      if ((sameCity || sameProvince) && !addedIds.has(prod.id)) {
        addedIds.add(prod.id);
        result.push(mapProductToDestinationCraft(prod));
      }
    }
  }

  return result;
}

/**
 * Menghitung rincian lengkap estimasi biaya ke lokasi wisata + kerajinan yang akan dibeli.
 */
export function calculateBookingCostBreakdown(
  experience: Experience,
  guestsCount: number,
  selectedCrafts: BookingCraftItem[]
): BookingCostBreakdown {
  const safeGuests = Math.max(1, guestsCount);
  const travelRule = getDestinationTravelEstimateRule(experience);

  const experienceSubtotal = experience.price * safeGuests;
  const transportEstimate = travelRule.transportEstimate;
  const additionalEstimate = travelRule.additionalPerGuest * safeGuests;
  const tripEstimatedCost = experienceSubtotal + transportEstimate + additionalEstimate;
  const craftsSubtotal = selectedCrafts.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  const grandTotalEstimate = tripEstimatedCost + craftsSubtotal;

  return {
    experienceSubtotal,
    transportEstimate,
    transportLabel: travelRule.transportLabel,
    additionalEstimate,
    additionalLabel: travelRule.additionalLabel,
    tripEstimatedCost,
    craftsSubtotal,
    grandTotalEstimate,
  };
}
