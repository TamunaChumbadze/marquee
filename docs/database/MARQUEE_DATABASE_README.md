# Marquee database foundation

**File:** `marquee_supabase_schema_v1.sql`
**Based on:** `MARQUEE_Project_Roadmap_v2.0` (2026-12-07)
**Target:** Supabase PostgreSQL

## Important architecture decision

Marquee remains **local-first** in P1. The existing Expo SQLite database (`marquee.db`) and
`src/database/database.ts` remain the active app database for the current milestone.
This SQL file defines the planned cloud database foundation for the roadmap's P2/P3
Supabase Auth, profiles, community, calendar, notifications and cloud-sync work.
It is not a replacement SQLite file and should not be run against the current local DB.

## Included domains

- Shared TMDB catalog vs owner-only custom media
- Per-user library entries, private notes and ratings
- Rewatch history
- Seasons, episodes and per-user episode progress
- Global release events and personal calendar selections
- Profiles, privacy preferences and AI consent
- Public comments, replies, likes, follows, blocks and reports
- In-app notifications
- Row Level Security policies

## How to use with Codex

1. Add this file to the Marquee repository, for example under `docs/database/`.
2. Ask Codex to review it against the current `src/database/database.ts` and roadmap.
3. Do not connect Supabase or change the app's data layer until the schema review and
   migration plan are agreed.
4. When ready, create a separate Supabase project and run the SQL in its SQL Editor.
5. Keep all service-role secrets off the mobile client.

## Important implementation notes

- `auth.users` is managed by Supabase Auth; `profiles` is the public app profile.
- `personal_note` and watch notes are private; never include them in public queries.
- Community ratings must include only ratings with `is_rating_public = true`.
- Cross-user AI use of anonymized signals and private-note analysis are opt-in and default off.
- Release dates carry region/timezone and a confirmation flag.
- The SQL is a foundation, not a finished production security review. Public read policies,
  moderation workflows, rate limits, RPCs, data export/deletion and server-side episode-date
  validation need review before launch.
