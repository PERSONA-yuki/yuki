import Link from "next/link";
import { redirect } from "next/navigation";
import AdminCharacters from "@/components/AdminCharacters";
import { getCharacters } from "@/lib/data";
import { hasSupabase } from "@/lib/supabase/env";
import { getAdmin } from "@/lib/supabase/server";

export const metadata = { title: "관리" };
export const dynamic = "force-dynamic";

export default async function AdminPage() {
  if (!hasSupabase) {
    return <div className="wrap frag"><p className="mute">Supabase 연결 후 사용할 수 있어요. docs/renewal/04-setup.md 참고.</p></div>;
  }
  const { user, isAdmin } = await getAdmin();
  if (!user) redirect("/login");
  if (!isAdmin) {
    return <div className="wrap frag"><p>관리자로 등록되지 않은 계정이에요.</p><Link className="btn" href="/">대문으로</Link></div>;
  }
  const characters = await getCharacters();
  return (
    <div className="wrap frag">
      <div className="frag-head"><small>OWNER</small><h2>관리</h2><span className="mute">{user.email}</span></div>
      <AdminCharacters initial={characters} />
    </div>
  );
}
