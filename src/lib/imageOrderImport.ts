import { supabase } from "@/integrations/supabase/client";
import { getEdgeFunctionErrorMessage } from "@/lib/edgeFunctionError";

export type ImageOrderCatalogProduct = {
  id: string;
  name: string;
  price: number;
  colors: string[];
  sizes: string[];
};

export type ImageOrderItem = {
  product_id: string | null;
  product_name: string;
  selected_color: string | null;
  selected_size: string | null;
  quantity: number;
  unit_price: number;
  matched: boolean;
};

export type ImageOrderDraft = {
  request_id: string;
  customer_name: string;
  phone: string;
  city: string;
  address: string;
  shipping_fee: number;
  items: ImageOrderItem[];
};

export type ImageOrderReviewEntry = {
  id: string;
  fileName: string;
  previewUrl: string;
  draft: ImageOrderDraft;
  catalog: ImageOrderCatalogProduct[];
  warnings: string[];
  parseMethod: "ai" | "ocr_fallback";
  error?: string;
  createdOrderId?: string;
};

type ExtractResponse = {
  ok: true;
  mode: "review";
  draft: ImageOrderDraft;
  catalog: ImageOrderCatalogProduct[];
  warnings?: string[];
  parse_method: "ai" | "ocr_fallback";
};

type CreateResponse = { ok: true; mode: "created"; order: { id: string } };

export async function prepareImageForOrder(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("الملف المحدد ليس صورة");
  if (file.size > 20 * 1024 * 1024) throw new Error("حجم الصورة أكبر من 20 ميجابايت");

  const sourceUrl = URL.createObjectURL(file);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const node = new Image();
      node.onload = () => resolve(node);
      node.onerror = () => reject(new Error("تعذر فتح الصورة"));
      node.src = sourceUrl;
    });
    // Messenger screenshots contain small Arabic text; retain enough resolution
    // for the vision model while keeping the Edge Function payload bounded.
    const maxSide = 2400;
    const scale = Math.min(1, maxSide / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("المتصفح لا يدعم تجهيز الصورة");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.9);
    if (dataUrl.length > 4_500_000) throw new Error("تعذر ضغط الصورة للحجم المسموح؛ جرّب لقطة أصغر");
    return dataUrl;
  } finally {
    URL.revokeObjectURL(sourceUrl);
  }
}

async function invoke<T>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke("extract-order-from-image", { body });
  if (error) throw new Error(await getEdgeFunctionErrorMessage(error, data));
  if ((data as { error?: string } | null)?.error) throw new Error(String((data as { error: string }).error));
  return data as T;
}

export function extractImageOrder(storeId: string, image: string, ocrText?: string) {
  return invoke<ExtractResponse>({ action: "extract", store_id: storeId, image, ocr_text: ocrText });
}

export function createReviewedImageOrder(storeId: string, draft: ImageOrderDraft) {
  return invoke<CreateResponse>({ action: "create", store_id: storeId, draft });
}

export function imageOrderValidation(draft: ImageOrderDraft, catalog: ImageOrderCatalogProduct[] = []): string[] {
  const errors: string[] = [];
  if (!draft.customer_name.trim()) errors.push("أدخل اسم العميل");
  const phone = draft.phone.replace(/\D/g, "");
  if (phone.length < 8 || phone.length > 15) errors.push("راجع رقم الهاتف");
  if (!draft.city.trim()) errors.push("أدخل المدينة أو المنطقة");
  if (!draft.items.length) errors.push("أضف منتجًا واحدًا على الأقل");
  draft.items.forEach((item, index) => {
    if (!item.product_id) errors.push(`اختر المنتج في السطر ${index + 1}`);
    const product = catalog.find((candidate) => candidate.id === item.product_id);
    if (product?.colors.length && (!item.selected_color || !product.colors.includes(item.selected_color))) errors.push(`اختر اللون في السطر ${index + 1}`);
    if (product?.sizes.length && (!item.selected_size || !product.sizes.includes(item.selected_size))) errors.push(`اختر المقاس في السطر ${index + 1}`);
    if (!Number.isInteger(Number(item.quantity)) || Number(item.quantity) < 1 || Number(item.quantity) > 999) errors.push(`راجع الكمية في السطر ${index + 1}`);
    if (!Number.isFinite(Number(item.unit_price)) || Number(item.unit_price) <= 0) errors.push(`راجع السعر في السطر ${index + 1}`);
  });
  if (!Number.isFinite(Number(draft.shipping_fee)) || Number(draft.shipping_fee) < 0) errors.push("راجع مصاريف التوصيل");
  return [...new Set(errors)];
}

export function imageOrderTotal(draft: ImageOrderDraft) {
  return draft.items.reduce((sum, item) => sum + Number(item.unit_price || 0) * Number(item.quantity || 0), 0) + Number(draft.shipping_fee || 0);
}
