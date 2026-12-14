import Generator from "@/components/Generator";
import { getGeneratorPools } from "@/lib/data";
import { hasSupabase } from "@/lib/supabase/env";
import { getAdmin } from "@/lib/supabase/server";

export const metadata = { title: "Play · 놀이터" };

export default async function PlayPage() {
  const pools = await getGeneratorPools();
  const isAdmin = hasSupabase ? (await getAdmin()).isAdmin : false;
  return (
    <div className="lhead page-top" style={{ paddingBottom: 120 }}>
      <div className="cap">Play · 놀이터</div>
      <h1>OC 생성기</h1>
      <p style={{ marginBottom: 34 }}>물속에서 낱말을 건져 새 파편을 만들어요. 마음에 드는 줄은 잠그고, 나머지만 다시 뽑아요.</p>
      <Generator pools={pools} isAdmin={isAdmin} />
      <p className="mute" style={{ fontSize: ".8rem", marginTop: 18 }}>낱말 목록은 관리자 화면에서 편집해요. 뽑은 결과는 저장되지 않아요.</p>
    </div>
  );
}
