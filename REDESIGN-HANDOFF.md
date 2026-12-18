# DevChazers redesign — handoff

## What changed in this working copy

- Rebuilt the homepage hero and studio presentation around the official DevChazers mark and a fixed black/charcoal/red palette.
- Replaced the old cyan/purple text intro with a centered reveal using the supplied original horizontal SVG logo, subtle red particles/glow, a skip control and reduced-motion handling. It plays on a new visit and an actual browser reload, but not on internal route navigation.
- Removed the theme switcher/editor and its public loader/styles. Fixed the site's logo, favicon and palette to the supplied brand assets. Existing `site_theme`, `active_theme`, `custom_themes` and `admin_tabs` values in Supabase were not deleted or modified.
- Simplified the admin sidebar to Dashboard, Games, Website Pages, Media, Ads, Privacy Policies, SEO and Site Settings. Existing advanced/HQ modules are still in the project and open from **More tools**; no non-theme feature modules were removed.
- Kept dynamic games/pages/settings, existing legal routes, Remove Ads, contact email flow, auth, Storage helpers, Pages Functions and SQL files.
- Added the official horizontal and stacked SVG/PNG marks, icon SVG and red-brand favicon to the project copy.

## Read-only live-data check

Using Supabase read-only queries, the project contains two game records: Multiplayer Golf is published; Penguin Runner is unpublished. The public homepage should continue to show only published games, and the existing publication states were not changed. The database also contains three public page records (two privacy policies and Terms of Service). No message contents, secrets or admin credentials were read. No Supabase writes, migrations or schema changes were performed.

The source's contact button remains a `mailto:` action. A `contact_messages` table exists in the database, but the supplied public form does not submit to it; this redesign does not silently change how personal contact data is handled.

## Verification

- Node syntax checks passed for the modified JavaScript entry points.
- Desktop and 390px mobile browser checks passed: no horizontal overflow, one published game card rendered, reveal sections became visible after scrolling, mobile navigation opened, and no page-level JavaScript errors were observed.
- Intro behavior was checked: new visit plays; internal route navigation skips; reload replays.
- Admin display check showed eight core controls, the existing secondary HQ modules, and no Themes entry.

## Preview and deployment

The local preview is running at the `DevChazers Website Preview` link in the conversation. This static preview serves the redesigned site and routes but does not emulate Cloudflare Pages Functions (`/api/hq/*`); those functions remain in the source archive unchanged. Supabase content is read from the existing project when the browser permits the preview origin.

This is a separate working copy, not a live deployment. Publishing still needs to go through the existing Cloudflare Pages/Git workflow after review.
