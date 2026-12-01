OrangeStories CMS

Frontend đã tích hợp Supabase JS v2: Auth, session restore, password reset, posts/categories CRUD, profiles role, cms_settings và Storage. Dữ liệu nghiệp vụ không lưu LocalStorage.

Chưa production-ready cho đến khi chạy supabase/verify.sql, xác nhận Admin, kiểm tra Auth signup/redirect, test RLS bằng từng role và thử website thật.

Files: index.html, app.js, style.css, config.js, supabase/schema.sql, supabase/hardening.sql, supabase/verify.sql, docs/SUPABASE_SETUP.md, SECURITY_AUDIT.md.

Sau khi schema.sql đã được chạy, chạy tiếp supabase/hardening.sql để ép Author chỉ tạo/sửa bản nháp của chính mình và tự quản lý published_at. Chạy verify.sql từng SELECT riêng để xem từng kết quả.

Bảo mật: chỉ dùng publishable key ở frontend. Không commit service_role, secret, password hoặc OpenAI key. User Auth được tạo trong Supabase Dashboard. API Tokens giả lập đã được bỏ; muốn API token thật cần backend.

GitHub Pages: Repository Settings → Pages → Build and deployment → Source: GitHub Actions. Sau đó kiểm tra Actions và https://orange030901.github.io/CmsOrangeStories/.


Lưu ý: thư mục `CMS/OrangeStories_CMS_BaiVietMoi/` là bản lưu giao diện cũ để tham khảo, còn dùng LocalStorage và KHÔNG được chọn làm thư mục deploy. Chỉ deploy frontend ở thư mục gốc repository.
