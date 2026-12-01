# OrangeStories CMS Security Audit

## Frontend changes
- Supabase JS v2 client and Auth sign-in/sign-out/session restore/password reset/password update.
- Posts/categories/profiles/settings now use Supabase database; media uses cms-media Storage.
- DOMPurify sanitizes rich text before saving.
- Upload accepts image MIME allowlist and max 5MB.
- LocalStorage business data and fake API token feature removed.
- No service_role key in frontend.

## Must verify in Supabase
- RLS enabled on profiles, posts, categories, cms_settings.
- No unexpected permissive policies remain.
- Intended Auth user has profile role Admin.
- New users default Viewer; trigger prevents self role escalation.
- cms-media is public: only use for public media. Upload/update/delete must remain Admin/Editor.
- Auth redirect URL includes GitHub Pages URL; disable public signup for private CMS.

## Not yet verified
- Live Supabase Auth, policies and Admin role could not be checked directly.
- Runtime browser tests and role-by-role RLS tests remain.
- AI Edge Function is not implemented; never put OpenAI key in frontend.
- API tokens feature removed until a secure backend exists.
- Export is not a full Supabase backup. Configure project-level backups separately.
- GitHub Pages cannot set all security response headers; use a host with header control if strict CSP/HSTS is required.

Do not treat the project as production-ready until SQL/Auth, RLS, CRUD, Storage, XSS, backup and restore tests pass.
