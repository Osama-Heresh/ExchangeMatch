import { useState } from 'react';
import { CheckCircle2, Download, LogOut, ShieldAlert, Trash2, User } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../engine/i18n/i18nContext';
import { resendVerification } from '../lib/firebaseClient';
import { saasApiClient } from '../services/apiClient';
import { AppView } from '../types/exchange';

interface AccountSettingsViewProps {
  onNavigate: (view: AppView) => void;
}

export function AccountSettingsView({ onNavigate }: AccountSettingsViewProps) {
  const { t } = useI18n();
  const { firebaseUser, userProfile, platformRole, refreshSession, signOut } = useAuth();

  const [displayName, setDisplayName] = useState(userProfile?.displayName || '');
  const [roleTitle, setRoleTitle] = useState(userProfile?.roleTitle || '');
  const [companyOrProjectName, setCompanyOrProjectName] = useState(
    userProfile?.companyOrProjectName || ''
  );
  const [countryOrRegion, setCountryOrRegion] = useState(userProfile?.countryOrRegion || '');
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  if (!firebaseUser) {
    return (
      <div className="max-w-xl mx-auto px-4 py-14 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-navy-900">
          {t('auth.accountSettings')}
        </h1>
        <p className="text-sm text-slate-600">{t('auth.signedInManageNote')}</p>
        <button
          type="button"
          onClick={() => onNavigate({ page: 'auth', mode: 'login' })}
          className="px-5 py-2.5 text-sm font-semibold text-white bg-emerald-600 rounded-lg cursor-pointer"
        >
          {t('nav.signIn')}
        </button>
      </div>
    );
  }

  const handleSaveProfile = async () => {
    setSaving(true);
    setFeedback(null);
    try {
      await saasApiClient.updateMe({
        displayName: displayName.trim() || userProfile?.displayName,
        roleTitle: roleTitle.trim(),
        companyOrProjectName: companyOrProjectName.trim(),
        countryOrRegion: countryOrRegion.trim(),
      });
      await refreshSession();
      setFeedback({ type: 'success', text: t('auth.profileUpdated') });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save profile.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleExportData = async () => {
    setFeedback(null);
    try {
      const data = await saasApiClient.exportMyData();
      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: 'application/json;charset=utf-8',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `exchangematch-account-export-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setFeedback({ type: 'success', text: 'Account & workspace JSON export downloaded.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Export failed.',
      });
    }
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirmText !== 'DELETE') {
      setFeedback({ type: 'error', text: 'Type DELETE to confirm permanent account removal.' });
      return;
    }
    setFeedback(null);
    try {
      await saasApiClient.deleteMyAccount();
      await signOut();
      onNavigate({ page: 'home' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Account deletion blocked.',
      });
    }
  };

  return (
    <div className="bg-slate-50 min-h-[calc(100vh-8rem)] py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-emerald-700">
              {t('auth.accountGovernanceTag')}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-navy-900">
              {t('auth.accountSettings')}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate({ page: 'workspace' })}
              className="px-3.5 py-2 text-xs font-semibold bg-white border border-slate-300 rounded-lg cursor-pointer"
            >
              {t('auth.workspaceBtn')}
            </button>
            <button
              type="button"
              onClick={() => void signOut().then(() => onNavigate({ page: 'home' }))}
              className="px-3.5 py-2 text-xs font-semibold text-white bg-navy-900 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('auth.signOut')}</span>
            </button>
          </div>
        </div>

        {feedback && (
          <div
            role="status"
            className={`p-3.5 rounded-xl border text-xs font-medium ${
              feedback.type === 'error'
                ? 'bg-rose-50 border-rose-200 text-rose-900'
                : 'bg-emerald-50 border-emerald-200 text-emerald-900'
            }`}
          >
            {feedback.text}
          </div>
        )}

        {/* Identity & Platform Role */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-navy-900 flex items-center gap-2">
              <User className="w-4 h-4 text-emerald-700" aria-hidden="true" />
              <span>{t('auth.profileDetails')}</span>
            </h2>
            {platformRole && (
              <span className="px-2.5 py-1 text-xs font-semibold bg-navy-900 text-emerald-400 rounded-md">
                {t('auth.platformRoleLabel', { role: platformRole })}
              </span>
            )}
          </div>

          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-slate-500">{t('auth.emailLabelShort')} </span>
              <bdi className="font-bold text-navy-900">{firebaseUser.email}</bdi>
            </div>
            {firebaseUser.emailVerified ? (
              <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t('auth.verifiedEmail')}</span>
              </span>
            ) : (
              <button
                type="button"
                onClick={() => void resendVerification()}
                className="text-amber-800 font-semibold underline cursor-pointer"
              >
                {t('auth.resendVerification')}
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-navy-900 mb-1">
                {t('auth.displayNameLabel')}
              </label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold text-navy-900 mb-1">
                {t('auth.roleTitleLabel')}
              </label>
              <input
                type="text"
                value={roleTitle}
                onChange={(e) => setRoleTitle(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold text-navy-900 mb-1">
                {t('auth.companyLabel')}
              </label>
              <input
                type="text"
                value={companyOrProjectName}
                onChange={(e) => setCompanyOrProjectName(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold text-navy-900 mb-1">
                {t('auth.regionLabel')}
              </label>
              <input
                type="text"
                value={countryOrRegion}
                onChange={(e) => setCountryOrRegion(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSaveProfile()}
            className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg cursor-pointer"
          >
            {saving ? t('auth.savingBtn') : t('auth.saveProfileBtn')}
          </button>
        </section>

        {/* Data Export & Privacy */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-3 text-xs">
          <h2 className="font-display text-base font-bold text-navy-900">
            {t('auth.dataPortabilityTitle')}
          </h2>
          <p className="text-slate-600">
            {t('auth.dataPortabilityDesc')}
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => void handleExportData()}
              className="px-4 py-2 font-semibold text-navy-900 bg-slate-100 hover:bg-slate-200 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('auth.exportMyDataBtn')}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'terms' })}
              className="text-emerald-700 font-semibold hover:underline cursor-pointer"
            >
              {t('footer.terms')}
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'privacy' })}
              className="text-emerald-700 font-semibold hover:underline cursor-pointer"
            >
              {t('footer.privacy')}
            </button>
          </div>
        </section>

        {/* Safe Account Deletion */}
        <section className="bg-white border border-rose-200 rounded-xl p-6 space-y-3 text-xs">
          <h2 className="font-display text-base font-bold text-rose-900 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-rose-700" aria-hidden="true" />
            <span>{t('auth.deleteAccountTitle')}</span>
          </h2>
          <p className="text-slate-600">
            {t('auth.deleteAccountWarning')}
          </p>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <input
              type="text"
              dir="ltr"
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value)}
              placeholder={t('auth.typeDeletePlaceholder')}
              className="px-3 py-2 border border-rose-300 rounded-lg"
            />
            <button
              type="button"
              onClick={() => void handleDeleteAccount()}
              className="px-4 py-2 font-semibold text-white bg-rose-700 hover:bg-rose-600 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('auth.deleteAccountBtn')}</span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
