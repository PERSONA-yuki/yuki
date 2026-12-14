"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { db } from "@/lib/admin/client";
import styles from "./admin.module.css";

const ITEMS = [
  { href: "/admin", label: "인명록" },
  { href: "/admin/worlds", label: "세계관" },
  { href: "/admin/archive", label: "기록 보관소" },
  { href: "/admin/settings", label: "사이트 설정" },
  { href: "/admin/pools", label: "운세·생성기 단어" },
  { href: "/admin/ideas", label: "아이디어 서랍" },
];

export default function AdminNav() {
  const path = usePathname();
  const router = useRouter();
  const current = (href: string) => (href === "/admin" ? path === "/admin" || path.startsWith("/admin/characters") : path.startsWith(href));
  return (
    <nav className={styles.nav} aria-label="관리 메뉴">
      {ITEMS.map((i) => <Link key={i.href} href={i.href} aria-current={current(i.href) ? "page" : undefined}>{i.label}</Link>)}
      <button onClick={async () => { await db().auth.signOut(); router.push("/"); router.refresh(); }} style={{ marginLeft: "auto" }}>로그아웃</button>
    </nav>
  );
}
