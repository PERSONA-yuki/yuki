import CharacterBrowser from "@/components/CharacterBrowser";
import { getCharacters } from "@/lib/data";

export const metadata = { title: "Character · 인명록" };

export default async function CharactersPage() {
  const characters = await getCharacters();
  return (
    <div className="wrap" style={{ paddingTop: 24, paddingBottom: 48 }}>
      <div className="frag-head"><small>200m</small><h2>Character</h2><span className="mute">캐릭터 · 인명록</span></div>
      <CharacterBrowser characters={characters} />
    </div>
  );
}
