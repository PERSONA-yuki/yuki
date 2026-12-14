import Link from "next/link";

export default function NotFound() {
  return (
    <div className="wrap frag">
      <div className="frag-head"><small>???m</small><h2>찾는 파편이 없어요</h2></div>
      <Link className="btn" href="/">수면으로 올라가기</Link>
    </div>
  );
}
