import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useUserContext } from "@/hooks/useUserContext";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, Store, ExternalLink, Eye } from "lucide-react";
import { toast } from "@/hooks/use-toast";

interface StoreRow {
  user_id: string;
  username: string;
  full_name: string | null;
  is_active: boolean;
  productCount: number;
  orderCount: number;
  deletedOrderCount: number;
}

const AdminStores = () => {
  const { isAdmin, loading: ctxLoading } = useUserContext();
  const navigate = useNavigate();
  const [rows, setRows] = useState<StoreRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (ctxLoading) return;
    if (!isAdmin) { setLoading(false); return; }
    (async () => {
      try {
        // Counted in the database: fetching rows to count them stops at the API row limit.
        const [{ data: profiles, error }, { data: counts, error: countError }] = await Promise.all([
          supabase
            .from("profiles")
            .select("user_id, username, full_name, is_active")
            .order("created_at", { ascending: false }),
          supabase.rpc("admin_owner_counts"),
        ]);
        if (error) throw error;
        if (countError) throw countError;
        const byOwner = new Map((counts || []).map((c) => [c.owner_id, c]));

        setRows((profiles || []).map((p) => ({
          user_id: p.user_id,
          username: p.username,
          full_name: p.full_name,
          is_active: p.is_active,
          productCount: byOwner.get(p.user_id)?.product_count ?? 0,
          orderCount: byOwner.get(p.user_id)?.order_count ?? 0,
          deletedOrderCount: byOwner.get(p.user_id)?.deleted_order_count ?? 0,
        })));
      } catch (e) {
        console.error(e);
        toast({ title: "خطأ", description: "تعذر تحميل قائمة المتاجر", variant: "destructive" });
      } finally {
        setLoading(false);
      }
    })();
  }, [isAdmin, ctxLoading]);

  if (ctxLoading || loading) {
    return <div className="flex items-center justify-center h-64"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  }
  if (!isAdmin) {
    return <div className="p-6 text-center text-muted-foreground">هذا القسم مخصص للأدمن فقط.</div>;
  }

  return (
    <div className="space-y-6 animate-fade-in" dir="rtl">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-foreground">المتاجر</h1>
        <p className="text-sm text-muted-foreground">قائمة بجميع المتاجر — اختر متجراً لعرض بياناته</p>
      </div>

      {rows.length === 0 ? (
        <Card><CardContent className="flex flex-col items-center justify-center py-12">
          <Store className="w-16 h-16 text-muted-foreground mb-4" />
          <p className="text-muted-foreground">لا توجد متاجر</p>
        </CardContent></Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {rows.map((s) => (
            <Card key={s.user_id} className="card-shadow">
              <CardContent className="p-4 space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-semibold text-foreground">{s.full_name || s.username}</h3>
                    <p className="text-xs text-muted-foreground" dir="ltr">@{s.username}</p>
                  </div>
                  <span className={`text-xs px-2 py-1 rounded ${s.is_active ? "bg-green-500/15 text-green-600" : "bg-muted text-muted-foreground"}`}>
                    {s.is_active ? "نشط" : "موقوف"}
                  </span>
                </div>
                <div className="flex gap-4 text-sm text-muted-foreground">
                  <span>المنتجات: <strong className="text-foreground">{s.productCount}</strong></span>
                  <span>الطلبيات: <strong className="text-foreground">{s.orderCount.toLocaleString("en-US")}</strong></span>
                  {s.deletedOrderCount > 0 && <span>المحذوفة: {s.deletedOrderCount.toLocaleString("en-US")}</span>}
                </div>
                <div className="flex gap-2">
                  <Button size="sm" className="flex-1 gap-2" onClick={() => navigate(`/dashboard/stores/${s.user_id}`)}>
                    <Eye className="w-4 h-4" /> عرض البيانات
                  </Button>
                  <Button size="sm" variant="outline" className="gap-2" onClick={() => window.open(`/store/${s.username}`, "_blank")}>
                    <ExternalLink className="w-4 h-4" /> المتجر
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default AdminStores;
