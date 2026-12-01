# OrangeStories CMS

Repository: https://github.com/Orange030901/CmsOrangeStories

## Trạng thái
Frontend hiện được đặt ở thư mục gốc để có thể cấu hình GitHub Pages. Đăng nhập đã bị khóa an toàn vì Supabase Auth chưa được tích hợp vào app. **Không sử dụng production** cho đến khi hoàn thành Auth, CRUD, Storage và kiểm thử bảo mật.

## Cấu trúc
- `index.html`, `style.css`, `app.js`: giao diện CMS (hiện các chức năng dữ liệu vẫn dựa trên LocalStorage).
- `config.js`: Project URL + publishable key Supabase.
- `supabase/schema.sql`: schema/RLS theo vai trò.
- `docs/SUPABASE_SETUP.md`: hướng dẫn tạo Admin và Storage.
- `SECURITY_AUDIT.md`: phát hiện và danh sách việc còn thiếu.
- `CMS/OrangeStories_CMS_BaiVietMoi/`: bản lưu nguồn trước khi sắp xếp.

## Thiết lập Supabase
1. Backup database.
2. Chạy `supabase/schema.sql` trong Supabase SQL Editor.
3. Tạo user trong Authentication > Users.
4. Cấp Admin theo SQL trong `docs/SUPABASE_SETUP.md`.
5. Kiểm tra RLS và Storage policies.

Publishable key được phép nằm ở frontend; tuyệt đối không đưa service_role, secret key hay mật khẩu vào GitHub.

## GitHub Pages
Vào Settings → Pages → Deploy from a branch → branch `main` → folder `/(root)`. Chỉ bật sau khi hoàn thành Supabase Auth/CRUD và kiểm thử RLS. Nếu bật ở trạng thái hiện tại, trang login vẫn bị khóa chủ đích.
