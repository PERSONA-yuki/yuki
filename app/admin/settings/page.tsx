import SettingsEditor from "@/components/admin/SettingsEditor";
import { createClient } from "@/lib/supabase/server";

export default async function SettingsPage() {
  const supabase = await createClient();
  const { data } = await supabase.from("site_settings").select("*").eq("id", 1).maybeSingle();
  return <SettingsEditor initial={data ?? {}} />;
}
