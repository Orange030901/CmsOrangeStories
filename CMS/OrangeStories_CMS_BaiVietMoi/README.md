# OrangeStories CMS

CMS frontend tĩnh có thể deploy lên GitHub Pages. Dữ liệu demo được lưu trong `localStorage` của trình duyệt.

## Đăng nhập
- Username: `admin`
- Password: `admin123`
- Hãy đổi mật khẩu ngay trong mục **Đổi mật khẩu** trước khi sử dụng.

## Bài viết mới
- Nhân bản bài viết từ URL (hoạt động nếu website nguồn cho phép CORS).
- Soạn nội dung theo 4 ngôn ngữ EN / VI / ZH / KO; tiêu đề và nội dung từng ngôn ngữ được lưu riêng.
- Tạo slug tự động, chỉnh slug thủ công và thêm nhiều slug alias.
- Chọn chế độ Bình thường hoặc Chương.
- Trình soạn thảo rich text, thêm liên kết, ảnh, video link và đường kẻ.
- Ảnh đại diện có thể tải từ máy (tối đa 5MB) hoặc nhập URL.
- Trạng thái, ngày xuất bản, danh mục, SEO title/description và bản xem trước kết quả tìm kiếm.
- Lưu bài viết vào trình duyệt, xuất/nhập backup JSON.

## Phân tích chương
Nút **Phân tích chương** kiểm tra cấu trúc nội dung ở trình duyệt, tìm các heading có dạng:
`CHAPTER 1 — The Beginning`
`CHAPTER 2 — A New Secret`

Đây là bộ phân tích cấu trúc theo quy tắc, không phải mô hình AI tạo sinh và không gửi nội dung ra máy chủ. Muốn tích hợp AI thật, cần backend/serverless function giữ API key an toàn; không đặt API key bí mật trực tiếp trong GitHub Pages.

## GitHub Pages
1. Giải nén ZIP và đẩy toàn bộ nội dung lên repository.
2. Vào **Settings → Pages**.
3. Chọn deploy từ branch chính, thư mục `/ (root)`.
4. Mở URL GitHub Pages sau khi deploy.

## Supabase
SQL khởi tạo nằm trong `supabase/schema.sql`. CMS hiện tại là bản frontend localStorage; SQL là schema chuẩn bị cho bước tích hợp backend Supabase, chưa tự đồng bộ dữ liệu lên Supabase. Chạy SQL trong Supabase SQL Editor khi bắt đầu tích hợp.
