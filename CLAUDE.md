# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Project

DuHocVui — "Cổng Tiếp Nhận Hồ Sơ Du Học", a study-abroad application portal. This is a **sample repo for a 6-week programming course**; the current state is **Week 2, with part of Week 3**: the homepage chatbot calls Gemini and its conversations are stored in Supabase (shown at `/admin/conversations`), and the quote form saves to Supabase; everything else is still hard-coded mock data in `lib/mock-data.ts` (no auth yet). The README holds the week-by-week roadmap (Gemini chatbot → Supabase + Vercel → Gemini document extraction → Make.com email automation → Supabase Auth magic link + RLS). Don't build ahead of the requested week unless asked.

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

- `/` (`app/page.tsx`, `components/landing/`) — hero, quote form, chat widget, highlights. `chat-widget.tsx` loads history with `GET /api/chat` and POSTs only the new question to `app/api/chat/route.ts`, which keeps the conversation id in an httpOnly cookie, reads/writes history in Supabase via `lib/chat-store.ts`, and which calls Gemini (`@google/genai`, key `GEMINI_API_KEY` in `.env`, server-side only) with a `systemInstruction` built from `lib/qna.ts` — the bot must answer only from that QnA list and otherwise return `fallbackAnswer`. Edit `lib/qna.ts` to change what the bot knows (it also drives the quick-question chips); `quote-form.tsx` calls the Server Action `app/actions/quote.ts` (`submitQuote`), which validates input, computes the price from `lib/quote.ts` (countries, degree levels, packages and prices — shared by the form, the server and the chatbot's price answer in `lib/qna.ts`), and inserts into the Supabase `requests` table. `/admin/requests` lists real rows via `lib/request-store.ts`; the Duyệt/Từ chối buttons (`components/admin/request-actions.tsx`) call the Server Action `app/actions/requests.ts` (`setRequestStatus`, then `refresh()`).
- `/portal` (`app/portal/page.tsx`, `components/portal/`) — student view of `currentStudent`: document upload status, extracted info, school match against cut-off scores (Week 4 replaces with Gemini extraction + `student_profiles`/`schools` tables).
- `/admin/*` (`app/admin/`, `components/admin/`) — shared layout with sidebar + mobile nav; `/admin` redirects to `/admin/requests`. Pages: schools, profiles — tables over the mock arrays; requests and conversations (list + `/admin/conversations/[id]` detail) read real data from Supabase. **There is no admin auth yet (Week 6)**: these pages and the status Server Action are open to anyone who knows the URL; when adding auth, check it inside each Server Action, not only in the layout.

`/login` intentionally does not exist yet (students build it in Week 6).

Pages are Server Components; only interactive pieces (forms, chat widget, sidebar, header, some `ui/` wrappers) are `"use client"`.

### Supabase (customer data)

Tables `conversations`, `messages`, `requests` and the view `conversation_summaries` (security_invoker) hold private customer data: RLS is on with **no policies** and all grants are revoked from `anon`/`authenticated`, so only the server's secret key can touch them. All access goes through server code using `supabaseAdmin()` from `lib/supabase-admin.ts` (`import "server-only"`, `createAdminClient<Database>()` from `@supabase/server/core`, env `SUPABASE_URL` + `SUPABASE_SECRET_KEY`): `lib/chat-store.ts` for chat, `app/actions/quote.ts` + `lib/request-store.ts` for quote requests. Server Actions are callable by direct POST, so always re-validate input there and compute prices server-side. Never query these from the browser or add `NEXT_PUBLIC_` keys for them. Admin read functions call `connection()` so pages render per request. `lib/database.types.ts` is generated from the schema; regenerate it after schema changes.

### Mock data & status conventions

`lib/mock-data.ts` defines both the types and the data (it re-exports `countries`/`servicePackages`/`RequestStatus` from `lib/quote.ts`, which owns them; mock data left: `schools`, `studentProfiles`, `currentStudent`). Its shapes are effectively the planned DB schema, so keep them consistent when swapping in real data. Status/enum values are Vietnamese snake_case slugs (`DocStatus`: `chua_nop | dang_xu_ly | hop_le | can_nop_lai`; `RequestStatus`: `cho_duyet | da_duyet | tu_choi`; `ServicePackage`: `co_ban | toan_dien`). Display labels, tones and icons for statuses live in `components/status-badge.tsx` (`docStatusMeta`, `requestStatusMeta`) — add new statuses there rather than inlining labels.
