import IdeaDrawer from "@/components/admin/IdeaDrawer";
import { createClient } from "@/lib/supabase/server";

export default async function IdeasPage() {
  const supabase = await createClient();
  const { data } = await supabase.from("idea_drafts").select("id,payload,memo,converted_character_id,created_at").order("created_at", { ascending: false });
  return <IdeaDrawer initial={data ?? []} />;
}
