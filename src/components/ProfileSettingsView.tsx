import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Download,
  KeyRound,
  LogOut,
  Mail,
  RefreshCw,
  Shield,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  AccentPreference,
  AppSettings,
  DailyTargetConfig,
  DifficultyLevel,
  MarketCountry,
  SavedSession,
  WhisperCoachMode,
} from '../types';
import { ACCENT_OPTIONS, DIFFICULTY_LEVELS, INDUSTRIES, MARKETS, OFFER_PRICES } from '../data/constants';
import { EnglishPreference, useAuth } from '../utils/authContext';
import { loadDailyTargets, saveDailyTargets } from '../utils/storage';
import { usePerformanceTier } from './three/PerformanceTierContext';
import { PerformanceTier } from './three/webglUtils';
import { GlassButton, GlassCard, GlassModuleHero, LiquidGlassPanel } from './ui/glass';

interface SettingsViewProps {
  settings: AppSettings;
  sessions: SavedSession[];
  onSaveSettings: (next: AppSettings) => void;
  onClearAllData: () => void;
}

const AVATAR_PRESETS = [
  'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=200&h=200&fit=crop&crop=faces',
  'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=200&h=200&fit=crop&crop=faces',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop&crop=faces',
  'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=200&h=200&fit=crop&crop=faces',
];

const QUALITY_OPTIONS: { id: PerformanceTier; label: string; desc: string }[] = [
  { id: 'high', label: 'Ultra', desc: 'Full glass depth, specular refraction & rich 3D detail.' },
  { id: 'balanced', label: 'Balanced', desc: 'Refined glass surfaces and smooth 60fps responsiveness.' },
  { id: 'low', label: 'Performance', desc: 'Minimal blur & lightweight rendering for battery life.' },
];

const fieldCls =
  'w-full px-3.5 py-2.5 rounded-xl hs-neu-inset bg-transparent text-xs text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:outline-none focus:ring-1 focus:ring-blue-500/40';
const optionCls = 'bg-white dark:bg-[#0c0d12] text-slate-900 dark:text-white';

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  sessions,
  onSaveSettings,
  onClearAllData,
}) => {
  const {
    user,
    profile,
    privateEmail,
    updateUserProfile,
    updateUserEmailSecure,
    changeUserPassword,
    requestPasswordReset,
    resendVerificationEmail,
    refreshUser,
    logout,
  } = useAuth();
  const { tier, setTier } = usePerformanceTier();

  const [savedNotice, setSavedNotice] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  // Profile fields
  const [fullName, setFullName] = useState(profile?.fullName || settings.displayName);
  const [photoUrl, setPhotoUrl] = useState(profile?.photoUrl || '');
  const [englishPref, setEnglishPref] = useState<EnglishPreference>(profile?.englishPreference || 'British');
  const [dailyTargets, setDailyTargets] = useState<DailyTargetConfig>(() => loadDailyTargets());
  const [profileMsg, setProfileMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Email / Password Security fields
  const [newEmail, setNewEmail] = useState('');
  const [emailCurrentPw, setEmailCurrentPw] = useState('');
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [secMsg, setSecMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const isPasswordProvider = Boolean(user?.providerData?.some((p) => p.providerId === 'password'));

  useEffect(() => {
    if (profile?.fullName) setFullName(profile.fullName);
    if (profile?.photoUrl !== undefined) setPhotoUrl(profile.photoUrl);
    if (profile?.englishPreference) setEnglishPref(profile.englishPreference);
  }, [profile]);

  const update = <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
    const next = { ...settings, [key]: value };
    onSaveSettings(next);
    void updateUserProfile({ settings: { [key]: value } });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1800);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg(null);
    setBusy(true);
    try {
      const res = await updateUserProfile({
        fullName,
        photoUrl,
        englishPreference: englishPref,
        dailyGoals: {
          conversations: dailyTargets.conversations,
          completedRoleplays: dailyTargets.completedRoleplays,
          appointments: dailyTargets.appointments,
          objectionsHandled: dailyTargets.objectionsHandled,
        },
        voiceSettings: {
          autoReadReplies: settings.enableVoiceReadout,
          preferredAccent: settings.defaultAccent,
        },
      });
      saveDailyTargets(dailyTargets);
      if (res.ok) {
        onSaveSettings({ ...settings, displayName: fullName.trim() || settings.displayName });
        setProfileMsg({ type: 'ok', text: 'Profile and goals saved to your personal workspace.' });
      } else {
        setProfileMsg({ type: 'err', text: res.error || 'Could not save profile.' });
      }
    } finally {
      setBusy(false);
    }
  };

  const handleUpdateEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setSecMsg(null);
    if (!newEmail.trim() || !emailCurrentPw) {
      setSecMsg({ type: 'err', text: 'Enter both your new email and current password.' });
      return;
    }
    setBusy(true);
    const res = await updateUserEmailSecure(newEmail, emailCurrentPw);
    setBusy(false);
    if (res.ok) {
      setSecMsg({
        type: 'ok',
        text: 'Verification link sent to the new email address. Your email will update after you click it.',
      });
      setNewEmail('');
      setEmailCurrentPw('');
    } else {
      setSecMsg({ type: 'err', text: res.error || 'Could not update email.' });
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSecMsg(null);
    if (newPw.length < 8 || !/[A-Z]/.test(newPw) || !/[a-z]/.test(newPw) || !/\d/.test(newPw)) {
      setSecMsg({ type: 'err', text: 'New password must be 8+ chars with uppercase, lowercase, and a number.' });
      return;
    }
    if (newPw !== confirmPw) {
      setSecMsg({ type: 'err', text: 'New password and confirmation do not match.' });
      return;
    }
    setBusy(true);
    const res = await changeUserPassword(currentPw, newPw);
    setBusy(false);
    if (res.ok) {
      setSecMsg({ type: 'ok', text: 'Password updated successfully.' });
      setCurrentPw('');
      setNewPw('');
      setConfirmPw('');
    } else {
      setSecMsg({ type: 'err', text: res.error || 'Could not change password.' });
    }
  };

  const handleSendReset = async () => {
    const target = privateEmail || user?.email || '';
    if (!target) return;
    setSecMsg(null);
    const res = await requestPasswordReset(target);
    setSecMsg(
      res.ok
        ? { type: 'ok', text: `Password reset email sent to ${target}.` }
        : { type: 'err', text: res.error || 'Failed to send reset link.' }
    );
  };

  const handleExport = () => {
    const blob = new Blob(
      [JSON.stringify({ exportedAt: new Date().toISOString(), profile, settings, sessions }, null, 2)],
      { type: 'application/json' }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `humansales-ai-progress-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-3xl mx-auto px-5 sm:px-8 py-8 space-y-6 animate-fade-up">
      <GlassModuleHero
        accent="blue"
        kicker="Personal Workspace · Synced Preferences"
        title="Profile & Settings"
        description="Manage your personal account, security, visual quality, English preferences, daily goals, and workspace data."
        rightSlot={
          savedNotice ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400 shrink-0">
              <Check className="w-3.5 h-3.5" />
              Synced
            </span>
          ) : undefined
        }
      />

      {/* Account Overview */}
      <LiquidGlassPanel accent="blue" className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          {photoUrl ? (
            <img
              src={photoUrl}
              alt={fullName}
              className="w-14 h-14 rounded-2xl object-cover border border-white/40 dark:border-white/15 shrink-0 shadow-md"
            />
          ) : (
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-600 to-violet-600 text-white font-bold text-lg flex items-center justify-center shrink-0 shadow-md">
              {(fullName || 'U').slice(0, 1).toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <p className="text-base font-semibold text-slate-900 dark:text-white truncate">{fullName}</p>
            <p className="text-xs text-slate-600 dark:text-slate-400 truncate">{privateEmail || user?.email}</p>
            <div className="flex flex-wrap items-center gap-2 mt-1.5 text-[11px] text-slate-600 dark:text-slate-300">
              <span className="font-medium capitalize">
                {profile?.plan || 'free'} · {profile?.workspaceType || 'personal'}
              </span>
              <span className="opacity-40">·</span>
              {user?.emailVerified ? (
                <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                  <CheckCircle2 className="w-3 h-3" /> Email verified
                </span>
              ) : (
                <span className="inline-flex items-center gap-2 text-amber-600 dark:text-amber-400">
                  <AlertCircle className="w-3 h-3" /> Unverified
                  <button
                    type="button"
                    onClick={async () => {
                      const r = await resendVerificationEmail();
                      setSecMsg(r.ok ? { type: 'ok', text: 'Verification email resent.' } : { type: 'err', text: r.error || 'Could not resend.' });
                    }}
                    className="underline cursor-pointer"
                  >
                    Resend
                  </button>
                  <button
                    type="button"
                    onClick={() => void refreshUser()}
                    className="inline-flex items-center gap-0.5 underline cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" /> Refresh
                  </button>
                </span>
              )}
            </div>
          </div>
        </div>

        <GlassButton variant="glass" size="sm" onClick={() => void logout()} className="shrink-0">
          <LogOut className="w-3.5 h-3.5" />
          Log out
        </GlassButton>
      </LiquidGlassPanel>

      {/* Visual Quality Control */}
      <GlassCard elevated className="p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-blue-500 dark:text-blue-400" />
          <div>
            <h2 className="text-[15px] font-semibold text-slate-900 dark:text-white">Visual Quality</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Adjust glass depth, ambient lighting, and 3D rendering fidelity across the app.
            </p>
          </div>
        </div>
        <div className="grid sm:grid-cols-3 gap-3">
          {QUALITY_OPTIONS.map((q) => {
            const active = tier === q.id;
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => setTier(q.id)}
                className={`p-3.5 rounded-xl text-left transition-all cursor-pointer border ${
                  active
                    ? 'bg-blue-600/12 dark:bg-blue-500/20 border-blue-500/45 shadow-sm'
                    : 'hs-neu-control border-transparent hover:border-slate-300/60 dark:hover:border-white/[0.12]'
                }`}
              >
                <p className={`text-xs font-semibold ${active ? 'text-blue-700 dark:text-blue-300' : 'text-slate-900 dark:text-white'}`}>
                  {q.label}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-snug">{q.desc}</p>
              </button>
            );
          })}
        </div>
      </GlassCard>

      {/* Profile Editor & Daily Goals */}
      <GlassCard elevated className="p-6">
        <form onSubmit={handleSaveProfile} className="space-y-5">
          <h2 className="text-[15px] font-semibold text-slate-900 dark:text-white">Personal profile & photo</h2>

          {profileMsg && (
            <div
              className={`p-3 rounded-xl text-xs ${
                profileMsg.type === 'ok'
                  ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                  : 'bg-red-500/10 border border-red-500/30 text-red-700 dark:text-red-300'
              }`}
            >
              {profileMsg.text}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="profile-name" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Full name
              </label>
              <input
                id="profile-name"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className={`${fieldCls} text-sm`}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="english-pref" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                English preference
              </label>
              <select
                id="english-pref"
                value={englishPref}
                onChange={(e) => setEnglishPref(e.target.value as EnglishPreference)}
                className={fieldCls}
              >
                <option value="British" className={optionCls}>British English</option>
                <option value="American" className={optionCls}>American English</option>
                <option value="Australian" className={optionCls}>Australian English</option>
                <option value="International" className={optionCls}>International English</option>
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="photo-url" className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Profile photo URL (https://) or choose a preset
            </label>
            <input
              id="photo-url"
              type="url"
              value={photoUrl}
              onChange={(e) => setPhotoUrl(e.target.value)}
              placeholder="https://example.com/your-photo.jpg"
              className={fieldCls}
            />
            <div className="flex items-center gap-2 pt-1">
              {AVATAR_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setPhotoUrl(preset)}
                  className={`rounded-full p-0.5 border cursor-pointer transition-colors ${
                    photoUrl === preset ? 'border-blue-500' : 'border-transparent hover:border-slate-400'
                  }`}
                  aria-label="Choose avatar preset"
                >
                  <img src={preset} alt="Avatar preset" className="w-9 h-9 rounded-full object-cover" />
                </button>
              ))}
              {photoUrl && (
                <button
                  type="button"
                  onClick={() => setPhotoUrl('')}
                  className="text-[11px] text-slate-500 dark:text-slate-400 hover:underline ml-2 cursor-pointer"
                >
                  Remove photo
                </button>
              )}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200/70 dark:border-white/[0.07] space-y-3">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">Daily training goals</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { key: 'conversations' as const, label: 'Conversations' },
                { key: 'completedRoleplays' as const, label: 'Roleplays' },
                { key: 'appointments' as const, label: 'Appointments' },
                { key: 'objectionsHandled' as const, label: 'Objections' },
              ].map((g) => (
                <div key={g.key} className="space-y-1">
                  <label className="text-[11px] text-slate-500 dark:text-slate-400">{g.label}</label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={dailyTargets[g.key]}
                    onChange={(e) =>
                      setDailyTargets((prev) => ({
                        ...prev,
                        [g.key]: Math.max(1, Math.min(100, Number(e.target.value) || 1)),
                      }))
                    }
                    className={`${fieldCls} tabular-nums font-mono`}
                  />
                </div>
              ))}
            </div>
          </div>

          <GlassButton type="submit" variant="primary" size="sm" disabled={busy}>
            Save Profile & Goals
          </GlassButton>
        </form>
      </GlassCard>

      {/* Training Defaults & Voice */}
      <GlassCard elevated className="p-6 space-y-5">
        <h2 className="text-[15px] font-semibold text-slate-900 dark:text-white">Training & voice preferences</h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="def-diff" className="text-xs font-medium text-slate-700 dark:text-slate-300">Default difficulty</label>
            <select
              id="def-diff"
              value={settings.defaultDifficulty}
              onChange={(e) => update('defaultDifficulty', e.target.value as DifficultyLevel)}
              className={fieldCls}
            >
              {DIFFICULTY_LEVELS.map((d) => (
                <option key={d.id} value={d.id} className={optionCls}>{d.id}</option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="def-ind" className="text-xs font-medium text-slate-700 dark:text-slate-300">Default industry</label>
            <select
              id="def-ind"
              value={settings.defaultIndustry}
              onChange={(e) => update('defaultIndustry', e.target.value)}
              className={fieldCls}
            >
              {INDUSTRIES.map((i) => (
                <option key={i} value={i} className={optionCls}>{i}</option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="def-price" className="text-xs font-medium text-slate-700 dark:text-slate-300">Default offer price</label>
            <select
              id="def-price"
              value={settings.defaultOfferPrice}
              onChange={(e) => update('defaultOfferPrice', Number(e.target.value))}
              className={`${fieldCls} tabular-nums font-mono`}
            >
              {OFFER_PRICES.map((p) => (
                <option key={p} value={p} className={optionCls}>{p.toLocaleString('en-GB')}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="def-market" className="text-xs font-medium text-slate-700 dark:text-slate-300">Default country & currency</label>
            <select
              id="def-market"
              value={settings.defaultMarket || 'UK'}
              onChange={(e) => update('defaultMarket', e.target.value as MarketCountry)}
              className={fieldCls}
            >
              {MARKETS.map((m) => (
                <option key={m.code} value={m.code} className={optionCls}>{m.label} ({m.defaultCurrency})</option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="def-accent" className="text-xs font-medium text-slate-700 dark:text-slate-300">Default voice accent</label>
            <select
              id="def-accent"
              value={settings.defaultAccent || 'british'}
              onChange={(e) => update('defaultAccent', e.target.value as AccentPreference)}
              className={fieldCls}
            >
              {ACCENT_OPTIONS.map((a) => (
                <option key={a.id} value={a.id} className={optionCls}>{a.label}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="def-theme" className="text-xs font-medium text-slate-700 dark:text-slate-300">Appearance theme</label>
            <select
              id="def-theme"
              value={settings.theme || 'dark'}
              onChange={(e) => update('theme', e.target.value as 'dark' | 'light')}
              className={fieldCls}
            >
              <option value="dark" className={optionCls}>Dark (Default)</option>
              <option value="light" className={optionCls}>Light</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="def-whisper" className="text-xs font-medium text-slate-700 dark:text-slate-300">Live Whisper Coach default</label>
            <select
              id="def-whisper"
              value={settings.whisperCoachMode || 'beginner'}
              onChange={(e) => update('whisperCoachMode', e.target.value as WhisperCoachMode)}
              className={fieldCls}
            >
              <option value="off" className={optionCls}>Off (Exam Mode)</option>
              <option value="beginner" className={optionCls}>Beginner</option>
              <option value="intermediate" className={optionCls}>Intermediate</option>
              <option value="expert" className={optionCls}>Expert</option>
            </select>
          </div>
        </div>

        <div className="pt-3 space-y-4 border-t border-slate-200/70 dark:border-white/[0.07]">
          {[
            {
              label: 'Show live emotion panel',
              desc: 'Shows prospect trust and emotion while practising. Turn off for harder realistic runs.',
              key: 'showLiveEmotionPanel' as const,
            },
            {
              label: 'Realistic typing speed',
              desc: 'Adds natural pauses before the prospect replies in DM mode.',
              key: 'realisticTypingSpeed' as const,
            },
            {
              label: 'Voice readout (beta)',
              desc: 'Reads prospect replies aloud using your browser voice.',
              key: 'enableVoiceReadout' as const,
            },
          ].map((item) => (
            <label key={item.key} className="flex items-center justify-between gap-4 cursor-pointer">
              <div>
                <p className="text-sm font-medium text-slate-800 dark:text-slate-200">{item.label}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{item.desc}</p>
              </div>
              <input
                type="checkbox"
                checked={settings[item.key]}
                onChange={(e) => update(item.key, e.target.checked)}
                className="w-4 h-4 accent-blue-600 rounded"
              />
            </label>
          ))}
        </div>
      </GlassCard>

      {/* Account Security */}
      <GlassCard elevated className="p-6 space-y-5">
        <div className="flex items-center gap-2">
          <Shield className="w-4 h-4 text-blue-500 dark:text-blue-400" />
          <h2 className="text-[15px] font-semibold text-slate-900 dark:text-white">Account security</h2>
        </div>

        {secMsg && (
          <div
            className={`p-3 rounded-xl text-xs ${
              secMsg.type === 'ok'
                ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                : 'bg-red-500/10 border border-red-500/30 text-red-700 dark:text-red-300'
            }`}
          >
            {secMsg.text}
          </div>
        )}

        {!isPasswordProvider ? (
          <p className="text-xs text-slate-600 dark:text-slate-400">
            You signed in using Google. Email and password changes are managed directly in your Google Account.
          </p>
        ) : (
          <div className="space-y-6">
            <form onSubmit={handleUpdateEmail} className="space-y-3">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5" /> Update email (requires verification link)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="New email address"
                  className={fieldCls}
                />
                <input
                  type="password"
                  value={emailCurrentPw}
                  onChange={(e) => setEmailCurrentPw(e.target.value)}
                  placeholder="Current password"
                  className={fieldCls}
                />
              </div>
              <GlassButton type="submit" variant="glass" size="sm" disabled={busy}>
                Send verification to new email
              </GlassButton>
            </form>

            <form onSubmit={handleChangePassword} className="space-y-3 pt-4 border-t border-slate-200/70 dark:border-white/[0.07]">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5" /> Change password
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="password"
                  value={currentPw}
                  onChange={(e) => setCurrentPw(e.target.value)}
                  placeholder="Current password"
                  className={fieldCls}
                />
                <input
                  type="password"
                  value={newPw}
                  onChange={(e) => setNewPw(e.target.value)}
                  placeholder="New password (8+ chars)"
                  className={fieldCls}
                />
                <input
                  type="password"
                  value={confirmPw}
                  onChange={(e) => setConfirmPw(e.target.value)}
                  placeholder="Confirm new password"
                  className={fieldCls}
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <GlassButton type="submit" variant="primary" size="sm" disabled={busy}>
                  Update Password
                </GlassButton>
                <GlassButton type="button" variant="glass" size="sm" onClick={() => void handleSendReset()}>
                  Email me a reset link
                </GlassButton>
              </div>
            </form>
          </div>
        )}
      </GlassCard>

      {/* Workspace Data */}
      <GlassCard elevated className="p-6 space-y-4">
        <h2 className="text-[15px] font-semibold text-slate-900 dark:text-white">Your private workspace data</h2>
        <p className="text-xs text-slate-600 dark:text-slate-400">
          {sessions.length} saved {sessions.length === 1 ? 'session' : 'sessions'} synced privately under your account.
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <GlassButton variant="glass" size="sm" onClick={handleExport}>
            <Download className="w-3.5 h-3.5" />
            Export backup (JSON)
          </GlassButton>

          {!confirmClear ? (
            <GlassButton variant="danger" size="sm" onClick={() => setConfirmClear(true)}>
              <Trash2 className="w-3.5 h-3.5" />
              Clear workspace data
            </GlassButton>
          ) : (
            <div className="flex items-center gap-2">
              <GlassButton
                variant="danger"
                size="sm"
                onClick={() => {
                  onClearAllData();
                  setConfirmClear(false);
                }}
              >
                Confirm delete
              </GlassButton>
              <GlassButton variant="ghost" size="sm" onClick={() => setConfirmClear(false)}>
                Cancel
              </GlassButton>
            </div>
          )}
        </div>
      </GlassCard>
    </div>
  );
};
