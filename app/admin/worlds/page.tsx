import WorldsAdmin from "@/components/admin/WorldsAdmin";
import { createClient } from "@/lib/supabase/server";

export default async function AdminWorldsPage() {
  const supabase = await createClient();
  const [worlds, chars, secs] = await Promise.all([
    supabase.from("worlds").select("id, slug, name, summary, status, sort_order, updated_at").order("sort_order").order("name"),
    supabase.from("characters").select("world_id").not("world_id", "is", null).limit(5000),
    supabase.from("world_sections").select("world_id").limit(5000),
  ]);
  const tally = (rows: { world_id: string }[] | null) => {
    const m: Record<string, number> = {};
    for (const r of rows ?? []) m[r.world_id] = (m[r.world_id] ?? 0) + 1;
    return m;
  };
  return <WorldsAdmin initial={worlds.data ?? []} characterCount={tally(chars.data)} sectionCount={tally(secs.data)} />;
}
