# PaySplit — Web App

PaySplit is a fintech app that automatically routes a user's incoming salary into purpose-based Wallets and transfers to other people, using rules the user defines. It runs those rules each pay cycle, after salary is confirmed and available.

This repository contains the **frontend web app**, built against the hosted PaySplit API.

- API base (default): `https://paysplit-be-dev-14573850302.europe-west1.run.app/api/v1`
- API docs: `https://paysplit-be-dev-14573850302.europe-west1.run.app/docs`
- Figma design: `https://www.figma.com/design/lvhOGOmnrBQYJDRNdbIP9D/PaySplit?node-id=1-8`

---

## 1. Executive Summary

PaySplit helps salaried users automatically distribute confirmed salary payments into purpose-based Wallets and external Beneficiaries using rules they configure. Each eligible user receives a dedicated salary collection account. When salary is confirmed and available, PaySplit executes the user's active split rules in priority order, then leaves any unallocated remainder in the salary account. Users can track Wallet balances and optional savings targets, manage Beneficiaries and split rules, and review transaction history and receipts. PaySplit launches in Nigeria, with required identity verification and financial controls enforced before restricted transactions are permitted.

## 2. Problem Statement

People often receive their salary into a single account and then manually distribute it across savings, bills, rent, family support and other commitments. This repeated effort can make saving inconsistent, cause users to miss obligations, and leave them with limited visibility into how much of their salary has been allocated or remains available. Users also need a reliable way to understand whether their instructions were executed, what happened when funds were insufficient, and whether a transfer is pending, failed or complete. PaySplit addresses these problems by letting users configure salary allocation rules in advance and providing clear records of the resulting financial movements.

## 5. Target Users and Core Use Cases

### 5.1 Salaried Employees
A user receives a monthly salary into their dedicated PaySplit collection account and wants portions allocated to savings, bills, rent and family support.

### 5.2 Users with Multiple Financial Goals
A user wants to create separate Wallets for savings, emergencies, rent, education or other personal goals and automatically allocate salary to them. They may optionally set a target amount for a Wallet and track progress toward it.

### 5.3 Family Supporters
A user regularly sends money to parents, siblings or other people and wants to save their details as Beneficiaries and automate supported transfers.

### 5.4 Users Managing Monthly Commitments
A user wants to configure salary allocations in advance, track the next expected salary date and review the outcome of each monthly split.

## Quick start

Requirements: Node.js 20+ and npm.

```bash
npm install
cp .env.example .env      # optional — the default API base already works
npm run dev               # http://localhost:3000
```

| Script | What it does |
| --- | --- |
| `npm run dev` | Vite dev server on `0.0.0.0:3000` |
| `npm run build` | Typecheck (`tsc -b`) and production build to `dist/` |
| `npm run preview` | Serve the production build on `0.0.0.0:3000` |
| `npm run typecheck` | Typecheck only |

### Environment

| Variable | Default | Purpose |
| --- | --- | --- |
| `VITE_API_BASE_URL` | hosted dev API (includes `/api/v1`) | Point the app at another backend deployment |

No other environment variables are needed. There are no secrets in the frontend.

---

## What is implemented

### Authentication and onboarding
- **Landing page** with product overview and sign-in / sign-up entry points.
- **Sign up** (`/signup`) → **verify email** with a 6-digit code (`/verify-email`) → **set password** (`/set-password`). The short-lived setup token is held in `sessionStorage` (`paysplit.setupToken`) and cleared when the flow ends.
- **Sign in** (`/login`) with remember-me, error handling for incomplete accounts (`ACCOUNT_SETUP_INCOMPLETE`), and redirect back to the page the user originally requested.
- **Forgot password** (`/forgot-password`): request code → verify code → set a new password.
- **Protected routes** under `/app/*`: the app checks the stored session with `GET /auth/me` before rendering, and returns the user to `/login` when the session expires.

### Core app screens
- **Dashboard** (`/app`): greeting, verification banner, setup checklist progress, dedicated salary account card, next expected salary & split date, allocation summary (rules, to wallets, to beneficiaries, remaining), wallet cards, cash-flow chart (from `/dashboard/cash-flow`), recent split runs and recent transactions.
- **Setup checklist modal**: steps (salary income, wallet, beneficiary, split rule) with the same reusable forms used on the dedicated pages. Steps that need verification show the KYC gate.
- **Run Now modal**: reviews active rules before calling `POST /split-runs`, then shows the normalised result (allocations, skipped rules, remainder).
- **Wallets** (`/app/wallets`): list, target progress, wallet activity tab, create / edit (`/app/wallets/new`, `/app/wallets/:id/edit`), wallet detail with stats, linked split rule, transactions, move funds back to salary account (`POST /wallets/:id/move`), and delete.
- **Beneficiaries** (`/app/beneficiaries`): list with status filters, bank account resolution (`POST /beneficiaries/resolve`) before saving, add / edit / pause / resume, detail page with transactions and linked rule.
- **Split rules** (`/app/split-rules`): monthly allocation summary with stacked bar, next expected salary & split, rule list with All / Active / Paused filters and search, priorities, activate / pause, delete, and a builder (`/app/split-rules/new`, `/app/split-rules/:id/edit`).
  - Fixed (₦) or percentage rules; destination is a wallet or a beneficiary; priority 1–100 (1 runs first).
  - **Validation**: required fields, amount limits, percentage 1–100, and an **over-allocation check** against the baseline salary (expected salary, or the original confirmed salary when one exists). The builder shows the allocated total, remaining amount and percent before saving, and blocks saving when the total would exceed the baseline. Rules can be saved as paused or active. One rule per destination is enforced by the API and surfaced in the form.
- **Split history** (`/app/split-runs`): automatic and manual runs with status, totals and per-rule detail (`/app/split-runs/:id`).
- **Transactions** (`/app/transactions`): filter by type, direction, status, search, date range, pagination, CSV export from the API (`/transactions/export`) and client-side PDF statement (jsPDF). Detail page (`/app/transactions/:id`) with recipient, provider/settlement references, narration, and a downloadable PDF receipt.
- **Notifications** (`/app/notifications`): All / Unread filters, mark one or all as read, unread badge in the shell.
- **Verification (KYC)** (`/app/kyc`): 3-step flow — profile (country + phone), identity (BVN or NIN for Nigeria; country-appropriate methods from `/kyc/countries`), liveness (selfie capture/upload) — with attempt counts, masked ID, failure reasons, retry availability and pending / approved states. Only the steps and methods the API lists as available are enabled.
- **Settings** (`/app/settings`): tabbed via `?tab=profile|salary|notifications|security`.
  - Profile: avatar upload/remove, personal details (`PATCH /users/me`), name lock after approval, account info, verification summary.
  - Salary & income: dedicated salary account details with copy buttons and action-required notice; salary income form (`PUT /setup/income`).
  - Notifications: channel × topic switch grid (`PUT /users/me/notification-preferences`) with information on which channels are delivered today.
  - Security: change password (`POST /auth/password/change`), sign out of all devices.
- **404 page** and a mobile drawer navigation for `/app/*`.

### Verification gating
The hosted API returns `403 KYC_REQUIRED` for several actions before identity approval (creating beneficiaries, resolving accounts, creating split rules, moving wallet funds, running splits, simulating a salary credit). The UI gates these actions up front with a shared `KycGate` component that explains why verification is needed and links to `/app/kyc`, rather than failing at submit time.

---

## Architecture and design choices

### Stack and tools
| Choice | Why |
| --- | --- |
| **Vite 6 + React 18 + TypeScript** | Fast dev server and small config; strict TypeScript (`strict`, `noUnusedLocals`, `noUnusedParameters`) catches integration mistakes early. |
| **Tailwind CSS 3.4** (custom theme) | The design system (Inter, brand blue `#33A7F5`, ink greys `#101828/#667085/#D0D5DD/#EAECF0`, white rounded-2xl cards, soft tinted badges) is encoded once in `tailwind.config.js` and `src/index.css` component classes (`.card`, `.btn`, focus rings, etc.). No component library — the pieces needed (buttons, inputs, modals, tabs, switches, toasts, etc.) are small and specific to this visual language. |
| **react-router-dom 6** | Nested layout routes for the app shell and simple protected-route wrapper. |
| **TanStack Query 5** | Server state, caching, background refetch and cache invalidation after mutations. No global client store is needed. |
| **lucide-react** | Consistent 1.75px icon set matching the design. |
| **jsPDF** | Client-side PDF receipts and statements without a backend dependency. |
| **@fontsource-variable/inter** | Self-hosted Inter variable font (no external font request). |
| **Vercel** | Hosts the static build; supports `VITE_API_BASE_URL` env vars and SPA route rewrites (`vercel.json`). |

### Folder structure
```
src/
  App.tsx                 routes, protected route, scroll-to-top
  main.tsx                QueryClient + AuthProvider + ToastProvider + Router
  index.css               Tailwind layers, base styles, reusable component classes
  lib/
    api.ts                fetch wrapper, ApiError, errorMessage, token storage, download helpers
    auth.tsx              AuthProvider / useAuth (session, onboarding, kycApproved, signOut)
    types.ts              API response/request types
    format.ts             money (kobo → NGN), dates (Africa/Lagos), labels, helpers
    validation.ts         password rules, digitsOnly, naira parsing, etc.
    splitRuns.ts          normalises the split-run payload into one UI shape
    useKycGate.ts         small helper for verification state
    pdf.ts                receipt and statement PDF builders
    cn.ts                 className helper
  components/
    layout/               AuthLayout, AppShell (sidebar, mobile drawer, top bar, profile menu)
    ui/                   Button, Input/Select/Textarea, Badge, Modal, ConfirmDialog, Toast,
                          Tabs, Switch, Progress, States (Skeleton/Empty/Error/InlineAlert),
                          OtpInput, Avatar, CopyButton, Pagination, Logo
    forms/                IncomeForm, WalletForm, BeneficiaryForm, SplitRuleForm
    common.tsx            AmountText, StatusBadge, KycGate, TransactionTypeIcon, etc.
    PageHeader, CashFlowChart, RunNowModal, SetupChecklistModal
  pages/                  Landing, Login, Signup, VerifyEmail, SetPassword, ForgotPassword,
                          Dashboard, Wallets, WalletDetail, WalletEditor, Beneficiaries,
                          BeneficiaryEditor, BeneficiaryDetail, SplitRules, SplitRuleEditor,
                          SplitRuns, SplitRunDetail, Transactions, TransactionDetail,
                          Notifications, Settings, Kyc, NotFound
```

Reusable forms (`IncomeForm`, `WalletForm`, `BeneficiaryForm`, `SplitRuleForm`) are shared between the setup checklist modal and the dedicated pages so validation and API behaviour stay identical.

### API integration
- All requests go through `api<T>()` in `src/lib/api.ts`:
  - prefixes the base URL, attaches `Authorization: Bearer <accessToken>` when present,
  - serialises `query` objects (omitting empty values), JSON bodies, or `FormData` for uploads,
  - turns non-2xx responses into `ApiError` with the backend `message`/`code` and field errors, and formats them with `errorMessage()`,
  - dispatches a `paysplit:auth-expired` event on 401 for normal requests; `AuthProvider` listens and clears the session, sending the user to sign in. Auth-flow calls that expect 401 (e.g. login, setup) pass `skipAuthRedirect`.
- The access token is stored in `localStorage` under `paysplit.accessToken`; the login form passes `rememberMe` to the API, which controls the token lifetime. The short-lived setup token lives in `sessionStorage` under `paysplit.setupToken`.
- **Signed-in state is never trusted from storage alone**: on load, `AuthProvider` calls `GET /auth/me` and keeps `onboarding` (checklist, KYC status) in context so gates and banners stay in sync after refreshes.
- Mutations use TanStack Query invalidation of the relevant keys (`dashboard`, `wallets`, `wallet`, `beneficiaries`, `split-rules`, `split-rules-summary`, `split-runs`, `transactions`, `notifications`, `profile`, `setup-income`, `onboarding`).
- **Money** is handled as integer kobo everywhere; naira inputs are parsed to kobo (`parseNairaToKobo`) and displayed with `Intl.NumberFormat('en-NG', { currency: 'NGN' })` (e.g. `₦600,000.00`). PDFs use `NGN` text because jsPDF's built-in fonts do not contain `₦`.
- **Dates** are displayed in `Africa/Lagos` with `Intl.DateTimeFormat`; expected payday is always described as an estimate, never as a confirmed salary.

### Loading, empty, error and success states
Every data screen renders:
- `Skeleton` placeholders while loading,
- `EmptyState` with a clear next action when there is no data,
- `ErrorState` with the backend message and a **Try again** button on request failures,
- toast confirmations on successful mutations, plus inline field errors on forms.

Destructive actions (delete wallet/beneficiary/rule, pause, sign out everywhere) use a `ConfirmDialog` with a loading state.

### Accessibility (target WCAG 2.2 AA)
- Semantic landmarks (`header`, `nav`, `main#main-content`, footer), a "Skip to main content" link, and one `h1` per page.
- Visible focus rings (`focus-visible:ring-4 ring-brand-500/25`) on all interactive controls; native buttons/links/inputs are used throughout rather than clickable `div`s.
- Modals: `role="dialog"`, `aria-modal`, labelled titles, Escape to close, focus trap and focus restore, background scroll lock.
- Toasts announce via `aria-live`; form errors are linked with `aria-describedby`, `aria-invalid`, and `role="alert"` where needed.
- Colour is never the only signal — statuses pair colour with text and/or icons; body text colours meet contrast on white and tinted surfaces.
- Touch targets are at least 40–44px on primary controls; tables scroll horizontally on small screens.
- Password fields have show/hide toggles, `autocomplete` hints, and a live requirement checklist.

### Responsiveness
- Below `lg`, the sidebar becomes a slide-over drawer opened from the top bar; the bottom of the drawer holds verification status and sign out.
- Auth pages use a centered card with a brand panel on large screens.
- Grids collapse from 2–4 columns to one; filter bars wrap; tables get horizontal scroll containers.

---

## Verification performed

Checks run on this branch:
- `npx tsc -b` and `npm run build` pass with no TypeScript errors.
- The dev server was run against the hosted API and driven in a real browser (Chrome via Playwright) with a live test customer account:
  - landing page, sign-in, dashboard (real summary, wallets, allocations, empty activity states), transactions, wallets list, beneficiaries, split rules, split history, notifications, settings (all four tabs), KYC page, 404 page, and the gated create pages (`/app/split-rules/new`, `/app/beneficiaries/new`) all render without console errors.
  - wallet creation through the UI (`POST /wallets`) validated required fields, created a wallet and showed the success toast and updated list.
  - profile update (`PATCH /users/me`), salary income save (`PUT /setup/income`) and notification preference save (`PUT /users/me/notification-preferences`) succeeded and the values were confirmed on the API.
  - KYC profile step save succeeded; the identity and liveness steps beyond that require a valid provider identity, so the approved-state UI (funded wallets, transfers, split runs with data) was not exercised end-to-end with live data.

## Known limitations

- **Figma fidelity**: the Figma file could not be inspected pixel-by-pixel from this environment; the visual system was derived from the PaySplit admin design system referenced in the brief and the accessible parts of the Figma overview. Layout and components follow the structure described there, but spacing, illustration and exact screen layouts may differ from the final Figma frames.
- **Verification beyond identity submission**: liveness capture and approved-KYC states depend on the Dojah test provider; a valid test identity was not available, so flows unlocked by approval (beneficiary creation, split rule activation, Run Now, wallet moves) were verified only at the API/contract level and through the gating UI.
- **Salary simulation**: the salary-credit simulation endpoint exists in the API but is not exposed as a user-facing action in the app (it is a sandbox/testing utility).
- **Deployment and demo video**: not included in this branch — no hosting credentials were provided. The app builds to static files (`dist/`) and can be deployed to any static host; set `VITE_API_BASE_URL` if needed and rewrite unknown paths to `index.html` for client-side routing. `vercel.json` adds this rewrite for Vercel.
- **Bundle size**: the production JS bundle is ~957 kB (~273 kB gzipped); jsPDF and html2canvas load with the transactions pages. Route-level code splitting would be the next optimisation if needed.


[demo-video.webm](https://github.com/user-attachments/assets/1ed5e36d-db65-4973-b66c-d1dff6ca6b16)

