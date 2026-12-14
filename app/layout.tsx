import type { Metadata } from "next";
import Header from "@/components/Header";
import { getSettings } from "@/lib/data";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return {
    title: { default: s.siteTitle, template: `%s · ${s.siteTitle}` },
    description: `${s.subtitle} — ${s.mainLine}`,
  };
}

// 첫 화면 깜빡임 없이 저장된 테마·글자 크기 적용
const boot = `try{var t=localStorage.getItem('an-theme');if(t)document.documentElement.dataset.theme=t;var f=localStorage.getItem('an-fs');if(f)document.documentElement.style.setProperty('--fs',f+'px')}catch(e){}`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const s = await getSettings();
  return (
    <html lang="ko" data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: boot }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400&family=Playfair+Display:wght@400;500&family=Pinyon+Script&family=Noto+Sans+KR:wght@300;400;500;700&display=swap"
        />
      </head>
      <body>
        <Header title={s.siteTitle} logo={s.logoImage} bgm={{ title: s.bgmTitle, artist: s.bgmArtist, src: s.bgmSrc }} />
        <main>{children}</main>
        <footer className="wrap" style={{ padding: "48px var(--gutter) 64px", color: "var(--mute)", fontSize: ".85rem" }}>
          {/* 서명 이미지 교체 자리 */}
          <div style={{ font: "400 1.8rem var(--script)", color: "var(--ink)" }}>— {s.ownerName}</div>
          <div>© {new Date().getFullYear()} {s.siteTitle} · YUBLORE</div>
        </footer>
      </body>
    </html>
  );
}
