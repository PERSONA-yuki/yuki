import { notFound } from "next/navigation";
import CharacterEditor, { type EditorData } from "@/components/admin/CharacterEditor";
import { createClient } from "@/lib/supabase/server";

type Props = { params: Promise<{ id: string }> };

export default async function EditCharacterPage({ params }: Props) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: c } = await supabase.from("characters").select("*").eq("id", id).maybeSingle();
  if (!c) notFound();
  const [fields, variants, relations, gallery, worlds, others] = await Promise.all([
    supabase.from("character_fields").select("section,label,value,is_private").eq("character_id", id).order("sort_order"),
    supabase.from("character_variants").select("name,summary,is_private").eq("character_id", id).order("sort_order"),
    supabase.from("character_relations").select("to_character_id,to_name,label,description,is_private").eq("from_character_id", id).order("sort_order"),
    supabase.from("gallery_items").select("id,image_path,caption,kind,credit,drawn_on").eq("character_id", id).order("sort_order"),
    supabase.from("worlds").select("id,name").order("sort_order"),
    supabase.from("characters").select("id,name,oc_number").neq("id", id).order("oc_number").limit(5000),
  ]);
  const data: EditorData = {
    character: c,
    fields: fields.data ?? [],
    variants: variants.data ?? [],
    relations: relations.data ?? [],
    gallery: gallery.data ?? [],
    worlds: worlds.data ?? [],
    others: others.data ?? [],
  };
  return <CharacterEditor data={data} />;
}
