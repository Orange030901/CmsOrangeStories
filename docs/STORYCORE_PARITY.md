# OrangeStories CMS — StoryCore parity notes (02/12/2026)

## Source changes
- Dashboard uses live Supabase totals for published posts, post/chapter views, average views per published post, and scheduled drafts.
- Adds a 14-day chart of publication counts. It is intentionally labelled as publication activity, not daily view analytics.
- Post editor now persists the selected `post_type` (the previous editor UI changed its visual mode without updating the saved value).
- Adds `scheduled_at` and `featured` controls and saves both fields.
- Adds an in-editor media picker backed by the existing `cms-media` Storage bucket.
- Adds responsive dashboard and media-picker styling.

## Backend-dependent limitations
- Saving `scheduled_at` does not publish posts automatically. Configure a trusted Supabase Cron / Edge Function scheduler before relying on scheduled publishing.
- Daily view charts require event-level analytics with timestamps; total `views` counters alone cannot reconstruct daily history.
- Real API tokens, user invitations, and fine-grained per-user permissions require a trusted server-side function. Never expose a Supabase `service_role` key in browser code.
- The reader's rewarded-ad chapter lock is not secure paywall access control while published chapter content is publicly selectable. Protected delivery must be enforced server-side.

## Validation
- The CMS GitHub Pages workflow checks JavaScript syntax with `node --check app.js`.
- After deployment, test sign-in, password reset, CRUD, all four roles, chapter ordering, AI extraction, Storage upload, and scheduled publishing with real browser sessions.
- Run `supabase/verify.sql` in the Supabase SQL Editor and confirm the policies/functions match the application.

## Ads integration contract
The existing CMS admin UI stores enabled ad slots in `public.ad_slots`; the current reader fetches those slots from Supabase. The separate StoryCore reader ZIP uses static AdSense / Google Ad Manager identifiers in browser config instead. Do not mix these two models without migrating both sides together. Choose one source of truth and test consent, placement, and publisher-policy compliance before enabling live ads.
