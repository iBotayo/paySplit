// Landing page.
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
  Split,
  Users,
  Wallet,
  Zap,
} from 'lucide-react';
import { LogoMark } from '../components/ui/Logo';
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
    body: 'See wallet balances, transfer status, receipts and statements. Every movement is recorded and searchable.',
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

/** Marketing landing page. */
export default function Landing() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="min-h-svh bg-[#0B0D10] text-white">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0B0D10]/85 backdrop-blur-xl">
        <div className="mx-auto flex h-[72px] max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="inline-flex items-center gap-2.5 rounded-lg" aria-label="Paysplit home">
            <LogoMark className="size-8" />
            <span className="text-[18px] font-medium leading-none tracking-[-0.01em] text-white">Paysplit</span>
          </Link>
          <nav className="hidden items-center gap-8 text-sm text-white/70 md:flex" aria-label="Landing navigation">
            <a href="#about" className="transition hover:text-white">
              About PaySplit
            </a>
            <a href="#features" className="transition hover:text-white">
              Features
            </a>
            <a href="#security" className="transition hover:text-white">
              Security
            </a>
          </nav>
          <div className="flex items-center gap-3 sm:gap-5">
            {isAuthenticated ? (
              <ButtonLink to="/app" size="md" rightIcon={<ArrowRight className="size-4" />}>
                Dashboard
              </ButtonLink>
            ) : (
              <>
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-white/85 transition hover:text-white"
                >
                  Login <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
                <ButtonLink to="/signup" size="md" className="px-5" rightIcon={<ArrowRight className="size-4" />}>
                  Get Started
                </ButtonLink>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="absolute left-0 top-1/2 size-[640px] -translate-y-1/2 rounded-full bg-[#33A7F5]/18 blur-[150px]" />
        </div>
        <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-4 pb-20 pt-14 sm:px-6 lg:grid-cols-[1fr_1.08fr] lg:pb-28 lg:pt-20">
          <div>
            <h1 className="text-balance text-[42px] font-bold leading-[1.05] tracking-[-0.03em] text-white sm:text-[54px] lg:text-[60px]">
              We automate<br />
              salary partitions<br />
              that ignite<br />
              financial clarity.
            </h1>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a
                href="#"
                className="inline-flex items-center gap-3 rounded-xl border border-white/15 bg-black px-4 py-2.5 text-white transition hover:bg-black/80"
                aria-label="Download on the App Store"
              >
                <svg viewBox="0 0 384 512" className="size-7 fill-white" aria-hidden="true">
                  <path d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-14.6 0-49.6-19.7-76.6-19.7C63.6 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 46.9 126.7 93.4 125.2 25.4-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.6 17.9 46.9-.7 78.9-82.5 91-119.3-56.8-24-66.5-90.3-66.5-91.9zM252.8 96.7c18.8-23.9 33.3-57.5 29.7-91.7-29.2 1.9-63.5 20.2-83.8 45.3-18.3 22.5-35.4 57.4-31.2 90.5 31.9 2.4 63-16.7 85.3-44.1z" />
                </svg>
                <span className="flex flex-col leading-tight">
                  <span className="text-[10px] text-white/70">Download on the</span>
                  <span className="text-sm font-semibold">App Store</span>
                </span>
              </a>
              <a
                href="#"
                className="inline-flex items-center gap-3 rounded-xl border border-white/15 bg-black px-4 py-2.5 text-white transition hover:bg-black/80"
                aria-label="Download on Google Play"
              >
                <svg viewBox="0 0 24 24" className="size-7" aria-hidden="true">
                  <polygon points="4,2 20,12 4,22" fill="url(#gp)" />
                  <defs>
                    <linearGradient id="gp" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#00C853" />
                      <stop offset="45%" stopColor="#FFD600" />
                      <stop offset="70%" stopColor="#FF3D00" />
                      <stop offset="100%" stopColor="#2962FF" />
                    </linearGradient>
                  </defs>
                </svg>
                <span className="flex flex-col leading-tight">
                  <span className="text-[10px] text-white/70">Download on the</span>
                  <span className="text-sm font-semibold">Google play</span>
                </span>
              </a>
            </div>
          </div>

          {/* Product mock: laptop with dashboard preview */}
          <div className="relative mx-auto w-full max-w-[620px]" aria-hidden="true">
            <div className="absolute -inset-6 rounded-[36px] bg-brand-500/20 blur-3xl" />
            <div className="relative rounded-[22px] border border-white/15 bg-gradient-to-b from-[#20262C] to-[#0F1215] p-2.5 shadow-[0_40px_120px_-24px_rgba(51,167,245,0.45)]">
              <div className="rounded-[14px] border border-white/10 bg-[#0E1216] p-2">
                <div className="rounded-xl bg-[#F5F7F9] p-4">
                  <div className="flex items-center justify-between text-[9px] text-ink-500">
                    <span className="inline-flex items-center gap-1 font-semibold text-ink-900">
                      <LogoMark className="size-3.5" /> Paysplit
                    </span>
                    <span className="hidden items-center gap-3 sm:flex">
                      <span className="font-medium text-ink-900">Dashboard</span>
                      <span>Transactions</span>
                      <span>Destination</span>
                      <span>Split Rules</span>
                    </span>
                    <span className="size-4 rounded-full bg-ink-200" />
                  </div>
                  <p className="mt-4 text-[11px] text-ink-500">Good Afternoon, Paul!</p>
                  <div className="mt-2 grid grid-cols-3 gap-2">
                    <div className="rounded-lg border border-ink-200 bg-white p-2">
                      <p className="text-[8px] text-ink-500">Salary Account Balance</p>
                      <p className="mt-0.5 text-[13px] font-semibold text-ink-900">₦850,000</p>
                    </div>
                    <div className="rounded-lg border border-ink-200 bg-white p-2">
                      <p className="text-[8px] text-ink-500">Split Allocation</p>
                      <p className="mt-0.5 text-[13px] font-semibold text-ink-900">₦612,500</p>
                    </div>
                    <div className="rounded-lg border border-ink-200 bg-white p-2">
                      <p className="text-[8px] text-ink-500">Next Split Run</p>
                      <p className="mt-0.5 text-[12px] font-semibold text-ink-900">Nov 25, 2026</p>
                    </div>
                  </div>
                  <div className="mt-2 grid grid-cols-[1.4fr_1fr] gap-2">
                    <div className="rounded-lg border border-ink-200 bg-white p-2.5">
                      <p className="text-[8px] text-ink-500">Salary Allocation &amp; Split Cash Flow</p>
                      <div className="mt-3 flex h-16 items-end gap-1.5">
                        {[38, 52, 30, 64, 74, 44, 58, 36, 50, 28].map((h, i) => (
                          <span
                            key={i}
                            className={i === 4 ? 'flex-1 rounded-t bg-brand-500' : 'flex-1 rounded-t bg-ink-200'}
                            style={{ height: `${h}%` }}
                          />
                        ))}
                      </div>
                    </div>
                    <div className="flex flex-col items-center rounded-lg border border-ink-200 bg-white p-2.5">
                      <p className="self-start text-[8px] text-ink-500">Salary Partition</p>
                      <div className="relative mt-2 flex size-[72px] items-center justify-center rounded-full border-[9px] border-brand-500/80">
                        <span className="text-[8px] text-ink-400">₦237,500</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className="mx-auto -mb-4 mt-2 h-3 w-full rounded-b-[16px] bg-gradient-to-b from-[#2A3036] to-[#15191D]" />
          </div>
        </div>
      </section>

      {/* Trust strip */}
      <section className="border-y border-white/10 bg-white/[0.02]">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-6 px-4 py-8 sm:px-6 md:grid-cols-4">
          {[
            { icon: ShieldCheck, label: 'BVN or NIN verification', sub: 'Powered by approved KYC providers' },
            { icon: Landmark, label: 'Dedicated salary account', sub: 'Get paid like a normal salary account' },
            { icon: Banknote, label: 'Kobo-accurate records', sub: 'Integer money handling, no rounding drift' },
            { icon: FileText, label: 'Receipts & statements', sub: 'Download CSV or PDF anytime' },
          ].map((item) => (
            <div key={item.label} className="flex items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05] text-brand-300">
                <item.icon className="size-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-semibold text-white">{item.label}</p>
                <p className="mt-0.5 text-xs leading-5 text-white/50">{item.sub}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section id="about" className="scroll-mt-24 py-20 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold uppercase tracking-[0.12em] text-brand-400">About PaySplit</p>
            <h2 className="text-balance mt-3 text-[32px] font-light leading-tight tracking-[-0.025em] text-white sm:text-[40px]">
              Set it once. Payday takes care of itself.
            </h2>
            <p className="mt-4 text-base leading-7 text-white/60">
              PaySplit turns your salary day into a set of predictable, automatic movements — with a clear record of what happened.
            </p>
          </div>
          <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step, index) => (
              <div key={step.title} className="relative rounded-2xl border border-white/10 bg-white/[0.04] p-6">
                <span className="absolute right-5 top-5 text-[40px] font-semibold leading-none text-white/10">{index + 1}</span>
                <span className="flex size-11 items-center justify-center rounded-xl bg-brand-500/15 text-brand-300">
                  <step.icon className="size-5" aria-hidden="true" />
                </span>
                <h3 className="mt-5 text-base font-semibold text-white">{step.title}</h3>
                <p className="mt-2 text-sm leading-6 text-white/60">{step.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Example split */}
      <section className="border-y border-white/10 bg-white/[0.02] py-20 sm:py-24">
        <div className="mx-auto grid max-w-6xl gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:items-center">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.12em] text-brand-400">A payday example</p>
            <h2 className="text-balance mt-3 text-[32px] font-light leading-tight tracking-[-0.025em] text-white sm:text-[40px]">
              One salary. Four destinations. Zero spreadsheets.
            </h2>
            <p className="mt-4 text-base leading-7 text-white/60">
              Tolu earns ₦600,000 a month. She sets rules: 10% to tithe, ₦100,000 to her mum, ₦50,000 to her brother, and ₦200,000 to savings. When her salary is confirmed, PaySplit runs the rules in priority order.
            </p>
            <ul className="mt-6 space-y-3 text-sm text-white/75">
              {[
                'Percentage rules use the original confirmed salary as the base.',
                'If funds cannot cover a full rule, that rule is skipped — never half-paid.',
                'Anything left over stays safely in her salary account.',
              ].map((line) => (
                <li key={line} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-brand-400" aria-hidden="true" />
                  {line}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-6 sm:p-8">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-white/40">Monthly salary</p>
                <p className="mt-1 text-3xl font-semibold tracking-[-0.02em] text-white">₦600,000</p>
              </div>
              <span className="rounded-xl bg-brand-500/15 px-3 py-2 text-sm font-semibold text-brand-300">4 rules</span>
            </div>
            <div className="mt-6 flex h-3 overflow-hidden rounded-full bg-white/10">
              <div className="h-full" style={{ width: '10%', backgroundColor: '#8B3DF5' }} />
              <div className="h-full" style={{ width: '16.67%', backgroundColor: '#F5582A' }} />
              <div className="h-full" style={{ width: '8.33%', backgroundColor: '#EC4899' }} />
              <div className="h-full" style={{ width: '33.33%', backgroundColor: '#22A447' }} />
            </div>
            <ul className="mt-6 divide-y divide-white/10">
              {example.map((row) => (
                <li key={row.label} className="flex items-center justify-between gap-4 py-3.5">
                  <span className="flex items-center gap-3">
                    <span className="size-2.5 rounded-full" style={{ backgroundColor: row.color }} aria-hidden="true" />
                    <span>
                      <span className="block text-sm font-medium text-white">{row.label}</span>
                      <span className="text-xs text-white/50">{row.type === '10%' ? '10% of salary' : 'Fixed amount'}</span>
                    </span>
                  </span>
                  <span className="text-sm font-semibold tabular-nums text-white">{row.amount}</span>
                </li>
              ))}
              <li className="flex items-center justify-between gap-4 py-3.5">
                <span className="flex items-center gap-3">
                  <span className="size-2.5 rounded-full bg-white/40" aria-hidden="true" />
                  <span>
                    <span className="block text-sm font-medium text-white">Remaining in salary account</span>
                    <span className="text-xs text-white/50">31.67% stays put</span>
                  </span>
                </span>
                <span className="text-sm font-semibold tabular-nums text-white">₦190,000</span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="scroll-mt-24 py-20 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold uppercase tracking-[0.12em] text-brand-400">Everything you need</p>
            <h2 className="text-balance mt-3 text-[32px] font-light leading-tight tracking-[-0.025em] text-white sm:text-[40px]">
              Built for real salary money
            </h2>
          </div>
          <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => (
              <div key={feature.title} className="rounded-2xl border border-white/10 bg-white/[0.04] p-6 transition hover:-translate-y-0.5 hover:border-brand-400/40">
                <span className="flex size-11 items-center justify-center rounded-xl bg-brand-500/15 text-brand-300">
                  <feature.icon className="size-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-base font-semibold text-white">{feature.title}</h3>
                <p className="mt-2 text-sm leading-6 text-white/60">{feature.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Security */}
      <section id="security" className="scroll-mt-24 border-t border-white/10 bg-white/[0.02] py-20 sm:py-24">
        <div className="mx-auto grid max-w-6xl gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:items-center">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.05] px-3.5 py-1.5 text-[13px] font-medium text-brand-200">
              <ShieldCheck className="size-4" aria-hidden="true" /> Security &amp; compliance
            </span>
            <h2 className="text-balance mt-5 text-[32px] font-light leading-tight tracking-[-0.025em] text-white sm:text-[40px]">
              Your money only moves when you are verified
            </h2>
            <p className="mt-4 text-base leading-7 text-white/60">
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
                  <p className="text-[15px] font-semibold text-white">{item.title}</p>
                  <p className="mt-1 text-sm leading-6 text-white/60">{item.body}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-600 to-[#1B7FD1] px-6 py-14 text-center text-white shadow-hero sm:px-12">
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
      <footer className="border-t border-white/10 py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 px-4 sm:px-6 md:flex-row">
          <div className="flex flex-col items-center gap-3 md:items-start">
            <span className="inline-flex items-center gap-2.5">
              <LogoMark className="size-7" />
              <span className="text-[18px] font-medium text-white">Paysplit</span>
            </span>
            <p className="max-w-xs text-center text-xs leading-5 text-white/50 md:text-left">
              Paysplit helps salaried people split their income into savings and transfers automatically.
            </p>
          </div>
          <nav className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-white/60" aria-label="Footer">
            <a href="#about" className="hover:text-white">
              About PaySplit
            </a>
            <a href="#features" className="hover:text-white">
              Features
            </a>
            <a href="#security" className="hover:text-white">
              Security
            </a>
            <Link to="/login" className="hover:text-white">
              Login
            </Link>
            <Link to="/signup" className="hover:text-white">
              Get Started
            </Link>
          </nav>
          <p className="text-xs text-white/40">© {new Date().getFullYear()} Paysplit</p>
        </div>
      </footer>
    </div>
  );
}
