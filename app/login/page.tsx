"use client";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { hasSupabase } from "@/lib/supabase/env";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sent" | "error">("idle");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await createClient().auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${location.origin}/auth/callback`, shouldCreateUser: false },
    });
    setState(error ? "error" : "sent");
  };

  return (
    <div className="wrap frag" style={{ maxWidth: 480 }}>
      <div className="frag-head"><small>OWNER</small><h2>관리자 로그인</h2></div>
      {!hasSupabase ? (
        <p className="mute">Supabase가 아직 연결되지 않았어요. docs/renewal/04-setup.md를 따라 연결하면 로그인할 수 있어요.</p>
      ) : state === "sent" ? (
        <p>메일함을 확인해 주세요. 로그인 링크를 보냈어요.</p>
      ) : (
        <form onSubmit={submit} style={{ display: "grid", gap: 14 }}>
          <label htmlFor="email" className="mute">이메일</label>
          <input id="email" className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
          <button className="btn primary" type="submit">로그인 링크 받기</button>
          {state === "error" && <p style={{ color: "#f27a6b" }}>보내지 못했어요. 등록된 관리자 이메일인지 확인해 주세요.</p>}
        </form>
      )}
    </div>
  );
}
