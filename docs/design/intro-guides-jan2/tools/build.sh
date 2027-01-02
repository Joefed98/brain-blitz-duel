#!/bin/sh
# The environment may hold deploy keys: none is needed here, so none is passed on.
exec env -u CLOUDFLARE_API_TOKEN -u CLOUDFLARE_ACCOUNT_ID -u SUPABASE_ACCESS_TOKEN -u SUPABASE_PROJECT_REF -u SUPABASE_PUBLISHABLE_KEY -u SUPABASE_URL bun docs/design/intro-guides-jan2/page/build.ts "$@"
