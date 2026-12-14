import ArchiveAdmin from "@/components/admin/ArchiveAdmin";
import { createClient } from "@/lib/supabase/server";

export default async function AdminArchivePage() {
  const supabase = await createClient();
  const [entries, chars] = await Promise.all([
    supabase.from("archive_entries").select("id, title, body, recorded_on, character_id, status").order("recorded_on", { ascending: false, nullsFirst: false }),
    supabase.from("characters").select("id, name, oc_number").order("oc_number").limit(5000),
  ]);
  return <ArchiveAdmin initial={entries.data ?? []} characters={chars.data ?? []} />;
}
