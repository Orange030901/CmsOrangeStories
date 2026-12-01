# Thiết lập Supabase cho OrangeStories CMS

## Cấu hình project
Project URL và publishable key đã được đặt trong `config.js`. Publishable key là khóa công khai. Không đưa service_role, secret key, mật khẩu hoặc access token vào frontend/GitHub.

## Khởi tạo database
1. Mở Supabase Dashboard > SQL Editor.
2. Sao lưu dữ liệu hiện tại nếu có.
3. Chạy file `supabase/schema.sql`.
4. Trong Authentication > Users, tạo tài khoản quản trị đầu tiên.
5. Chạy SQL dưới đây, thay email bằng email chính xác của user vừa tạo:

```sql
update public.profiles p
set role = 'Admin'
from auth.users u
where p.id = u.id
  and lower(u.email) = lower('YOUR_ADMIN_EMAIL');
```

Trigger tự tạo profile với role Viewer cho tài khoản mới. Chỉ bootstrap Admin đầu tiên bằng SQL Editor. Không cấp role bằng dữ liệu trình duyệt.

## Storage
Schema tạo bucket public `cms-media`: ảnh có thể đọc công khai; chỉ Admin/Editor được upload, sửa và xóa. Nếu cần ảnh riêng tư, đổi bucket sang private và dùng signed URL.

## Trạng thái tích hợp
Bản frontend gốc đang dùng LocalStorage cho dữ liệu nghiệp vụ. Supabase Auth/Database/Storage chưa được tích hợp vào toàn bộ màn hình CRUD. Chỉ cấu hình URL/key và chạy SQL không đồng nghĩa CMS đã kết nối database. Không triển khai production cho đến khi hoàn tất Auth, CRUD, upload, kiểm thử RLS và XSS.

## GitHub Pages
Settings > Pages > Deploy from a branch > main > /(root). Chỉ bật sau khi đưa đầy đủ frontend (index.html, style.css, app.js, config.js) lên thư mục gốc và hoàn tất kiểm thử.
