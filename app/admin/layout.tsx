import Link from "next/link";
import { redirect } from "next/navigation";
import AdminNav from "@/components/admin/AdminNav";
import styles from "@/components/admin/admin.module.css";
import { hasSupabase } from "@/lib/supabase/env";
import { getAdmin } from "@/lib/supabase/server";

export const metadata = { title: "관리" };
export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  if (!hasSupabase) {
    return <div className={styles.page}><p className="mute">Supabase 연결 후 사용할 수 있어요.</p></div>;
  }
  const { user, isAdmin } = await getAdmin();
  if (!user) redirect("/login");
  if (!isAdmin) {
    return <div className={styles.page}><p>관리자로 등록되지 않은 계정이에요.</p><Link className={styles.btn} href="/">대문으로</Link></div>;
  }
  return (
    <div className={styles.page}>
      <div className={styles.head}><h1>관리</h1><small>{user.email}</small></div>
      <AdminNav />
      {children}
    </div>
  );
}
