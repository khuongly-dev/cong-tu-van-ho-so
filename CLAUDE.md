# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Project

DuHocVui — "Cổng Tiếp Nhận Hồ Sơ Du Học", a study-abroad application portal. This is a **sample repo for a 6-week programming course**; the current state is **Week 2, with parts of Weeks 3 and 4**: the homepage chatbot calls Gemini and its conversations are stored in Supabase (shown at `/admin/conversations`), the quote form saves to Supabase, the reference schools come from Supabase, and `/portal` uploads documents that Gemini reads into a private student profile; the admin profiles list is still hard-coded mock data in `lib/mock-data.ts`. The README holds the week-by-week roadmap (Gemini chatbot → Supabase + Vercel → Gemini document extraction → Make.com email automation → Supabase Auth Google sign-in + RLS). Don't build ahead of the requested week unless asked.

All UI copy is Vietnamese (`<html lang="vi">`, Be Vietnam Pro font with the `vietnamese` subset). Keep new user-facing text in Vietnamese.

## Commands

```bash
npm install
npm run dev     # http://localhost:3000
npm run build
npm run lint    # eslint (flat config: next core-web-vitals + typescript)
```

There is no test framework. `.env.example` lists Supabase/site-URL vars for later weeks; none are needed to run the current UI.

## Stack notes

- **Next.js 16.3 App Router + React 19.** Per AGENTS.md, read `node_modules/next/dist/docs/` before using Next APIs — e.g. layouts use the global `LayoutProps<"/">` type helper.
- **Tailwind CSS v4** — no `tailwind.config`; theme tokens are CSS variables in `app/globals.css` (`@theme inline`), plus `tw-animate-css` and `shadcn/tailwind.css`.
- **shadcn with `base-nova` style on `@base-ui/react`** (not Radix). Components in `components/ui/` wrap Base UI primitives; check the existing wrapper's API rather than assuming Radix props (`asChild`, etc.). `components.json` also registers the `@tailark-oss` registry.
- Icons: `lucide-react`. Animation: `motion`. Class merging: `cn()` from `lib/utils.ts`. Path alias `@/*` → repo root.
- Remote images allowed only from `images.unsplash.com` (`next.config.ts`).

## Architecture

Three areas, each mapping to a future backend feature:

- `/` (`app/page.tsx`, `components/landing/`) — hero, quote form, chat widget, highlights. `chat-widget.tsx` loads history with `GET /api/chat` and POSTs only the new question to `app/api/chat/route.ts`, which keeps the conversation id in an httpOnly cookie, reads/writes history in Supabase via `lib/chat-store.ts`, and which calls Gemini (`@google/genai`, key `GEMINI_API_KEY` in `.env`, server-side only) with a `systemInstruction` built from `lib/qna.ts` — the bot must answer only from that QnA list and otherwise return `fallbackAnswer`. Edit `lib/qna.ts` to change what the bot knows (it also drives the quick-question chips); `quote-form.tsx` calls the Server Action `app/actions/quote.ts` (`submitQuote`), which validates input, computes the price from `lib/quote.ts` (countries, degree levels, packages and prices — shared by the form, the server and the chatbot's price answer in `lib/qna.ts`), and inserts into the Supabase `requests` table. After a successful insert it sends name, email, package and price to a Make.com webhook via `after()` (`lib/make-webhook.ts`, env `MAKE_QUOTE_WEBHOOK_URL`, `event: "bao_gia_moi"`; failures are only logged). `/admin/requests` lists real rows via `lib/request-store.ts`; the Duyệt/Từ chối buttons (`components/admin/request-actions.tsx`) call the Server Action `app/actions/requests.ts` (`setRequestStatus`, then `refresh()`); when a request actually changes to `da_duyet` it sends name, email and `login_link` to Make (`event: "da_duyet"`, env `MAKE_APPROVAL_WEBHOOK_URL`). `getLoginLink()` returns the `/login` URL on `NEXT_PUBLIC_SITE_URL`, else the Vercel production domain, else localhost.
- `/portal` (`app/portal/page.tsx`, `components/portal/`) — the student uploads 3 documents (transcript PDF, IELTS image, ID card/passport image). `document-upload.tsx` shrinks images in the browser and calls the Server Action `app/actions/documents.ts` (`uploadDocument`: checks size ≤ 4 MB and file type by magic bytes, then `lib/document-extract.ts` asks Gemini Flash (not lite, which invented data from blurry photos) for a fixed JSON schema with null for unreadable fields, then saves it via `lib/student-store.ts`). Gemini calls go through `lib/gemini.ts` (`generateWithRetry`: 45 s timeout, SDK retries off, falls back to a second Flash model on 5xx/429/timeout). Valid / needs-resubmission is decided by plain code in `lib/documents.ts` (`checkProfile`: missing documents, unread fields, value formats, IELTS overall vs. the 4 bands, 2-year IELTS validity, name/date of birth vs. the ID document), recomputed on every render, never by asking the AI again. Only once the whole profile is complete and valid, the page matches transcript GPA + IELTS overall against the `schools` table with plain number comparison (`lib/school-match.ts`, shown per criterion), then suggests scholarships with Gemini function calling (`lib/scholarship-suggest.ts`: the model gets scores and the passed schools, never name/DOB/ID number, and a `tra_cuu_hoc_bong` tool backed by `lib/scholarship-store.ts`; it decides which schools to look up; code drops any suggestion not returned by the tool and takes support/conditions from the DB). The suggestion streams in via `<Suspense>` and is cached in `student_profiles.scholarship_*` keyed by the scores + passed schools (editing `scholarships` does not refresh old cached suggestions). Sign-in is required: the page redirects to `/login` and `uploadDocument` re-checks via `getCurrentUser()`; the profile id **is** the Supabase Auth user id. Only the extracted data is stored, not the uploaded files. Next.js runs Server Actions one at a time, so several uploads queue (~10 to 30 s each); `serverActions.bodySizeLimit` in `next.config.ts` is 4.5 MB to match Vercel's body limit.
- `/admin/*` (`app/admin/`, `components/admin/`) — shared layout with sidebar + mobile nav; `/admin` redirects to `/admin/requests`. Pages: profiles — a table over the mock array; schools, requests and conversations (list + `/admin/conversations/[id]` detail) read real data from Supabase. Sign-in is email + password at `/admin/login` (`app/admin/login`, outside the `(dashboard)` route group); there is no sign-up. Access requires a row in `admin_users` (added by hand in Supabase), because students also hold valid sessions. Every page in `app/admin/(dashboard)` starts with `await requireAdmin()` and every admin Server Action checks `isAdmin()` (`lib/admin-auth.ts`); never rely on the layout for this.

- `/login` (`app/login/page.tsx`): Google-only sign-in with Supabase Auth + `@supabase/ssr`. The button posts to `signInWithGoogle` (`app/actions/auth.ts`), Google returns to `app/auth/callback/route.ts`, which exchanges the code and redirects to `/portal`. `lib/supabase-auth.ts` holds the cookie client and `getCurrentUser()` (verified via `getClaims()`); `proxy.ts` only refreshes the session, it is not an authorization check. Any Google account can sign in. Auth code uses `SUPABASE_URL` + `SUPABASE_PUBLISHABLE_KEY`, server-side only.

Pages are Server Components; only interactive pieces (forms, chat widget, sidebar, header, some `ui/` wrappers) are `"use client"`.

### Supabase (customer data)

Tables `admin_users`, `conversations`, `messages`, `requests` and the view `conversation_summaries` (security_invoker) hold private customer data: RLS is on with **no policies** and all grants are revoked from `anon`/`authenticated`, so only the server's secret key can touch them. `student_profiles` and `student_documents` have RLS with an owner-only **select** policy for `authenticated` (`auth.uid()` = `id` / `profile_id`), nothing for `anon`, and no write grants (students must not be able to edit their own scores): read them with the signed-in user's client (`supabaseAuth()`), write them with `supabaseAdmin()` after `getCurrentUser()`. The `schools` and `scholarships` tables are public reference data instead: RLS with a select-only policy for `anon`/`authenticated` (no write grants); the app still reads it server-side through `lib/school-store.ts`. Everything else goes through server code using `supabaseAdmin()` from `lib/supabase-admin.ts` (`import "server-only"`, `createAdminClient<Database>()` from `@supabase/server/core`, env `SUPABASE_URL` + `SUPABASE_SECRET_KEY`): `lib/chat-store.ts` for chat, `app/actions/quote.ts` + `lib/request-store.ts` for quote requests, `app/actions/documents.ts` + `lib/student-store.ts` for student documents. Server Actions are callable by direct POST, so always re-validate input there and compute prices server-side. Never query these from the browser or add `NEXT_PUBLIC_` keys for them. Admin read functions call `connection()` so pages render per request. `lib/database.types.ts` is generated from the schema; regenerate it after schema changes.

### Mock data & status conventions

`lib/mock-data.ts` defines both the types and the data (it re-exports `countries`/`servicePackages`/`RequestStatus` from `lib/quote.ts` and `DocStatus` from `lib/documents.ts`, which own them; it still holds the `School` type for the `schools` table; mock data left: `studentProfiles`). Its shapes are effectively the planned DB schema, so keep them consistent when swapping in real data. Status/enum values are Vietnamese snake_case slugs (`DocStatus`: `chua_nop | dang_xu_ly | hop_le | can_nop_lai`; `RequestStatus`: `cho_duyet | da_duyet | tu_choi`; `ServicePackage`: `co_ban | toan_dien`). Display labels, tones and icons for statuses live in `components/status-badge.tsx` (`docStatusMeta`, `requestStatusMeta`) — add new statuses there rather than inlining labels.
