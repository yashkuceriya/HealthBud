# Supabase migrations

`20260416120000_init.sql` targets **Supabase** (auth schema + `auth.users` trigger). Apply via Supabase CLI or dashboard SQL editor.

If you self-host Postgres without Supabase Auth, remove the `handle_new_user` trigger section and create profiles manually.
