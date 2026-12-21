import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BadgeCheck,
  Banknote,
  Bell,
  CheckCircle2,
  FileText,
  Landmark,
  Lock,
  Percent,
  PiggyBank,
  ShieldCheck,
  Sparkles,
  Split,
  Users,
  Wallet,
  Zap,
} from 'lucide-react';
import { Logo } from '../components/ui/Logo';
import { ButtonLink } from '../components/ui/Button';
import { useAuth } from '../lib/auth';

const steps = [
  {
    icon: Landmark,
    title: 'Get your salary account',
    body: 'Every verified user gets a dedicated PaySplit account number. Share it with your employer and your salary lands there.',
  },
  {
    icon: Split,
    title: 'Set your split rules',
    body: 'Send a fixed amount or a percentage to savings wallets and the people you support. Give each rule a priority.',
  },
  {
    icon: Zap,
    title: 'Payday runs itself',
    body: 'When your salary arrives, PaySplit runs your active rules in order. Anything left stays in your salary account.',
  },
  {
    icon: FileText,
    title: 'Track every naira',
    body: 'See wallet balances, transfer status, receipts, and statements. Every movement is recorded and searchable.',
  },
];

const features = [
  {
    icon: PiggyBank,
    title: 'Wallets with goals',
    body: 'Create purpose-based wallets for rent, school fees or emergencies. Add an optional target and watch your progress.',
  },
  {
    icon: Users,
    title: 'Beneficiaries you trust',
    body: 'Save the people you support with their bank details. Transfers run automatically and every payment is traceable.',
  },
  {
    icon: Percent,
    title: 'Fixed or percentage rules',
    body: 'Choose a fixed naira amount or a percentage of your confirmed salary. One rule per destination keeps it simple.',
  },
  {
    icon: Wallet,
    title: 'Move money back',
    body: 'Need wallet funds? Move money from an eligible wallet back to your salary account in a few taps.',
  },
  {
    icon: Bell,
    title: 'Updates that matter',
    body: 'Get notified when salary lands, when a split finishes, and when a transfer needs attention.',
  },
  {
    icon: Lock,
    title: 'Secure by design',
    body: 'Identity checks gate money movement. Sensitive identifiers are masked and every action is auditable.',
  },
];

const example = [
  { label: 'Tithe', type: '10%', amount: '₦60,000', color: '#8B3DF5' },
  { label: 'Mum', type: 'Fixed', amount: '₦100,000', color: '#F5582A' },
  { label: 'Brother', type: 'Fixed', amount: '₦50,000', color: '#EC4899' },
  { label: 'Savings wallet', type: 'Fixed', amount: '₦200,000', color: '#22A447' },
];

export default function Landing() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="min-h-svh bg-white">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-ink-200/70 bg-white/85 backdrop-blur-lg">
        <div className="mx-auto flex h-[72px] max-w-6xl items-center justify-between px-4 sm:px-6">
          <Logo />
          <nav className="hidden items-center gap-1 md:flex" aria-label="Landing navigation">
            <a href="#how-it-works" className="rounded-lg px-3.5 py-2 text-sm font-medium text-ink-600 transition hover:bg-ink-50 hover:text-ink-900">
              How it works
            </a>
            <a href="#features" className="rounded-lg px-3.5 py-2 text-sm font-medium text-ink-600 transition hover:bg-ink-50 hover:text-ink-900">
              Features
            </a>
            <a href="#security" className="rounded-lg px-3.5 py-2 text-sm font-medium text-ink-600 transition hover:bg-ink-50 hover:text-ink-900">
              Security
            </a>
          </nav>
          <div className="flex items-center gap-2">
            {isAuthenticated ? (
              <ButtonLink to="/app" size="md" rightIcon={<ArrowRight className="size-4" />}>
                Go to dashboard
              </ButtonLink>
            ) : (
              <>
                <Link
                  to="/login"
                  className="inline-flex h-10 items-center rounded-xl px-4 text-sm font-medium text-ink-700 transition hover:bg-ink-100"
                >
                  Log in
                </Link>
                <ButtonLink to="/signup" size="md" className="hidden sm:inline-flex">
                  Create account
                </ButtonLink>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="absolute -right-40 -top-52 size-[640px] rounded-full bg-brand-100/70 blur-3xl" />
          <div className="absolute -left-40 top-40 size-[420px] rounded-full bg-brand-50 blur-3xl" />
        </div>
        <div className="relative mx-auto grid max-w-6xl gap-12 px-4 pb-20 pt-14 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:pb-28 lg:pt-20">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white/80 px-3.5 py-1.5 text-[13px] font-medium text-brand-700 shadow-sm">
              <Sparkles className="size-4" aria-hidden="true" /> Built for salaried people in Nigeria
            </span>
            <h1 className="text-balance mt-6 text-[38px] font-semibold leading-[1.08] tracking-[-0.035em] text-ink-900 sm:text-[54px]">
              Your salary, <span className="text-brand-500">split automatically.</span>
            </h1>
            <p className="mt-5 max-w-xl text-[17px] leading-7 text-ink-600">
              PaySplit routes your payday into savings wallets and transfers to the people you care about — using rules you set once. Every naira is accounted for, every cycle.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <ButtonLink to="/signup" size="lg" rightIcon={<ArrowRight className="size-4" />} className="sm:px-6">
                Create your free account
              </ButtonLink>
              <ButtonLink to="/login" size="lg" variant="secondary">
                Sign in to your account
              </ButtonLink>
            </div>
            <ul className="mt-8 flex flex-col gap-2.5 text-sm text-ink-600 sm:flex-row sm:flex-wrap sm:gap-x-6">
              {['No manual transfers', 'Works every payday', 'Free to get started'].map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <CheckCircle2 className="size-4 text-success-600" aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          {/* Product mock */}
          <div className="relative mx-auto w-full max-w-[520px]">
            <div className="absolute -inset-4 rounded-[36px] bg-gradient-to-br from-brand-100/70 via-white to-white blur-2xl" aria-hidden="true" />
            <div className="relative rounded-3xl border border-ink-200/80 bg-white p-5 shadow-hero sm:p-6" aria-hidden="true">
              <div className="rounded-2xl bg-gradient-to-br from-brand-600 to-brand-500 p-5 text-white">
                <div className="flex items-center justify-between">
                  <span className="text-[13px] font-medium text-white/80">Salary account balance</span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-medium">
                    <span className="size-1.5 rounded-full bg-emerald-300" /> Active
                  </span>
                </div>
                <p className="mt-2 text-3xl font-semibold tracking-[-0.02em]">₦240,000.00</p>
                <div className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-xs text-white/85">
                  <span>Sterling Bank · 2127247859</span>
                  <span>Next salary: 28 Dec</span>
                </div>
              </div>

              <div className="mt-5">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-ink-900">December split</p>
                  <span className="rounded-full bg-success-50 px-2.5 py-1 text-[11px] font-semibold text-success-700">Successful</span>
                </div>
                <p className="mt-1 text-xs text-ink-500">Salary received · ₦600,000.00</p>
                <ul className="mt-4 space-y-3">
                  {example.map((row) => (
                    <li key={row.label} className="flex items-center gap-3">
                      <span className="flex size-9 items-center justify-center rounded-xl text-xs font-bold" style={{ backgroundColor: `${row.color}1A`, color: row.color }}>
                        {row.label.charAt(0)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-[13px] font-medium text-ink-800">{row.label}</span>
                          <span className="text-[13px] font-semibold tabular-nums text-ink-900">{row.amount}</span>
                        </div>
                        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-ink-100">
                          <div className="h-full rounded-full" style={{ width: row.type === '10%' ? '60%' : row.label === 'Mum' ? '70%' : row.label === 'Brother' ? '35%' : '80%', backgroundColor: row.color }} />
                        </div>
                      </div>
                      <span className="w-10 text-right text-[11px] font-medium text-ink-400">{row.type}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-4 flex items-center justify-between rounded-xl bg-ink-50 px-4 py-3">
                  <span className="text-[13px] text-ink-600">Left in salary account</span>
                  <span className="text-sm font-semibold tabular-nums text-ink-900">₦190,000.00</span>
                </div>
              </div>
            </div>

            <div className="absolute -bottom-5 -left-4 hidden items-center gap-3 rounded-2xl border border-ink-200/80 bg-white px-4 py-3 shadow-pop sm:flex" aria-hidden="true">
              <span className="flex size-9 items-center justify-center rounded-xl bg-success-50 text-success-600">
                <BadgeCheck className="size-5" />
              </span>
              <div>
                <p className="text-[13px] font-semibold text-ink-900">4 rules ran in order</p>
                <p className="text-[11px] text-ink-500">Tithe → Mum → Brother → Savings</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Trust strip */}
      <section className="border-y border-ink-200/70 bg-ink-50/60">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-6 px-4 py-8 sm:px-6 md:grid-cols-4">
          {[
            { icon: ShieldCheck, label: 'BVN or NIN verification', sub: 'Powered by approved KYC providers' },
            { icon: Landmark, label: 'Dedicated salary account', sub: 'Get paid like a normal salary account' },
            { icon: Banknote, label: 'Kobo-accurate records', sub: 'Integer money handling, no rounding drift' },
            { icon: FileText, label: 'Receipts & statements', sub: 'Download CSV or PDF anytime' },
          ].map((item) => (
            <div key={item.label} className="flex items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white text-brand-600 shadow-sm">
                <item.icon className="size-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-semibold text-ink-900">{item.label}</p>
                <p className="mt-0.5 text-xs leading-5 text-ink-500">{item.sub}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="scroll-mt-24 py-20 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold uppercase tracking-[0.12em] text-brand-600">How it works</p>
            <h2 className="text-balance mt-3 text-[32px] font-semibold leading-tight tracking-[-0.025em] text-ink-900 sm:text-[40px]">
              Set it once. Payday takes care of itself.
            </h2>
            <p className="mt-4 text-base leading-7 text-ink-600">
              PaySplit turns your salary day into a set of predictable, automatic movements — with a clear record of what happened.
            </p>
          </div>
          <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step, index) => (
              <div key={step.title} className="relative rounded-2xl border border-ink-200/80 bg-white p-6 shadow-card">
                <span className="absolute right-5 top-5 text-[40px] font-semibold leading-none text-ink-100">{index + 1}</span>
                <span className="flex size-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                  <step.icon className="size-5" aria-hidden="true" />
                </span>
                <h3 className="mt-5 text-base font-semibold text-ink-900">{step.title}</h3>
                <p className="mt-2 text-sm leading-6 text-ink-600">{step.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Example split */}
      <section className="bg-ink-50/70 py-20 sm:py-24">
        <div className="mx-auto grid max-w-6xl gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:items-center">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.12em] text-brand-600">A payday example</p>
            <h2 className="text-balance mt-3 text-[32px] font-semibold leading-tight tracking-[-0.025em] text-ink-900 sm:text-[40px]">
              One salary. Four destinations. Zero spreadsheets.
            </h2>
            <p className="mt-4 text-base leading-7 text-ink-600">
              Tolu earns ₦600,000 a month. She sets rules: 10% to tithe, ₦100,000 to her mum, ₦50,000 to her brother, and ₦200,000 to savings. When her salary is confirmed, PaySplit runs the rules in priority order.
            </p>
            <ul className="mt-6 space-y-3 text-sm text-ink-700">
              {[
                'Percentage rules use the original confirmed salary as the base.',
                'If funds cannot cover a full rule, that rule is skipped — never half-paid.',
                'Anything left over stays safely in her salary account.',
              ].map((line) => (
                <li key={line} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success-600" aria-hidden="true" />
                  {line}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-3xl border border-ink-200/80 bg-white p-6 shadow-card sm:p-8">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-ink-400">Monthly salary</p>
                <p className="mt-1 text-3xl font-semibold tracking-[-0.02em] text-ink-900">₦600,000</p>
              </div>
              <span className="rounded-xl bg-brand-50 px-3 py-2 text-sm font-semibold text-brand-700">4 rules</span>
            </div>
            <div className="mt-6 flex h-3 overflow-hidden rounded-full bg-ink-100">
              <div className="h-full" style={{ width: '10%', backgroundColor: '#8B3DF5' }} />
              <div className="h-full" style={{ width: '16.67%', backgroundColor: '#F5582A' }} />
              <div className="h-full" style={{ width: '8.33%', backgroundColor: '#EC4899' }} />
              <div className="h-full" style={{ width: '33.33%', backgroundColor: '#22A447' }} />
            </div>
            <ul className="mt-6 divide-y divide-ink-100">
              {example.map((row) => (
                <li key={row.label} className="flex items-center justify-between gap-4 py-3.5">
                  <span className="flex items-center gap-3">
                    <span className="size-2.5 rounded-full" style={{ backgroundColor: row.color }} aria-hidden="true" />
                    <span>
                      <span className="block text-sm font-medium text-ink-900">{row.label}</span>
                      <span className="text-xs text-ink-500">{row.type === '10%' ? '10% of salary' : 'Fixed amount'}</span>
                    </span>
                  </span>
                  <span className="text-sm font-semibold tabular-nums text-ink-900">{row.amount}</span>
                </li>
              ))}
              <li className="flex items-center justify-between gap-4 py-3.5">
                <span className="flex items-center gap-3">
                  <span className="size-2.5 rounded-full bg-ink-300" aria-hidden="true" />
                  <span>
                    <span className="block text-sm font-medium text-ink-900">Remaining in salary account</span>
                    <span className="text-xs text-ink-500">31.67% stays put</span>
                  </span>
                </span>
                <span className="text-sm font-semibold tabular-nums text-ink-900">₦190,000</span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="scroll-mt-24 py-20 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold uppercase tracking-[0.12em] text-brand-600">Everything you need</p>
            <h2 className="text-balance mt-3 text-[32px] font-semibold leading-tight tracking-[-0.025em] text-ink-900 sm:text-[40px]">
              Built for real salary money
            </h2>
          </div>
          <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => (
              <div key={feature.title} className="rounded-2xl border border-ink-200/80 bg-white p-6 shadow-card transition hover:-translate-y-0.5 hover:shadow-pop">
                <span className="flex size-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                  <feature.icon className="size-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-base font-semibold text-ink-900">{feature.title}</h3>
                <p className="mt-2 text-sm leading-6 text-ink-600">{feature.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Security */}
      <section id="security" className="scroll-mt-24 bg-ink-900 py-20 text-white sm:py-24">
        <div className="mx-auto grid max-w-6xl gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:items-center">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-[13px] font-medium text-brand-200">
              <ShieldCheck className="size-4" aria-hidden="true" /> Security & compliance
            </span>
            <h2 className="text-balance mt-5 text-[32px] font-semibold leading-tight tracking-[-0.025em] sm:text-[40px]">
              Your money only moves when you are verified
            </h2>
            <p className="mt-4 text-base leading-7 text-white/70">
              Before any payout or wallet movement, PaySplit confirms your identity. Sensitive details stay masked, and every execution is tied back to your salary payment.
            </p>
            <div className="mt-8">
              <ButtonLink to="/signup" size="lg" rightIcon={<ArrowRight className="size-4" />}>
                Get started free
              </ButtonLink>
            </div>
          </div>
          <ul className="space-y-4">
            {[
              { icon: ShieldCheck, title: 'Identity verification (KYC)', body: 'Verify with your BVN or NIN, then a quick liveness check. Approved once, unlocked everywhere.' },
              { icon: Lock, title: 'Restricted actions stay locked', body: 'Unverified accounts can explore the dashboard, but cannot move money.' },
              { icon: FileText, title: 'Auditable records', body: 'Each split, transfer and wallet movement has a reference, a status and a receipt.' },
              { icon: BadgeCheck, title: 'No double allocation', body: 'A salary payment or pay cycle can never be split twice.' },
            ].map((item) => (
              <li key={item.title} className="flex items-start gap-4 rounded-2xl border border-white/10 bg-white/[0.04] p-5">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-500/20 text-brand-300">
                  <item.icon className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-[15px] font-semibold">{item.title}</p>
                  <p className="mt-1 text-sm leading-6 text-white/65">{item.body}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-600 to-brand-500 px-6 py-14 text-center text-white shadow-hero sm:px-12">
            <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-20 size-72 rounded-full bg-white/10 blur-2xl" />
            <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 -left-16 size-72 rounded-full bg-white/10 blur-2xl" />
            <h2 className="text-balance relative text-[30px] font-semibold leading-tight tracking-[-0.025em] sm:text-[38px]">
              Make payday automatic
            </h2>
            <p className="relative mx-auto mt-4 max-w-xl text-base leading-7 text-white/85">
              Create your account, set your rules, and let PaySplit handle the rest — every payday.
            </p>
            <div className="relative mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <ButtonLink to="/signup" size="lg" variant="white" rightIcon={<ArrowRight className="size-4" />}>
                Create your account
              </ButtonLink>
              <ButtonLink to="/login" size="lg" variant="ghost" className="text-white hover:bg-white/15 hover:text-white">
                I already have an account
              </ButtonLink>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-ink-200/70 py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 px-4 sm:px-6 md:flex-row">
          <div className="flex flex-col items-center gap-3 md:items-start">
            <Logo />
            <p className="max-w-xs text-center text-xs leading-5 text-ink-500 md:text-left">
              PaySplit helps salaried people split their income into savings and transfers automatically.
            </p>
          </div>
          <nav className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-ink-600" aria-label="Footer">
            <a href="#how-it-works" className="hover:text-ink-900">
              How it works
            </a>
            <a href="#features" className="hover:text-ink-900">
              Features
            </a>
            <a href="#security" className="hover:text-ink-900">
              Security
            </a>
            <Link to="/login" className="hover:text-ink-900">
              Log in
            </Link>
            <Link to="/signup" className="hover:text-ink-900">
              Create account
            </Link>
          </nav>
          <p className="text-xs text-ink-400">© {new Date().getFullYear()} PaySplit</p>
        </div>
      </footer>
    </div>
  );
}
