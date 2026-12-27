# FlyHigh - Study Abroad Application Portal

FlyHigh lets a study abroad agency take on customers and process applications in one website:

- **Students** ask a chatbot, see service prices right away, submit documents online and learn which schools' minimum scores they meet.
- **Advisors** review and approve quote requests and read past chatbot conversations.

This is a sample project from a 6-week programming course. It is not ready for real customers yet (see [Current limitations](#current-limitations)).

## Main features

### Homepage (`/`)

- **Q&A chatbot** powered by Gemini. It only answers from the question list in [`lib/qna.ts`](lib/qna.ts). Chat history is saved.
- **Quote form**: customers choose a country, degree level and service package and see the price immediately, and the request is saved to the database. The server computes the price from [`lib/quote.ts`](lib/quote.ts): Basic 15,000,000 VND, Comprehensive 30,000,000 VND.

### Student portal (`/portal`)

- **Google sign-in** at `/login`, no password needed. Each account has its own profile, and database rules (RLS) only let students see their own.
- **3 documents to submit**: transcript (PDF), IELTS certificate (photo), national ID or passport (photo), up to 4 MB each.
- **Automatic document reading**: Gemini extracts the information. Only the extracted information is stored, not the original files.
- **Validation** with rules in code: missing documents, unreadable fields, IELTS older than 2 years, names or dates of birth that do not match.
- **School requirements check**: once the profile is complete and valid, GPA and IELTS are compared with each school's minimum scores.
- **Scholarship suggestions**: Gemini looks up the scholarship table for schools whose minimum scores the student meets.

### Admin area (`/admin`)

Sign in with email and password at `/admin/login`. Only accounts in the `admin_users` table have access.

| Page | Content |
|---|---|
| `/admin/requests` | Quote requests, with Approve / Reject buttons |
| `/admin/schools` | Reference schools and their minimum scores (read-only for now) |
| `/admin/conversations` | Chatbot conversation history |
| `/admin/profiles` | Student profiles (**sample data for now**) |

### Automation with Make.com

The app sends data to a Make.com webhook when there is a new quote request and when an admin clicks Approve. The quote email and the sign-in invitation are written and sent in Make.com, not in this repo.

## Run it locally

**You need:** [Node.js](https://nodejs.org) 20.9 or later, a [Supabase](https://supabase.com) project and a [Gemini](https://aistudio.google.com/apikey) API key.

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create `.env` from the example file, then fill in the values using the table below:

   ```bash
   cp .env.example .env
   ```

3. Start the app:

   ```bash
   npm run dev
   ```

4. Open [http://localhost:3000](http://localhost:3000).

### Environment variables

| Variable | Used for | If left empty |
|---|---|---|
| `SUPABASE_URL`, `SUPABASE_SECRET_KEY` | Reading and saving data | The chatbot and quote form do not work, `/portal` and most `/admin` pages fail |
| `SUPABASE_PUBLISHABLE_KEY` | Sign-in for students and admins | `/login`, `/portal` and `/admin` fail |
| `GEMINI_API_KEY` | Chatbot, document reading, scholarship suggestions | These features do not work |
| `MAKE_QUOTE_WEBHOOK_URL` | Notifying Make.com of new requests | Sending is skipped, the request is still saved |
| `MAKE_APPROVAL_WEBHOOK_URL` | Notifying Make.com of approved requests | Sending is skipped, the status still changes |
| `NEXT_PUBLIC_SITE_URL` | Website address in the sign-in link sent to customers | Uses the Vercel address, or `http://localhost:3000` locally |

Never commit `.env` to GitHub, and never prefix secret keys with `NEXT_PUBLIC_`: that would expose them to the browser.

### Database

The repo **does not include SQL files to create the tables yet**. The app needs a Supabase project that already has:

- The tables `admin_users`, `conversations`, `messages`, `requests`, `student_profiles`, `student_documents`, `schools` and `scholarships`
- The view `conversation_summaries`

The columns are listed in [`lib/database.types.ts`](lib/database.types.ts). Tables with customer data must have Row Level Security turned on. `student_profiles` and `student_documents` have a policy that lets signed-in users read their own rows (`auth.uid()` = `id` / `profile_id`); the other customer tables give the browser no access.

The `requests` table stores Vietnamese codes (for example `cho_duyet` for "pending"). [`lib/db-codes.ts`](lib/db-codes.ts) translates between them and the English values used in the code.

### Google sign-in

In Supabase, turn on the **Google** provider under Authentication > Sign In / Providers, and add `http://localhost:3000/**` and `https://<your-website>/**` under Authentication > URL Configuration > Redirect URLs.

### Create an admin account

There is no sign-up page. For each team member:

1. In Supabase, go to Authentication > Users > **Add user** > **Create new user**, enter an email and password, and turn on **Auto Confirm User**.
2. In the SQL Editor, run this with their email:

   ```sql
   insert into public.admin_users (user_id)
   select id from auth.users where email = 'your-email@example.com';
   ```

To revoke access, delete that person's row from `admin_users`.

### Other commands

| Command | What it does |
|---|---|
| `npm run lint` | Checks the code for problems |
| `npm run build` | Creates a production build |
| `npm run start` | Runs the production build |

## Current limitations

- **Document reading depends on Gemini being available.** If both configured models are overloaded, uploads fail and the student has to try again.
- **Webhooks are not retried** if Make.com fails. The failure is only logged.
- **Schools cannot be edited in the admin area yet**, and `/admin/profiles` shows sample data.

## Roadmap

- [x] Week 1: User interface
- [x] Week 2: Gemini chatbot
- [x] Week 3: Supabase database, quote form, admin area
- [ ] Week 4: Document reading and school requirements check (`/admin/profiles` still needs real data)
- [ ] Week 5: Automatic emails through Make.com (the app sends webhooks, the emails are in progress)
- [x] Week 6: Google sign-in for `/portal`, email and password sign-in for `/admin`

## Built with

- [Next.js 16](https://nextjs.org) (App Router), React 19, TypeScript, Tailwind CSS v4
- [shadcn/ui](https://ui.shadcn.com) on [Base UI](https://base-ui.com), with interface blocks from [Tailark](https://tailark.com)
- [Supabase](https://supabase.com) (database and sign-in), [Gemini](https://ai.google.dev) (AI), [Make.com](https://www.make.com) (automation)
