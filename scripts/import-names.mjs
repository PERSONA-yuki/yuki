// 인명록 이름 일괄 등록: data/seed/names.txt → characters
// 사용: SUPABASE_SERVICE_ROLE_KEY=... NEXT_PUBLIC_SUPABASE_URL=... npm run import:names
// 이미 있는 번호(oc_number)는 건너뛰므로 여러 번 실행해도 안전합니다.
import fs from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { parseNames, slugOf } from "../lib/names.mjs";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("NEXT_PUBLIC_SUPABASE_URL 과 SUPABASE_SERVICE_ROLE_KEY 가 필요해요 (.env.local 참고).");
  process.exit(1);
}
const supabase = createClient(url, key, { auth: { persistSession: false } });

const list = parseNames(fs.readFileSync(new URL("../data/seed/names.txt", import.meta.url), "utf8"));
const { data: existing, error } = await supabase.from("characters").select("oc_number");
if (error) throw error;
const have = new Set(existing.map((r) => r.oc_number));

const rows = list
  .filter((c) => !have.has(c.ocNumber))
  .map((c) => ({
    oc_number: c.ocNumber,
    slug: slugOf(c.ocNumber),
    category: c.category,
    name: c.name,
    aliases: c.aliases,
    english_name: c.category === "owner" ? "YUKI" : null,
    status: "published",
  }));

for (let i = 0; i < rows.length; i += 200) {
  const { error: e } = await supabase.from("characters").insert(rows.slice(i, i + 200));
  if (e) throw e;
}
console.log(`등록 ${rows.length}명 · 건너뜀 ${list.length - rows.length}명`);
