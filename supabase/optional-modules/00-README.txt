These SQL files belong to the OPTIONAL tabs (Social, AI Assistant, Downloads, Blog, Announcements ...).
They were already run on your Supabase before. Nothing here is needed again unless you set up a new project.

cleanup-unused-modules.sql (this folder) drops the tables of modules you will NEVER use.
It is NOT run automatically: dropping a table deletes its data forever. Open it, keep only the
sections for tabs you do not use, then run it in Supabase -> SQL Editor.
