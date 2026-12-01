# Báo cáo kiểm tra bảo mật OrangeStories CMS

## Phát hiện từ ZIP nguồn
- Frontend thuần HTML/CSS/JavaScript, không có package manifest, test suite hoặc backend riêng.
- Bài viết, danh mục, người dùng, media, API tokens và cài đặt đang lưu LocalStorage.
- Đăng nhập demo dùng thông tin mặc định admin/admin123; đổi mật khẩu chỉ thay LocalStorage.
- API Tokens chỉ là chuỗi giả lập lưu trong trình duyệt; không có API backend xác thực.
- Schema khởi đầu cho phép authenticated CRUD posts/categories/settings quá rộng; policy profile cho phép user sửa profile của mình, có nguy cơ tự nâng role.
- Rich text được hiển thị dưới dạng HTML; cần sanitizer allowlist trước khi render dữ liệu không tin cậy.
- Upload ảnh dùng data URL/LocalStorage thay vì Storage.
- Analytics script là nội dung tùy ý; không được chèn trực tiếp vào trang khi chưa có kiểm soát.

## Gia cố backend đã chuẩn bị
- Role-based RLS cho Admin/Editor/Author/Viewer.
- Profile mặc định Viewer cho user mới.
- Trigger chặn user tự thay đổi role.
- Hạn chế quản lý categories, settings và Storage theo vai trò.
- Project URL và publishable key được cấu hình; không lưu service_role.

## Việc bắt buộc còn lại
1. Tích hợp Supabase Auth: sign-in, sign-out, session restore, password reset và expiry.
2. Chuyển toàn bộ CRUD posts/categories/profiles/settings từ LocalStorage sang Supabase.
3. Chuyển media sang Supabase Storage, kiểm MIME, dung lượng, tên file và quyền.
4. Xây API token thật ở backend (hash, scope, expiry, revoke, rate limit) hoặc bỏ tính năng.
5. Sanitize HTML rich text bằng allowlist; kiểm thử XSS.
6. Thêm CSP/security headers qua hosting có hỗ trợ; GitHub Pages không cấu hình được mọi response header.
7. Kiểm thử RLS với anon, Viewer, Author, Editor và Admin.
8. Thêm server-side validation, audit log, rate limit, backup/restore và migration.
9. Thêm automated tests cho Auth, RLS, CRUD, upload, XSS và session.
10. Thiết lập staging và quy trình rollback trước migration production.

## Kết luận
Chưa production-ready. RLS/schema là một lớp bảo vệ backend; frontend chưa gọi Supabase cho nghiệp vụ. Không bật CMS cho đội ngũ sử dụng thật trước khi hoàn tất các mục trên.
