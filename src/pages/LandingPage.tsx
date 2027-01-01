import { createCheckoutAttempt, withCheckoutTimeout } from "@/lib/checkoutAttempt";
import { resolveLandingCurrency } from "@/lib/currencies";
import { useState, useEffect, useLayoutEffect, useMemo, useCallback, useRef, lazy, Suspense, memo } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Check, ShoppingBag, Phone, MapPin, User, Mail, Ruler, ZoomIn, X, Star, ChevronDown, ShieldCheck, Sparkles, Award, Truck, Loader2, Gift } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { isolateLatin } from "@/lib/bidi";
import StoreHeader, { type HeaderSettings } from "@/components/StoreHeader";
import { StoreThemeScope } from "@/components/StoreThemeScope";
import { parseThemeTokens, type StoreThemeTokens } from "@/lib/themeTokens";
import {
  resolveAttributionFromUrl,
  getAnalyticsSessionId,
  hasTrackedPageView,
  markPageViewTracked,
} from "@/lib/analyticsAttribution";
import {
  autocompleteForField,
  inputTypeForField,
  isDeliverySelectField,
  landingFormFieldsCacheKey,
  mapCreateOrderError,
  normalizeLibyanPhone,
  normalizePublicFormFields,
  resolveOrderFields,
  validateDeliveryCity,
  validateOrderPayload,
} from "@/lib/landingOrderForm";
import { fetchPublicOrderFormConfig } from "@/lib/orderFormPresets";
import { logMissedOrder } from "@/lib/missedOrders";
import { OrderConfirmDialog } from "@/components/OrderConfirmDialog";
import { OfferRuntimeDialog } from "@/components/offers/OfferRuntimeDialog";
import {
  fetchPublicDeliveryPrices,
  lookupDeliveryFee,
  orderFormUsesDeliverySelect,
  type StoreDeliveryPrice,
} from "@/lib/storeDeliveryPrices";
import { getEdgeFunctionErrorMessage } from "@/lib/edgeFunctionError";
import { fetchPublicActiveOffers, trackOfferEvent } from "@/lib/offers/publicApi";
import type { OfferRecord } from "@/lib/offers/types";
import {
  detectDevice,
  findMatchingOffer,
  findOrderBumpOffers,
  markOfferDecided,
  markOfferSeen,
  resetOfferSessionLocks,
  type OfferMatchContext,
} from "@/lib/offers/runtime";
import { LandingImage } from "@/components/LandingImage";
import { landingHeroPreloadHref, wrapLandingCdnUrl } from "@/lib/landingImageUrl";
import { heroFrameRatio, type HeroSize } from "@/lib/landingHeroFrame";
import { hasLandingSsrShell, dismissLandingSsrShell } from "@/lib/landingSsrDetect";
import { deferMarketingPixels } from "@/lib/deferMarketingPixels";
import {
  getProductVariantKeys,
  getSingleVariantSelection,
  isCodeKeyOutOfStock,
  isColorOptionOutOfStock,
  isSizeOptionOutOfStock,
  isVariantSelectionOutOfStock,
  parseVariantKey,
  productHasVariants,
  productUsesColorOrSize,
} from "@/lib/productVariants";

const OUT_OF_STOCK_MESSAGE = "الكمية غير متوفرة، اختر منتجاً آخر";
const ORDER_FORM_MIN_HEIGHT = "min-h-[720px]";

const PuckRender = lazy(() =>
  import("@/components/PuckRender").then((m) => ({ default: m.PuckRender }))
);
import StandardLandingLayout from "@/components/landing/StandardLandingLayout";
import { APPROVED_LANDING_DESIGN_VERSION, APPROVED_LANDING_SECTION_ORDER } from "@/lib/approvedLandingDesign";
import "@/components/landing/standard-landing-approved.css";

// Lazy-load DOMPurify only when description is rendered
let DOMPurifyModule: typeof import("dompurify") | null = null;
const loadDOMPurify = async () => {
  if (!DOMPurifyModule) DOMPurifyModule = (await import("dompurify")).default as any;
  return DOMPurifyModule!;
};

interface Product {
  id: string;
  name: string;
  slug: string;
  price: string;
  original_price?: string;
  description: string;
  images: string[];
  product_codes?: string[];
  colors?: string[];
  sizes?: string[];
  upsell_enabled?: boolean;
  upsell_title?: string;
  upsell_offers?: Array<{ quantity: number; price: number; label: string }>;
  order_form_on_top?: boolean;
  show_quantity?: boolean;
  owner_id?: string;
  store_id?: string;
  stock?: number;
  variant_stock?: Record<string, number>;
  color_images?: Record<string, string>;
  size_chart_url?: string | null;
  reviews?: Array<{ name: string; rating: number; comment: string }>;
  faqs?: Array<{ question: string; answer: string }>;
}

interface SizeChartData {
  enabled: boolean;
  title?: string;
  description?: string;
  columns: string[];
  rows: Array<{ enabled: boolean; values: string[]; note?: string }>;
}

interface PixelSettings {
  facebook_pixel_id: string | null;
  facebook_enabled: boolean;
  tiktok_pixel_id: string | null;
  tiktok_enabled: boolean;
  google_analytics_id: string | null;
  google_enabled: boolean;
  snapchat_pixel_id: string | null;
  snapchat_enabled: boolean;
}

interface FormField {
  id: string;
  field_key: string;
  label: string;
  placeholder?: string;
  field_type: string;
  required: boolean;
  enabled?: boolean;
  sort_order?: number;
}

interface StoreSettings {
  currency_symbol: string;
  currency_code: string;
  button_text?: string;
  theme_tokens?: StoreThemeTokens;
  theme_custom_css?: string | null;
}

function ensureFormFieldKeys(
  prev: Record<string, string>,
  fields: Pick<FormField, "field_key">[]
): Record<string, string> {
  let changed = false;
  const next = { ...prev };
  for (const field of fields) {
    if (!(field.field_key in next)) {
      next[field.field_key] = "";
      changed = true;
    }
  }
  return changed ? next : prev;
}

function pieceCountLabel(count: number): string {
  if (count === 1) return "قطعة واحدة";
  if (count === 2) return "قطعتان";
  return count <= 10 ? `${count} قطع` : `${count} قطعة`;
}

const LandingOrderFormFields = memo(function LandingOrderFormFields({
  fields,
  values,
  onChange,
  deliveryPrices,
  currencySymbol,
}: {
  fields: FormField[];
  values: Record<string, string>;
  onChange: (fieldKey: string, value: string) => void;
  deliveryPrices: StoreDeliveryPrice[];
  currencySymbol: string;
}) {
  return (
    <div className="space-y-4">
      {fields.map((field) => (
        <div key={field.field_key} className="space-y-2">
          <Label className="flex items-center gap-2 text-sm font-bold text-slate-800">
            {field.field_type === "phone" ? (
              <Phone className="w-4 h-4 text-amber-500" />
            ) : field.field_type === "email" ? (
              <Mail className="w-4 h-4 text-amber-500" />
            ) : isDeliverySelectField(field) ? (
              <Truck className="w-4 h-4 text-amber-500" />
            ) : (
              <User className="w-4 h-4 text-amber-500" />
            )}
            <span>{field.label}</span>
            {field.required && <span className="text-rose-500 font-bold">*</span>}
          </Label>
          {field.field_type === "textarea" ? (
            <Textarea
              name={field.field_key}
              value={values[field.field_key] || ""}
              onChange={(e) => onChange(field.field_key, e.target.value)}
              placeholder={field.placeholder}
              rows={3}
              required={field.required}
              autoComplete={autocompleteForField(field)}
              className="text-base shadow-sm focus:shadow-md focus-visible:border-amber-500 focus-visible:ring-amber-500/30"
            />
          ) : isDeliverySelectField(field) ? (
            deliveryPrices.length === 0 ? (
              <p className="text-sm text-amber-700 bg-amber-500/10 border border-amber-500/20 rounded-xl px-3 py-2">
                أسعار التوصيل غير متوفرة — أضف المدن من إعدادات نموذج الطلب
              </p>
            ) : (
              <div className="relative">
                <select
                  name={field.field_key}
                  value={values[field.field_key] || ""}
                  onChange={(e) => onChange(field.field_key, e.target.value)}
                  required={field.required}
                  className="flex h-12 w-full appearance-none rounded-md border border-slate-200 bg-white px-3 py-2 text-base shadow-sm focus:shadow-md focus:outline-none focus:ring-2 focus:ring-amber-500/30 pl-10"
                  dir="rtl"
                >
                  <option value="" disabled>
                    {field.placeholder || "اختر المدينة"}
                  </option>
                  {deliveryPrices.map((row) => (
                    <option key={row.city_name} value={row.city_name}>
                      {row.city_name}
                      {row.price > 0 ? ` (+${row.price} ${currencySymbol})` : ""}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              </div>
            )
          ) : (
            <Input
              name={field.field_key}
              value={values[field.field_key] || ""}
              onChange={(e) => onChange(field.field_key, e.target.value)}
              placeholder={field.placeholder}
              type={inputTypeForField(field)}
              inputMode={field.field_type === "phone" ? "tel" : field.field_type === "email" ? "email" : "text"}
              autoComplete={autocompleteForField(field)}
              dir={field.field_type === "phone" ? "ltr" : "rtl"}
              required={field.required}
              className="text-base h-12 text-right shadow-sm focus:shadow-md focus-visible:border-amber-500 focus-visible:ring-amber-500/30"
            />
          )}
        </div>
      ))}
    </div>
  );
});

// Declare fbq for TypeScript
declare global {
  interface Window {
    fbq: any;
    _fbq: any;
    ttq: any;
    gtag: any;
    dataLayer: any[];
    snaptr: any;
  }
}

// Map Arabic currency symbols / non-ISO codes to ISO 4217 codes required by Facebook/TikTok/GA
const CURRENCY_ISO_MAP: Record<string, string> = {
  "د.ل": "LYD", "ل.د": "LYD", "دينار": "LYD", "LYD": "LYD",
  "د.إ": "AED", "AED": "AED", "درهم": "AED",
  "ر.س": "SAR", "SAR": "SAR", "ريال": "SAR",
  "د.ك": "KWD", "KWD": "KWD",
  "ج.م": "EGP", "EGP": "EGP", "جنيه": "EGP",
  "د.أ": "JOD", "JOD": "JOD",
  "د.ت": "TND", "TND": "TND",
  "د.ج": "DZD", "DZD": "DZD",
  "د.ب": "BHD", "BHD": "BHD",
  "ر.ع": "OMR", "OMR": "OMR",
  "ر.ق": "QAR", "QAR": "QAR",
  "د.ع": "IQD", "IQD": "IQD",
  "ل.س": "SYP", "SYP": "SYP",
  "ل.ل": "LBP", "LBP": "LBP",
  "د.م": "MAD", "MAD": "MAD",
  "$": "USD", "USD": "USD",
  "€": "EUR", "EUR": "EUR",
  "£": "GBP", "GBP": "GBP",
};
function toISOCurrency(code?: string, symbol?: string): string {
  const c = (code || "").trim();
  if (/^[A-Z]{3}$/.test(c)) return c;
  if (c && CURRENCY_ISO_MAP[c]) return CURRENCY_ISO_MAP[c];
  const s = (symbol || "").trim();
  if (s && CURRENCY_ISO_MAP[s]) return CURRENCY_ISO_MAP[s];
  return "LYD"; // sensible default for this Libya-focused platform
}

// Cache keys
const CACHE_KEYS = {
  STORE_SETTINGS: 'libya_store_settings',
  PIXEL_SETTINGS: 'libya_pixel_settings',
  FORM_FIELDS: 'libya_form_fields_v2',
  PRODUCT: 'libya_product_',
};

// Cache duration: 5 minutes
const CACHE_DURATION = 5 * 60 * 1000;

function getFromCache(key: string): any {
  try {
    const cached = sessionStorage.getItem(key);
    if (cached) {
      const { data, timestamp } = JSON.parse(cached);
      if (Date.now() - timestamp < CACHE_DURATION) {
        return data;
      }
    }
  } catch {}
  return null;
}

function setToCache(key: string, data: any) {
  try {
    sessionStorage.setItem(key, JSON.stringify({ data, timestamp: Date.now() }));
  } catch {}
}

// Edge SSR embeds a JSON data seed so the client can render the COMPLETE page
// (incl. the order form) on its first paint — no "shell → loading form → page"
// double load. Parsed once; consumed only when it matches the current slug.
interface LandingSsrSeed {
  deferredDescription?: { productId: string; landingPageId: string | null } | null;
  landingCurrencyCode?: string | null;
  v: number;
  slug: string;
  username: string | null;
  ownerId: string | null;
  storeId: string | null;
  product: Product;
  store: {
    currency_symbol: string;
    currency_code: string;
    button_text: string;
    theme_tokens?: unknown;
    theme_custom_css?: string | null;
  };
  formFields: FormField[];
  deliveryPrices?: StoreDeliveryPrice[];
  sizeChart: SizeChartData | null;
  /** Pixel size of the first image, when the edge could read it. */
  heroSize?: HeroSize | null;
  // v2 seed: read data embedded so the client makes ZERO read queries.
  pixelSettings?: PixelSettings | null;
  header?: HeaderSettings | null;
  platformName?: string;
  strictStock?: boolean;
  puckData?: any;
}

function readLandingSsrSeed(): LandingSsrSeed | null {
  if (typeof document === "undefined") return null;
  const el = document.getElementById("landing-ssr-data");
  if (!el?.textContent) return null;
  try {
    const seed = JSON.parse(el.textContent) as LandingSsrSeed;
    return seed && seed.product && seed.slug ? seed : null;
  } catch {
    return null;
  }
}

const LandingPage = () => {
  const { slug, username } = useParams<{ slug: string; username?: string }>();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isPreviewMode = searchParams.get("preview") === "1";

  // Hydrate from the edge SSR data seed when it matches this slug (skip in
  // preview mode, which must always fetch the latest unpublished data).
  const ssrSeed = useMemo(() => {
    const seed = readLandingSsrSeed();
    if (!seed || isPreviewMode) return null;
    if (seed.slug !== slug) return null;
    if (username && seed.username && seed.username !== username) return null;
    return seed;
  }, [slug, username, isPreviewMode]);
  // A v3+ seed also includes the effective per-page currency. Older seeds
  // must revalidate before showing prices. It carries all read data (theme,
  // header, platform name). For such seeds we fully trust them and skip the
  // per-visit read queries. Older/partial seeds still hydrate the first paint
  // but fall back to the normal fetch so nothing renders stale during deploys.
  const seedTrusted = !!ssrSeed && (ssrSeed.v ?? 1) >= 3 && !isPreviewMode;
  const seededFirstRunRef = useRef(!!ssrSeed);

  const [product, setProduct] = useState<Product | null>(ssrSeed?.product ?? null);
  const [sizeChartData, setSizeChartData] = useState<SizeChartData | null>(ssrSeed?.sizeChart ?? null);
  const [ownerId, setOwnerId] = useState<string | null>(ssrSeed?.ownerId ?? null);
  const [storeId, setStoreId] = useState<string | null>(ssrSeed?.storeId ?? null);
  const [strictStockEnabled, setStrictStockEnabled] = useState(!!ssrSeed?.strictStock);
  const [toastMessage, setToastMessage] = useState<{ type: string; msg: string } | null>(null);
  const showToast = (title: string, description: string, variant: string = "success") => {
    setToastMessage({ type: variant, msg: `${title}: ${description}` });
    setTimeout(() => setToastMessage(null), 4000);
    try { toast({ title, description, variant: variant === "destructive" ? "destructive" : undefined } as any); } catch {}
  };
  const ssrBootRef = useRef(hasLandingSsrShell());
  const [loading, setLoading] = useState(!ssrSeed);
  const [selectedImage, setSelectedImage] = useState(0);
  // The first image sets the frame, so switching thumbnails never moves the page.
  const [heroSize, setHeroSize] = useState<HeroSize | null>(ssrSeed?.heroSize ?? null);
  const [orderFormEl, setOrderFormEl] = useState<HTMLFormElement | null>(null);
  const [orderFormInView, setOrderFormInView] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [showSizeChart, setShowSizeChart] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formFields, setFormFields] = useState<FormField[]>(
    normalizePublicFormFields((ssrSeed?.formFields ?? []) as FormField[]),
  );
  const [formFieldsLoaded, setFormFieldsLoaded] = useState(!!ssrSeed?.formFields?.length);
  const [deliveryPrices, setDeliveryPrices] = useState<StoreDeliveryPrice[]>(ssrSeed?.deliveryPrices ?? []);
  const [orderFormPresetId, setOrderFormPresetId] = useState<string | null>(
    (ssrSeed as any)?.orderFormPresetId ?? null,
  );
  const [confirmationEnabled, setConfirmationEnabled] = useState(
    !!(ssrSeed as any)?.store?.confirmation_enabled,
  );
  const [confirmationMessage, setConfirmationMessage] = useState(
    String((ssrSeed as any)?.store?.confirmation_message || ""),
  );
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [storeOffers, setStoreOffers] = useState<OfferRecord[]>([]);
  const [runtimeOffer, setRuntimeOffer] = useState<OfferRecord | null>(null);
  const [offerDialogOpen, setOfferDialogOpen] = useState(false);
  const [acceptedOfferId, setAcceptedOfferId] = useState<string | null>(null);
  const [selectedBumpOfferIds, setSelectedBumpOfferIds] = useState<string[]>([]);
  const offerPhaseRef = useRef<"pre_checkout" | "post_order">("pre_checkout");
  const postOrderThankYouRef = useRef<null | (() => void)>(null);
  const lastOrderIdRef = useRef<string | null>(null);
  const thankYouPayloadRef = useRef<Record<string, unknown> | null>(null);
  const offerAcceptInFlightRef = useRef(false);
  const lastOrderCustomerRef = useRef<{
    customer_name: string;
    phone: string;
    city: string;
    governorate: string;
    address: string;
  } | null>(null);
  const [landingCurrencyCode, setLandingCurrencyCode] = useState<string | null>(ssrSeed?.landingCurrencyCode ?? null);
  const [currencyLoading, setCurrencyLoading] = useState(!seedTrusted);
  const [currencyError, setCurrencyError] = useState(false);
  const [baseStoreSettings, setStoreSettings] = useState<StoreSettings>({
    currency_symbol: ssrSeed?.store?.currency_symbol ?? "د.ل",
    currency_code: ssrSeed?.store?.currency_code ?? "LYD",
    button_text: ssrSeed?.store?.button_text ?? "اطلب الآن - الدفع عند الاستلام",
    theme_tokens: parseThemeTokens(ssrSeed?.store?.theme_tokens ?? null),
    theme_custom_css: ssrSeed?.store?.theme_custom_css ?? null,
  });
  const storeSettings = useMemo(() => ({
    ...baseStoreSettings,
    ...resolveLandingCurrency(landingCurrencyCode, baseStoreSettings),
  }), [baseStoreSettings, landingCurrencyCode]);
  const [formData, setFormData] = useState<Record<string, string>>(() =>
    ssrSeed?.formFields?.length ? ensureFormFieldKeys({}, ssrSeed.formFields) : {}
  );
  const [selectedProductCode, setSelectedProductCode] = useState<string>("");
  const [quantity, setQuantity] = useState<number>(1);
  const [selectedUpsellIndex, setSelectedUpsellIndex] = useState<number | null>(null);
  const [sanitizedDescription, setSanitizedDescription] = useState<string>("");
  const descriptionPlaceholderRef = useRef<HTMLDivElement>(null);
  const [descriptionStatus, setDescriptionStatus] = useState<'waiting' | 'loading' | 'ready' | 'error'>(ssrSeed?.deferredDescription ? 'waiting' : 'ready');
  const [descriptionRetry, setDescriptionRetry] = useState(0);
  const checkoutTrackedRef = useRef(false);
  const pendingCheckoutRef = useRef<{
    mergedFormData: Record<string, string>;
    customer_name: string;
    phone: string;
    city: string;
    governorate: string;
    address: string;
  } | null>(null);
  const missedLoggedRef = useRef(false);
  const checkoutAttemptRef = useRef(createCheckoutAttempt());
  const submitOrderInFlightRef = useRef(false);
  const lastCheckoutTokenRef = useRef<string | null>(null);
  const pageViewTrackedRef = useRef(false);
  const formFieldsRef = useRef<FormField[]>([]);
  const productRef = useRef<Product | null>(null);
  const storeSettingsRef = useRef(storeSettings);
  const ownerIdRef = useRef<string | null>(null);
  const storeIdRef = useRef<string | null>(null);
  const slugRef = useRef<string | undefined>(slug);
  formFieldsRef.current = formFields;
  productRef.current = product;
  storeSettingsRef.current = storeSettings;
  ownerIdRef.current = ownerId;
  storeIdRef.current = storeId;
  slugRef.current = slug;
  const [puckData, setPuckData] = useState<any>(ssrSeed?.puckData ?? null);
  const [puckLoading, setPuckLoading] = useState(false);
  
  // The floating button only leads to the form; over the form it just hides fields.
  useEffect(() => {
    if (!orderFormEl || typeof IntersectionObserver === "undefined") {
      setOrderFormInView(false);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => setOrderFormInView(entries[entries.length - 1].isIntersecting),
      { rootMargin: "-10% 0px -30% 0px" },
    );
    observer.observe(orderFormEl);
    return () => observer.disconnect();
  }, [orderFormEl]);

  // Force light mode — landing pages should always look the same regardless of dashboard theme
  useEffect(() => {
    const root = document.documentElement;
    const wasDark = root.classList.contains("dark");
    if (wasDark) root.classList.remove("dark");
    return () => {
      if (wasDark) root.classList.add("dark");
    };
  }, []);

  // Preload LCP hero image as soon as URL is known (session cache or fetch).
  // Must be the same URL LandingImage renders, or the image downloads twice.
  useEffect(() => {
    const href = product?.images?.[selectedImage] ?? product?.images?.[0];
    if (!href) return;
    const optimized = landingHeroPreloadHref(href);
    const id = "landing-lcp-preload";
    let link = document.getElementById(id) as HTMLLinkElement | null;
    if (!link) {
      link = document.createElement("link");
      link.id = id;
      link.rel = "preload";
      link.as = "image";
      document.head.appendChild(link);
    }
    if (link.href !== optimized) {
      link.href = optimized;
      link.setAttribute("fetchpriority", "high");
    }
    return () => {
      link?.remove();
    };
  }, [product?.images, selectedImage]);
  
  // For multiple items with different variants
  interface ItemVariant {
    color: string;
    size: string;
    productCode: string;
  }
  const [itemVariants, setItemVariants] = useState<ItemVariant[]>([{ color: "", size: "", productCode: "" }]);

  const variantKeys = useMemo(() => getProductVariantKeys(product), [product]);
  const showVariantPickers = productHasVariants(product);
  const showVariantPickersUI = showVariantPickers && variantKeys.length > 1;
  const useColorSizePickers = productUsesColorOrSize(product);
  const useCodeVariantPickers = showVariantPickers && !useColorSizePickers;
  const variantButtonClass = (selected: boolean, outOfStock: boolean) =>
    `relative px-3.5 py-2 rounded-xl border text-xs font-bold transition-all duration-200 ${
      outOfStock
        ? "opacity-45 border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed"
        : selected
          ? "border-amber-500 bg-amber-500/10 text-amber-800 ring-2 ring-amber-500/20"
          : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
    }`;
  const notifyOutOfStock = () => showToast("غير متوفر", OUT_OF_STOCK_MESSAGE, "destructive");
  const defaultItemVariant = useMemo((): ItemVariant => {
    const single = getSingleVariantSelection(product);
    return single ?? { color: "", size: "", productCode: "" };
  }, [product]);

  useEffect(() => {
    setItemVariants([{ ...defaultItemVariant }]);
  }, [product?.id, defaultItemVariant]);

  const hasUpsellOffers = !!(
    product?.upsell_enabled &&
    Array.isArray(product?.upsell_offers) &&
    product.upsell_offers.length > 0
  );

  const syncItemVariantsForQuantity = useCallback(
    (qty: number) => {
      setItemVariants((prev) => {
        const next = [...prev];
        while (next.length < qty) next.push({ ...defaultItemVariant });
        return next.slice(0, qty);
      });
    },
    [defaultItemVariant],
  );

  const matchUpsellIndexForQuantity = useCallback(
    (qty: number): number | null => {
      if (!hasUpsellOffers || !product?.upsell_offers) return null;
      const idx = product.upsell_offers.findIndex((o) => Number(o.quantity) === qty);
      return idx >= 0 ? idx : null;
    },
    [hasUpsellOffers, product?.upsell_offers],
  );

  const orderProductSubtotal = useMemo(() => {
    if (selectedUpsellIndex !== null && product?.upsell_offers?.[selectedUpsellIndex]) {
      return Number(product.upsell_offers[selectedUpsellIndex].price);
    }
    return parseFloat(String(product?.price || 0)) * quantity;
  }, [selectedUpsellIndex, product?.upsell_offers, product?.price, quantity]);

  const selectedDeliveryCity = useMemo(() => {
    const deliveryField = formFields.find(isDeliverySelectField);
    if (!deliveryField) return "";
    return (formData[deliveryField.field_key] || "").trim();
  }, [formFields, formData]);

  const deliveryFee = useMemo(
    () => lookupDeliveryFee(selectedDeliveryCity, deliveryPrices),
    [selectedDeliveryCity, deliveryPrices],
  );

  const orderTotalDisplay = orderProductSubtotal + deliveryFee;
  const showOrderTotalSummary =
    deliveryFee > 0 || quantity > 1 || selectedUpsellIndex !== null;
  const hasDeliveryPricing =
    deliveryPrices.length > 0 || orderFormUsesDeliverySelect(formFields);

  const activeFormFields = formFields;
  const getAttribution = useCallback(() => {
    return resolveAttributionFromUrl(searchParams, typeof document !== "undefined" ? document.referrer : "");
  }, [searchParams]);

  const buildOfferContext = useCallback((): OfferMatchContext => {
    const attr = getAttribution();
    return {
      storeId: storeId || product?.store_id || "",
      productId: product?.id || null,
      landingSlug: slug || null,
      orderValue: orderProductSubtotal,
      orderQuantity: quantity,
      city: selectedDeliveryCity || null,
      device: detectDevice(),
      utmSource: attr.utm_source || null,
      utmCampaign: attr.utm_campaign || null,
    };
  }, [
    getAttribution,
    storeId,
    product?.store_id,
    product?.id,
    slug,
    orderProductSubtotal,
    quantity,
    selectedDeliveryCity,
  ]);

  const orderBumpOffers = useMemo(() => {
    if (!storeOffers.length || !storeId) return [];
    return findOrderBumpOffers(storeOffers, buildOfferContext());
  }, [storeOffers, storeId, buildOfferContext]);

  useEffect(() => {
    if (searchParams.get("reset_offers") === "1") resetOfferSessionLocks();
  }, [searchParams]);

  useEffect(() => {
    if (!storeId) return;
    let cancelled = false;
    fetchPublicActiveOffers(storeId).then((list) => {
      if (!cancelled) setStoreOffers(list);
    });
    return () => {
      cancelled = true;
    };
  }, [storeId]);

  // after_seconds / exit_intent (basic) / scroll triggers
  useEffect(() => {
    if (!storeOffers.length || !product?.id || !storeId) return;
    const ctx = buildOfferContext();

    const timed = findMatchingOffer(storeOffers, ctx, ["after_seconds"]);
    let timer: number | undefined;
    if (timed) {
      const delay = Math.max(0, Number(timed.trigger_config?.delaySeconds) || 3) * 1000;
      timer = window.setTimeout(() => {
        if (offerDialogOpen || confirmOpen) return;
        offerPhaseRef.current = "pre_checkout";
        setRuntimeOffer(timed);
        setOfferDialogOpen(true);
        markOfferSeen(timed.id);
        void trackOfferEvent({
          offerId: timed.id,
          storeId,
          eventType: "view",
          landingSlug: slug,
          device: detectDevice(),
        });
      }, delay);
    }

    const onScroll = () => {
      const scrollOffer = findMatchingOffer(storeOffers, ctx, ["scroll_percent"]);
      if (!scrollOffer || offerDialogOpen) return;
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      if (max <= 0) return;
      const pct = (window.scrollY / max) * 100;
      if (pct < (scrollOffer.trigger_config?.scrollPercent || 50)) return;
      offerPhaseRef.current = "pre_checkout";
      setRuntimeOffer(scrollOffer);
      setOfferDialogOpen(true);
      markOfferSeen(scrollOffer.id);
      void trackOfferEvent({
        offerId: scrollOffer.id,
        storeId,
        eventType: "view",
        landingSlug: slug,
        device: detectDevice(),
      });
      window.removeEventListener("scroll", onScroll);
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    const onMouseOut = (e: MouseEvent) => {
      if (e.clientY > 0) return;
      const exitOffer = findMatchingOffer(storeOffers, ctx, ["exit_intent"]);
      if (!exitOffer || offerDialogOpen) return;
      offerPhaseRef.current = "pre_checkout";
      setRuntimeOffer(exitOffer);
      setOfferDialogOpen(true);
      markOfferSeen(exitOffer.id);
      void trackOfferEvent({
        offerId: exitOffer.id,
        storeId,
        eventType: "view",
        landingSlug: slug,
        device: detectDevice(),
      });
      document.removeEventListener("mouseout", onMouseOut);
    };
    document.addEventListener("mouseout", onMouseOut);

    return () => {
      if (timer) window.clearTimeout(timer);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("mouseout", onMouseOut);
    };
    // intentionally not depending on offerDialogOpen to avoid re-arming timers every open
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storeOffers, product?.id, storeId, slug]);

  const continueCheckoutAfterOffer = async () => {
    const pending = pendingCheckoutRef.current;
    if (!pending) return;
    if (confirmationEnabled && offerPhaseRef.current === "pre_checkout") {
      setConfirmOpen(true);
      return;
    }
    await submitOrderAfterValidation(pending.mergedFormData, {
      customer_name: pending.customer_name,
      phone: pending.phone,
      city: pending.city,
      governorate: pending.governorate,
      address: pending.address,
    });
  };

  const handleOfferAccept = async () => {
    if (!runtimeOffer || !storeId || offerAcceptInFlightRef.current) return;
    offerAcceptInFlightRef.current = true;
    markOfferDecided(runtimeOffer.id, true);
    setAcceptedOfferId(runtimeOffer.id);
    void trackOfferEvent({
      offerId: runtimeOffer.id,
      storeId,
      eventType: "accept",
      landingSlug: slug,
      device: detectDevice(),
    });

    if (offerPhaseRef.current === "post_order") {
      const orderId = lastOrderIdRef.current;
      try {
        setIsSubmitting(true);
        if (!orderId) {
          console.error("append offer skipped: missing order_id");
          showToast("تنبيه", "تعذر ربط العرض بالطلب، تواصل مع الدعم إن تكرر", "destructive");
        } else {
          const offerBody = {append_to_order_id:orderId,accepted_offer_id:runtimeOffer.id,checkout_token:lastCheckoutTokenRef.current};
          const requestId = await checkoutAttemptRef.current.requestId(offerBody);
          const {data,error} = await withCheckoutTimeout(signal => supabase.functions.invoke('create-order',{
            body:{...offerBody,request_id:requestId},signal,
          }));
          if (error || (data && typeof data === "object" && (data as any).error)) {
            console.error("append offer failed", error, data);
            const msg = await getEdgeFunctionErrorMessage(error, data);
            showToast("خطأ", msg || "تعذر إضافة العرض للطلب", "destructive");
          } else if (data?.ok && data.order_id === orderId) {
            checkoutAttemptRef.current.acknowledge();
            const payload = thankYouPayloadRef.current || {};
            const items = Array.isArray((data as any).items) ? (data as any).items : [];
            const offerLines = Array.isArray((data as any).offer_lines)
              ? (data as any).offer_lines
              : [];
            const newPrice =
              (data as any).price != null ? Number((data as any).price) : Number(payload.price) || 0;
            const shippingFee =
              (data as any).shipping_fee != null
                ? Number((data as any).shipping_fee)
                : Number(payload.shippingFee) || 0;
            const names = items.map((i: any) => i.product_name).filter(Boolean);
            thankYouPayloadRef.current = {
              ...payload,
              productName: names.length ? names.join(" + ") : payload.productName,
              price: newPrice,
              shippingFee,
              items: items.length
                ? items.map((i: any) => ({
                    product_id: i.product_id,
                    product_name: i.product_name,
                    quantity: i.quantity || 1,
                    price: Number(i.price) || 0,
                    original_price: i.original_price,
                    image: i.image || null,
                  }))
                : [
                    ...(Array.isArray(payload.items) ? (payload.items as any[]) : []),
                    ...offerLines.map((i: any) => ({
                      product_id: i.product_id,
                      product_name: i.product_name,
                      quantity: i.quantity || 1,
                      price: Number(i.price) || 0,
                      original_price: i.original_price,
                      image: i.image || null,
                    })),
                  ],
              quantity:
                items.reduce((n: number, i: any) => n + (Number(i.quantity) || 1), 0) ||
                payload.quantity,
            };
          }
        }
      } catch (e) {
        console.error("post-purchase offer append failed", e);
        showToast("خطأ", "تعذر إضافة العرض للطلب", "destructive");
      } finally {
        setIsSubmitting(false);
        setOfferDialogOpen(false);
        setRuntimeOffer(null);
        offerAcceptInFlightRef.current = false;
        const go = postOrderThankYouRef.current;
        postOrderThankYouRef.current = null;
        go?.();
      }
      return;
    }

    setOfferDialogOpen(false);
    setRuntimeOffer(null);
    offerAcceptInFlightRef.current = false;
    await continueCheckoutAfterOffer();
  };

  const handleOfferDecline = async () => {
    if (offerAcceptInFlightRef.current || isSubmitting) return;
    if (runtimeOffer && storeId) {
      markOfferDecided(runtimeOffer.id, false);
      void trackOfferEvent({
        offerId: runtimeOffer.id,
        storeId,
        eventType: "reject",
        landingSlug: slug,
        device: detectDevice(),
      });
    }
    setOfferDialogOpen(false);
    setRuntimeOffer(null);

    if (offerPhaseRef.current === "post_order") {
      const go = postOrderThankYouRef.current;
      postOrderThankYouRef.current = null;
      go?.();
      return;
    }
    await continueCheckoutAfterOffer();
  };

  const trackAnalyticsEvent = useCallback(
    (eventType: "page_view" | "checkout_start" | "purchase", productSlug: string, owner: string | null, store: string | null) => {
      const sessionId = getAnalyticsSessionId();
      const attr = getAttribution();
      return supabase.from("analytics_events").insert({
        event_type: eventType,
        product_slug: productSlug,
        owner_id: owner,
        store_id: store,
        session_id: sessionId,
        ...attr,
      } as any);
    },
    [getAttribution]
  );

  useEffect(() => {
    const ac = new AbortController();
    const loadData = async () => {
      if (!slug) {
        setLoading(false);
        return;
      }

      // SEED FAST PATH — the edge-cached SSR HTML already embeds the full page
      // data (product, store, theme, form fields, pixels, header, reviews…),
      // and is purged whenever an owner edits the page. So when a fresh seed is
      // present we TRUST it and skip the ~11 read queries that previously ran on
      // EVERY visit (the main cause of DB overload under landing-page traffic).
      // We keep exactly ONE live read — current stock — so availability stays
      // accurate, plus the page_view write. Everything else is already in state.
      if (seedTrusted && ssrSeed) {
        setCurrencyLoading(false);
        setCurrencyError(false);
        setLandingCurrencyCode(ssrSeed.landingCurrencyCode ?? null);
        setStoreSettings({ ...ssrSeed.store, theme_tokens: parseThemeTokens(ssrSeed.store.theme_tokens ?? null) });
        setLoading(false);
        setFormFieldsLoaded(true);
        setStrictStockEnabled(!!ssrSeed.strictStock);

        // One lightweight live stock check (keeps oversell protection working).
        if (ssrSeed.product?.id) {
          supabase
            .from("products")
            .select("stock, variant_stock")
            .eq("id", ssrSeed.product.id)
            .maybeSingle()
            .then(({ data }) => {
              if (ac.signal.aborted || !data) return;
              setProduct((prev) =>
                prev
                  ? {
                      ...prev,
                      stock: typeof data.stock === "number" ? data.stock : prev.stock,
                      variant_stock:
                        data.variant_stock && typeof data.variant_stock === "object"
                          ? (data.variant_stock as Record<string, number>)
                          : prev.variant_stock,
                    }
                  : prev,
              );
            });
        }

        // Track one page view per session (deduped) — a write, not a read.
        if (!pageViewTrackedRef.current) {
          const sessionId = getAnalyticsSessionId();
          if (!hasTrackedPageView(slug, sessionId)) {
            pageViewTrackedRef.current = true;
            markPageViewTracked(slug, sessionId);
            trackAnalyticsEvent("page_view", slug, ssrSeed.ownerId, ssrSeed.storeId).then(
              ({ error }) => {
                if (error) console.error("page_view tracking:", error);
              },
            );
          }
        }

        // Initialize tracking pixels from the seed (still deferred to first
        // interaction inside deferMarketingPixels — never blocks render).
        if (ssrSeed.pixelSettings) {
          deferMarketingPixels(() =>
            initializePixels(
              ssrSeed.pixelSettings as PixelSettings,
              ssrSeed.product,
              ssrSeed.store?.currency_code || storeSettingsRef.current.currency_code,
            ),
          );
        }

        // Always revalidate form fields + delivery prices (stale SSR/edge cache may
        // embed outdated field types after enabling «نوع التوصيل»).
        if (ssrSeed.ownerId) {
          const presetId = (ssrSeed as any).orderFormPresetId || null;
          if (presetId) setOrderFormPresetId(presetId);
          fetchPublicOrderFormConfig(supabase, ssrSeed.ownerId, ssrSeed.storeId, presetId).then(
            ({ config, error }) => {
              if (ac.signal.aborted || error) return;
              const normalized = normalizePublicFormFields(config.fields) as FormField[];
              if (normalized.length) {
                setFormFields(normalized);
                setFormData((prev) => ensureFormFieldKeys(prev, normalized));
                setToCache(
                  landingFormFieldsCacheKey(ssrSeed.ownerId!, ssrSeed.storeId),
                  normalized,
                );
              }
              setStoreSettings((prev) => ({
                ...prev,
                button_text: config.buttonText || prev.button_text,
              }));
              setConfirmationEnabled(config.confirmationEnabled);
              setConfirmationMessage(config.confirmationMessage);
            },
          );
          if (ssrSeed.storeId) {
            fetchPublicDeliveryPrices(supabase, ssrSeed.storeId).then((prices) => {
              if (!ac.signal.aborted) setDeliveryPrices(prices);
            });
          }
        }

        return;
      }

      try {
        // When hydrated from the SSR seed, keep the already-rendered form visible
        // on the first run so it doesn't flash back to a loading state while we
        // revalidate in the background.
        if (seededFirstRunRef.current) {
          seededFirstRunRef.current = false;
        } else {
          setFormFields([]);
          setFormFieldsLoaded(false);
        }
        setStrictStockEnabled(false);

        // Owner-scoped caches will be read after we resolve the product owner.
        setCurrencyLoading(true);
        setCurrencyError(false);
        setLandingCurrencyCode(null);
        let loadedCurrency = "LYD";

        // Cached product for instant render
        const productCacheKey = CACHE_KEYS.PRODUCT + (username || '_') + slug;
        const cachedProduct = getFromCache(productCacheKey);
        if (cachedProduct) {
          setProduct(cachedProduct.product);
          if (cachedProduct.ownerId) setOwnerId(cachedProduct.ownerId);
          setLoading(false);
        }

        // Run profile + product in parallel
        const profilePromise: any = username
          ? (supabase as any).rpc("get_public_profile_by_username", { _username: username })
              .then((res: any) => ({ data: Array.isArray(res.data) ? res.data[0] : res.data, error: res.error }))
          : Promise.resolve({ data: null, error: null } as any);

        // Two-stage fetch: lightweight fields first (fast), heavy fields (description/images/reviews) second
        const productLightSelect = "id, name, slug, price, original_price, product_codes, colors, color_images, sizes, owner_id, store_id, upsell_enabled, upsell_title, upsell_offers, order_form_on_top, is_visible, stock, variant_stock, size_chart_url";

        // أولاً: حاول مطابقة username كرابط متجر (slug) لتحديد store_id
        const storeBySlugPromise = username
          ? supabase.from("stores").select("id, owner_id").eq("slug", username).maybeSingle()
          : Promise.resolve({ data: null } as any);

        // ابحث عن صفحة هبوط بهذا الـ slug، فإن وُجدت نأخذ المنتج المرتبط ونطبّق إعدادات الصفحة
        const landingPromise = supabase
          .from("landing_pages")
          .select("id, product_id, store_id, owner_id, slug, title, subtitle, images, price, original_price, currency_code, upsell_enabled, upsell_title, upsell_offers, order_form_on_top, show_quantity, is_visible, faqs, size_chart, order_form_preset_id")
          .eq("slug", slug)
          .maybeSingle();

        const [profileRes, landingRes, storeBySlugRes] = await Promise.all([profilePromise, landingPromise, storeBySlugPromise]);
        if ((landingRes as any).error) {
          throw (landingRes as any).error;
        }
        const landingPage: any = landingRes && (landingRes as any).data ? (landingRes as any).data : null;
        if (ac.signal.aborted) return;
        setLandingCurrencyCode(landingPage?.currency_code ?? null);
        loadedCurrency = resolveLandingCurrency(landingPage?.currency_code).currency_code;
        const storeBySlug: any = storeBySlugRes && (storeBySlugRes as any).data ? (storeBySlugRes as any).data : null;

        // إن وُجدت صفحة هبوط: نأخذ المنتج بمعرّفه. وإلا نرجع للسلوك القديم (slug في products).
        const productPromise = landingPage
          ? supabase.from("products").select(productLightSelect).eq("id", landingPage.product_id).is("deleted_at", null)
          : supabase
              .from("products")
              .select(productLightSelect)
              .eq("slug", slug)
              .eq("is_visible", true)
              .is("deleted_at", null);

        const productRes = await productPromise;

        if (ac.signal.aborted) {
          setLoading(false);
          return;
        }
        let resolvedOwnerId: string | null = null;
        let resolvedStoreId: string | null = storeBySlug?.id || landingPage?.store_id || null;
        if (storeBySlug) {
          resolvedOwnerId = storeBySlug.owner_id;
          setOwnerId(storeBySlug.owner_id);
        } else if (username) {
          const prof = (profileRes as any).data;
          if (!prof || !prof.is_active) { setLoading(false); return; }
          resolvedOwnerId = prof.user_id;
          setOwnerId(prof.user_id);
        }
        if (resolvedStoreId) setStoreId(resolvedStoreId);

        if (productRes.error) throw productRes.error;
        const rows = Array.isArray(productRes.data)
          ? productRes.data
          : productRes.data
            ? [productRes.data]
            : [];
        const matched = resolvedOwnerId ? rows.find((r) => r.owner_id === resolvedOwnerId) : rows[0];

        // Dashboard preview (?preview=1): allow hidden pages for authenticated store owners
        let allowHiddenPreview = false;
        if (isPreviewMode) {
          const { data: { user } } = await supabase.auth.getUser();
          if (user) {
            const pageOwnerId = landingPage?.owner_id || matched?.owner_id;
            if (pageOwnerId === user.id) {
              allowHiddenPreview = true;
            } else if (pageOwnerId) {
              const { data: effectiveOwnerId } = await (supabase as any).rpc("get_effective_owner_id", {
                _uid: user.id,
              });
              if (effectiveOwnerId && pageOwnerId === effectiveOwnerId) {
                allowHiddenPreview = true;
              }
            }
          }
        }

        // إذا كانت الصفحة مخفية أو المنتج مخفي، أوقف (ما لم تكن معاينة للمالك)
        if (landingPage && landingPage.is_visible === false && !allowHiddenPreview) {
          setLoading(false);
          return;
        }
        if (matched && matched.is_visible === false && !landingPage && !allowHiddenPreview) {
          setLoading(false);
          return;
        }

        let loadedProduct: Product | null = null;
        if (matched) {
          // طبّق overrides من صفحة الهبوط إن وُجدت
          const lp = landingPage;
          // اضبط مالك المتجر (مهم لتتبع التحليلات وربط الأحداث بالمتجر الصحيح)
          if (!resolvedOwnerId && matched.owner_id) {
            resolvedOwnerId = matched.owner_id;
            setOwnerId(matched.owner_id);
          }
          if (!resolvedStoreId && (matched as any).store_id) {
            resolvedStoreId = (matched as any).store_id;
            setStoreId((matched as any).store_id);
          }
          const lpImages: string[] = Array.isArray(lp?.images) ? lp.images : [];
          const lpHasUpsell = lp ? lp.upsell_enabled : null;
          loadedProduct = {
            id: matched.id,
            owner_id: matched.owner_id,
            store_id: resolvedStoreId || (matched as any).store_id || undefined,
            name: matched.name,
            slug: lp?.slug || matched.slug,
            price: String(lp?.price ?? matched.price),
            original_price: (lp?.original_price ?? matched.original_price) ? String(lp?.original_price ?? matched.original_price) : undefined,
            description: cachedProduct?.product?.description || "",
            images: lpImages.length ? lpImages : (cachedProduct?.product?.images || []),
            product_codes: matched.product_codes || [],
            colors: matched.colors || [],
            color_images: (matched as any).color_images || {},
            sizes: matched.sizes || [],
            // Upsell is controlled exclusively by the landing page.
            upsell_enabled: !!lp?.upsell_enabled,
            upsell_title: (lp?.upsell_title || "🎁 عروض خاصة"),
            upsell_offers: Array.isArray(lp?.upsell_offers) ? lp.upsell_offers : [],
            order_form_on_top: lp?.order_form_on_top != null ? !!lp.order_form_on_top : !!(matched as any).order_form_on_top,
            show_quantity: lp?.show_quantity != null ? !!lp.show_quantity : true,
            // عنوان مخصص لصفحة الهبوط (إن وُجد)
            ...(lp?.title ? { name: lp.title } : {}),
            stock: typeof (matched as any).stock === "number" ? (matched as any).stock : undefined,
            variant_stock:
              (matched as any).variant_stock && typeof (matched as any).variant_stock === "object"
                ? ((matched as any).variant_stock as Record<string, number>)
                : {},
            size_chart_url: (matched as any).size_chart_url || null,
            reviews: cachedProduct?.product?.reviews || [],
            faqs: Array.isArray(lp?.faqs) ? lp.faqs : [],
          };
          setProduct(loadedProduct);

          // جدول المقاسات الخاص بصفحة الهبوط
          const sc = lp?.size_chart;
          if (sc && typeof sc === "object" && sc.enabled && Array.isArray(sc.rows) && sc.rows.length > 0) {
            setSizeChartData({
              enabled: true,
              title: String(sc.title ?? "جدول المقاسات"),
              description: String(sc.description ?? ""),
              columns: Array.isArray(sc.columns) ? sc.columns.map((c: any) => String(c ?? "")) : [],
              rows: sc.rows
                .filter((r: any) => r?.enabled !== false)
                .map((r: any) => ({
                  enabled: true,
                  values: Array.isArray(r?.values) ? r.values.map((v: any) => String(v ?? "")) : [],
                  note: String(r?.note ?? ""),
                })),
            });
          } else {
            setSizeChartData(null);
          }

          // Fetch heavy fields (images/description/reviews) separately after first paint
          const needProductHeavy = !lpImages.length;
          const heavyProductPromise = needProductHeavy
            ? supabase.from("products").select("images, description, reviews").eq("id", matched.id).maybeSingle()
            : supabase.from("products").select("description, reviews").eq("id", matched.id).maybeSingle();
          const heavyLandingPromise = lp
            ? supabase.from("landing_pages").select("description").eq("id", lp.id).maybeSingle()
            : Promise.resolve({ data: null } as any);

          const puckPromise = lp?.id
            ? supabase.from("landing_pages").select("puck_data").eq("id", lp.id).maybeSingle()
            : Promise.resolve({ data: null } as any);

          if (lp?.id) {
            setPuckLoading(true);
            puckPromise.then(({ data: puckRow }: any) => {
              const pd = puckRow?.puck_data;
              if (pd && Array.isArray(pd?.content) && pd.content.length > 0) {
                setPuckData(pd);
              }
              setPuckLoading(false);
            });
          }

          Promise.all([heavyProductPromise, heavyLandingPromise]).then(([prodHeavy, landingHeavy]: any[]) => {
            const prodData = prodHeavy?.data || {};
            const landingDesc = landingHeavy?.data?.description;
            const finalDesc = (landingDesc ?? prodData.description) || "";
            const finalReviews = Array.isArray(prodData.reviews) ? prodData.reviews : [];
            const finalImages = needProductHeavy && Array.isArray(prodData.images) && prodData.images.length
              ? prodData.images
              : (loadedProduct as Product).images;
            const merged: Product = { ...(loadedProduct as Product), description: finalDesc, reviews: finalReviews, images: finalImages };
            setProduct(merged);
            setToCache(productCacheKey, { product: merged, ownerId: resolvedOwnerId || matched.owner_id });
          });
        }

        setLoading(false);

        // SECONDARY: fetch the rest in the background, prefer cache.
        const ownerForSettings = resolvedOwnerId || matched?.owner_id;
        const storeForSettings = resolvedStoreId || (matched as any)?.store_id || null;
        const presetForSettings: string | null = landingPage?.order_form_preset_id || null;
        if (presetForSettings) setOrderFormPresetId(presetForSettings);
        else setOrderFormPresetId(null);
        const productResult = { data: matched } as any;

        // Owner-scoped cache keys so different stores don't pollute each other's
        // form fields, store currency, or pixel settings.
        const ownerSuffix = (ownerForSettings || "_") + "_" + (storeForSettings || "_") + "_" + (presetForSettings || "default");
        const storeKey = CACHE_KEYS.STORE_SETTINGS + "_" + ownerSuffix;
        const pixelKey = CACHE_KEYS.PIXEL_SETTINGS + "_" + (ownerForSettings || "_") + "_" + (storeForSettings || "_");
        const formKey = landingFormFieldsCacheKey(ownerForSettings || "", storeForSettings) + "_" + (presetForSettings || "default");

        const cachedStoreSettings = getFromCache(storeKey);
        const cachedPixelSettings = getFromCache(pixelKey);
        const cachedFormFields = getFromCache(formKey);

        // Apply cache immediately for snappy paint.
        if (cachedStoreSettings) {
          setStoreSettings({
            currency_symbol: cachedStoreSettings.currency_symbol,
            currency_code: cachedStoreSettings.currency_code,
            button_text: cachedStoreSettings.button_text,
            theme_tokens: parseThemeTokens(cachedStoreSettings.theme_tokens),
            theme_custom_css: cachedStoreSettings.theme_custom_css ?? null,
          });
          if (typeof cachedStoreSettings.confirmation_enabled === "boolean") {
            setConfirmationEnabled(cachedStoreSettings.confirmation_enabled);
            setConfirmationMessage(cachedStoreSettings.confirmation_message || "");
          }
          loadedCurrency = resolveLandingCurrency(landingPage?.currency_code, cachedStoreSettings).currency_code;
          setCurrencyLoading(false);
        }
        if (cachedFormFields) {
          const normalized = normalizePublicFormFields(cachedFormFields as FormField[]);
          setFormFields(normalized);
          setFormData((prev) => ensureFormFieldKeys(prev, normalized));
          setFormFieldsLoaded(true);
          if (storeForSettings && orderFormUsesDeliverySelect(normalized)) {
            fetchPublicDeliveryPrices(supabase, storeForSettings).then((prices) => {
              if (!ac.signal.aborted) setDeliveryPrices(prices);
            });
          }
        }

        if (cachedPixelSettings && cachedStoreSettings) {
          deferMarketingPixels(() =>
            initializePixels(
              cachedPixelSettings as PixelSettings,
              loadedProduct,
              loadedCurrency || storeSettings.currency_code
            )
          );
        }

        // Stale-while-revalidate: ALWAYS fetch fresh so admin edits show up.
        const pixelPromise: any = ownerForSettings
          ? (supabase as any)
              .rpc("get_pixel_settings_public", { _owner_id: ownerForSettings, _store_id: storeForSettings || null })
              .then((res: any) => ({ data: Array.isArray(res.data) ? res.data[0] : res.data, error: res.error }))
          : Promise.resolve({ data: null, error: null } as any);

        const formConfigPromise = ownerForSettings
          ? fetchPublicOrderFormConfig(supabase, ownerForSettings, storeForSettings || null, presetForSettings)
          : Promise.resolve({ config: null, error: null } as const);

        const storeQ = supabase.from("store_settings").select("currency_symbol, currency_code, theme_tokens, theme_custom_css");
        if (ownerForSettings) storeQ.eq("owner_id", ownerForSettings);
        if (storeForSettings) storeQ.eq("store_id", storeForSettings);
        const storePromise = storeQ.maybeSingle();

        const stockPolicyPromise: Promise<{ data: { strict_stock_enabled?: boolean } | null; error: unknown }> =
          ownerForSettings
            ? (supabase as any)
                .rpc("get_owner_stock_policy", { _owner_id: ownerForSettings })
                .then((res: any) => ({
                  data: Array.isArray(res.data) ? res.data[0] : res.data,
                  error: res.error,
                }))
            : Promise.resolve({ data: null, error: null });

        Promise.all([pixelPromise, formConfigPromise, storePromise, stockPolicyPromise])
          .then(([pixelResult, formConfigResult, storeSettingsResult, stockPolicyResult]) => {
          if (ac.signal.aborted) return;
          if (storeSettingsResult.error && !cachedStoreSettings) throw storeSettingsResult.error;
          if (!formConfigResult.error && formConfigResult.config) {
            const fields = normalizePublicFormFields(formConfigResult.config.fields) as FormField[];
            setFormFields(fields);
            setToCache(formKey, fields);
            setFormData((prev) => ensureFormFieldKeys(prev, fields));
            setConfirmationEnabled(formConfigResult.config.confirmationEnabled);
            setConfirmationMessage(formConfigResult.config.confirmationMessage);
            if (storeForSettings && orderFormUsesDeliverySelect(fields)) {
              fetchPublicDeliveryPrices(supabase, storeForSettings).then((prices) => {
                if (!ac.signal.aborted) setDeliveryPrices(prices);
              });
            } else if (!orderFormUsesDeliverySelect(fields)) {
              setDeliveryPrices([]);
            }
          } else if (formConfigResult.error) {
            console.error("order form config:", formConfigResult.error);
          }
          setFormFieldsLoaded(true);

          if (stockPolicyResult.data) {
            setStrictStockEnabled(!!stockPolicyResult.data.strict_stock_enabled);
          } else if (!stockPolicyResult.error) {
            setStrictStockEnabled(false);
          }

          const rawCurrency = resolveLandingCurrency(null, storeSettingsResult.data || cachedStoreSettings);
          const currencySymbol = rawCurrency.currency_symbol;
          const currencyCode = rawCurrency.currency_code;
          const buttonText = formConfigResult.config?.buttonText || "اطلب الآن - الدفع عند الاستلام";
          {
            loadedCurrency = resolveLandingCurrency(landingPage?.currency_code, rawCurrency).currency_code;
            const nextStore = {
              currency_symbol: currencySymbol || "د.ل",
              currency_code: currencyCode || "LYD",
              button_text: buttonText,
              theme_tokens: parseThemeTokens((storeSettingsResult.data as { theme_tokens?: unknown } | null)?.theme_tokens),
              theme_custom_css: (storeSettingsResult.data as { theme_custom_css?: string } | null)?.theme_custom_css ?? null,
              confirmation_enabled: !!formConfigResult.config?.confirmationEnabled,
              confirmation_message: formConfigResult.config?.confirmationMessage || "",
            };
            setStoreSettings({
              currency_symbol: nextStore.currency_symbol,
              currency_code: nextStore.currency_code,
              button_text: nextStore.button_text,
              theme_tokens: nextStore.theme_tokens,
              theme_custom_css: nextStore.theme_custom_css,
            });
            setToCache(storeKey, nextStore);
          }
          setCurrencyLoading(false);

          if (pixelResult.data) {
            setToCache(pixelKey, pixelResult.data);
          }

          // Track one page view per session (deduped)
          if (loadedProduct && slug && !pageViewTrackedRef.current) {
            const sessionId = getAnalyticsSessionId();
            if (!hasTrackedPageView(slug, sessionId)) {
              pageViewTrackedRef.current = true;
              markPageViewTracked(slug, sessionId);
              trackAnalyticsEvent("page_view", slug, ownerForSettings || null, storeForSettings || null).then(({ error }) => {
                if (error) console.error("page_view tracking:", error);
              });
            }
          }

          // Initialize tracking pixels after first paint (never block LCP)
          if (pixelResult.data) {
            deferMarketingPixels(() =>
              initializePixels(pixelResult.data as PixelSettings, loadedProduct, loadedCurrency)
            );
          }
        })
          .catch((err) => {
            if (ac.signal.aborted) return;
            console.error("landing settings fetch:", err);
            setCurrencyError(!cachedStoreSettings);
            setCurrencyLoading(false);
            setFormFieldsLoaded(true);
          });
      } catch (error) {
        if (ac.signal.aborted) return;
        console.error("Error loading data:", error);
        setCurrencyError(true);
        setCurrencyLoading(false);
        setLoading(false);
      }
    };

    pageViewTrackedRef.current = false;
    loadData();
    return () => ac.abort();
  }, [slug, username, isPreviewMode, ssrSeed]);

  useEffect(() => {
    if (!product?.name) return;
    let cancelled = false;
    // When seeded (v2+), the platform name is already embedded — set the title
    // with no DB query (saves one app_settings read per visit).
    if (seedTrusted && ssrSeed?.platformName) {
      const platform = ssrSeed.platformName.trim() || "منصة وصلة";
      document.title = `${product.name} | ${platform}`;
      return;
    }
    // Title is not LCP-critical — defer the extra request off the load path.
    const run = () => {
      supabase
        .from("app_settings")
        .select("system_name")
        .limit(1)
        .maybeSingle()
        .then(({ data }) => {
          if (cancelled) return;
          const platform = (data?.system_name || "منصة وصلة").trim() || "منصة وصلة";
          document.title = `${product.name} | ${platform}`;
        });
    };
    if (typeof (window as any).requestIdleCallback === "function") {
      (window as any).requestIdleCallback(run, { timeout: 3000 });
    } else {
      setTimeout(run, 1200);
    }
    return () => {
      cancelled = true;
    };
  }, [product?.name]);

  // Large pasted descriptions can contain megabytes of inline images. Keep
  // them off the initial HTML and fetch them when the customer approaches it.
  useEffect(() => {
    const deferred = ssrSeed?.deferredDescription;
    if (!deferred) { setDescriptionStatus('ready'); return; }
    const controller = new AbortController();
    let started = false;
    setDescriptionStatus('waiting');
    const load = async () => {
      if (started || controller.signal.aborted) return;
      started = true; setDescriptionStatus('loading');
      try {
        let description = '';
        if (deferred.landingPageId) {
          const {data,error} = await supabase.from('landing_pages').select('description').eq('id',deferred.landingPageId).eq('product_id',deferred.productId).abortSignal(controller.signal).maybeSingle();
          if (error) throw error;
          description = data?.description || '';
        }
        if (!description) {
          const {data,error} = await supabase.from('products').select('description').eq('id',deferred.productId).abortSignal(controller.signal).maybeSingle();
          if (error) throw error;
          description = data?.description || '';
        }
        if (controller.signal.aborted) return;
        setProduct(prev => prev?.id === deferred.productId ? {...prev,description} : prev);
        setDescriptionStatus('ready');
      } catch { if (!controller.signal.aborted) setDescriptionStatus('error'); }
    };
    const target = descriptionPlaceholderRef.current;
    const observer = typeof IntersectionObserver !== 'undefined' && target
      ? new IntersectionObserver(entries => { if(entries.some(entry=>entry.isIntersecting)){observer?.disconnect();void load();} },{rootMargin:'600px'}) : null;
    if (observer && target) observer.observe(target); else void load();
    return () => {controller.abort();observer?.disconnect();};
  }, [ssrSeed, descriptionRetry]);

  // Sanitize description in background, after main render
  useEffect(() => {
    if (!product?.description) {
      setSanitizedDescription("");
      return;
    }
    let cancelled = false;
    const run = async () => {
      const dp = await loadDOMPurify();
      if (cancelled) return;
      let html = (dp as any).sanitize(product.description) as string;
      // Force lazy-loading + async decoding on every embedded image/iframe.
      // Keep intrinsic width/height attributes so the browser can reserve space
      // (aspect-ratio) and avoid layout shift; CSS below makes them responsive.
      html = html
        .replace(/<img\b(?![^>]*\bloading=)/gi, '<img loading="lazy" decoding="async"')
        .replace(/<iframe\b(?![^>]*\bloading=)/gi, '<iframe loading="lazy"')
        // Serve stored pictures from the edge cache like the main image.
        .replace(/(<img\b[^>]*?\bsrc=")(https:\/\/[^"&]+)"/gi, (_m, head, src) => `${head}${wrapLandingCdnUrl(src)}"`);
      // Neutralize pasted HTML from other sites that uses fixed widths,
      // floats, absolute positioning, or huge margins that overflow mobile.
      html = html
        // Strip problematic CSS declarations from inline styles
        .replace(/style="([^"]*)"/gi, (_m, s) => {
          const cleaned = s
            .replace(/(?:^|;)\s*(width|min-width|max-width|height|min-height|max-height|position|top|left|right|bottom|float|margin[^:]*|padding[^:]*|transform)\s*:[^;]*/gi, "")
            .replace(/^;+|;+$/g, "")
            .trim();
          return cleaned ? `style="${cleaned}"` : "";
        });
      setSanitizedDescription(html);
    };
    if (typeof (window as any).requestIdleCallback === "function") {
      (window as any).requestIdleCallback(run, { timeout: 1500 });
    } else {
      setTimeout(run, 300);
    }
    return () => { cancelled = true; };
  }, [product?.description]);

  // Track checkout start when user starts filling the form
  const handleInputChange = useCallback((fieldKey: string, value: string) => {
    let cleanedValue = value;
    const fieldMeta = formFieldsRef.current.find((f) => f.field_key === fieldKey);
    const isPhoneField = fieldMeta?.field_type === "phone";
    if (isPhoneField) {
      cleanedValue = value.replace(/[^0-9+]/g, "");
      if (cleanedValue.startsWith("+")) {
        cleanedValue = "+" + cleanedValue.slice(1).replace(/[^0-9]/g, "");
      } else {
        cleanedValue = cleanedValue.replace(/[^0-9]/g, "");
      }
    }
    setFormData((prev) => ({ ...prev, [fieldKey]: cleanedValue }));

    if (!checkoutTrackedRef.current && cleanedValue.length > 0) {
      checkoutTrackedRef.current = true;

      const productData = productRef.current;
      const settings = storeSettingsRef.current;
      if (productData) {
        const orderValue = parseFloat(productData.price);
        const currency = toISOCurrency(settings.currency_code, settings.currency_symbol);
        if (window.fbq) {
          window.fbq("track", "InitiateCheckout", {
            content_name: productData.name,
            content_ids: [productData.id],
            content_type: "product",
            value: orderValue,
            currency,
            num_items: 1,
          });
        }
        if (window.ttq && typeof window.ttq.track === "function") {
          window.ttq.track("InitiateCheckout", {
            value: orderValue,
            currency,
            contents: [{ content_id: productData.id, content_name: productData.name, quantity: 1 }],
          });
        }
        if (window.gtag) {
          window.gtag("event", "begin_checkout", {
            value: orderValue,
            currency,
            items: [{ item_id: productData.id, item_name: productData.name, quantity: 1 }],
          });
        }
        if (window.snaptr) {
          window.snaptr("track", "START_CHECKOUT", {
            price: orderValue,
            currency,
            item_ids: [productData.id],
          });
        }
      }

      trackAnalyticsEvent(
        "checkout_start",
        slugRef.current || slug || "",
        ownerIdRef.current || null,
        storeIdRef.current || null
      ).then(({ error }) => {
        if (error) console.error("Error tracking checkout start:", error);
      });
    }
  }, []);

  const puckHasContent = !!(puckData && Array.isArray(puckData?.content) && puckData.content.length > 0);
  const puckCtx = useMemo(
    () => ({
      ownerId: product?.owner_id || ownerId || undefined,
      storeId: storeId || undefined,
      username,
      currencySymbol: storeSettings.currency_symbol,
    }),
    [product?.owner_id, ownerId, storeId, username, storeSettings.currency_symbol]
  );

  const initializePixels = (settings: PixelSettings, productData: Product | null, currencyCode: string) => {
    // Facebook Pixel
    if (settings.facebook_enabled && settings.facebook_pixel_id) {
      initFacebookPixel(settings.facebook_pixel_id, productData, currencyCode);
    }

    // TikTok Pixel
    if (settings.tiktok_enabled && settings.tiktok_pixel_id) {
      initTikTokPixel(settings.tiktok_pixel_id);
    }

    // Google Analytics
    if (settings.google_enabled && settings.google_analytics_id) {
      initGoogleAnalytics(settings.google_analytics_id);
    }

    // Snapchat Pixel
    if (settings.snapchat_enabled && settings.snapchat_pixel_id) {
      initSnapchatPixel(settings.snapchat_pixel_id);
    }
  };

  const initFacebookPixel = (pixelId: string, productData?: Product | null, currencyCode?: string) => {
    // Check if already initialized to prevent duplicate activation
    if (window.fbq && window.fbq.loaded) {
      return;
    }

    // Check if script already exists
    if (document.querySelector('script[src*="fbevents.js"]')) {
      return;
    }

    (function(f: any, b: Document, e: string, v: string, n?: any, t?: any, s?: any) {
      if (f.fbq) return;
      n = f.fbq = function() {
        n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
      };
      if (!f._fbq) f._fbq = n;
      n.push = n;
      n.loaded = !0;
      n.version = '2.0';
      n.queue = [];
      t = b.createElement(e) as HTMLScriptElement;
      t.async = !0;
      t.src = v;
      s = b.getElementsByTagName(e)[0];
      s.parentNode?.insertBefore(t, s);
    })(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');

    window.fbq('init', pixelId);
    window.fbq('track', 'PageView');
    
    // Track ViewContent event for product page
    if (productData) {
      window.fbq('track', 'ViewContent', {
        content_name: productData.name,
        content_ids: [productData.id],
        content_type: 'product',
        value: parseFloat(productData.price),
        currency: toISOCurrency(currencyCode, storeSettings.currency_symbol),
      });
    }
  };

  const initTikTokPixel = (pixelId: string) => {
    // Check if already initialized
    if (window.ttq && window.ttq._i) {
      return;
    }

    // Check if script already exists
    if (document.querySelector('script[src*="tiktok.com"]')) {
      return;
    }

    (function(w: any, d: Document, t: string) {
      w.TiktokAnalyticsObject = t;
      var ttq = w[t] = w[t] || [];
      ttq.methods = ["page", "track", "identify", "instances", "debug", "on", "off", "once", "ready", "alias", "group", "enableCookie", "disableCookie"];
      ttq.setAndDefer = function(t: any, e: any) {
        t[e] = function() {
          t.push([e].concat(Array.prototype.slice.call(arguments, 0)));
        };
      };
      for (var i = 0; i < ttq.methods.length; i++) ttq.setAndDefer(ttq, ttq.methods[i]);
      ttq.instance = function(t: any) {
        var e = ttq._i[t] || [];
        for (var n = 0; n < ttq.methods.length; n++) ttq.setAndDefer(e, ttq.methods[n]);
        return e;
      };
      ttq.load = function(e: any, n: any) {
        var i = "https://analytics.tiktok.com/i18n/pixel/events.js";
        ttq._i = ttq._i || {};
        ttq._i[e] = [];
        ttq._i[e]._u = i;
        ttq._t = ttq._t || {};
        ttq._t[e] = +new Date();
        ttq._o = ttq._o || {};
        ttq._o[e] = n || {};
        var o = d.createElement("script") as HTMLScriptElement;
        o.type = "text/javascript";
        o.async = true;
        o.src = i + "?sdkid=" + e + "&lib=" + t;
        var a = d.getElementsByTagName("script")[0];
        a.parentNode?.insertBefore(o, a);
      };
      ttq.load(pixelId);
      ttq.page();
    })(window, document, 'ttq');
  };

  const initGoogleAnalytics = (measurementId: string) => {
    // Check if already initialized
    if (document.querySelector(`script[src*="googletagmanager.com/gtag/js?id=${measurementId}"]`)) {
      return;
    }

    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
    document.head.appendChild(script);

    window.dataLayer = window.dataLayer || [];
    window.gtag = function() {
      window.dataLayer.push(arguments);
    };
    window.gtag('js', new Date());
    window.gtag('config', measurementId);
  };

  const initSnapchatPixel = (pixelId: string) => {
    // Check if already initialized
    if (window.snaptr && window.snaptr.loaded) {
      return;
    }

    // Check if script already exists
    if (document.querySelector('script[src*="scevent.min.js"]')) {
      return;
    }

    (function(e: any, t: Document, n: string) {
      if (e.snaptr) return;
      var a: any = e.snaptr = function() {
        a.handleRequest ? a.handleRequest.apply(a, arguments) : a.queue.push(arguments);
      };
      a.queue = [];
      a.loaded = true;
      var s = 'script';
      var r = t.createElement(s) as HTMLScriptElement;
      r.async = true;
      r.src = n;
      var u = t.getElementsByTagName(s)[0];
      u.parentNode?.insertBefore(r, u);
    })(window, document, 'https://sc-static.net/scevent.min.js');

    window.snaptr('init', pixelId, {});
    window.snaptr('track', 'PAGE_VIEW');
  };

  const trackPurchaseEvent = (currencyCode: string, productValue: number, orderId: string) => {
    const eventID = 'purchase_' + orderId;
    // Persist for thank-you page fallback dedup
    try {
      sessionStorage.setItem('last_purchase_event', JSON.stringify({
        eventID,
        value: productValue,
        currency: currencyCode,
        content_name: product?.name,
        content_ids: [product?.id || 'unknown'],
        num_items: quantity,
        ts: Date.now(),
      }));
    } catch {}
    
    // Facebook Purchase Event with full parameters
    if (window.fbq) {
      window.fbq('track', 'Purchase', {
        value: productValue,
        currency: currencyCode,
        content_name: product?.name,
        content_ids: [product?.id || 'unknown'],
        content_type: 'product',
        num_items: quantity,
      }, { eventID });
      console.log('Facebook Purchase event tracked:', {
        value: productValue,
        currency: currencyCode,
        content_name: product?.name,
        content_ids: [product?.id],
        eventID,
      });
    }

    // TikTok Purchase Event
    if (window.ttq) {
      window.ttq.track('PlaceAnOrder', {
        value: productValue,
        currency: currencyCode,
        contents: [{ content_name: product?.name, quantity: quantity }],
      });
    }

    // Google Analytics Purchase Event
    if (window.gtag) {
      window.gtag('event', 'purchase', {
        value: productValue,
        currency: currencyCode,
        items: [{ name: product?.name, quantity: quantity }],
      });
    }

    // Snapchat Purchase Event
    if (window.snaptr) {
      window.snaptr('track', 'PURCHASE', {
        price: productValue,
        currency: currencyCode,
        item_ids: [product?.id],
      });
    }
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();

    // Ensure we always log a checkout attempt, even if the user pasted data
    // without firing input events (some autofill flows skip onChange).
    if (!checkoutTrackedRef.current) {
      checkoutTrackedRef.current = true;
      try {
        trackAnalyticsEvent("checkout_start", slug || "", ownerId || null, storeId || null).then(({ error }) => {
          if (error) console.error("Error tracking checkout start (submit):", error);
        });
      } catch (err) {
        console.error("checkout_start submit tracking failed", err);
      }
    }

    // Merge DOM values (browser autofill may skip React onChange)
    const mergedFormData = { ...formData };
    const formEl = document.getElementById("order-form");
    if (formEl) {
      formEl.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(
        "input[name], textarea[name], select[name]",
      ).forEach((el) => {
        if (el.name) mergedFormData[el.name] = el.value;
      });
    }

    if (!formFieldsRef.current.length) {
      showToast("خطأ", "جاري تحميل نموذج الطلب، يرجى المحاولة بعد لحظات", "destructive");
      return;
    }

    const validationError = validateOrderPayload(activeFormFields, mergedFormData);
    if (validationError) {
      showToast("خطأ", validationError, "destructive");
      return;
    }

    const deliveryValidationError = validateDeliveryCity(activeFormFields, mergedFormData, deliveryPrices);
    if (deliveryValidationError) {
      showToast("خطأ", deliveryValidationError, "destructive");
      return;
    }

    const { customer_name, phone, city, governorate, address } = resolveOrderFields(activeFormFields, mergedFormData);
    const normalizedPhone = normalizeLibyanPhone(phone);

    // Validate per-piece variants when product has colors, sizes, or named codes
    const hasColors = !!(product?.colors && product.colors.length > 0);
    const hasSizes = !!(product?.sizes && product.sizes.length > 0);
    const hasCodeVariants = useCodeVariantPickers;
    if (showVariantPickersUI && (hasColors || hasSizes || hasCodeVariants)) {
      for (let i = 0; i < quantity; i++) {
        const v = itemVariants[i] || { color: "", size: "", productCode: "" };
        if (hasCodeVariants && !v.productCode) {
          showToast("خطأ", `يرجى اختيار المتغير للقطعة ${i + 1}`, "destructive");
          return;
        }
        if ((hasColors && !v.color) || (hasSizes && !v.size)) {
          toast({
            title: "خطأ",
            description: `يرجى اختيار ${[hasColors && "اللون", hasSizes && "المقاس"].filter(Boolean).join(" و ")} للقطعة ${i + 1}`,
            variant: "destructive",
          });
          return;
        }
        if (strictStockEnabled && isVariantSelectionOutOfStock(product, v, true)) {
          showToast("غير متوفر", OUT_OF_STOCK_MESSAGE, "destructive");
          return;
        }
      }
    }

    pendingCheckoutRef.current = {
      mergedFormData,
      customer_name,
      phone: normalizedPhone,
      city,
      governorate,
      address,
    };
    missedLoggedRef.current = false;

    // Unified Offer Builder — show matching offer before checkout/confirm
    const preOffer = findMatchingOffer(storeOffers, buildOfferContext(), [
      "before_checkout",
      "before_confirmation",
      "inside_checkout",
    ]);
    if (preOffer && !acceptedOfferId) {
      offerPhaseRef.current = "pre_checkout";
      setRuntimeOffer(preOffer);
      setOfferDialogOpen(true);
      markOfferSeen(preOffer.id);
      if (storeId) {
        void trackOfferEvent({
          offerId: preOffer.id,
          storeId,
          eventType: "view",
          landingSlug: slug,
          city,
          device: detectDevice(),
        });
      }
      return;
    }

    if (confirmationEnabled) {
      setConfirmOpen(true);
      return;
    }

    await submitOrderAfterValidation(mergedFormData, {
      customer_name,
      phone: normalizedPhone,
      city,
      governorate,
      address,
    });
  };

  const submitOrderAfterValidation = async (
    mergedFormData: Record<string, string>,
    resolved: {
      customer_name: string;
      phone: string;
      city: string;
      governorate: string;
      address: string;
    },
  ) => {
    if (submitOrderInFlightRef.current) return;
    submitOrderInFlightRef.current = true;
    const { customer_name, phone: normalizedPhone, city, governorate, address } = resolved;
    setIsSubmitting(true);

    try {
      // Auto-use single code when variants are not shown (single variant or no picker)
      const singleCode =
        !showVariantPickersUI && product?.product_codes && product.product_codes.length === 1
          ? product.product_codes[0]
          : null;
      // Pad variants to match quantity
      const variantsForSubmit = [...itemVariants];
      while (variantsForSubmit.length < quantity) {
        variantsForSubmit.push({ ...defaultItemVariant });
      }
      const activeVariants = variantsForSubmit.slice(0, quantity);

      const colorsArray = activeVariants.map((v) => v.color || "");
      const sizesArray = activeVariants.map((v) => v.size || "");
      const codesArray = activeVariants.map((v) => v.productCode || singleCode || "");
      const itemsPayload: Array<{
        color: string | null;
        size: string | null;
        product_code: string | null;
        quantity: number;
      }> = [];
      for (const v of activeVariants) {
        const color = v.color || null;
        const size = v.size || null;
        const product_code = (v.productCode || singleCode) || null;
        const last = itemsPayload[itemsPayload.length - 1];
        if (
          last &&
          last.color === color &&
          last.size === size &&
          last.product_code === product_code
        ) {
          last.quantity += 1;
        } else {
          itemsPayload.push({ color, size, product_code, quantity: 1 });
        }
      }

      const bumpOfferId = selectedBumpOfferIds[0] || null;
      const requestBody = {
          customer_name,
          phone: normalizedPhone,
          address,
          city,
          governorate,
          product_id: product?.id,
          quantity: quantity,
          selected_color: colorsArray.filter(Boolean).join(", ") || null,
          selected_size: sizesArray.filter(Boolean).join(", ") || null,
          selected_product_code: codesArray.filter(Boolean).join(", ") || null,
          items: itemsPayload,
          upsell_index: selectedUpsellIndex,
          landing_slug: slug,
          accepted_offer_id: acceptedOfferId || bumpOfferId,
      };
      const requestId = await checkoutAttemptRef.current.requestId(requestBody);
      const {data,error} = await withCheckoutTimeout(signal => supabase.functions.invoke('create-order',{
        body:{...requestBody,...getAttribution(),request_id:requestId},signal,
      }));

      if (error) {
        const raw = await getEdgeFunctionErrorMessage(error, data);
        throw new Error(mapCreateOrderError(raw));
      }
      if (data && typeof data === "object" && "error" in data && (data as { error?: string }).error) {
        throw new Error(mapCreateOrderError(String((data as { error: string }).error)));
      }

      if (!data?.ok || typeof data.order_id !== 'string' || !data.order_id) {
        throw new Error('تعذر التأكد من حفظ الطلب. أعد المحاولة بنفس البيانات؛ لن يتكرر طلبك.');
      }
      checkoutAttemptRef.current.acknowledge();
      lastCheckoutTokenRef.current = requestId;

      // Internal analytics records the successful order; marketing events below
      // use the authoritative amount and currency returned by checkout.
      trackAnalyticsEvent("purchase", slug || "", ownerId || null, storeId || null).then(({ error }) => {
        if (error) console.error("purchase tracking:", error);
      });

      const orderPrice =
        typeof data === "object" && data && "total" in data && (data as { total?: number }).total != null
          ? Number((data as { total: number }).total)
          : orderTotalDisplay;
      const shippingFeeFromServer =
        typeof data === "object" && data && "shipping_fee" in data
          ? Number((data as { shipping_fee?: number }).shipping_fee) || 0
          : deliveryFee;

      setConfirmOpen(false);
      pendingCheckoutRef.current = null;
      lastOrderCustomerRef.current = {
        customer_name,
        phone: normalizedPhone,
        city,
        governorate,
        address,
      };
      const orderIdFromServer =
        typeof data === "object" && data && "order_id" in data
          ? String((data as { order_id?: string }).order_id || "")
          : "";
      lastOrderIdRef.current = orderIdFromServer || null;

      const serverItems =
        typeof data === "object" && data && Array.isArray((data as any).items)
          ? (data as any).items
          : [];
      const productPriceOnly =
        typeof data === "object" && data && "price" in data && (data as any).price != null
          ? Number((data as any).price)
          : orderProductSubtotal;

      const checkoutCurrency = resolveLandingCurrency(
        (data as { currency_code?: string } | null)?.currency_code, storeSettings,
      );
      try { trackPurchaseEvent(checkoutCurrency.currency_code, orderPrice, orderIdFromServer); }
      catch { console.error('Marketing tracking failed after successful checkout'); }
      thankYouPayloadRef.current = {
        productName: product?.name,
        price: productPriceOnly,
        shippingFee: shippingFeeFromServer,
        currencySymbol: checkoutCurrency.currency_symbol,
        currencyCode: checkoutCurrency.currency_code,
        productId: product?.id,
        quantity,
        customerName: customer_name,
        phone: normalizedPhone,
        city,
        address,
        ownerId: product?.owner_id || ownerId || null,
        items:
          serverItems.length > 0
            ? serverItems.map((i: any) => ({
                product_id: i.product_id,
                product_name: i.product_name,
                quantity: i.quantity || 1,
                price: Number(i.price) || 0,
                original_price: i.original_price,
                image: i.image || product?.images?.[0] || null,
              }))
            : [
                {
                  product_id: product?.id,
                  product_name: product?.name || "",
                  quantity,
                  price: orderProductSubtotal,
                  image: product?.images?.[0] || null,
                },
              ],
      };

      const goThankYou = () => {
        navigate("/thank-you", {
          state: {
            orderData: thankYouPayloadRef.current || {
              productName: product?.name,
              price: orderPrice,
              shippingFee: shippingFeeFromServer,
              currencySymbol: checkoutCurrency.currency_symbol,
              currencyCode: checkoutCurrency.currency_code,
              productId: product?.id,
              quantity,
              customerName: customer_name,
              phone: normalizedPhone,
              city,
              address,
              ownerId: product?.owner_id || ownerId || null,
            },
          },
        });
      };

      const postOffer = findMatchingOffer(storeOffers, buildOfferContext(), [
        "after_order",
        "thank_you_page",
      ]);
      if (postOffer && postOffer.id !== acceptedOfferId) {
        offerPhaseRef.current = "post_order";
        postOrderThankYouRef.current = goThankYou;
        setRuntimeOffer(postOffer);
        setOfferDialogOpen(true);
        markOfferSeen(postOffer.id);
        if (storeId) {
          void trackOfferEvent({
            offerId: postOffer.id,
            storeId,
            eventType: "view",
            landingSlug: slug,
            city,
            device: detectDevice(),
          });
        }
        return;
      }

      goThankYou();
    } catch (error) {
      console.error("Error submitting order:", error);
      const msg =
        error instanceof Error && error.message.includes("يرجى")
          ? error.message
          : error instanceof Error
            ? mapCreateOrderError(error.message)
            : "حدث خطأ أثناء إرسال الطلب، يرجى المحاولة مرة أخرى";
      showToast("خطأ", msg, "destructive");
    } finally {
      submitOrderInFlightRef.current = false;
      setIsSubmitting(false);
    }
  };

  const handleConfirmCancel = () => {
    if (isSubmitting) return;
    const pending = pendingCheckoutRef.current;
    setConfirmOpen(false);
    pendingCheckoutRef.current = null;

    if (!pending || missedLoggedRef.current) return;
    missedLoggedRef.current = true;

    const p = productRef.current;
    if (!p?.id) {
      console.error("missed order skip: missing product", { productId: p?.id });
      return;
    }

    void logMissedOrder({
      product_id: p.id,
      owner_id: p.owner_id || ownerIdRef.current,
      store_id: storeIdRef.current || p.store_id || null,
      product_name: p.name,
      landing_slug: slugRef.current || null,
      customer_name: pending.customer_name,
      phone: pending.phone,
      address: pending.address,
      city: pending.city,
      governorate: pending.governorate,
      quantity,
      estimated_price: orderTotalDisplay,
      form_data: pending.mergedFormData,
    }).then((ok) => {
      if (!ok) console.error("missed order failed to save");
    });
  };

  const handleConfirmOrder = async () => {
    pendingCheckoutRef.current = null;
    const mergedFormData = { ...formData };
    const formEl = document.getElementById("order-form");
    if (formEl) {
      formEl.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(
        "input[name], textarea[name], select[name]",
      ).forEach((el) => {
        if (el.name) mergedFormData[el.name] = el.value;
      });
    }
    const { customer_name, phone, city, governorate, address } = resolveOrderFields(activeFormFields, mergedFormData);
    await submitOrderAfterValidation(mergedFormData, {
      customer_name,
      phone: normalizeLibyanPhone(phone),
      city,
      governorate,
      address,
    });
  };

  // Remove the edge-rendered SSR shell synchronously, BEFORE the browser paints
  // React's first real content. useLayoutEffect (not useEffect) guarantees the
  // placeholder and the hydrated content never coexist on screen — preventing
  // the brief "duplicated image/price" flash on slower mobile devices.
  useLayoutEffect(() => {
    if (!loading || currencyError) dismissLandingSsrShell();
  }, [loading, currencyError]);

  const getFieldIcon = (fieldType: string) => {
    switch (fieldType) {
      case "phone":
        return <Phone className="w-4 h-4" />;
      case "email":
        return <Mail className="w-4 h-4" />;
      default:
        return <User className="w-4 h-4" />;
    }
  };

  if (currencyError) {
    return <div className="min-h-screen flex flex-col items-center justify-center gap-4 p-6" dir="rtl">
      <p>تعذر تحميل بيانات الصفحة. يرجى المحاولة مرة أخرى.</p>
      <Button onClick={() => window.location.reload()}>إعادة المحاولة</Button>
    </div>;
  }

  if ((loading && !product) || (currencyLoading && product)) {
    if (ssrBootRef.current && hasLandingSsrShell()) {
      return null;
    }
    return (
      <div className="min-h-screen w-full bg-slate-50 font-cairo overflow-x-hidden" dir="rtl">
        <header className="bg-white border-b border-slate-100 py-4 px-6 text-center w-full">
          <Skeleton className="h-6 w-32 mx-auto" />
        </header>
        <section className="bg-gradient-to-l from-slate-900 via-emerald-950 to-slate-900 py-16 px-4 text-center w-full">
          <Skeleton className="h-10 w-80 mx-auto mb-3 bg-white/10" />
          <Skeleton className="h-5 w-48 mx-auto bg-white/10" />
        </section>
        <main className="w-full max-w-6xl mx-auto px-4 py-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <Skeleton className="aspect-square rounded-2xl" />
            <div className="space-y-4">
              <Skeleton className="h-40 rounded-xl" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-center p-4">
        <div className="bg-white p-8 rounded-3xl shadow-xl border max-w-md">
          <div className="bg-red-50 text-red-600 p-4 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
            <X className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold text-slate-800 mb-2">عرض غير متاح حالياً</h1>
          <p className="text-slate-500 mb-4">الصفحة المقصودة أو المنتج لم يعد متوفراً في الوقت الحالي.</p>
        </div>
      </div>
    );
  }


  // -------- Section slots (used by both legacy layout and Puck templates) --------
  const heroSlot = (
      <section data-wasla-section="hero" className={`relative overflow-hidden bg-gradient-to-l from-[#0f172a] via-[#111c30] to-[#0f172a] ${puckHasContent ? "py-8 sm:py-16" : "py-4 sm:py-6"} px-4 text-center text-white w-full border-b border-amber-500/15`}>
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none opacity-40" />
        <div className="max-w-3xl mx-auto relative z-10">
          <div data-wasla-part="offer-badge" className="inline-flex items-center gap-1.5 bg-amber-500/10 text-amber-400 border border-amber-500/30 px-3.5 py-1.5 rounded-full text-xs font-bold mb-4 tracking-wide shadow-sm animate-bounce">
            <Sparkles className="w-3.5 h-3.5" />
            <span>عرض ملكي متاح لفترة وجيزة</span>
          </div>
          <h1 data-wasla-part="hero-title" className={puckHasContent ? "text-xl sm:text-3xl md:text-5xl font-black mb-3 sm:mb-4 leading-tight bg-clip-text bg-gradient-to-b from-white via-slate-100 to-slate-300" : "text-lg sm:text-2xl md:text-[28px] font-semibold mb-3 leading-relaxed break-words bg-clip-text bg-gradient-to-b from-white via-slate-100 to-slate-300"}>
            {product.name}
          </h1>
          <div data-wasla-part="guarantee-badge" className="flex items-center justify-center gap-3 text-xs sm:text-base text-slate-300">
            <span className="flex items-center gap-1.5 bg-white/5 border border-white/10 px-3 py-1.5 rounded-xl">
              <Award className="w-4 h-4 text-amber-400" />
              ضمان الجودة الفائقة
            </span>
          </div>
        </div>
      </section>
  );
  const productImagesSlot = (
    <>
      <figure
        data-wasla-part="main-image"
        style={puckHasContent ? undefined : { aspectRatio: String(heroFrameRatio(heroSize)) }}
        className="aspect-[4/5] sm:aspect-square rounded-2xl sm:rounded-3xl overflow-hidden bg-white shadow-[0_15px_40px_-15px_rgba(0,0,0,0.12)] mb-4 relative border border-slate-100 group gpu"
      >
        <span data-wasla-part="bestseller-badge" className="absolute top-3 right-3 z-10 bg-[#0f172a]/80 backdrop-blur-md text-amber-400 text-[10px] sm:text-xs font-bold px-3 py-1.5 rounded-full border border-amber-500/20">
          ⭐ الأكثر مبيعاً في ليبيا
        </span>
        {product.images && product.images.length > 0 ? (
          <button
            type="button"
            onClick={() => setLightboxOpen(true)}
            className="relative w-full h-full flex items-center justify-center cursor-zoom-in"
            aria-label="تكبير تفاصيل المنتج"
          >
            <LandingImage
              data-wasla-part="product-image"
              src={product.images[selectedImage]}
              alt={product.name}
              width={800}
              height={800}
              priority
              onLoad={(event) => {
                const { naturalWidth, naturalHeight } = event.currentTarget;
                if (selectedImage === 0 && !heroSize && naturalWidth && naturalHeight) {
                  setHeroSize([naturalWidth, naturalHeight]);
                }
              }}
              className="w-full h-full object-contain p-4 transition-transform duration-500 group-hover:scale-105"
            />
            <span className="absolute bottom-3 left-3 bg-[#0f172a]/70 backdrop-blur-md text-white p-2.5 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 border border-white/10">
              <ZoomIn className="w-4 h-4" />
            </span>
          </button>
        ) : (
          <Skeleton className="w-full h-full" />
        )}
      </figure>

      {product.images && product.images.length > 1 && (
        <ul className="flex gap-2 sm:gap-3 justify-center list-none p-1 m-0">
          {product.images.map((image, index) => (
            <li key={index} className="min-w-0 flex-1 max-w-16 sm:max-w-20">
              <button
                type="button"
                onClick={() => setSelectedImage(index)}
                aria-label={`عرض الصورة ${index + 1}`}
                aria-pressed={selectedImage === index}
                className={`block w-full aspect-square rounded-xl overflow-hidden border-2 bg-white transition-all duration-300 transform active:scale-95 ${
                  selectedImage === index
                    ? "border-amber-500 ring-4 ring-amber-500/15 shadow-md scale-105"
                    : "border-slate-200/80 hover:border-slate-300 shadow-sm"
                }`}
              >
                <LandingImage
                  src={image}
                  alt=""
                  width={80}
                  height={80}
                  className="w-full h-full object-cover"
                />
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
  const orderFormSlot = (
    <>
            <div className={`bg-white/80 backdrop-blur-md rounded-2xl sm:rounded-3xl p-4 sm:p-8 shadow-[0_20px_50px_rgba(0,0,0,0.06)] border border-slate-100 relative overflow-hidden ${ORDER_FORM_MIN_HEIGHT}`}>
              {/* تزيين الاستمارة بشريط ذهبي جانبي ناعم */}
              <div className="absolute top-0 right-0 left-0 h-1.5 bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600" />

              <div className="text-center mb-6 sm:mb-8">
                {/* عرض الأسعار بشكل بارز مع الخصم الفعلي */}
                <div className="mb-3 flex flex-wrap items-center justify-center gap-3">
                  {product.original_price && Number(product.original_price) > Number(product.price) && (
                    <span className="text-slate-400 line-through text-lg sm:text-xl font-medium">
                      {product.original_price} {storeSettings.currency_symbol}
                    </span>
                  )}
                  <span className="text-3xl sm:text-5xl font-black text-slate-900 bg-clip-text bg-gradient-to-b from-slate-900 to-slate-850">
                    {product.price}{" "}
                    <span className="text-2xl sm:text-3xl font-bold text-amber-500">
                      {storeSettings.currency_symbol}
                    </span>
                  </span>
                </div>

                <div className="inline-flex items-center gap-2 bg-emerald-500/10 text-emerald-700 border border-emerald-500/20 px-4 py-2 rounded-full text-xs sm:text-sm font-bold">
                  <Check className="w-4 h-4 text-emerald-600" />
                  <span>الطلب مضمون ومتوفر بالمخزن الرئيسي</span>
                </div>

                {typeof product.stock === "number" && product.stock > 0 && product.stock <= 20 && (
                  <div className="mt-3 inline-flex items-center gap-1.5 bg-amber-500/10 text-amber-700 border border-amber-500/20 px-4 py-1.5 rounded-full text-xs font-bold animate-pulse">
                    🔥 تبقت {product.stock} قطع فقط في مستودع التوزيع!
                  </div>
                )}

                {(sizeChartData || (product.size_chart_url && product.sizes && product.sizes.length > 0)) && (
                  <button
                    type="button"
                    onClick={() => setShowSizeChart(true)}
                    className="mt-3 inline-flex items-center gap-1.5 text-slate-600 text-xs font-semibold hover:text-amber-600 transition-colors hover:underline"
                  >
                    <Ruler className="w-4 h-4" /> عرض تفاصيل ودليل المقاسات للطلب
                  </button>
                )}

                {/* شريط الأمان والضمانات الفاخرة للعملاء */}
                <div className="mt-6 grid grid-cols-3 gap-2 sm:gap-3 text-xs">
                  <div className="flex flex-col items-center gap-1.5 p-3 rounded-xl bg-slate-50 border border-slate-100/80 shadow-sm transition-all hover:shadow-md hover:bg-white">
                    <span className="text-xl">💵</span>
                    <span className="font-bold text-slate-800 leading-snug text-center">معاينة قبل الدفع</span>
                  </div>
                  <div className="flex flex-col items-center gap-1.5 p-3 rounded-xl bg-slate-50 border border-slate-100/80 shadow-sm transition-all hover:shadow-md hover:bg-white">
                    <span className="text-xl">🚚</span>
                    <span className="font-bold text-slate-800 leading-snug text-center">شحن آمن وفوري</span>
                  </div>
                  <div className="flex flex-col items-center gap-1.5 p-3 rounded-xl bg-slate-50 border border-slate-100/80 shadow-sm transition-all hover:shadow-md hover:bg-white">
                    <span className="text-xl">🔄</span>
                    <span className="font-bold text-slate-800 leading-snug text-center">استبدال مرن</span>
                  </div>
                </div>
              </div>

              {/* فورم الطلب */}
              <form id="order-form" ref={setOrderFormEl} onSubmit={handleSubmitOrder} className="space-y-5 scroll-mt-4">
                {/* 1) الكمية */}
                {product.show_quantity !== false && (
                  <div className="space-y-2">
                    <Label className="text-sm font-bold text-slate-800">تعديل كمية طلبك</Label>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        aria-label="إنقاص الكمية"
                        onClick={() => {
                          const newQty = Math.max(1, quantity - 1);
                          setQuantity(newQty);
                          syncItemVariantsForQuantity(newQty);
                          setSelectedUpsellIndex(matchUpsellIndexForQuantity(newQty));
                        }}
                        className="w-12 h-12 rounded-xl border border-slate-200 bg-white flex items-center justify-center text-xl font-bold hover:bg-slate-50 active:scale-95 transition-all shadow-sm"
                      >
                        -
                      </button>
                      <span className="text-2xl font-black min-w-[50px] text-center text-slate-900">{quantity}</span>
                      <button
                        type="button"
                        aria-label="زيادة الكمية"
                        onClick={() => {
                          const newQty = quantity + 1;
                          setQuantity(newQty);
                          syncItemVariantsForQuantity(newQty);
                          setSelectedUpsellIndex(matchUpsellIndexForQuantity(newQty));
                        }}
                        className="w-12 h-12 rounded-xl border border-slate-200 bg-white flex items-center justify-center text-xl font-bold hover:bg-slate-50 active:scale-95 transition-all shadow-sm"
                      >
                        +
                      </button>
                    </div>
                    {(quantity > 1 || selectedUpsellIndex !== null) &&
                      !hasDeliveryPricing && (
                        <p className="text-sm font-bold text-primary bg-primary/5 border border-primary/10 px-4 py-2 rounded-xl">
                          💰 الإجمالي المستحق للطلب: {orderTotalDisplay.toFixed(2)}{" "}
                          {storeSettings.currency_symbol}
                        </p>
                      )}
                  </div>
                )}

                {/* 2) عروض Upsell */}
                {hasUpsellOffers && (
                  <div className="space-y-3 p-4 rounded-2xl border-2 border-amber-500/20 bg-amber-500/[0.02] shadow-sm relative overflow-hidden">
                    <div className="absolute top-0 left-0 bg-amber-500 text-[#0f172a] text-[9px] font-black px-3 py-1 rounded-br-xl uppercase tracking-wider">
                      موصى به
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      <Gift className="w-4 h-4 text-amber-600 shrink-0" />
                      <Label className="text-sm font-black text-amber-700">
                        {product.upsell_title || "🎁 عروض خاصة"}
                      </Label>
                    </div>
                    <div className="space-y-2.5">
                      {product.upsell_offers!.map((offer, idx) => {
                        const selected = selectedUpsellIndex === idx;
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => {
                              if (selected) {
                                setSelectedUpsellIndex(null);
                                setQuantity(1);
                                syncItemVariantsForQuantity(1);
                              } else {
                                setSelectedUpsellIndex(idx);
                                setQuantity(Number(offer.quantity) || 1);
                                syncItemVariantsForQuantity(Number(offer.quantity) || 1);
                              }
                            }}
                            className={`w-full text-right p-3.5 rounded-xl border-2 transition-all duration-300 flex items-center justify-between gap-3 ${
                              selected
                                ? "border-amber-500 bg-amber-500 text-slate-950 shadow-md"
                                : "border-slate-200 bg-white hover:border-amber-500/50 hover:bg-amber-500/[0.01]"
                            }`}
                          >
                            <div
                              className={`w-6 h-6 rounded-full flex items-center justify-center border shrink-0 ${
                                selected
                                  ? "bg-[#0f172a] text-amber-400 border-[#0f172a]"
                                  : "border-slate-300 bg-white text-transparent"
                              }`}
                            >
                              {selected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="font-bold text-sm sm:text-base leading-snug">
                                {offer.label || `عرض ${offer.quantity} قطع`}
                              </div>
                              <div
                                className={`text-[11px] font-semibold ${selected ? "text-slate-900/80" : "text-slate-500"}`}
                              >
                                {pieceCountLabel(Number(offer.quantity) || 1)}
                              </div>
                            </div>
                            <div
                              className={`text-base sm:text-xl font-black shrink-0 ${selected ? "text-slate-950" : "text-amber-600"}`}
                            >
                              {offer.price} {storeSettings.currency_symbol}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 3) تخصيص المتغير لكل قطعة — أسفل العروض */}
                {showVariantPickersUI &&
                  itemVariants.map((item, index) => (
                    <div
                      key={index}
                      className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-3.5 shadow-sm"
                    >
                      <div className="text-sm font-bold text-slate-800">
                        {quantity > 1 ? `تخصيص القطعة ${index + 1}` : "اختر المتغير"}
                      </div>

                      {useCodeVariantPickers && (
                        <div className="space-y-1.5">
                          <Label className="text-xs font-bold text-slate-600">اسم المتغير:</Label>
                          <div className="flex flex-wrap gap-2">
                            {variantKeys.map((key) => {
                              const selected = item.productCode === key;
                              const outOfStock = isCodeKeyOutOfStock(product, key, strictStockEnabled);
                              return (
                                <button
                                  key={key}
                                  type="button"
                                  aria-disabled={outOfStock}
                                  title={outOfStock ? OUT_OF_STOCK_MESSAGE : undefined}
                                  onClick={() => {
                                    if (outOfStock) {
                                      notifyOutOfStock();
                                      return;
                                    }
                                    const parsed = parseVariantKey(key, product);
                                    const newVariants = [...itemVariants];
                                    newVariants[index] = parsed;
                                    setItemVariants(newVariants);
                                  }}
                                  className={variantButtonClass(selected, outOfStock)}
                                >
                                  {key}
                                  {outOfStock && (
                                    <span className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                      <X className="w-4 h-4 text-red-500 stroke-[3]" />
                                    </span>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {useColorSizePickers && product.colors && product.colors.length > 0 && (
                        <div className="space-y-1.5">
                          <Label className="text-xs font-bold text-slate-600">
                            {quantity > 1 ? "اللون المفضل للقطعة" : "اللون:"}
                          </Label>
                          <div className="flex flex-wrap gap-2">
                            {product.colors.map((color) => {
                              const outOfStock = isColorOptionOutOfStock(
                                product,
                                color,
                                item,
                                strictStockEnabled,
                              );
                              return (
                              <button
                                key={color}
                                type="button"
                                aria-pressed={item.color === color}
                                aria-disabled={outOfStock}
                                title={outOfStock ? OUT_OF_STOCK_MESSAGE : undefined}
                                onClick={() => {
                                  if (outOfStock) {
                                    notifyOutOfStock();
                                    return;
                                  }
                                  const newVariants = [...itemVariants];
                                  newVariants[index] = { ...newVariants[index], color };
                                  setItemVariants(newVariants);
                                }}
                                className={variantButtonClass(item.color === color, outOfStock) + (product.color_images?.[color] ? " w-[calc((100%-1rem)/3)] max-w-32 flex flex-col items-center gap-1.5 !p-1.5" : "")}
                              >
                                {product.color_images?.[color] && (
                                  <img src={wrapLandingCdnUrl(product.color_images[color])} alt="" width={80} height={80}
                                    className="w-full aspect-square rounded-lg object-cover" loading="lazy"
                                    onError={(event) => { event.currentTarget.style.display = "none"; }} />
                                )}
                                <span className="break-words max-w-full">{color}</span>
                                {outOfStock && (
                                  <span className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                    <X className="w-4 h-4 text-red-500 stroke-[3]" />
                                  </span>
                                )}
                              </button>
                            );
                            })}
                          </div>
                        </div>
                      )}

                      {useColorSizePickers && product.sizes && product.sizes.length > 0 && (
                        <div className="space-y-1.5">
                          <Label className="text-xs font-bold text-slate-600">
                            {quantity > 1 ? "المقاس المناسب للقطعة" : "المقاس:"}
                          </Label>
                          <div className="flex flex-wrap gap-2">
                            {product.sizes.map((size) => {
                              const outOfStock = isSizeOptionOutOfStock(
                                product,
                                size,
                                item,
                                strictStockEnabled,
                              );
                              return (
                              <button
                                key={size}
                                type="button"
                                aria-disabled={outOfStock}
                                title={outOfStock ? OUT_OF_STOCK_MESSAGE : undefined}
                                onClick={() => {
                                  if (outOfStock) {
                                    notifyOutOfStock();
                                    return;
                                  }
                                  const newVariants = [...itemVariants];
                                  newVariants[index] = { ...newVariants[index], size };
                                  setItemVariants(newVariants);
                                }}
                                className={variantButtonClass(item.size === size, outOfStock) + " min-w-12 min-h-11"}
                              >
                                {size}
                                {outOfStock && (
                                  <span className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                    <X className="w-4 h-4 text-red-500 stroke-[3]" />
                                  </span>
                                )}
                              </button>
                            );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}

                {/* حقول نموذج البيانات للزبون — فقط الحقول المفعّلة في إعدادات المتجر */}
                {formFieldsLoaded && activeFormFields.length > 0 && (
                  <LandingOrderFormFields
                    fields={activeFormFields}
                    values={formData}
                    onChange={handleInputChange}
                    deliveryPrices={deliveryPrices}
                    currencySymbol={storeSettings.currency_symbol}
                  />
                )}

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2.5 text-sm">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-muted-foreground">تكلفة المنتج</span>
                    <span className="font-semibold tabular-nums">
                      {orderProductSubtotal.toFixed(2)} {storeSettings.currency_symbol}
                    </span>
                  </div>
                  {hasDeliveryPricing && (
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-muted-foreground">تكلفة الشحن</span>
                      <span className="font-semibold tabular-nums">
                        {selectedDeliveryCity
                          ? `${deliveryFee.toFixed(2)} ${storeSettings.currency_symbol}`
                          : "—"}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-3 border-t border-slate-200 pt-2.5 text-base font-bold text-slate-900">
                    <span>الإجمالي</span>
                    <span className="tabular-nums">
                      {orderTotalDisplay.toFixed(2)} {storeSettings.currency_symbol}
                    </span>
                  </div>
                </div>

                {orderBumpOffers.length > 0 && (
                  <div className="space-y-2">
                    {orderBumpOffers.slice(0, 3).map((bump) => {
                      const checked = selectedBumpOfferIds.includes(bump.id);
                      return (
                        <label
                          key={bump.id}
                          className={`flex items-start gap-3 rounded-xl border p-3 cursor-pointer transition-colors ${
                            checked ? "border-amber-500 bg-amber-50" : "border-slate-200 bg-white"
                          }`}
                        >
                          <input
                            type="checkbox"
                            className="mt-1"
                            checked={checked}
                            onChange={(e) => {
                              setSelectedBumpOfferIds((prev) =>
                                e.target.checked
                                  ? [...prev.filter((id) => id !== bump.id), bump.id]
                                  : prev.filter((id) => id !== bump.id),
                              );
                              if (e.target.checked && storeId) {
                                void trackOfferEvent({
                                  offerId: bump.id,
                                  storeId,
                                  eventType: "click",
                                  landingSlug: slug,
                                  device: detectDevice(),
                                });
                              }
                            }}
                          />
                          <div className="min-w-0 text-right flex-1">
                            <div className="text-sm font-bold text-slate-900">
                              {bump.design.badge ? `${bump.design.badge} · ` : ""}
                              {bump.design.title || bump.name}
                            </div>
                            {bump.design.subtitle && (
                              <p className="text-xs text-slate-600 mt-0.5">{bump.design.subtitle}</p>
                            )}
                          </div>
                        </label>
                      );
                    })}
                  </div>
                )}

                {/* زر الإرسال الملكي */}
                <Button
                  type="submit"
                  className="w-full bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700 hover:from-amber-600 hover:to-amber-800 text-[#0f172a] text-base py-6 sm:py-7 rounded-xl font-black transition-all duration-300 transform active:scale-95 shadow-[0_10px_30px_rgba(245,158,11,0.25)] hover:shadow-[0_12px_35px_rgba(245,158,11,0.35)]"
                  disabled={isSubmitting}
                >
                  {isSubmitting
                    ? "جاري تسجيل طلبك الممتاز..."
                    : storeSettings.button_text || "اطلب الآن - الدفع عند المعاينة"}
                </Button>

                <p className="text-center text-slate-500 text-xs font-bold">
                  ⚡ سنقوم بالاتصال بك هاتفياً لتأكيد موعد الشحن السريع
                </p>
              </form>
            </div>
    </>
  );
  const productDescriptionSlot = (
    <>
        {ssrSeed?.deferredDescription && descriptionStatus !== 'ready' && (
          <div ref={descriptionPlaceholderRef} className="mt-12 min-h-40 rounded-3xl bg-white p-6 text-center" role="status">
            {descriptionStatus === 'error' ? <><p>تعذر تحميل تفاصيل المنتج.</p><Button type="button" variant="outline" onClick={()=>setDescriptionRetry(n=>n+1)}>إعادة المحاولة</Button></>
              : <p>جاري تحميل تفاصيل المنتج...</p>}
          </div>
        )}
        {/* وصف تفاصيل السلعة ومميزاتها */}
        {product.description && sanitizedDescription && (
          <section data-wasla-section="description" className="mt-12 sm:mt-20 overflow-hidden bg-white p-6 sm:p-10 rounded-3xl shadow-[0_15px_45px_rgba(0,0,0,0.03)] border border-slate-100/80">
            <div className="flex items-center gap-3 mb-6">
              <div className="bg-amber-500/10 p-2.5 rounded-xl">
                <Sparkles className="w-5 h-5 text-amber-600" />
              </div>
              <h2 className="text-xl sm:text-3xl font-black text-slate-900">أسرار وتفاصيل الفخامة</h2>
            </div>
            <div
              className="prose prose-sm sm:prose-lg max-w-none text-slate-700 leading-relaxed break-words [&_p]:mb-5 [&_strong]:text-slate-900 [&_strong]:font-black [&_ul]:list-disc [&_ul]:mr-5 [&_ul]:mb-5 [&_li]:mb-2 [&_img]:rounded-2xl [&_img]:shadow-lg [&_img]:my-6 [&_img]:object-contain [&_img]:max-w-full [&_img]:h-auto"
              dangerouslySetInnerHTML={{ __html: sanitizedDescription }}
            />
          </section>
        )}
    </>
  );
  const productReviewsSlot = (
    <>
        {/* آراء وتقييمات العملاء الموثوقة */}
        {product.reviews && product.reviews.length > 0 && (
          <section data-wasla-section="reviews" className="mt-12 sm:mt-20">
            <div className="flex items-center gap-3 mb-6 sm:mb-8">
              <div className="bg-amber-500/10 p-2.5 rounded-xl">
                <Star className="w-5 h-5 text-amber-500 fill-amber-500" />
              </div>
              <h2 className="text-xl sm:text-3xl font-black text-slate-900">آراء زبائننا المتميزين</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
              {product.reviews.map((rv, i) => (
                <div
                  key={i}
                  className="p-5 sm:p-6 rounded-2xl border border-slate-100 bg-white shadow-[0_10px_30px_rgba(0,0,0,0.02)] flex flex-col justify-between hover:shadow-[0_15px_35px_rgba(0,0,0,0.04)] transition-shadow duration-300"
                >
                  <div>
                    <div className="flex items-center justify-between mb-3 border-b border-slate-50 pb-3">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center font-bold text-xs text-slate-600">
                          {rv.name.charAt(0)}
                        </div>
                        <span className="font-bold text-sm text-slate-900">{rv.name}</span>
                      </div>
                      <span className="text-amber-500 text-[10px] bg-amber-500/10 px-2 py-1 rounded-full font-bold">
                        {"⭐".repeat(Math.max(1, Math.min(5, rv.rating || 5)))}
                      </span>
                    </div>
                    <p className="text-sm text-slate-600 leading-relaxed font-medium">“{rv.comment}”</p>
                  </div>
                  <div className="mt-4 flex items-center gap-1.5 text-[10px] font-bold text-emerald-600">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>مشتري مؤكد وموثق بالمنصة</span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
    </>
  );
  const productFaqSlot = (
    <>
        {/* الأسئلة المتكررة الشائعة حول الخدمة والمنتج */}
        {product.faqs && product.faqs.length > 0 && (
          <section data-wasla-section="faq" className="mt-12 sm:mt-20">
            <div className="flex items-center gap-3 mb-6">
              <div className="bg-amber-500/10 p-2.5 rounded-xl">
                <Award className="w-5 h-5 text-amber-600" />
              </div>
              <h2 className="text-xl sm:text-3xl font-black text-slate-900">الأسئلة الشائعة</h2>
            </div>
            <div className="space-y-3 sm:space-y-4">
              {product.faqs.map((faq, i) => (
                <div
                  key={i}
                  className="border border-slate-100 rounded-2xl overflow-hidden bg-white shadow-sm transition-all duration-300"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(openFaq === i ? null : i)}
                    className="w-full flex items-center justify-between gap-4 p-5 text-right hover:bg-slate-50/50 transition-colors"
                  >
                    <span className="font-bold text-sm sm:text-base flex-1 text-slate-900">{faq.question}</span>
                    <div
                      className={`p-1 rounded-lg bg-slate-50 transition-transform duration-300 ${openFaq === i ? "rotate-180 bg-amber-500/10 text-amber-600" : "text-slate-400"}`}
                    >
                      <ChevronDown className="w-5 h-5" />
                    </div>
                  </button>
                  {openFaq === i && (
                    <div className="px-5 pb-5 text-sm text-slate-600 leading-relaxed border-t border-slate-50 pt-4">
                      <p className="whitespace-pre-wrap font-medium">{faq.answer}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}
    </>
  );
  return (
    <StoreThemeScope tokens={storeSettings.theme_tokens} customCss={storeSettings.theme_custom_css}>
    <div
      className={`${!puckHasContent ? "wasla-standard-approved " : ""}min-h-screen w-full bg-[#fdfdfd] text-slate-900 font-cairo overflow-x-hidden pb-[calc(7rem+env(safe-area-inset-bottom))]`}
      data-wasla-page={!puckHasContent ? "standard" : undefined}
      data-wasla-design-version={!puckHasContent ? APPROVED_LANDING_DESIGN_VERSION : undefined}
      dir="rtl"
      style={{ background: "hsl(var(--store-bg))", color: "hsl(var(--store-fg))" }}
    >
      {/* خلفية تزيينية راقية من الإضاءات الخفيفة والناعمة */}
      <div className="absolute top-0 right-0 left-0 h-[600px] bg-gradient-to-b from-amber-500/5 via-primary/5 to-transparent -z-10 pointer-events-none" />

      {/* ترويسة المتجر الفخمة والثابتة بالقمة */}
      <StoreHeader
        ownerId={puckHasContent ? product?.owner_id : product?.owner_id || ownerId || undefined}
        storeId={!puckHasContent ? storeId || undefined : undefined}
        variant={!puckHasContent ? "landing" : "default"}
        seeded={seedTrusted}
        initialSettings={ssrSeed?.header ?? undefined}
      />

      {/* تنبيه منبثق بديل للتوست مصمم على الطراز الفاخر */}
      {toastMessage && (
        <div
          className={`fixed top-20 left-4 right-4 z-50 p-4 rounded-2xl shadow-2xl transition-all duration-300 border backdrop-blur-md flex items-center gap-3 animate-pulse ${
            toastMessage.type === "destructive"
              ? "bg-rose-950/95 text-rose-200 border-rose-800"
              : "bg-emerald-950/95 text-emerald-200 border-emerald-800"
          }`}
        >
          <div className="p-1 rounded-full bg-white/10 shrink-0">
            {toastMessage.type === "destructive" ? <X className="w-4 h-4" /> : <Check className="w-4 h-4" />}
          </div>
          <div className="font-semibold text-sm flex-1 leading-snug">{toastMessage.msg}</div>
          <button onClick={() => setToastMessage(null)} className="text-white/60 hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>
      )}

      {puckHasContent ? (
        <Suspense
          fallback={
            <div className="flex justify-center py-16">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          }
        >
          <PuckRender
            data={puckData}
            ctx={puckCtx}
          slots={{
            hero: heroSlot,
            productImages: productImagesSlot,
            orderForm: orderFormSlot,
            productDescription: productDescriptionSlot,
            productReviews: productReviewsSlot,
            productFaq: productFaqSlot,
          }}
        />
        </Suspense>
      ) : (
        <StandardLandingLayout
          hero={heroSlot}
          images={productImagesSlot}
          order={orderFormSlot}
          description={productDescriptionSlot}
          reviews={productReviewsSlot}
          faq={productFaqSlot}
          sectionOrder={APPROVED_LANDING_SECTION_ORDER}
        />
      )}

      {/* نافذة تكبير وتدقيق الصور (Lightbox) */}
      {lightboxOpen && product.images && product.images.length > 0 && (
        <div
          className="fixed inset-0 z-[100] bg-[#0f172a]/95 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
            className="absolute top-4 left-4 bg-white/10 hover:bg-white/20 text-white p-3 rounded-full transition-colors border border-white/10"
            onClick={() => setLightboxOpen(false)}
          >
            <X className="w-6 h-6" />
          </button>
          <LandingImage
            src={product.images[selectedImage]}
            alt={product.name}
            width={1200}
            height={1200}
            className="max-w-full max-h-full object-contain rounded-2xl shadow-2xl p-2"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}

      {/* دليل المقاسات ومودال العرض */}
      {showSizeChart && (sizeChartData || product.size_chart_url) && (
        <div
          className="fixed inset-0 z-[100] bg-[#0f172a]/90 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setShowSizeChart(false)}
        >
          <button
            type="button"
            className="absolute top-4 left-4 bg-white/10 hover:bg-white/20 text-white p-3 rounded-full transition-colors border border-white/10"
            onClick={() => setShowSizeChart(false)}
          >
            <X className="w-6 h-6" />
          </button>

          {sizeChartData ? (
            <div
              className="max-w-2xl w-full max-h-[85vh] overflow-auto bg-white rounded-2xl shadow-2xl"
              onClick={(e) => e.stopPropagation()}
              dir="rtl"
            >
              <div className="px-5 py-4 border-b bg-gradient-to-l from-amber-50 to-white">
                <h3 className="text-lg font-black text-slate-900">{sizeChartData.title || "جدول المقاسات"}</h3>
                {sizeChartData.description && (
                  <p className="text-xs text-slate-500 mt-1">{sizeChartData.description}</p>
                )}
              </div>
              <div className="p-4 overflow-x-auto">
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr className="bg-slate-50">
                      {sizeChartData.columns.map((col, i) => (
                        <th key={i} className="px-3 py-2 text-right font-bold text-slate-700 border border-slate-200">
                          {col || `عمود ${i + 1}`}
                        </th>
                      ))}
                      {sizeChartData.rows.some((r) => r.note) && (
                        <th className="px-3 py-2 text-right font-bold text-slate-700 border border-slate-200">ملاحظة</th>
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {sizeChartData.rows.map((row, ri) => (
                      <tr key={ri} className="even:bg-slate-50/50">
                        {sizeChartData.columns.map((_, ci) => (
                          <td key={ci} className="px-3 py-2 text-right text-slate-800 border border-slate-200">
                            {row.values[ci] ?? ""}
                          </td>
                        ))}
                        {sizeChartData.rows.some((r) => r.note) && (
                          <td className="px-3 py-2 text-right text-slate-600 text-xs border border-slate-200">
                            {row.note ?? ""}
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <img
              src={product.size_chart_url!}
              alt="جدول المقاسات ودليل العميل"
              className="max-w-full max-h-full object-contain bg-white rounded-2xl p-4 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            />
          )}
        </div>
      )}

      {/* الزر السفلي العائم لسرعة التنقل والحجز (Sticky CTA) مع لمسات وتأثير زجاج بلوري فخم */}
      <div
        data-wasla-section="sticky"
        data-hidden={orderFormInView || undefined}
        className="transition-[transform,visibility] duration-300 data-[hidden]:translate-y-full data-[hidden]:invisible fixed bottom-0 inset-x-0 z-40 bg-white/80 backdrop-blur-lg border-t border-slate-100/80 px-4 pt-3 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-[0_-10px_30px_rgba(0,0,0,0.05)]"
      >
        <div className="flex items-center gap-4 max-w-md mx-auto">
          <div className="flex flex-col shrink-0">
            <span className="text-xs text-slate-500">إجمالي الطلب</span>
            <span className="text-xl sm:text-2xl font-black text-slate-900 leading-tight">
              {orderTotalDisplay.toFixed(2)} {storeSettings.currency_symbol}
            </span>
          </div>
          <Button
            type="button"
            onClick={() => {
              const el = document.getElementById("order-form");
              if (el) {
                el.scrollIntoView({ behavior: "smooth", block: "start" });
                const firstInput = el.querySelector<HTMLInputElement>("input, textarea");
                setTimeout(() => firstInput?.focus({ preventScroll: true }), 500);
              }
            }}
            className="flex-1 min-w-0 bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700 text-[#0f172a] font-black text-sm sm:text-base py-5 rounded-xl transition-all duration-300 shadow-[0_8px_25px_rgba(245,158,11,0.2)]"
          >
            اضغط هنا لطلب المنتج الآن
          </Button>
        </div>
      </div>
    </div>
    <OrderConfirmDialog
      open={confirmOpen}
      message={confirmationMessage}
      submitting={isSubmitting}
      onConfirm={handleConfirmOrder}
      onCancel={handleConfirmCancel}
    />
    <OfferRuntimeDialog
      open={offerDialogOpen}
      offer={runtimeOffer}
      currencySymbol={storeSettings.currency_symbol}
      busy={isSubmitting}
      onAccept={handleOfferAccept}
      onDecline={handleOfferDecline}
    />
    </StoreThemeScope>
  );
};

export default LandingPage;
