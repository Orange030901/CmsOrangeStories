# OrangeStories CMS

Repository: https://github.com/Orange030901/CmsOrangeStories

## Trạng thái repository
Đã thêm cấu hình frontend Supabase, schema SQL/RLS, hướng dẫn setup và báo cáo kiểm tra bảo mật. **Giao diện CMS chưa được tải đầy đủ lên repository**; hiện còn thiếu `index.html`, `app.js`, `style.css` và thư mục assets từ gói mã nguồn. Vì vậy chưa bật GitHub Pages.

## Supabase
- Project URL và publishable key đã được đặt trong `config.js`.
- Chạy `supabase/schema.sql` trong Supabase SQL Editor sau khi backup dữ liệu.
- Tạo user đầu tiên trong Authentication > Users, sau đó cấp Admin theo `docs/SUPABASE_SETUP.md`.
- Không đưa service_role, secret key hoặc mật khẩu vào GitHub.

## Bảo mật
Đọc `SECURITY_AUDIT.md` trước khi triển khai. Schema có RLS theo Admin/Editor/Author/Viewer, nhưng frontend gốc vẫn dùng LocalStorage và chưa gọi Supabase Auth/Database/Storage. Không dùng production cho đến khi hoàn thành tích hợp và kiểm thử.

## Cấu trúc đã đẩy
- `config.js`
- `supabase/schema.sql`
- `docs/SUPABASE_SETUP.md`
- `SECURITY_AUDIT.md`
- `.gitignore`
- `.nojekyll`

## Việc còn lại
Tải các file giao diện `index.html`, `app.js`, `style.css`, và assets từ gói `OrangeStories_CMS_hardened.zip` lên thư mục gốc. Sau đó hoàn tất Supabase Auth + CRUD + Storage trước khi bật GitHub Pages.
