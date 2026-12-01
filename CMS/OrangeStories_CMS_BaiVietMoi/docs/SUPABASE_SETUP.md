# Kết nối Supabase cho OrangeStories CMS

## Cấu trúc
- `index.html`, `style.css`, `app.js`: giao diện CMS frontend hiện tại.
- `config.js`: nơi điền Project URL và Publishable/anon key.
- `supabase/schema.sql`: bảng và Row Level Security policy khởi tạo.
- `assets/`: tài nguyên tĩnh.
- `.nojekyll`: tránh GitHub Pages xử lý thư mục theo Jekyll.

## Thiết lập dự án Supabase
1. Tạo project tại Supabase.
2. Mở SQL Editor, chạy toàn bộ `supabase/schema.sql`.
3. Trong Authentication > Users, tạo tài khoản đăng nhập quản trị.
4. Mở Project Settings > API, sao chép Project URL và Publishable key (hoặc anon public key).
5. Điền hai giá trị vào `config.js`.
6. Nếu dùng ảnh, tạo Storage bucket tên `cms-media` và thiết lập Storage policies phù hợp.

## Quan trọng - trạng thái tích hợp
Bản ZIP này bổ sung cấu trúc và schema Supabase để chuẩn bị tích hợp. Bản giao diện hiện tại vẫn lưu nghiệp vụ CMS trong LocalStorage và chưa chuyển đăng nhập, bài viết, danh mục, thư viện media, phân quyền và cài đặt sang Supabase. Chỉ điền `config.js` hoặc chạy SQL không tự động làm các màn hình đồng bộ dữ liệu cloud.

Muốn dùng thực tế nhiều người dùng/thiết bị, cần hoàn thiện lớp dịch vụ Supabase trong `app.js`, chuyển CRUD sang Supabase Auth/Database/Storage, và thiết kế RLS theo vai trò. Policy trong schema là policy khởi tạo giới hạn cho authenticated, chưa phải mô hình phân quyền chi tiết production.

## GitHub Pages
Đẩy toàn bộ nội dung ZIP lên thư mục gốc repository, không đẩy thư mục `cmsorangestories_supabase` lồng bên trong. Trong Settings > Pages chọn Deploy from a branch, branch `main`, folder `/ (root)`.

## Bảo mật
- Tuyệt đối không commit `service_role` key.
- Publishable/anon key có thể xuất hiện ở frontend, nhưng an toàn phụ thuộc vào RLS.
- Không dùng đăng nhập LocalStorage làm bảo vệ hệ thống công khai.
