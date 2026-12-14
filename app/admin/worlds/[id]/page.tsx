import { notFound } from "next/navigation";
import WorldEditor from "@/components/admin/WorldEditor";
import { createClient } from "@/lib/supabase/server";

type Props = { params: Promise<{ id: string }> };

export default async function EditWorldPage({ params }: Props) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: w } = await supabase.from("worlds").select("id, slug, name, summary, description, cover_image_path, status").eq("id", id).maybeSingle();
  if (!w) notFound();
  const [sections, chars] = await Promise.all([
    supabase.from("world_sections").select("title, body, is_private").eq("world_id", id).order("sort_order"),
    supabase.from("characters").select("id, name, oc_number").eq("world_id", id).order("oc_number"),
  ]);
  return <WorldEditor world={w} sections={sections.data ?? []} characters={chars.data ?? []} />;
}
