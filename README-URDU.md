# DevChazers website project

This is a Cloudflare Pages static site (`devchazers-pages-upload/`) with Pages Functions under `functions/api/hq/`. The frontend uses HTML, CSS and vanilla JavaScript. Supabase remains the source for games, pages, settings, media, authentication and storage.

## Branding and intro
- Fixed DevChazers black, charcoal, white/grey and official red palette.
- Official SVG/PNG brand assets are in `devchazers-pages-upload/logo/`.
- The intro uses the official horizontal logo, reduced red particle motion and a session-aware entry check; a browser reload replays it while in-app hash navigation does not.
- The public theme switcher/custom theme feature has been removed. Legacy Supabase values are left untouched.

## Admin panel
The fixed sidebar prioritizes Dashboard, Games, Website Pages, Media, Ads, Privacy Policies, SEO and Site Settings. Existing HQ modules are retained and open from **More tools**; they are not deleted or made part of the permanent sidebar.

## Preservation notes
- Existing game records and links remain data-driven; unpublished games remain unpublished.
- Privacy policy and Terms routes, Remove Ads, contact email flow, auth, storage and Cloudflare API functions remain in place.
- The current contact button opens the visitor's email client (`mailto:`); it is not a server submission.
- No database migration or live Supabase write is part of this redesign.

## Deploy
The source is prepared for Cloudflare Pages from this project root. Publish through the existing Git/Cloudflare workflow after review; this working copy does not deploy automatically.
