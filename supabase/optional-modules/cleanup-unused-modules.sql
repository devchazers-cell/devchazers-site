-- =====================================================================
-- OPTIONAL CLEANUP of tables that only the optional tabs use.
-- Each block = one module. DELETE the blocks of modules you want to KEEP,
-- then run the rest. Dropping a table deletes its data permanently.
-- Core tables (games, pages, media, site_settings, admin_activity) are NOT touched.
-- =====================================================================

-- Everything below is commented out on purpose. Remove the "-- " in front of a drop line to enable it.  (the website writes download clicks here)
-- drop table if exists public.hq_download_events cascade;
-- drop table if exists public.hq_site_visits cascade;
-- drop table if exists public.hq_metric_snapshots cascade;

-- [AI Assistant + Live Activity tabs]
-- drop table if exists public.ai_messages cascade;
-- drop table if exists public.ai_conversations cascade;
-- drop table if exists public.ai_action_logs cascade;
-- drop table if exists public.ai_approvals cascade;
-- drop table if exists public.ai_project_memory cascade;
-- drop table if exists public.ai_usage_stats cascade;
-- drop table if exists public.hq_ai_keys cascade;

-- [Social Media tabs: accounts, composer, scheduler, history, analytics, studio, languages]
-- drop table if exists public.hq_social_tokens cascade;
-- drop table if exists public.hq_social_posts cascade;
-- drop table if exists public.hq_social_accounts cascade;
-- drop table if exists public.hq_social_metrics cascade;
-- drop table if exists public.hq_translation_sets cascade;
-- drop table if exists public.hq_seo_sets cascade;
-- drop table if exists public.hq_channels cascade;

-- [Company tabs: Revenue, Market Research]
-- drop table if exists public.hq_revenue cascade;
-- drop table if exists public.hq_competitors cascade;

-- [Announcements + Blog tabs]
-- drop table if exists public.hq_announcements cascade;
-- drop table if exists public.hq_articles cascade;

-- [Contact & Support tab]
-- drop table if exists public.contact_messages cascade;
