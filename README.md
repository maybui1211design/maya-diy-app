# App Maya DIY (PWA)

Ứng dụng catalog Maya DIY: Trang chủ, Khóa học, Phụ liệu, Thư viện, Liên hệ.
Không giỏ hàng, không thanh toán, không tài khoản. Khách hỏi mua qua Zalo hoặc Facebook.

## Dữ liệu
- Sản phẩm, danh mục, bài viết, nội dung trang khóa học: lấy tự động từ https://mayadiy.vn (chỉ đọc).
  GitHub Actions chạy `scripts/fetch-data.mjs` mỗi 3 giờ rồi đăng lại app lên GitHub Pages.
- Thông tin liên hệ, banner, danh sách khóa học và học phí: sửa trong `public/config/site.json`.

## Cập nhật ngay
Vào tab Actions trên GitHub, chọn "Cập nhật và đăng app", bấm "Run workflow".

## Chạy thử trên máy
```
node scripts/sample-data.mjs   # hoặc: node scripts/fetch-data.mjs (cần mạng tới mayadiy.vn)
npx http-server public
```
