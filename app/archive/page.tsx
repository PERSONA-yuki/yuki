import ArchiveView from "@/components/ArchiveView";
import { getArchive } from "@/lib/data";

export const metadata = { title: "Archive · 기록 보관소" };

export default async function ArchivePage() {
  const data = await getArchive();
  return (
    <>
      <div className="lhead page-top">
        <div className="cap">1,500m · 기록 보관소 · Record room</div>
        <h1>Archive</h1>
        <p>고쳐 쓴 흔적과 지나간 설정을 버리지 않고 보관해 두는 곳이에요.</p>
      </div>
      <ArchiveView data={data} />
    </>
  );
}
