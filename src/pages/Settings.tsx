// Settings page.
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  Check,
  ChevronRight,
  Eye,
  EyeOff,
  Lock,
  LogOut,
  Trash2,
  Wallet as WalletIcon,
} from 'lucide-react';
import { api, errorMessage, tokenStore } from '../lib/api';
import { useAuth } from '../lib/auth';
import { cn } from '../lib/cn';
import { digitsOnly } from '../lib/validation';
import { PASSWORD_RULES, passwordValid } from '../lib/validation';
import { formatDate, formatDateTime, formatMoney, kycStatusLabel } from '../lib/format';
import type { Income, ProfileResponse, Wallet } from '../lib/types';
import { PageHeader } from '../components/PageHeader';
import { Avatar } from '../components/ui/Avatar';
import { Badge } from '../components/ui/Badge';
import { Button, ButtonLink } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Switch } from '../components/ui/Switch';
import { CopyButton } from '../components/ui/CopyButton';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { ErrorState, InlineAlert, Skeleton } from '../components/ui/States';
import { IncomeForm } from '../components/forms/IncomeForm';
import { useToast } from '../components/ui/Toast';

const TOPIC_ORDER = ['salaryReceived', 'splitCompleted', 'transferUpdates', 'accountUpdates'];
const TOPIC_LABELS: Record<string, string> = {
  salaryReceived: 'Salary received',
  splitCompleted: 'Split completed',
  transferUpdates: 'Transfer updates',
  accountUpdates: 'Account & security updates',
};
const CHANNELS: Array<{ key: 'push' | 'sms' | 'email'; label: string }> = [
  { key: 'push', label: 'Push Notifications' },
  { key: 'sms', label: 'SMS Alerts' },
  { key: 'email', label: 'Email Notifications' },
];

/** Settings page. */
export default function Settings() {
  const { refresh } = useAuth();
  const queryClient = useQueryClient();

  const profileQ = useQuery({
    queryKey: ['profile'],
    queryFn: () => api<ProfileResponse>('/users/me/profile'),
  });
  const walletsQ = useQuery({
    queryKey: ['wallets'],
    queryFn: () => api<Wallet[]>('/wallets'),
  });

  const profile = profileQ.data;

  const handleProfileUpdated = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['profile'] }),
      queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
    ]);
    await refresh();
  };

  return (
    <div>
      <PageHeader
        title="Profile & Setting"
        breadcrumb={[{ label: 'Dashboard', to: '/app' }, { label: 'Profile & Setting' }]}
      />

      {profileQ.isLoading ? (
        <div className="grid gap-5 lg:grid-cols-[300px_minmax(0,1fr)]">
          <Skeleton className="h-[420px] w-full rounded-3xl" />
          <div className="space-y-5">
            <Skeleton className="h-64 w-full rounded-3xl" />
            <Skeleton className="h-64 w-full rounded-3xl" />
          </div>
        </div>
      ) : profileQ.isError || !profile ? (
        <ErrorState error={profileQ.error} onRetry={() => profileQ.refetch()} title="We could not load your settings" />
      ) : (
        <div className="grid items-start gap-5 lg:grid-cols-[300px_minmax(0,1fr)]">
          {/* Left summary column */}
          <aside className="space-y-4">
            <ProfileSummaryCard profile={profile} onUpdated={handleProfileUpdated} />
            <AccountDetailsCard profile={profile} />
            <WalletsCard wallets={walletsQ.data} loading={walletsQ.isLoading} />
            <HelpCard />
          </aside>

          {/* Right column: all sections stacked, like the design */}
          <div className="min-w-0 space-y-5">
            <ProfileTab profile={profile} onUpdated={handleProfileUpdated} />
            <SalaryTab profile={profile} onUpdated={() => queryClient.invalidateQueries({ queryKey: ['profile'] })} />
            <NotificationsTab
              key={JSON.stringify(profile.notificationPreferences)}
              profile={profile}
              onUpdated={() => queryClient.invalidateQueries({ queryKey: ['profile'] })}
            />
            <SecurityTab
              profile={profile}
              onUpdated={async () => {
                await queryClient.invalidateQueries({ queryKey: ['profile'] });
                await refresh();
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}

/* ----------------------------- Left summary cards ---------------------------- */

function ProfileSummaryCard({ profile, onUpdated }: { profile: ProfileResponse; onUpdated: () => Promise<void> }) {
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  async function uploadPhoto(file: File | null) {
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      toast.error('Unsupported image', 'Choose a PNG, JPG or WebP image.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image too large', 'Profile pictures must be 5MB or smaller.');
      return;
    }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('image', file);
      await api('/users/me/profile-image', { method: 'PUT', formData: fd });
      await onUpdated();
      toast.success('Profile picture updated');
    } catch (error) {
      toast.error('Could not upload picture', errorMessage(error));
    } finally {
      setUploading(false);
    }
  }

  async function removePhoto() {
    setUploading(true);
    try {
      await api('/users/me/profile-image', { method: 'DELETE' });
      await onUpdated();
      toast.success('Profile picture removed');
    } catch (error) {
      toast.error('Could not remove picture', errorMessage(error));
    } finally {
      setUploading(false);
    }
  }

  return (
    <section className="rounded-2xl border border-ink-200/70 bg-gradient-to-b from-[#EAF6FF] via-[#F6FBFF] to-white p-5">
      <div className="flex items-center gap-4">
        <Avatar
          firstName={profile.user.firstName}
          lastName={profile.user.lastName}
          src={profile.user.profileImageUrl}
          size="lg"
          className="size-[64px] text-xl"
        />
        <div className="min-w-0">
          <p className="truncate text-xl font-medium leading-tight text-ink-900">
            {profile.user.firstName} {profile.user.lastName}
          </p>
          <p className="mt-1 text-[13px] text-ink-500">Tier {profile.tier}</p>
        </div>
      </div>

      <dl className="mt-5 space-y-2.5 text-[13px]">
        <div className="flex items-center justify-between gap-3">
          <dt className="text-ink-500">Account ID:</dt>
          <dd className="flex min-w-0 items-center gap-1 font-medium text-ink-900">
            <span className="truncate tabular-nums">{profile.accountId}</span>
            <CopyButton value={profile.accountId} label="Copy account ID" iconOnly className="size-7 hover:bg-white" />
          </dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt className="text-ink-500">Member since:</dt>
          <dd className="font-medium text-ink-900">{formatDate(profile.memberSince, 'day')}</dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt className="text-ink-500">Status:</dt>
          <dd>
            <Link to="/app/kyc" aria-label="Open identity verification">
              <Badge tone={profile.user.kycStatus === 'approved' ? 'success' : 'pending'} dot>
                {kycStatusLabel(profile.user.kycStatus)}
              </Badge>
            </Link>
          </dd>
        </div>
      </dl>

      <div className="mt-5 space-y-2">
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={uploading}
          className="h-11 w-full rounded-xl border border-brand-500 text-sm font-medium text-brand-500 transition hover:bg-brand-50 disabled:opacity-60"
        >
          {uploading ? 'Uploading…' : 'Change profile photo'}
        </button>
        {profile.user.profileImageUrl && (
          <button
            type="button"
            onClick={removePhoto}
            disabled={uploading}
            className="inline-flex w-full items-center justify-center gap-1.5 text-xs font-medium text-ink-500 transition hover:text-danger-600"
          >
            <Trash2 className="size-3.5" aria-hidden="true" /> Remove photo
          </button>
        )}
        <input
          ref={fileRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="sr-only"
          onChange={(e) => {
            void uploadPhoto(e.target.files?.[0] || null);
            e.target.value = '';
          }}
        />
      </div>
    </section>
  );
}

function AccountDetailsCard({ profile }: { profile: ProfileResponse }) {
  return (
    <section className="rounded-2xl border border-ink-200/70 bg-white p-5">
      <h2 className="text-[17px] font-medium text-ink-900">Account Details</h2>
      <div className="mt-4 rounded-xl border border-ink-200 p-4">
        <div className="flex items-start justify-between gap-3">
          <p className="text-xs text-ink-500">Account Number:</p>
          {profile.salaryAccount.accountNumber && (
            <CopyButton value={profile.salaryAccount.accountNumber} label="Copy account number" iconOnly className="size-7" />
          )}
        </div>
        <p className="mt-1 text-[26px] font-medium leading-none tracking-[-0.01em] tabular-nums text-ink-900">
          {profile.salaryAccount.accountNumber || '—'}
        </p>
        <p className="mt-4 text-xs text-ink-500">Account Name:</p>
        <p className="mt-0.5 text-[13px] font-medium text-ink-900">{profile.salaryAccount.accountName}</p>
        <p className="mt-3 text-xs text-ink-500">Bank Name:</p>
        <p className="mt-0.5 text-[13px] font-medium text-ink-900">{profile.salaryAccount.bankName || 'Pending'}</p>
      </div>
    </section>
  );
}

function WalletsCard({ wallets, loading }: { wallets?: Wallet[]; loading: boolean }) {
  return (
    <section className="rounded-2xl border border-ink-200/70 bg-white p-5">
      <h2 className="text-[17px] font-medium text-ink-900">Wallets</h2>
      {loading ? (
        <div className="mt-3 space-y-2">
          <Skeleton className="h-12 w-full rounded-xl" />
          <Skeleton className="h-12 w-full rounded-xl" />
        </div>
      ) : !wallets || wallets.length === 0 ? (
        <p className="mt-3 text-[13px] leading-5 text-ink-500">
          No wallets yet.{' '}
          <Link to="/app/wallets/new" className="font-medium text-brand-600 hover:underline">
            Create a wallet
          </Link>
        </p>
      ) : (
        <ul className="mt-2 divide-y divide-ink-100">
          {wallets.slice(0, 4).map((wallet) => (
            <li key={wallet.id}>
              <Link
                to={`/app/wallets/${wallet.id}`}
                className="group flex items-center gap-3 py-3 focus-visible:outline-none"
              >
                <span
                  className="flex size-9 shrink-0 items-center justify-center rounded-xl text-white"
                  style={{ backgroundColor: wallet.accentHex || '#33A7F5' }}
                  aria-hidden="true"
                >
                  <WalletIcon className="size-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-medium text-ink-900">{wallet.name}</span>
                  <span className="block truncate text-[11px] text-ink-500">{wallet.category?.name || 'Wallet'}</span>
                </span>
                <span className="shrink-0 text-[13px] font-semibold tabular-nums text-ink-900">
                  {formatMoney(wallet.balance, wallet.currency, { decimals: false })}
                </span>
                <ChevronRight className="size-4 shrink-0 text-ink-400 transition group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function HelpCard() {
  return (
    <section className="rounded-2xl border border-ink-200/70 bg-white p-5">
      <h2 className="text-[17px] font-medium text-ink-900">Here to help</h2>
      <div className="mt-3 rounded-xl border border-ink-200 p-4">
        <p className="text-[13px] leading-5 text-ink-500">
          Contacting support from the app is not available yet. Check your notifications for account and service updates.
        </p>
        <Link to="/app/notifications" className="mt-3 inline-flex items-center gap-1 text-[13px] font-medium text-brand-500 hover:underline">
          View notifications <span aria-hidden="true">→</span>
        </Link>
      </div>
    </section>
  );
}

/* --------------------------------- Profile --------------------------------- */

function ProfileTab({ profile, onUpdated }: { profile: ProfileResponse; onUpdated: () => Promise<void> }) {
  const toast = useToast();
  const [firstName, setFirstName] = useState(profile.user.firstName);
  const [lastName, setLastName] = useState(profile.user.lastName);
  const [phone, setPhone] = useState(profile.user.phoneNumber || '');
  const [errors, setErrors] = useState<{ firstName?: string; lastName?: string; phone?: string; form?: string }>({});
  const [saving, setSaving] = useState(false);

  const locked = profile.namesLocked;
  const email = profile.user.email;
  const dirty =
    firstName.trim() !== profile.user.firstName ||
    lastName.trim() !== profile.user.lastName ||
    (phone.trim() || '') !== (profile.user.phoneNumber || '');

  async function saveDetails(event: FormEvent) {
    event.preventDefault();
    const next: typeof errors = {};
    if (!firstName.trim()) next.firstName = 'Enter your first name.';
    if (!lastName.trim()) next.lastName = 'Enter your last name.';
    const digits = digitsOnly(phone);
    if (phone.trim() && (digits.length < 7 || digits.length > 15)) next.phone = 'Enter a valid phone number, including country code if outside your country.';
    setErrors(next);
    if (Object.keys(next).length) return;

    setSaving(true);
    try {
      await api('/users/me', {
        method: 'PATCH',
        body: {
          ...(locked ? {} : { firstName: firstName.trim(), lastName: lastName.trim() }),
          phoneNumber: phone.trim(),
        },
      });
      toast.success('Profile updated', 'Your personal details are saved.');
      await onUpdated();
    } catch (error) {
      setErrors({ form: errorMessage(error) });
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="card p-5 sm:p-6">
      <h2 className="text-[17px] font-medium text-ink-900">Personal details</h2>
      <form onSubmit={saveDetails} noValidate className="mt-5 space-y-4">
        {errors.form && (
          <div className="flex items-start gap-2.5 rounded-xl border border-danger-500/20 bg-danger-50 px-4 py-3 text-[13px] leading-5 text-danger-700" role="alert">
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>{errors.form}</span>
          </div>
        )}
        {locked && (
          <div className="flex items-start gap-2.5 rounded-xl bg-ink-50 px-4 py-3 text-[13px] leading-5 text-ink-600">
            <Lock className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>Your first and last name are locked because your identity is approved. Contact support if they need to change.</span>
          </div>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="First name"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            error={errors.firstName}
            disabled={locked}
            autoComplete="given-name"
            required
          />
          <Input
            label="Last name"
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
            error={errors.lastName}
            disabled={locked}
            autoComplete="family-name"
            required
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Email address"
            type="email"
            value={email}
            disabled
            readOnly
            hint="Email is used to sign in and cannot be changed here."
          />
          <Input
            label="Phone Number"
            type="tel"
            autoComplete="tel"
            placeholder="+2348031234567"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            error={errors.phone}
            hint="Include your country code, like +234, if your number is outside your country."
          />
        </div>
        <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:justify-end">
          <Button
            variant="secondary"
            type="button"
            disabled={!dirty || saving}
            onClick={() => {
              setFirstName(profile.user.firstName);
              setLastName(profile.user.lastName);
              setPhone(profile.user.phoneNumber || '');
              setErrors({});
            }}
          >
            Reset
          </Button>
          <Button type="submit" loading={saving} disabled={!dirty} className="sm:min-w-[150px]">
            {saving ? 'Saving…' : 'Save Changes'}
          </Button>
        </div>
      </form>
    </section>
  );
}

/* --------------------------------- Salary --------------------------------- */

function SalaryTab({ profile, onUpdated }: { profile: ProfileResponse; onUpdated: () => void }) {
  const toast = useToast();
  const account = profile.salaryAccount;
  const active = account.status === 'active';
  const rows =
    account.accounts && account.accounts.length > 0
      ? account.accounts
      : account.accountNumber
        ? [{ bankName: account.bankName || 'Bank', accountNumber: account.accountNumber, accountName: account.accountName }]
        : [];

  return (
    <div className="space-y-5">
      <section className="card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[17px] font-medium text-ink-900">Dedicated salary account</h2>
            <p className="mt-1 text-[13px] text-ink-500">Share these details with your employer or payroll team.</p>
          </div>
          <Badge tone={active ? 'success' : account.status === 'pending' ? 'pending' : account.status === 'failed' ? 'danger' : 'neutral'} dot>
            {active ? 'Active' : account.status === 'not_issued' ? 'Not issued yet' : kycStatusLabel(account.status)}
          </Badge>
        </div>

        {!active ? (
          <div className="mt-4 space-y-3">
            <InlineAlert
              tone={account.status === 'failed' ? 'danger' : 'info'}
              title={account.status === 'failed' ? 'We could not create your salary account' : account.status === 'pending' ? 'Your salary account is being created' : 'Your salary account is not issued yet'}
            >
              {account.status === 'failed'
                ? 'Check your verification details or try again from the verification page.'
                : account.status === 'pending'
                  ? 'Our banking partner is setting it up. Account details will appear here when ready.'
                  : 'PaySplit issues your salary account after identity verification is approved.'}
            </InlineAlert>
            {!profile.user.kycStatus || profile.user.kycStatus !== 'approved' ? (
              <ButtonLink to="/app/kyc" size="sm">
                Continue verification
              </ButtonLink>
            ) : (
              <ButtonLink to="/app/kyc" size="sm" variant="secondary">
                Open verification
              </ButtonLink>
            )}
          </div>
        ) : (
          <ul className="mt-4 space-y-3">
            {rows.map((row) => (
              <li key={row.accountNumber} className="rounded-xl border border-ink-200 bg-ink-50/50 p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-ink-400">{row.bankName}</p>
                    <p className="mt-1 text-lg font-semibold tracking-[0.03em] tabular-nums text-ink-900">{row.accountNumber}</p>
                    <p className="mt-0.5 text-[13px] text-ink-500">{row.accountName || account.accountName}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <CopyButton
                      value={row.accountNumber}
                      label="Copy number"
                      className="border border-ink-200 bg-white"
                      onCopied={(ok) => toast[ok ? 'success' : 'error'](ok ? 'Account number copied' : 'Could not copy')}
                    />
                    <CopyButton
                      value={`PaySplit Salary Account\nAccount name: ${row.accountName || account.accountName}\nBank: ${row.bankName}\nAccount number: ${row.accountNumber}`}
                      label="Copy all details"
                      className="border border-ink-200 bg-white"
                      onCopied={(ok) => toast[ok ? 'success' : 'error'](ok ? 'Account details copied' : 'Could not copy')}
                    />
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}

        {account.actionRequired === 'add_bvn_or_nin' && (
          <InlineAlert tone="warning" className="mt-4" title="Action needed on your salary account">
            Add a BVN or NIN so our banking partner can issue or keep your salary account active.{' '}
            <Link to="/app/kyc" className="font-semibold underline underline-offset-2">
              Add BVN or NIN
            </Link>
          </InlineAlert>
        )}

        <p className="mt-4 text-xs leading-5 text-ink-500">
          Your salary account is the primary funding source for PaySplit. Salary received, allocations and remaining salary are tracked separately.
        </p>
      </section>

      <section className="card p-5 sm:p-6">
        <h2 className="text-[17px] font-medium text-ink-900">Salary Income Source</h2>
        <p className="mt-1 text-[13px] text-ink-500">
          Set your employer, expected monthly salary and the day your salary normally arrives.
        </p>
        <div className="mt-5">
          <IncomeForm
            initial={profile.income}
            submitLabel="Save Changes"
            onSaved={(_income: Income | null) => {
              onUpdated();
            }}
          />
        </div>
      </section>
    </div>
  );
}

/* ------------------------------ Notifications ------------------------------ */

function NotificationsTab({ profile, onUpdated }: { profile: ProfileResponse; onUpdated: () => void }) {
  const toast = useToast();
  const saved = profile.notificationPreferences.preferences;
  const topics = profile.notificationPreferences.topics || {};
  const [prefs, setPrefs] = useState(saved);
  const [channel, setChannel] = useState<'push' | 'sms' | 'email'>('push');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const topicKeys = useMemo(() => {
    const keys = Object.keys(saved.email || saved.push || saved.sms || {});
    return [...TOPIC_ORDER.filter((k) => keys.includes(k)), ...keys.filter((k) => !TOPIC_ORDER.includes(k))];
  }, [saved]);

  const dirty = JSON.stringify(prefs) !== JSON.stringify(saved);

  function toggle(target: 'email' | 'push' | 'sms', topic: string, value: boolean) {
    setPrefs((prev) => ({
      ...prev,
      [target]: { ...(prev[target] || {}), [topic]: value },
    }));
  }

  async function save() {
    setSaving(true);
    setError(null);
    try {
      await api('/users/me/notification-preferences', {
        method: 'PUT',
        body: { push: prefs.push, sms: prefs.sms, email: prefs.email },
      });
      await Promise.all([onUpdated(), Promise.resolve()]);
      toast.success('Notification preferences saved');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  useEffect(() => {
    setPrefs(saved);
  }, [saved]);

  const activeChannelLabel = CHANNELS.find((c) => c.key === channel)?.label || 'Notifications';

  return (
    <section className="card p-5 sm:p-6">
      <h2 className="text-[17px] font-medium text-ink-900">Notifications</h2>
      <p className="mt-1 text-[13px] text-ink-500">Choose which optional updates you receive, and on which channels.</p>

      <div className="mt-4 inline-flex w-fit flex-wrap items-center rounded-full bg-ink-100 p-1" role="tablist" aria-label="Notification channel">
        {CHANNELS.map((item) => (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={channel === item.key}
            onClick={() => setChannel(item.key)}
            className={cn(
              'inline-flex h-8 items-center rounded-full px-4 text-[13px] font-medium transition',
              channel === item.key ? 'bg-white text-ink-900 shadow-sm' : 'text-ink-500 hover:text-ink-900',
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      <p className="mt-3 rounded-xl bg-brand-50 px-4 py-3 text-[13px] leading-5 text-brand-800">
        Only email is delivered today. Your push and SMS choices are saved and will apply when those channels launch. Changing preferences never changes the execution or status of your transactions.
      </p>

      {error && (
        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-danger-500/20 bg-danger-50 px-4 py-3 text-[13px] leading-5 text-danger-700" role="alert">
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <ul className="mt-3 divide-y divide-ink-100">
        {topicKeys.map((topic) => (
          <li key={topic} className="flex items-center justify-between gap-4 py-3.5">
            <div className="min-w-0">
              <p className="text-sm font-medium text-ink-900">{TOPIC_LABELS[topic] || topic}</p>
              <p className="mt-0.5 text-xs leading-5 text-ink-500">{topics[topic] || 'Updates about your account and money.'}</p>
            </div>
            <Switch
              checked={!!prefs[channel]?.[topic]}
              onChange={(value) => toggle(channel, topic, value)}
              label={`${TOPIC_LABELS[topic] || topic} via ${activeChannelLabel}`}
            />
          </li>
        ))}
      </ul>

      <div className="mt-4 flex flex-col gap-3 border-t border-ink-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-start gap-2 text-xs leading-5 text-ink-500">
          <Lock className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          Mandatory security, legal, compliance and service notices are always sent and cannot be switched off. Duplicate notifications for the same event are avoided.
        </p>
        <div className="flex shrink-0 gap-2">
          <Button variant="secondary" onClick={() => setPrefs(saved)} disabled={!dirty || saving}>
            Reset
          </Button>
          <Button onClick={save} loading={saving} disabled={!dirty}>
            {saving ? 'Saving…' : 'Save preferences'}
          </Button>
        </div>
      </div>
    </section>
  );
}

/* --------------------------------- Security -------------------------------- */

function SecurityTab({ profile, onUpdated }: { profile: ProfileResponse; onUpdated: () => Promise<void> }) {
  const toast = useToast();
  const navigate = useNavigate();
  const { signOut } = useAuth();
  const [showForm, setShowForm] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [show, setShow] = useState(false);
  const [errors, setErrors] = useState<{ currentPassword?: string; newPassword?: string; confirmPassword?: string; form?: string }>({});
  const [saving, setSaving] = useState(false);
  const [signOutOpen, setSignOutOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const checks = useMemo(() => PASSWORD_RULES.map((rule) => ({ ...rule, passed: rule.test(newPassword) })), [newPassword]);

  async function changePassword(event: FormEvent) {
    event.preventDefault();
    const next: typeof errors = {};
    if (!currentPassword) next.currentPassword = 'Enter your current password.';
    if (!newPassword) next.newPassword = 'Enter a new password.';
    else if (!passwordValid(newPassword)) next.newPassword = 'Your new password does not meet all requirements.';
    if (!confirmPassword) next.confirmPassword = 'Confirm your new password.';
    else if (newPassword !== confirmPassword) next.confirmPassword = 'Passwords do not match.';
    setErrors(next);
    if (Object.keys(next).length) return;

    setSaving(true);
    try {
      const res = await api<{ accessToken?: string }>('/auth/password/change', {
        method: 'POST',
        body: { currentPassword, newPassword, confirmPassword },
      });
      if (res?.accessToken) tokenStore.set(res.accessToken);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      await onUpdated();
      toast.success('Password changed', 'Other sessions were signed out. Your current session stays active.');
    } catch (error) {
      setErrors({ form: errorMessage(error) });
    } finally {
      setSaving(false);
    }
  }

  async function signOutEverywhere() {
    setSigningOut(true);
    await signOut(true);
    setSigningOut(false);
    setSignOutOpen(false);
    navigate('/login', { replace: true });
  }

  function closePasswordForm() {
    setShowForm(false);
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setErrors({});
  }

  return (
    <div className="space-y-5">
      <section className="card p-5 sm:p-6">
        <h2 className="text-[17px] font-medium text-ink-900">Security</h2>
        <div className="mt-4 flex flex-col gap-3 rounded-xl border border-ink-200 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-sm font-medium text-ink-900">Password</p>
            <p className="mt-0.5 text-xs text-ink-500">
              {profile.security.passwordLastUpdated
                ? `Last updated ${formatDateTime(profile.security.passwordLastUpdated)}`
                : 'Choose a strong password you do not use elsewhere.'}
            </p>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => (showForm ? closePasswordForm() : setShowForm(true))}
            className="shrink-0 border-brand-300 text-brand-600 hover:bg-brand-50 hover:text-brand-700"
          >
            {showForm ? 'Close' : 'Change password'}
          </Button>
        </div>

        {showForm && (
          <form onSubmit={changePassword} noValidate className="mt-5 space-y-4">
            {errors.form && (
              <div className="flex items-start gap-2.5 rounded-xl border border-danger-500/20 bg-danger-50 px-4 py-3 text-[13px] leading-5 text-danger-700" role="alert">
                <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>{errors.form}</span>
              </div>
            )}
            <Input
              label="Current password"
              type={show ? 'text' : 'password'}
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              error={errors.currentPassword}
              leftIcon={<Lock className="size-4" aria-hidden="true" />}
              required
              rightSlot={
                <button
                  type="button"
                  onClick={() => setShow((v) => !v)}
                  className="inline-flex size-9 items-center justify-center rounded-lg text-ink-400 transition hover:bg-ink-100 hover:text-ink-700"
                  aria-label={show ? 'Hide passwords' : 'Show passwords'}
                >
                  {show ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
                </button>
              }
            />
            <Input
              label="New password"
              type={show ? 'text' : 'password'}
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              error={errors.newPassword}
              leftIcon={<Lock className="size-4" aria-hidden="true" />}
              required
            />
            <ul className="grid grid-cols-1 gap-x-4 gap-y-1.5 rounded-xl bg-ink-50 p-4 sm:grid-cols-2" aria-label="Password requirements">
              {checks.map((check) => (
                <li key={check.key} className={cn('flex items-center gap-2 text-[13px]', check.passed ? 'text-success-700' : 'text-ink-500')}>
                  <span className={cn('flex size-4 items-center justify-center rounded-full', check.passed ? 'bg-success-100' : 'border border-ink-300 bg-white')}>
                    {check.passed && <Check className="size-3" aria-hidden="true" />}
                  </span>
                  {check.label}
                </li>
              ))}
            </ul>
            <Input
              label="Confirm new password"
              type={show ? 'text' : 'password'}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              error={errors.confirmPassword}
              leftIcon={<Lock className="size-4" aria-hidden="true" />}
              required
            />
            <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:justify-end">
              <Button variant="secondary" type="button" onClick={closePasswordForm} disabled={saving}>
                Cancel
              </Button>
              <Button type="submit" loading={saving} disabled={!currentPassword || !newPassword || !confirmPassword}>
                {saving ? 'Updating password…' : 'Update password'}
              </Button>
            </div>
          </form>
        )}
      </section>

      <section className="card p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-danger-50 text-danger-600">
              <LogOut className="size-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-semibold text-ink-900">Sign out of all devices</h2>
              <p className="text-[13px] text-ink-500">Revokes every active session for your account, including this one. You will need to sign in again.</p>
            </div>
          </div>
          <Button variant="danger" onClick={() => setSignOutOpen(true)} className="shrink-0">
            Sign out everywhere
          </Button>
        </div>
      </section>

      <ConfirmDialog
        open={signOutOpen}
        onClose={() => setSignOutOpen(false)}
        onConfirm={signOutEverywhere}
        loading={signingOut}
        title="Sign out of all devices?"
        description="Every device signed in to your PaySplit account will be signed out, including this one. Your rules and scheduled splits are not affected."
        confirmLabel="Sign out everywhere"
      />
    </div>
  );
}
