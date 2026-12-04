# DevChazers — naya admin panel (Roman Urdu)

## Upload
GitHub me purane folders ko replace karein: `devchazers-pages-upload/`, `functions/`, `supabase/`, `.github/`
(purana `devchazers-pages-upload/admin/hq/` folder delete kar dein — ab HQ alag page nahi hai).
Commit + push, Cloudflare khud deploy kar dega. Phir `Ctrl+Shift+R`.

## Admin panel (`/admin/`)
- Login wahi hai (footer ka password box / admin email).
- Sidebar me default tabs: Dashboard, Games, Website Pages, Media, Ads, Privacy Policies, Themes, Downloads, Game Management.
- **Add Tab** button (sidebar ke neeche): HQ ke saare tabs (Social, AI, Blog, Revenue …) + SEO + Site Settings. Click = tab panel me add. Tab pe hover karke × se hata sakte hain (kuch delete nahi hota).
- Tabs ki list Supabase `site_settings.admin_tabs` me save hoti hai.

## Themes
Default: Black & White (DevChazers logo). Admin → Themes: "Use on website", Preview, Duplicate, ya "+ New Theme" (apne colours/logo).

## Privacy Policies
`/privacy-policy` (Multiplayer Golf) locked hai — URL kabhi nahi badlega (Play Console safe). "+ New Privacy Policy" se naya game/website policy: apna URL + template + footer link khud ban jata hai.

## Supabase
Koi SQL chalana zaroori nahi. Naye settings keys khud ban jati hain: site_theme, custom_themes, privacy_policies, admin_tabs.
Optional: `supabase/optional-modules/cleanup-unused-modules.sql` (sirf un modules ke liye jo kabhi use nahi karne).
