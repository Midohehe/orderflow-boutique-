import { useMemo, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, Loader2, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  createReviewedImageOrder,
  imageOrderTotal,
  imageOrderValidation,
  type ImageOrderDraft,
  type ImageOrderReviewEntry,
} from "@/lib/imageOrderImport";

type Props = {
  open: boolean;
  storeId: string | null;
  entries: ImageOrderReviewEntry[];
  onEntriesChange: (entries: ImageOrderReviewEntry[]) => void;
  onClose: () => void;
  onCreated: () => void;
};

export function ImageOrderReviewDialog({ open, storeId, entries, onEntriesChange, onClose, onCreated }: Props) {
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const running = useRef(false);
  const invalidCount = useMemo(() => entries.filter((entry) => !entry.createdOrderId && imageOrderValidation(entry.draft, entry.catalog).length > 0).length, [entries]);
  const ready = entries.filter((entry) => !entry.createdOrderId && imageOrderValidation(entry.draft, entry.catalog).length === 0);

  const updateDraft = (entryId: string, change: (draft: ImageOrderDraft) => ImageOrderDraft) => {
    onEntriesChange(entries.map((entry) => entry.id === entryId ? { ...entry, error: undefined, warnings: [], draft: change(entry.draft) } : entry));
  };

  const save = async () => {
    if (!storeId || !ready.length || running.current) return;
    running.current = true;
    setBusy(true);
    setProgress({ done: 0, total: ready.length });
    let next = [...entries];
    let created = false;
    for (let index = 0; index < ready.length; index++) {
      const entry = ready[index];
      try {
        const result = await createReviewedImageOrder(storeId, entry.draft);
        next = next.map((item) => item.id === entry.id ? { ...item, createdOrderId: result.order.id, error: undefined } : item);
        created = true;
      } catch (failure) {
        next = next.map((item) => item.id === entry.id ? { ...item, error: failure instanceof Error ? failure.message : "تعذر إنشاء الطلب" } : item);
      }
      onEntriesChange(next);
      setProgress({ done: index + 1, total: ready.length });
    }
    running.current = false;
    setBusy(false);
    if (created) onCreated();
  };

  return <Dialog open={open} onOpenChange={(value) => { if (!value && !busy) onClose(); }}>
    <DialogContent dir="rtl" className="max-w-5xl max-h-[92dvh] overflow-y-auto">
      <DialogTitle>مراجعة الطلبات المستخرجة من الصور</DialogTitle>
      <DialogDescription>الذكاء الاصطناعي جهّز مسودة فقط. راجع البيانات المعلّمة قبل إنشاء الطلبات.</DialogDescription>

      {entries.map((entry, entryIndex) => {
        const validation = imageOrderValidation(entry.draft, entry.catalog);
        return <section key={entry.id} className="rounded-xl border p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-semibold">الصورة {entryIndex + 1}: {entry.fileName}</h3>
              <p className="text-xs text-muted-foreground">طريقة القراءة: {entry.parseMethod === "ai" ? "ذكاء اصطناعي للصور" : "OCR احتياطي"}</p>
            </div>
            {!entry.createdOrderId && <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={() => onEntriesChange(entries.filter((item) => item.id !== entry.id))}><Trash2 className="w-4 h-4 ml-1" />إزالة</Button>}
          </div>

          {entry.createdOrderId ? <p role="status" className="flex items-center gap-2 text-emerald-600"><CheckCircle2 className="w-5 h-5" />تم إنشاء الطلب بنجاح</p> : <>
            <div className="grid lg:grid-cols-[180px_1fr] gap-4">
              <img src={entry.previewUrl} alt={`معاينة ${entry.fileName}`} className="w-full max-h-52 object-contain rounded-lg border bg-muted/20" />
              <fieldset disabled={busy} className="grid sm:grid-cols-2 gap-3">
                {([
                  ["customer_name", "اسم العميل", "text"],
                  ["phone", "رقم الهاتف", "tel"],
                  ["city", "المدينة / المنطقة", "text"],
                  ["address", "العنوان التفصيلي (اختياري)", "text"],
                ] as const).map(([field, label, type]) => <div key={field} className="space-y-1">
                  <Label htmlFor={`image-order-${entry.id}-${field}`}>{label}</Label>
                  <Input id={`image-order-${entry.id}-${field}`} type={type} dir={field === "phone" ? "ltr" : "rtl"} value={entry.draft[field]} onChange={(event) => updateDraft(entry.id, (draft) => ({ ...draft, [field]: event.target.value }))} />
                </div>)}
                <div className="space-y-1">
                  <Label htmlFor={`image-order-${entry.id}-shipping`}>مصاريف التوصيل</Label>
                  <Input id={`image-order-${entry.id}-shipping`} type="number" min="0" step="0.01" dir="ltr" value={entry.draft.shipping_fee} onChange={(event) => updateDraft(entry.id, (draft) => ({ ...draft, shipping_fee: Number(event.target.value) }))} />
                </div>
              </fieldset>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2"><h4 className="font-semibold">المنتجات</h4><Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => updateDraft(entry.id, (draft) => ({ ...draft, items: [...draft.items, { product_id: null, product_name: "", selected_color: null, selected_size: null, quantity: 1, unit_price: 0, matched: false }] }))}><Plus className="w-4 h-4 ml-1" />إضافة منتج</Button></div>
              {entry.draft.items.map((item, itemIndex) => {
                const product = entry.catalog.find((candidate) => candidate.id === item.product_id);
                return <div key={`${entry.id}-${itemIndex}`} className="grid sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_100px_120px_auto] gap-2 items-end rounded-lg border p-3">
                  <div className="space-y-1"><Label>المنتج</Label><Select disabled={busy} value={item.product_id || undefined} onValueChange={(productId) => updateDraft(entry.id, (draft) => ({ ...draft, items: draft.items.map((row, index) => {
                    if (index !== itemIndex) return row;
                    const selected = entry.catalog.find((candidate) => candidate.id === productId)!;
                    return { ...row, product_id: selected.id, product_name: selected.name, unit_price: selected.price, selected_color: null, selected_size: null, matched: true };
                  }) }))}><SelectTrigger><SelectValue placeholder="اختر المنتج" /></SelectTrigger><SelectContent>{entry.catalog.map((candidate) => <SelectItem key={candidate.id} value={candidate.id}>{candidate.name}</SelectItem>)}</SelectContent></Select></div>
                  <div className="space-y-1"><Label>اللون</Label><Select disabled={busy || !product?.colors.length} value={item.selected_color || "__none"} onValueChange={(value) => updateDraft(entry.id, (draft) => ({ ...draft, items: draft.items.map((row, index) => index === itemIndex ? { ...row, selected_color: value === "__none" ? null : value } : row) }))}><SelectTrigger><SelectValue placeholder="بدون" /></SelectTrigger><SelectContent><SelectItem value="__none">بدون</SelectItem>{product?.colors.map((color) => <SelectItem key={color} value={color}>{color}</SelectItem>)}</SelectContent></Select></div>
                  <div className="space-y-1"><Label>المقاس</Label><Select disabled={busy || !product?.sizes.length} value={item.selected_size || "__none"} onValueChange={(value) => updateDraft(entry.id, (draft) => ({ ...draft, items: draft.items.map((row, index) => index === itemIndex ? { ...row, selected_size: value === "__none" ? null : value } : row) }))}><SelectTrigger><SelectValue placeholder="بدون" /></SelectTrigger><SelectContent><SelectItem value="__none">بدون</SelectItem>{product?.sizes.map((size) => <SelectItem key={size} value={size}>{size}</SelectItem>)}</SelectContent></Select></div>
                  <div className="space-y-1"><Label>الكمية</Label><Input type="number" min="1" max="999" value={item.quantity} onChange={(event) => updateDraft(entry.id, (draft) => ({ ...draft, items: draft.items.map((row, index) => index === itemIndex ? { ...row, quantity: Number(event.target.value) } : row) }))} /></div>
                  <div className="space-y-1"><Label>سعر القطعة</Label><Input type="number" min="0.01" step="0.01" value={item.unit_price} onChange={(event) => updateDraft(entry.id, (draft) => ({ ...draft, items: draft.items.map((row, index) => index === itemIndex ? { ...row, unit_price: Number(event.target.value) } : row) }))} /></div>
                  <Button type="button" variant="ghost" size="icon" aria-label="حذف المنتج" disabled={busy || entry.draft.items.length === 1} onClick={() => updateDraft(entry.id, (draft) => ({ ...draft, items: draft.items.filter((_, index) => index !== itemIndex) }))}><Trash2 className="w-4 h-4 text-destructive" /></Button>
                </div>;
              })}
            </div>

            <div className="flex flex-wrap justify-between gap-2 rounded-lg bg-muted/40 p-3 text-sm"><span>إجمالي المنتجات والتوصيل</span><strong>{imageOrderTotal(entry.draft).toFixed(2)}</strong></div>
            {(entry.warnings.length > 0 || validation.length > 0) && <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-700 dark:text-amber-300"><p className="font-semibold flex items-center gap-2"><AlertTriangle className="w-4 h-4" />راجع قبل الحفظ</p><ul className="list-disc pr-5 mt-1">{[...new Set([...entry.warnings, ...validation])].map((warning) => <li key={warning}>{warning}</li>)}</ul></div>}
            {entry.error && <p role="alert" className="text-sm text-destructive">{entry.error}</p>}
          </>}
        </section>;
      })}

      {!entries.length && <p className="text-sm text-muted-foreground">لا توجد مسودات للمراجعة.</p>}
      <div className="sticky bottom-0 flex flex-wrap items-center justify-between gap-3 border-t bg-background pt-4">
        <p role="status" className="text-sm">جاهز للحفظ: {ready.length} · يحتاج مراجعة: {invalidCount}{progress.total > 0 ? ` · تمت معالجة ${progress.done} من ${progress.total}` : ""}</p>
        <div className="flex gap-2"><Button type="button" variant="outline" disabled={busy} onClick={onClose}>إغلاق</Button><Button type="button" disabled={busy || !ready.length || !storeId} onClick={() => void save()}>{busy ? <Loader2 className="w-4 h-4 ml-2 animate-spin" /> : <CheckCircle2 className="w-4 h-4 ml-2" />}{busy ? "جاري إنشاء الطلبات..." : `إنشاء ${ready.length} طلب`}</Button></div>
      </div>
    </DialogContent>
  </Dialog>;
}
