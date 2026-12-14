import { useState } from 'react';
import { Building2, CheckCircle2, User, ArrowRight } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { saasApiClient } from '../services/apiClient';

interface OnboardingWizardProps {
  onComplete: () => void;
}

export function OnboardingWizard({ onComplete }: OnboardingWizardProps) {
  const { userProfile, pendingInvitations, refreshSession, setActiveOrgId } = useAuth();
  const [step, setStep] = useState<1 | 2 | 3>(1);

  const [displayName, setDisplayName] = useState(userProfile?.displayName || '');
  const [roleTitle, setRoleTitle] = useState(userProfile?.roleTitle || '');
  const [companyOrProjectName, setCompanyOrProjectName] = useState(
    userProfile?.companyOrProjectName || ''
  );
  const [countryOrRegion, setCountryOrRegion] = useState(
    userProfile?.countryOrRegion || 'Global'
  );
  const [accountType, setAccountType] = useState<'individual' | 'organization'>(
    userProfile?.accountType || 'organization'
  );
  const [teamOrgName, setTeamOrgName] = useState('');
  const [initialProjectName, setInitialProjectName] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSkip = async () => {
    setSaving(true);
    try {
      await saasApiClient.updateMe({ onboardingSkipped: true });
      await refreshSession();
      onComplete();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to skip onboarding.');
    } finally {
      setSaving(false);
    }
  };

  const handleFinish = async () => {
    setSaving(true);
    setErrorMsg(null);
    try {
      let targetOrgId = userProfile?.defaultOrgId || null;

      if (accountType === 'organization' && teamOrgName.trim().length >= 2) {
        const created = await saasApiClient.createOrganization({
          name: teamOrgName.trim(),
          type: 'Team Organization',
          primaryRegion: countryOrRegion || 'Global',
        });
        targetOrgId = created.organization.orgId;
        setActiveOrgId(targetOrgId);
      }

      if (targetOrgId && initialProjectName.trim().length >= 2) {
        await saasApiClient.createProject(targetOrgId, {
          name: initialProjectName.trim(),
          description: 'Initial listing evaluation project created during onboarding.',
        });
      }

      await saasApiClient.updateMe({
        displayName: displayName.trim() || userProfile?.displayName || 'Founder',
        roleTitle: roleTitle.trim(),
        companyOrProjectName: companyOrProjectName.trim(),
        countryOrRegion: countryOrRegion.trim(),
        accountType,
        defaultOrgId: targetOrgId,
        onboardingCompleted: true,
        onboardingSkipped: false,
      });

      await refreshSession();
      onComplete();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to complete onboarding.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-slate-50 min-h-[calc(100vh-8rem)] py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl mx-auto bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <p className="text-xs font-semibold text-emerald-700">
              Account Onboarding · Step {step} of 3
            </p>
            <h1 className="font-display text-2xl font-bold text-navy-900 mt-0.5">
              Configure Your ExchangeMatch Workspace
            </h1>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSkip()}
            className="text-xs font-semibold text-slate-500 hover:text-navy-900 cursor-pointer shrink-0"
          >
            Skip for now
          </button>
        </div>

        {step === 1 && (
          <div className="space-y-4">
            <h2 className="font-display text-base font-bold text-navy-900">
              1. Professional Profile
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-navy-900">
                  Full Name / Display Name
                </label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-navy-900">
                  Role / Title
                </label>
                <input
                  type="text"
                  value={roleTitle}
                  onChange={(e) => setRoleTitle(e.target.value)}
                  placeholder="Head of Listings / Founder"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-navy-900">
                  Company or Token Project
                </label>
                <input
                  type="text"
                  value={companyOrProjectName}
                  onChange={(e) => setCompanyOrProjectName(e.target.value)}
                  placeholder="Meridian Labs"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-navy-900">
                  Primary Jurisdiction / Region
                </label>
                <input
                  type="text"
                  value={countryOrRegion}
                  onChange={(e) => setCountryOrRegion(e.target.value)}
                  placeholder="Global / Singapore / EU"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>
            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg inline-flex items-center gap-2 cursor-pointer"
              >
                <span>Continue</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <h2 className="font-display text-base font-bold text-navy-900">
              2. Workspace Structure
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setAccountType('individual')}
                className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                  accountType === 'individual'
                    ? 'border-emerald-600 bg-emerald-50/70'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <User className="w-5 h-5 text-navy-900 mb-2" aria-hidden="true" />
                <p className="font-display text-sm font-bold text-navy-900">
                  Individual Workspace
                </p>
                <p className="text-xs text-slate-600 mt-1">
                  Private cloud workspace for solo founders, advisors, or independent analysts.
                </p>
              </button>
              <button
                type="button"
                onClick={() => setAccountType('organization')}
                className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                  accountType === 'organization'
                    ? 'border-emerald-600 bg-emerald-50/70'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <Building2 className="w-5 h-5 text-navy-900 mb-2" aria-hidden="true" />
                <p className="font-display text-sm font-bold text-navy-900">
                  Team Organization
                </p>
                <p className="text-xs text-slate-600 mt-1">
                  Collaborate across founders, legal, and market-making teams with role-based permissions.
                </p>
              </button>
            </div>

            {accountType === 'organization' && (
              <div className="space-y-1 pt-2">
                <label className="block text-xs font-semibold text-navy-900">
                  Organization Name
                </label>
                <input
                  type="text"
                  value={teamOrgName}
                  onChange={(e) => setTeamOrgName(e.target.value)}
                  placeholder={companyOrProjectName || 'Acme Protocol Foundation'}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            )}

            {pendingInvitations.length > 0 && (
              <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                You also have {pendingInvitations.length} pending organization invitation(s) waiting in Organization Settings.
              </div>
            )}

            <div className="flex justify-between pt-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="px-4 py-2 text-sm font-semibold text-slate-600 hover:text-navy-900 cursor-pointer"
              >
                Back
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg inline-flex items-center gap-2 cursor-pointer"
              >
                <span>Continue</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <h2 className="font-display text-base font-bold text-navy-900">
              3. First Listing Research Project (Optional)
            </h2>
            <p className="text-xs text-slate-600">
              Create your first cloud project container now, or start from an existing browser assessment inside the Workspace Dashboard.
            </p>
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-navy-900">
                Project / Asset Name
              </label>
              <input
                type="text"
                value={initialProjectName}
                onChange={(e) => setInitialProjectName(e.target.value)}
                placeholder="e.g., Meridian Governance Token (MRDN)"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            {errorMsg && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-900">
                {errorMsg}
              </div>
            )}

            <div className="flex justify-between pt-2">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="px-4 py-2 text-sm font-semibold text-slate-600 hover:text-navy-900 cursor-pointer"
              >
                Back
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleFinish()}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-300 rounded-lg inline-flex items-center gap-2 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                <span>{saving ? 'Saving Workspace...' : 'Enter Cloud Workspace'}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
