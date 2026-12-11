# CivPMS — what's left to do

Snapshot of **22 Nov 2026** (owner items re-checked against Supabase, Vercel and Render on **11 Dec**), after the security audit, the UI passes, the date pickers and the
read-only Gantt / planned S-curve (Stage A) went live on `main`. The detailed plan, estimates and
dependencies stay in [`ROADMAP.md`](ROADMAP.md); open bugs and caveats in [`HANDOFF.md`](HANDOFF.md) §4.
Tick items here as they land and keep this file short: one line per item, a link for the detail.

**Done so far:** Phases 0–1 (accounts, companies, invitations and codes, projects and status rules,
3-level WBS with rollups and budget warnings, working calendar, audit trail, notifications, profile
and company settings), Stage A (read-only Gantt, planned S-curve), and before-Phase-2 packages B-01,
B-02, B-10 (avatar links) and B-11 (Oxlint).

---

## 1. You (owner) — setup only you can do

Most take minutes; several block the agent work below. Status is what could be checked from here.

- [ ] **Turn on leaked-password protection** — Supabase → Authentication → Passwords (HaveIBeenPwned check; may need a paid plan). Still off on 11 Dec.
- [x] **Paste the two updated email templates** from `supabase/templates/` into Supabase → Authentication → Email templates (wording now says "Log in"). Part of O-7.
- [x] **O-2** Rotate the Brevo API key that was pasted in chat; put the new one only in `.env.local` and Vercel.
- [x] ~~**O-3** Create the free Supabase project `civpms-staging`~~ — dropped 11 Dec (D98).
- [x] ~~**O-4** Backup bucket and `age` key~~ — dropped 11 Dec (D98).
- [x] ~~**O-5** Sentry project~~ — dropped 11 Dec (D99).
- [x] **O-6** Vercel: Pro plan, env vars `APP_URL`, `SUPABASE_SECRET_KEY`, `BREVO_*`, `CRON_SECRET`, `NEXT_PUBLIC_GOOGLE_CLIENT_ID`, region `sin1` (owner, 11 Dec).
- [x] **O-7** Supabase Auth URLs: Site URL `https://civpms.prannsss.dev` (auth logs show it is set, 10 Dec); confirm Redirect URLs `https://civpms.prannsss.dev/**` + `http://localhost:3000/**`, then re-paste `confirm-signup.html` (now `next={{ .RedirectTo }}`) and test the emails (HANDOFF §5.4).
- [x] **O-8** Brevo sender `no-reply@civpms.prannsss.dev` with SPF/DKIM/DMARC, then Supabase custom SMTP through Brevo (until then sign-up emails only reach Supabase team members).
- [x] **O-9** Render `civpms-media`: Health Check Path `/healthz` set; `NEXT_PUBLIC_MEDIA_API_URL` live on Vercel (the production CSP allows `civpms-media.onrender.com`) — checked 11 Dec.
- [ ] **O-10** Move `rhecy@civpms.test` to a real mailbox before Phase 3 emails. Owner reported done on 11 Dec, but an account with that address still exists in the live database: if a new account replaced it, the old one can go with `demo-cleanup.sql`.
- [ ] **O-11** Supabase Vault secrets `app_url` and `cron_secret` (5-minute email dispatcher) — before P3-04.
- [x] **O-12** Google sign-in: Google Cloud project, consent screen, Supabase Google provider (working, 10 Dec).
- [ ] **O-13** Approve the `CLAUDE.md` exception for browser-side ⌘K search — before P5-18.
- [ ] **`DEMO_PASSWORD` in this cloud environment's secrets** so agents can run the full Playwright suite (today only the `[P2]`, styleguide and similar specs run here).
- [ ] Answer the open questions in [ROADMAP §7](ROADMAP.md#7-questions-for-the-owner) **10–40** only where you disagree with the recommendation (1–9 are answered).

## 2. Before Phase 2 — agent packages still open

Detail: [ROADMAP §2](ROADMAP.md#2-before-phase-2).

- [x] ~~**B-03** Staging~~ — dropped 11 Dec (D98): tests use tagged records on the live database and remove them afterwards.
- [x] ~~**B-04** Nightly encrypted off-site backup~~ — dropped 11 Dec (D98). Accepted risk: no backup until Supabase Pro at go-live.
- [x] **B-05** Web CI `.github/workflows/web.yml`: secret-key guard (`npm run check:secrets`), lint, typecheck, Vitest, build, `npm audit`. Gitleaks not added yet (its action needs a pinned SHA we could not verify from here); GitHub secret scanning covers the public repo meanwhile.
- [x] ~~**B-06** Error reporting with Sentry~~ — dropped 11 Dec (D99): server errors are found in Vercel's runtime logs by their reference id.
- [x] **B-07** Pin Vercel functions to `sin1` in `vercel.json` (`"regions": ["sin1"]`).
- [ ] **B-08** Small debt, partly done: the WBS minimap is already hidden below `sm`. `{{ .RedirectTo }}` in `confirm-signup.html` is done (10 Dec). The register-based `FormField` is not built; forms use `Field` with `register()`, which is the rule in CLAUDE.md.
- [x] **B-09** Offline clean-up for D7: the "Offline sync conflicts" row is removed from the notification settings; D7 stays in `docs/DECISIONS.md`.

## 3. Phase 2 — Scheduling (29 packages, ≈ 24 agent-days)

Links between work packages, automatic rescheduling, critical path, baselines, Gantt editing, shared
filters and sorting. Detail: [ROADMAP §4.1](ROADMAP.md#41-phase-2--scheduling). Stage A already
delivered the read-only halves of P2-05b, P2-11 and P2-13a/b.

- [ ] P2-01a/b Gantt renderer spike (SVAR first, DHTMLX only if SVAR fails)
- [ ] P2-02 Calendar additions + working-day axis
- [ ] P2-03 Dependency graph module
- [ ] P2-04a/b CPM forward/backward pass, float, critical path, property tests, benchmark
- [ ] P2-05a Schedule intents, Undo inverse, permissions, schemas · P2-05b baseline compare, filter + sort model
- [ ] P2-06 / P2-07 / P2-08 Database: links + schedule revision · `apply_schedule_change` · `set_baseline` + calendar snapshot (SQL-tested in a rolled-back transaction before applying, D98)
- [ ] P2-09 Server schedule pipeline + actions · P2-10 rewire WBS/calendar actions · P2-22 non-working-date warnings
- [ ] P2-11 Chart legend (tokens done) · P2-12 Schedule panel + predecessor picker
- [ ] P2-13a/b/c Gantt core, styles, critical path + baseline overlay · P2-14a/b Gantt editing (move, resize, drag-to-link, touch)
- [ ] P2-15 Baselines sheet + Set new baseline · P2-16 Dashboard CPM forecast
- [ ] P2-17a Shared filters (WBS list, graph, Gantt) · P2-17b WBS column sorting · P2-23 Deliverable "Over budget" chip
- [ ] P2-18 Audit labels for links/baselines · P2-19 Mobile + accessibility pass · P2-20 Performance check on a tagged `[P2]` project in the live database, removed afterwards (D98) · P2-21 E2E, screenshots, docs

## 4. Later phases

- [ ] **Phase 3 — Field & tracking** (30 packages, ≈ 25 days): progress updates with photos, parent cascades, site inspections, the S-curve **actual** line, dashboard additions, 5-minute email delivery, retry-safe submits and drafts, mobile-first field screens, home-screen icon. [ROADMAP §4.2](ROADMAP.md#42-phase-3--field--tracking)
- [ ] **Phase 4 — Sharing & viewers** (13 packages, ≈ 9.75 days): Google-style sharing, viewers, public links, request access. [ROADMAP §4.3](ROADMAP.md#43-phase-4--sharing--viewers)
- [ ] **Phase 5 — Polish & launch** (53 packages, ≈ 45.75 days): global search, imports (Excel, Google Sheets, MS Project), exports and reports, retention and privacy, Platform Admin, web push, security, performance, accessibility. [ROADMAP §4.4](ROADMAP.md#44-phase-5--polish-launch-readiness-and-uat)
- [ ] **UAT** with the client (2 weeks), then go-live (Supabase Pro + backups confirmed).

## 5. Known issues and small follow-ups

From [HANDOFF §4](HANDOFF.md) and the 22 Nov audit; none blocks daily use.

- [ ] WBS "add first child": if clearing the parent's own values fails, the error is ignored (rare; surface it as a warning).
- [ ] WBS graph: on wide trees the first view starts with outer branches off-screen (pan or Fit).
- [ ] CSP still allows inline scripts (a nonce policy needs per-request rendering, D9a) — revisit when rich text arrives.
- [ ] A missing project shows the not-found screen with HTTP 200 instead of 404 (streamed layout).
- [ ] Some list links are 20 px tall on phones (pass WCAG 2.2's spacing exception, below the 44 px house rule).
- [ ] `project_overview` keeps Supabase's default write grants (harmless today; revoke in a later migration).
- [ ] 2027 Eid holidays are not seeded (not proclaimed yet) — add by migration when declared.
- [ ] Calendar: a single very long word in a holiday name can break mid-word in narrow day cells (full name is in the list and popover).
- [ ] Re-run the full Playwright suite once `DEMO_PASSWORD` is available (specs were updated for the new settings layouts, Logout wording and date pickers but only partly run here).
