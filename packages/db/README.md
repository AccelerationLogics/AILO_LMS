# @ca/db

Import `@ca/db/browser` with the public anon key, `@ca/db/server` with a verified user token, or `@ca/db/service` from trusted server jobs only. Never import the service entry point in a UI package. All table reads still run through Postgres RLS except the service client, which must be used only after server-side authorization.

`Database` types come from `@ca/contracts` row schemas. The `Insert` and `Update` types are deliberately permissive until the migrations can be applied and Supabase-generated types are checked against them.
