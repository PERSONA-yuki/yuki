import Link from "next/link";
import RelationView from "@/components/RelationView";
import { Tail } from "@/components/Motifs";
import { getRelations } from "@/lib/data";

export const metadata = { title: "Relation · 관계" };

export default async function RelationPage() {
  const edges = await getRelations();
  const people = new Set(edges.flatMap((e) => [e.from.key, e.to.key]));
  const outside = new Set(edges.filter((e) => !e.to.slug).map((e) => e.to.key));
  return (
    <div className="lhead page-top" style={{ paddingBottom: 150 }}>
      <div className="cap">800m · 관계 · Constellations</div>
      <h1>Relation</h1>
      <p>이름과 이름 사이에 걸린 실. 별을 누르면 그 사람의 작은 플레이트가 열려요.</p>
      {edges.length === 0 ? (
        <div style={{ marginTop: 40, padding: "56px 0", borderTop: "1px solid var(--line)", borderBottom: "1px solid var(--line)", textAlign: "center", color: "var(--mute)" }}>
          <Tail style={{ width: 30, height: 24, color: "var(--lav)" }} />
          <p style={{ color: "var(--ink)", margin: "14px auto 4px" }}>아직 이어진 실이 없어요.</p>
          <small>캐릭터 문서에 관계가 적히면 이곳에 별자리로 떠올라요. <Link href="/characters" style={{ borderBottom: "1px solid var(--line)" }}>인명록 →</Link></small>
        </div>
      ) : (
        <RelationView edges={edges} stats={{ edges: edges.length, people: people.size, outside: outside.size }} />
      )}
    </div>
  );
}
