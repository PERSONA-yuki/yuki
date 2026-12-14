import GalleryView from "@/components/GalleryView";
import { getGallery } from "@/lib/data";

export const metadata = { title: "Gallery · 갤러리" };

export default async function GalleryPage() {
  const items = await getGallery();
  return (
    <div className="lhead page-top" style={{ paddingBottom: 150 }}>
      <div className="cap">1,000m · 갤러리 · Exhibition</div>
      <h1>Gallery</h1>
      <p>물속 전시실. 그림을 누르면 크게 펼쳐지고, 옆으로 넘기며 볼 수 있어요.</p>
      <GalleryView items={items} />
    </div>
  );
}
