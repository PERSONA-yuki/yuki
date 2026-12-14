import CharacterBrowser from "@/components/CharacterBrowser";
import { getCharacters } from "@/lib/data";

export const metadata = { title: "Character · 인명록" };

export default async function CharactersPage() {
  const characters = await getCharacters();
  return (
    <div className="lhead page-top">
      <div className="cap">Character dex · 가라앉은 이름들</div>
      <h1>The Dex</h1>
      <p>이름은 전부 건져 두었어요. 방울 하나를 누르면 도감 플레이트가 열려요.</p>
      <CharacterBrowser characters={characters} />
    </div>
  );
}
