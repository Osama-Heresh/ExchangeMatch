import { useCallback, useEffect, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Copy,
  Mail,
  Plus,
  RefreshCw,
  Shield,
  UserMinus,
  UserPlus,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { ORGANIZATION_ROLES, canAssignOrganizationRole } from '../engine/rbac';
import { saasApiClient } from '../services/apiClient';
import { AppView } from '../types/exchange';
import type {
  OrganizationInvitation,
  OrganizationMember,
  OrganizationRole,
} from '../types/saas';

interface OrganizationSettingsViewProps {
  inviteTokenFromUrl?: string;
  onNavigate: (view: AppView) => void;
}

export function OrganizationSettingsView({
  inviteTokenFromUrl,
  onNavigate,
}: OrganizationSettingsViewProps) {
  const {
    firebaseUser,
    organizations,
    activeOrganization,
    activeOrgId,
    activeOrgRole,
    activeOrgCapabilities,
    pendingInvitations,
    setActiveOrgId,
    refreshSession,
  } = useAuth();

  const [members, setMembers] = useState<OrganizationMember[]>([]);
  const [invitations, setInvitations] = useState<OrganizationInvitation[]>([]);
  const [loading, setLoading] = useState(false);

  const [orgNameDraft, setOrgNameDraft] = useState('');
  const [orgFocusDraft, setOrgFocusDraft] = useState('');
  const [orgRegionDraft, setOrgRegionDraft] = useState('');

  const [newOrgName, setNewOrgName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<OrganizationRole>('Analyst');
  const [generatedInviteUrl, setGeneratedInviteUrl] = useState<string | null>(null);
  const [emailNotice, setEmailNotice] = useState<string | null>(null);
  const [manualTokenInput, setManualTokenInput] = useState(inviteTokenFromUrl || '');
  const [transferTargetUid, setTransferTargetUid] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const loadMembers = useCallback(async (orgId: string) => {
    setLoading(true);
    try {
      const data = await saasApiClient.getOrganizationMembers(orgId);
      setMembers(data.members);
      setInvitations(data.invitations);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to load members.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeOrganization) {
      setOrgNameDraft(activeOrganization.organization.name);
      setOrgFocusDraft(activeOrganization.organization.industryFocus);
      setOrgRegionDraft(activeOrganization.organization.primaryRegion);
    }
    if (firebaseUser && activeOrgId) {
      void loadMembers(activeOrgId);
    }
  }, [firebaseUser, activeOrgId, activeOrganization, loadMembers]);

  if (!firebaseUser) {
    return (
      <div className="max-w-xl mx-auto px-4 py-14 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-navy-900">
          Sign In for Organization Settings
        </h1>
        <button
          type="button"
          onClick={() =>
            onNavigate({ page: 'auth', mode: 'login', inviteToken: inviteTokenFromUrl })
          }
          className="px-5 py-2.5 text-sm font-semibold text-white bg-emerald-600 rounded-lg cursor-pointer"
        >
          Sign In
        </button>
      </div>
    );
  }

  const handleAcceptToken = async (rawToken: string) => {
    setFeedback(null);
    try {
      const res = await saasApiClient.acceptInvitation(rawToken);
      await refreshSession();
      setActiveOrgId(res.organizationId);
      setManualTokenInput('');
      setFeedback({
        type: 'success',
        text: `Joined "${res.orgName}" as ${res.role}.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to accept invitation.',
      });
    }
  };

  const handleSaveOrgSettings = async () => {
    if (!activeOrgId) return;
    setFeedback(null);
    try {
      await saasApiClient.updateOrganization(activeOrgId, {
        name: orgNameDraft,
        industryFocus: orgFocusDraft,
        primaryRegion: orgRegionDraft,
      });
      await refreshSession();
      setFeedback({ type: 'success', text: 'Organization profile updated.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to update organization.',
      });
    }
  };

  const handleCreateOrg = async () => {
    if (!newOrgName.trim()) return;
    setFeedback(null);
    try {
      const created = await saasApiClient.createOrganization({
        name: newOrgName.trim(),
        type: 'Team Organization',
      });
      setNewOrgName('');
      await refreshSession();
      setActiveOrgId(created.organization.orgId);
      setFeedback({
        type: 'success',
        text: `Created team organization "${created.organization.name}".`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to create organization.',
      });
    }
  };

  const handleSendInvite = async () => {
    if (!activeOrgId || !inviteEmail.trim()) return;
    setFeedback(null);
    setGeneratedInviteUrl(null);
    setEmailNotice(null);
    try {
      const res = await saasApiClient.createInvitation(activeOrgId, {
        email: inviteEmail.trim(),
        role: inviteRole,
      });
      setInvitations((prev) => [res.invitation, ...prev]);
      setInviteEmail('');
      setGeneratedInviteUrl(res.acceptUrl);
      setEmailNotice(res.emailDelivery.message);
      setFeedback({
        type: 'success',
        text: `Created secure invitation for ${res.invitation.invitedEmail} (${res.invitation.role}).`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Invitation failed.',
      });
    }
  };

  const handleChangeRole = async (targetUid: string, nextRole: OrganizationRole) => {
    if (!activeOrgId) return;
    setFeedback(null);
    try {
      const { member } = await saasApiClient.updateMemberRole(activeOrgId, targetUid, nextRole);
      setMembers((prev) => prev.map((m) => (m.uid === targetUid ? member : m)));
      setFeedback({ type: 'success', text: `Updated ${member.displayName}'s role to ${nextRole}.` });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Role update failed.',
      });
    }
  };

  const handleRemoveMember = async (targetUid: string) => {
    if (!activeOrgId) return;
    setFeedback(null);
    try {
      await saasApiClient.removeMember(activeOrgId, targetUid);
      setMembers((prev) => prev.filter((m) => m.uid !== targetUid));
      await refreshSession();
      setFeedback({ type: 'success', text: 'Member removed from organization.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to remove member.',
      });
    }
  };

  const handleTransferOwnership = async () => {
    if (!activeOrgId || !transferTargetUid) return;
    setFeedback(null);
    try {
      await saasApiClient.transferOwnership(activeOrgId, transferTargetUid);
      await refreshSession();
      await loadMembers(activeOrgId);
      setTransferTargetUid('');
      setFeedback({
        type: 'success',
        text: 'Organization ownership transferred cleanly. Your role is now Admin.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Ownership transfer failed.',
      });
    }
  };

  return (
    <div className="bg-slate-50 min-h-[calc(100vh-8rem)] py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-emerald-700">Multi-Tenant Access Control</p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-navy-900">
              Organization &amp; Team Management
            </h1>
          </div>
          <div className="flex items-center gap-2">
            {organizations.length > 0 && (
              <select
                value={activeOrgId || ''}
                onChange={(e) => setActiveOrgId(e.target.value)}
                className="px-3 py-2 text-xs font-semibold bg-white border border-slate-300 rounded-lg"
              >
                {organizations.map((o) => (
                  <option key={o.organization.orgId} value={o.organization.orgId}>
                    {o.organization.name} ({o.myRole})
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={() => onNavigate({ page: 'billing' })}
              className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg whitespace-nowrap cursor-pointer"
            >
              Plan &amp; Quotas
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'workspace' })}
              className="px-4 py-2 text-xs font-semibold text-white bg-navy-900 hover:bg-navy-800 rounded-lg whitespace-nowrap cursor-pointer"
            >
              Back to Workspace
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

        {/* Accept Invitation Card (Token URL or Incoming List) */}
        {(manualTokenInput || pendingInvitations.length > 0) && (
          <section className="bg-white border border-emerald-300 rounded-xl p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-navy-900 flex items-center gap-2">
              <Mail className="w-4 h-4 text-emerald-700" aria-hidden="true" />
              <span>Pending Workspace Invitations</span>
            </h2>
            {manualTokenInput && (
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <input
                  type="text"
                  value={manualTokenInput}
                  onChange={(e) => setManualTokenInput(e.target.value)}
                  placeholder="Paste invitation token..."
                  className="flex-1 px-3 py-2 border border-slate-300 rounded-lg font-mono"
                />
                <button
                  type="button"
                  onClick={() => void handleAcceptToken(manualTokenInput)}
                  className="px-4 py-2 font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg cursor-pointer"
                >
                  Accept Invitation Token
                </button>
              </div>
            )}
            {pendingInvitations.map((inv) => (
              <div
                key={inv.invitationId}
                className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-between text-xs"
              >
                <div>
                  <p className="font-semibold text-navy-900">
                    {inv.orgName} — Role: {inv.role}
                  </p>
                  <p className="text-slate-600">
                    Invited by {inv.invitedByName} · Expires {new Date(inv.expiresAt).toLocaleDateString()}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    void saasApiClient
                      .manageInvitation(inv.orgId, inv.invitationId, 'reject')
                      .then(() => refreshSession())
                  }
                  className="px-3 py-1.5 font-semibold text-rose-800 bg-white border border-rose-200 rounded-lg cursor-pointer"
                >
                  Decline
                </button>
              </div>
            ))}
          </section>
        )}

        {/* Organization Settings & Create Org */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-navy-900 flex items-center gap-2">
              <Building2 className="w-4 h-4 text-navy-900" aria-hidden="true" />
              <span>Active Organization Profile</span>
            </h2>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-navy-900 mb-1">Organization Name</label>
                <input
                  type="text"
                  disabled={!activeOrgCapabilities.canEditOrgSettings}
                  value={orgNameDraft}
                  onChange={(e) => setOrgNameDraft(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg disabled:bg-slate-50"
                />
              </div>
              <div>
                <label className="block font-semibold text-navy-900 mb-1">Industry Focus</label>
                <input
                  type="text"
                  disabled={!activeOrgCapabilities.canEditOrgSettings}
                  value={orgFocusDraft}
                  onChange={(e) => setOrgFocusDraft(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg disabled:bg-slate-50"
                />
              </div>
              <div>
                <label className="block font-semibold text-navy-900 mb-1">Primary Region</label>
                <input
                  type="text"
                  disabled={!activeOrgCapabilities.canEditOrgSettings}
                  value={orgRegionDraft}
                  onChange={(e) => setOrgRegionDraft(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg disabled:bg-slate-50"
                />
              </div>
              {activeOrgCapabilities.canEditOrgSettings && (
                <button
                  type="button"
                  onClick={() => void handleSaveOrgSettings()}
                  className="px-4 py-2 font-semibold text-white bg-navy-900 hover:bg-navy-800 rounded-lg cursor-pointer"
                >
                  Save Settings
                </button>
              )}
            </div>
          </section>

          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-navy-900 flex items-center gap-2">
              <Plus className="w-4 h-4 text-emerald-700" aria-hidden="true" />
              <span>Create New Team Organization</span>
            </h2>
            <p className="text-xs text-slate-600">
              Separate client engagements, token launches, or treasury entities into isolated multi-tenant organizations.
            </p>
            <div className="space-y-3 text-xs">
              <input
                type="text"
                value={newOrgName}
                onChange={(e) => setNewOrgName(e.target.value)}
                placeholder="New team organization name..."
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
              <button
                type="button"
                onClick={() => void handleCreateOrg()}
                className="px-4 py-2 font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg cursor-pointer"
              >
                Create Organization
              </button>
            </div>
          </section>
        </div>

        {/* Invite Members */}
        {activeOrgCapabilities.canInviteMembers && (
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-navy-900 flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-emerald-700" aria-hidden="true" />
              <span>Invite Team Member</span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
              <input
                type="email"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="colleague@project.io"
                className="sm:col-span-2 px-3 py-2 border border-slate-300 rounded-lg"
              />
              <select
                value={inviteRole}
                onChange={(e) => setInviteRole(e.target.value as OrganizationRole)}
                className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
              >
                <option value="Admin" disabled={activeOrgRole !== 'Owner'}>
                  Admin {activeOrgRole !== 'Owner' ? '(Owner only)' : ''}
                </option>
                <option value="Analyst">Analyst</option>
                <option value="Member">Member</option>
                <option value="Viewer">Viewer</option>
              </select>
              <button
                type="button"
                onClick={() => void handleSendInvite()}
                className="px-4 py-2 font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg cursor-pointer"
              >
                Create Invitation
              </button>
            </div>

            {generatedInviteUrl && (
              <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-2 text-xs">
                {emailNotice && <p className="text-amber-800 font-medium">{emailNotice}</p>}
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={generatedInviteUrl}
                    className="flex-1 px-2.5 py-1.5 bg-white border border-slate-300 rounded font-mono text-[11px]"
                  />
                  <button
                    type="button"
                    onClick={() => void navigator.clipboard?.writeText(generatedInviteUrl)}
                    className="px-3 py-1.5 font-semibold bg-navy-900 text-white rounded inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Copy className="w-3 h-3" aria-hidden="true" />
                    <span>Copy Link</span>
                  </button>
                </div>
              </div>
            )}
          </section>
        )}

        {/* Members Directory */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="font-display text-base font-bold text-navy-900">
            Organization Members ({members.length})
          </h2>
          {loading ? (
            <p className="text-xs text-slate-500">Loading directory...</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-4">Member</th>
                    <th className="py-2 pr-4">Role</th>
                    <th className="py-2 pr-4">Joined</th>
                    <th className="py-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {members.map((m) => {
                    const isSelf = m.uid === firebaseUser.uid;
                    return (
                      <tr key={m.uid}>
                        <td className="py-3 pr-4">
                          <p className="font-semibold text-navy-900">
                            {m.displayName} {isSelf && '(You)'}
                          </p>
                          <p className="text-slate-500">{m.email}</p>
                        </td>
                        <td className="py-3 pr-4">
                          {activeOrgCapabilities.canManageRoles && m.role !== 'Owner' ? (
                            <select
                              aria-label={`Role for ${m.email}`}
                              value={m.role}
                              onChange={(e) =>
                                void handleChangeRole(m.uid, e.target.value as OrganizationRole)
                              }
                              className="px-2 py-1 border border-slate-300 rounded bg-white"
                            >
                              {ORGANIZATION_ROLES.filter((r) => r !== 'Owner').map((r) => {
                                const check = canAssignOrganizationRole({
                                  actorRole: activeOrgRole!,
                                  targetCurrentRole: m.role,
                                  nextRole: r,
                                  isSelf,
                                });
                                return (
                                  <option key={r} value={r} disabled={!check.allowed}>
                                    {r}
                                  </option>
                                );
                              })}
                            </select>
                          ) : (
                            <span className="px-2 py-0.5 font-semibold bg-slate-100 text-navy-900 rounded">
                              {m.role}
                            </span>
                          )}
                        </td>
                        <td className="py-3 pr-4 text-slate-500">
                          {new Date(m.joinedAt).toLocaleDateString()}
                        </td>
                        <td className="py-3 text-right">
                          {activeOrgCapabilities.canRemoveMembers && m.role !== 'Owner' && (
                            <button
                              type="button"
                              onClick={() => void handleRemoveMember(m.uid)}
                              className="px-2.5 py-1 text-rose-700 hover:bg-rose-50 rounded inline-flex items-center gap-1 cursor-pointer"
                            >
                              <UserMinus className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Remove</span>
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Sent Invitations */}
          {invitations.length > 0 && (
            <div className="pt-4 border-t border-slate-200 space-y-2">
              <h3 className="text-xs font-bold uppercase text-slate-500">Sent Invitations</h3>
              <div className="space-y-2 text-xs">
                {invitations.map((inv) => (
                  <div
                    key={inv.invitationId}
                    className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2"
                  >
                    <div>
                      <span className="font-semibold text-navy-900">{inv.invitedEmail}</span> ·{' '}
                      <span>{inv.role}</span> ·{' '}
                      <span className="font-mono uppercase">{inv.status}</span>
                    </div>
                    {activeOrgCapabilities.canInviteMembers && inv.status === 'pending' && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            void saasApiClient
                              .manageInvitation(inv.orgId, inv.invitationId, 'resend')
                              .then((r) => {
                                if (r.acceptUrl) setGeneratedInviteUrl(r.acceptUrl);
                                void loadMembers(inv.orgId);
                              })
                          }
                          className="px-2.5 py-1 bg-white border border-slate-300 rounded inline-flex items-center gap-1 cursor-pointer"
                        >
                          <RefreshCw className="w-3 h-3" aria-hidden="true" />
                          <span>Rotate Link</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void saasApiClient
                              .manageInvitation(inv.orgId, inv.invitationId, 'cancel')
                              .then(() => loadMembers(inv.orgId))
                          }
                          className="px-2.5 py-1 text-rose-700 bg-white border border-rose-200 rounded inline-flex items-center gap-1 cursor-pointer"
                        >
                          <XCircle className="w-3 h-3" aria-hidden="true" />
                          <span>Cancel</span>
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Ownership Transfer */}
        {activeOrgCapabilities.canTransferOwnership && members.some((m) => m.uid !== firebaseUser.uid) && (
          <section className="bg-white border border-amber-300 rounded-xl p-6 space-y-3 text-xs">
            <h2 className="font-display text-base font-bold text-navy-900 flex items-center gap-2">
              <Shield className="w-4 h-4 text-amber-700" aria-hidden="true" />
              <span>Transfer Organization Ownership</span>
            </h2>
            <p className="text-slate-600">
              Transferring ownership grants full Owner authority to another active member and transitions your role to Admin.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={transferTargetUid}
                onChange={(e) => setTransferTargetUid(e.target.value)}
                className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
              >
                <option value="">Select active member...</option>
                {members
                  .filter((m) => m.uid !== firebaseUser.uid)
                  .map((m) => (
                    <option key={m.uid} value={m.uid}>
                      {m.displayName} ({m.email}) — {m.role}
                    </option>
                  ))}
              </select>
              <button
                type="button"
                disabled={!transferTargetUid}
                onClick={() => void handleTransferOwnership()}
                className="px-4 py-2 font-semibold text-white bg-amber-700 hover:bg-amber-600 disabled:bg-slate-300 rounded-lg cursor-pointer"
              >
                Confirm Ownership Transfer
              </button>
            </div>
          </section>
        )}

        {activeOrgRole === 'Owner' && members.length <= 1 && (
          <div className="p-4 rounded-xl bg-slate-100 border border-slate-200 text-xs text-slate-600 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
            <span>
              You are currently the sole active member of this organization. Invite teammates above to collaborate.
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
