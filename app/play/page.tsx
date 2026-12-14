import Generator from "@/components/Generator";
import { getGeneratorPools } from "@/lib/data";
import { hasSupabase } from "@/lib/supabase/env";
import { getAdmin } from "@/lib/supabase/server";

export const metadata = { title: "Play · 놀이터" };

export default async function PlayPage() {
  const pools = await getGeneratorPools();
  const isAdmin = hasSupabase ? (await getAdmin()).isAdmin : false;
  return (
    <div className="wrap frag">
      <div className="frag-head"><small>2,000m</small><h2>Play</h2><span className="mute">놀이터 · OC 생성기</span></div>
      <p className="frag-lead">마음에 드는 줄은 잠그고, 나머지만 다시 뽑아 보세요.</p>
      <Generator pools={pools} isAdmin={isAdmin} />
    </div>
  );
}
