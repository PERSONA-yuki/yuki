import AdminCharacters from "@/components/AdminCharacters";
import { getCharacters } from "@/lib/data";

export default async function AdminPage() {
  const characters = await getCharacters();
  return <AdminCharacters initial={characters} />;
}
