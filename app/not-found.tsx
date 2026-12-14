import Link from "next/link";

export default function NotFound() {
  return (
    <div className="lhead page-top" style={{ paddingBottom: 160 }}>
      <div className="cap">??? m · 길 잃은 파편</div>
      <h1>찾는 파편이 없어요</h1>
      <div className="links"><Link className="lk" href="/">수면으로 올라가기 ↑</Link></div>
    </div>
  );
}
