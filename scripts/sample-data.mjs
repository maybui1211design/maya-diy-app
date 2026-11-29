// Dữ liệu mẫu để thử app trên máy khi không kết nối được mayadiy.vn. Không dùng khi đăng thật.
import { writeFile, mkdir } from "node:fs/promises";
const OUT = new URL("../public/data/", import.meta.url);
await mkdir(OUT, { recursive: true });
const P = (id, name, min, max, cats, short = "") => ({ id, sku: "", name, link: "https://mayadiy.vn/shop/", price: min, regular: min, sale: null, min, max, short, html: `<p>${short}</p>`, images: [], cats, inStock: true });
const items = [
  P(10391, "KIM MÁY MAY CÔNG NGHIỆP, KIM MÁY GIA ĐÌNH HỖ TRỢ MAY VÁ", 16000, 19000, [1096, 1053], "Kim máy may nhiều cỡ."),
  P(10383, "ĐÊ TAY KIM LOẠI ĐIỀU CHỈNH – DỤNG CỤ BẢO VỆ ĐẦU NGÓN TAY", 16000, 16000, [1096, 1053], "Đê tay kim loại điều chỉnh."),
  P(10354, "MÚT XOÀI, VÁT SƯỜN – LOẠI ĐỘN DÀY MAY NỘI Y, CORSET, DẠ HỘI, ĐỒ CƯỚI", 23000, 33000, [1053, 1094], "Mút độn dày."),
  P(10337, "REN TRANG TRÍ BẢN NHỎ | REN KHÔNG GIÃN VIỀN ĐỒ LÓT, VÁY ÁO", 14000, 23000, [1053, 1094], "Ren bản nhỏ."),
  P(10328, "KIM KHÂU TAY CÁC CỠ, CÁC LOẠI HỖ TRỢ TRONG MAY VÁ, THỦ CÔNG", 10000, 25000, [1096, 1053]),
  P(1, "MÓC CÀI, MÓC TĂNG GIẢM DÂY VAI ÁO NGỰC", 9500, 47000, [1094, 1053]),
  P(2, "Gọng chân ngực (Hàng xưởng Maya)", 32000, 50000, [1094, 1053]),
  P(3, "Gọng nhựa luồn thân áo corset", 30000, 66000, [1094, 1053]),
];
const now = new Date().toISOString();
await writeFile(new URL("products.json", OUT), JSON.stringify({ updated: now, source: "sample", popular: [1, 2, 3, 10354], items }));
await writeFile(new URL("categories.json", OUT), JSON.stringify({
  product: [{ id: 1053, name: "Phụ liệu & dụng cụ cắt may", parent: 0, count: 92 }, { id: 1094, name: "Phụ liệu nội y, corset", parent: 1053, count: 47 }, { id: 1096, name: "Dụng cụ cắt may", parent: 1053, count: 45 }],
  post: [{ id: 394, name: "KHÓA HỌC", count: 17 }, { id: 500, name: "Câu chuyện học viên", count: 12 }, { id: 501, name: "Sự kiện & triển lãm", count: 12 }],
}));
await writeFile(new URL("posts.json", OUT), JSON.stringify({ updated: now, items: [
  { id: 10493, slug: "khoa-hoc-may-noi-y-online", date: "2026-11-29T17:01:04", link: "https://mayadiy.vn/khoa-hoc-may-noi-y-online/", title: "Khóa học may nội y online cho người mới: chọn khóa nào, cần chuẩn bị gì", excerpt: "", html: "<p>Nội dung mẫu.</p><script>alert(1)</script><p onclick=\"x\">An toàn</p>", image: null, cats: [394, 500] },
  { id: 10491, slug: "hoc-may-corset-online", date: "2026-11-29T16:59:49", link: "https://mayadiy.vn/hoc-may-corset-online/", title: "Học may corset online: lộ trình 3 chặng cho người mới đến corset thời trang", excerpt: "", html: "<p>Nội dung mẫu.</p>", image: null, cats: [394, 501] },
] }));
await writeFile(new URL("courses.json", OUT), JSON.stringify({ updated: now, items: [] }));
console.log("Đã tạo dữ liệu mẫu.");
