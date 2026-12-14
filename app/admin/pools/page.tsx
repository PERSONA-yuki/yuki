import PoolEditor from "@/components/admin/PoolEditor";
import { createClient } from "@/lib/supabase/server";

export default async function PoolsPage() {
  const supabase = await createClient();
  const [gen, fortune] = await Promise.all([
    supabase.from("generator_pools").select("id,pool,value,extra,is_active").order("pool"),
    supabase.from("fortune_lines").select("id,kind,value,extra,is_active").order("kind"),
  ]);
  return (
    <PoolEditor
      generator={(gen.data ?? []).map((r) => ({ id: r.id, group: r.pool, value: r.value, extra: r.extra, active: r.is_active }))}
      fortune={(fortune.data ?? []).map((r) => ({ id: r.id, group: r.kind, value: r.value, extra: r.extra, active: r.is_active }))}
    />
  );
}
