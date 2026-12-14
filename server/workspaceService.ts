import crypto from 'node:crypto';
import { FieldValue } from 'firebase-admin/firestore';
import { canAssignOrganizationRole, hasAtLeastOrgRole } from '../src/engine/rbac.ts';
import type {
  AiUsageRecord,
  LocalMigrationItemResult,
  LocalMigrationSummary,
  MigrationConflictMode,
  Organization,
  OrganizationInvitation,
  OrganizationMember,
  OrganizationRole,
  OrganizationSummary,
  PlatformAuditLog,
  PlatformRole,
  ProjectActivityItem,
  ProjectComment,
  UserProfile,
  WorkspaceDocumentCategory,
  WorkspaceDocumentRecord,
  WorkspaceProject,
} from '../src/types/saas.ts';
import type { VerificationStatus } from '../src/types/verification.ts';
import type { VerifiedCaller } from './authMiddleware.ts';
import { getEmailProvider } from './emailService.ts';
import { getConfiguredStorageBucket, getFirebaseAdminServices } from './firebaseAdmin.ts';

export class WorkspaceHttpError extends Error {
  status: number;
  code: string;
  details?: Record<string, unknown>;

  constructor(
    message: string,
    status: number,
    code: string,
    details?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'WorkspaceHttpError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export const SAFE_ID_REGEX = /^[a-zA-Z0-9_-]{3,128}$/;
export const MAX_DOCUMENT_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB
export const ALLOWED_DOCUMENT_MIME_TYPES: ReadonlySet<string> = new Set([
  'application/pdf',
  'text/plain',
  'text/markdown',
  'text/csv',
  'application/json',
  'image/png',
  'image/jpeg',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

export function assertSafeId(value: unknown, label: string): string {
  if (typeof value !== 'string' || !SAFE_ID_REGEX.test(value.trim())) {
    throw new WorkspaceHttpError(`Invalid ${label}.`, 400, 'INVALID_IDENTIFIER');
  }
  return value.trim();
}

export function sanitizeShortString(value: unknown, maxLen: number, fallback = ''): string {
  if (typeof value !== 'string') return fallback;
  return value.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '').trim().slice(0, maxLen);
}

export function sanitizeSlug(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return base || 'workspace';
}

export function generateInvitationTokenAndHash(): { rawToken: string; tokenHash: string } {
  const rawToken = crypto.randomBytes(32).toString('base64url');
  const tokenHash = hashInvitationToken(rawToken);
  return { rawToken, tokenHash };
}

export function hashInvitationToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken.trim()).digest('hex');
}

export function sanitizeFilename(rawName: string): string {
  const base = rawName.split(/[\\/]/).pop() || 'document';
  const cleaned = base
    .replace(/[\x00-\x1F\x7F]/g, '')
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/^\.+/, '')
    .replace(/_{2,}/g, '_')
    .slice(0, 120);
  if (!cleaned || cleaned === '.' || cleaned === '..') {
    return `document_${Date.now()}`;
  }
  return cleaned;
}

export function buildPrivateDocumentStoragePath(params: {
  orgId: string;
  projectId: string;
  docId: string;
  fileName: string;
}): string {
  const orgId = assertSafeId(params.orgId, 'organization ID');
  const projectId = assertSafeId(params.projectId, 'project ID');
  const docId = assertSafeId(params.docId, 'document ID');
  const safeName = sanitizeFilename(params.fileName);
  const fullPath = `organizations/${orgId}/projects/${projectId}/documents/${docId}/${safeName}`;
  if (fullPath.includes('..')) {
    throw new WorkspaceHttpError('Invalid document storage path.', 400, 'INVALID_STORAGE_PATH');
  }
  return fullPath;
}

export function validateUploadFile(file: {
  originalname: string;
  mimetype: string;
  size: number;
}): { safeFileName: string; mimeType: string; sizeBytes: number } {
  if (!file || typeof file.size !== 'number' || file.size <= 0) {
    throw new WorkspaceHttpError('Uploaded file is empty.', 400, 'EMPTY_FILE');
  }
  if (file.size > MAX_DOCUMENT_UPLOAD_BYTES) {
    throw new WorkspaceHttpError(
      'File exceeds the 10 MB maximum upload limit.',
      413,
      'FILE_TOO_LARGE'
    );
  }
  const mime = (file.mimetype || '').toLowerCase().split(';')[0].trim();
  const safeFileName = sanitizeFilename(file.originalname || 'document');
  const lowerExt = safeFileName.toLowerCase();

  // Reject executable or active HTML/SVG uploads explicitly
  if (/\.(html|htm|svg|js|mjs|cjs|sh|bat|exe|dll|php|py)$/i.test(lowerExt)) {
    throw new WorkspaceHttpError(
      'Executable scripts and HTML/SVG files are not permitted for security reasons.',
      400,
      'DISALLOWED_FILE_TYPE'
    );
  }

  // Handle .md / .csv browsers sometimes sending text/plain or application/octet-stream
  let effectiveMime = mime;
  if (
    (!ALLOWED_DOCUMENT_MIME_TYPES.has(effectiveMime) ||
      effectiveMime === 'application/octet-stream') &&
    lowerExt.endsWith('.md')
  ) {
    effectiveMime = 'text/markdown';
  } else if (
    effectiveMime === 'application/octet-stream' &&
    (lowerExt.endsWith('.txt') || lowerExt.endsWith('.csv'))
  ) {
    effectiveMime = lowerExt.endsWith('.csv') ? 'text/csv' : 'text/plain';
  }

  if (!ALLOWED_DOCUMENT_MIME_TYPES.has(effectiveMime)) {
    throw new WorkspaceHttpError(
      `Unsupported MIME type (${mime || 'unknown'}). Allowed: PDF, TXT, MD, CSV, JSON, DOCX, PNG, JPEG.`,
      400,
      'UNSUPPORTED_MIME_TYPE'
    );
  }

  return {
    safeFileName,
    mimeType: effectiveMime,
    sizeBytes: file.size,
  };
}

export function computeCanonicalFingerprint(value: unknown): string {
  const stable = JSON.stringify(sortKeysDeep(value));
  return crypto.createHash('sha256').update(stable).digest('hex').slice(0, 24);
}

function sortKeysDeep(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortKeysDeep);
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const k of Object.keys(value as Record<string, unknown>).sort()) {
      out[k] = sortKeysDeep((value as Record<string, unknown>)[k]);
    }
    return out;
  }
  return value;
}

function requireFirestore() {
  const services = getFirebaseAdminServices();
  if (!services.configured || !services.db) {
    throw new WorkspaceHttpError(
      'Firebase Admin / Cloud Firestore is not configured on this server. Supply Firebase service credentials in environment secrets.',
      503,
      'FIREBASE_ADMIN_NOT_CONFIGURED'
    );
  }
  return {
    db: services.db,
    auth: services.auth,
    storage: services.storage,
  };
}

function nowIso(): string {
  return new Date().toISOString();
}

function createId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(8).toString('hex')}`;
}

export async function bootstrapUserSession(caller: VerifiedCaller): Promise<{
  user: UserProfile;
  platformRole: PlatformRole | null;
  organizations: OrganizationSummary[];
  pendingInvitations: OrganizationInvitation[];
}> {
  const { db } = requireFirestore();
  const userRef = db.collection('users').doc(caller.uid);
  const userSnap = await userRef.get();
  const ts = nowIso();

  let user: UserProfile;
  if (!userSnap.exists) {
    const defaultOrgId = createId('org');
    const orgName = caller.displayName
      ? `${caller.displayName}'s Workspace`
      : 'Personal Workspace';

    user = {
      uid: caller.uid,
      email: caller.email,
      emailVerified: caller.emailVerified,
      displayName: caller.displayName || caller.email.split('@')[0] || 'Founder',
      companyOrProjectName: '',
      roleTitle: '',
      countryOrRegion: '',
      accountType: 'individual',
      onboardingCompleted: false,
      onboardingSkipped: false,
      defaultOrgId,
      privacyPreferences: {
        analyticsOptIn: false,
        productUpdatesOptIn: false,
        acceptedTermsVersion: '2026-12',
        acceptedPrivacyVersion: '2026-12',
      },
      createdAt: ts,
      updatedAt: ts,
    };

    const personalOrg: Organization = {
      orgId: defaultOrgId,
      name: orgName,
      slug: sanitizeSlug(orgName),
      type: 'Personal Workspace',
      ownerUid: caller.uid,
      industryFocus: 'Digital Assets & Exchange Listing Research',
      primaryRegion: 'Global',
      status: 'active',
      createdAt: ts,
      updatedAt: ts,
    };

    const ownerMember: OrganizationMember = {
      uid: caller.uid,
      orgId: defaultOrgId,
      email: caller.email,
      displayName: user.displayName,
      role: 'Owner',
      status: 'active',
      invitedByUid: null,
      joinedAt: ts,
      updatedAt: ts,
    };

    const batch = db.batch();
    batch.set(userRef, user);
    batch.set(userRef.collection('private').doc('account'), {
      email: caller.email,
      emailVerified: caller.emailVerified,
      createdAt: ts,
      updatedAt: ts,
    });
    batch.set(db.collection('organizations').doc(defaultOrgId), personalOrg);
    batch.set(
      db.collection('organizations').doc(defaultOrgId).collection('members').doc(caller.uid),
      ownerMember
    );
    batch.set(db.collection('userOrgs').doc(caller.uid).collection('memberships').doc(defaultOrgId), {
      orgId: defaultOrgId,
      role: 'Owner',
      status: 'active',
      joinedAt: ts,
      updatedAt: ts,
    });
    await batch.commit();
  } else {
    const existing = userSnap.data() as UserProfile;
    user = {
      ...existing,
      email: caller.email || existing.email,
      emailVerified: caller.emailVerified,
      updatedAt: ts,
    };
    await userRef.set(
      {
        email: user.email,
        emailVerified: user.emailVerified,
        updatedAt: ts,
      },
      { merge: true }
    );
  }

  const organizations = await listUserOrganizations(caller.uid);
  const pendingInvitations = await listIncomingPendingInvitations(caller.email);

  return {
    user,
    platformRole: caller.platformRole,
    organizations,
    pendingInvitations,
  };
}

export async function listUserOrganizations(uid: string): Promise<OrganizationSummary[]> {
  const { db } = requireFirestore();
  const membershipsSnap = await db
    .collection('userOrgs')
    .doc(uid)
    .collection('memberships')
    .where('status', '==', 'active')
    .limit(25)
    .get();

  const summaries: OrganizationSummary[] = [];
  for (const mDoc of membershipsSnap.docs) {
    const mData = mDoc.data() as { orgId: string; role: OrganizationRole };
    const orgRef = db.collection('organizations').doc(mData.orgId);
    const orgSnap = await orgRef.get();
    if (!orgSnap.exists) continue;
    const org = orgSnap.data() as Organization;
    if (org.status === 'archived') continue;

    const [membersCountSnap, projectsCountSnap] = await Promise.all([
      orgRef.collection('members').where('status', '==', 'active').count().get(),
      orgRef.collection('projects').where('status', '==', 'active').count().get(),
    ]);

    summaries.push({
      organization: org,
      myRole: mData.role,
      memberCount: membersCountSnap.data().count,
      projectCount: projectsCountSnap.data().count,
    });
  }
  return summaries;
}

export async function listIncomingPendingInvitations(
  email: string
): Promise<OrganizationInvitation[]> {
  if (!email) return [];
  const { db } = requireFirestore();
  const snap = await db
    .collectionGroup('invitations')
    .where('invitedEmail', '==', email.toLowerCase())
    .where('status', '==', 'pending')
    .limit(20)
    .get();

  const now = Date.now();
  return snap.docs
    .map((d) => {
      const inv = d.data() as OrganizationInvitation;
      return { ...inv, tokenHash: '[redacted]' };
    })
    .filter((inv) => new Date(inv.expiresAt).getTime() > now);
}

export async function updateUserProfileAndOnboarding(
  caller: VerifiedCaller,
  body: Record<string, unknown>
): Promise<UserProfile> {
  const { db } = requireFirestore();
  const userRef = db.collection('users').doc(caller.uid);
  const snap = await userRef.get();
  if (!snap.exists) {
    await bootstrapUserSession(caller);
  }
  const current = (await userRef.get()).data() as UserProfile;
  const ts = nowIso();

  const nextProfile: UserProfile = {
    ...current,
    displayName: sanitizeShortString(body.displayName, 80, current.displayName),
    companyOrProjectName: sanitizeShortString(
      body.companyOrProjectName,
      120,
      current.companyOrProjectName
    ),
    roleTitle: sanitizeShortString(body.roleTitle, 80, current.roleTitle),
    countryOrRegion: sanitizeShortString(body.countryOrRegion, 80, current.countryOrRegion),
    accountType:
      body.accountType === 'organization' || body.accountType === 'individual'
        ? body.accountType
        : current.accountType,
    onboardingCompleted:
      typeof body.onboardingCompleted === 'boolean'
        ? body.onboardingCompleted
        : current.onboardingCompleted,
    onboardingSkipped:
      typeof body.onboardingSkipped === 'boolean'
        ? body.onboardingSkipped
        : current.onboardingSkipped,
    defaultOrgId:
      typeof body.defaultOrgId === 'string' && SAFE_ID_REGEX.test(body.defaultOrgId)
        ? body.defaultOrgId
        : current.defaultOrgId,
    privacyPreferences:
      body.privacyPreferences && typeof body.privacyPreferences === 'object'
        ? {
            analyticsOptIn: Boolean(
              (body.privacyPreferences as { analyticsOptIn?: unknown }).analyticsOptIn
            ),
            productUpdatesOptIn: Boolean(
              (body.privacyPreferences as { productUpdatesOptIn?: unknown }).productUpdatesOptIn
            ),
            acceptedTermsVersion: current.privacyPreferences?.acceptedTermsVersion || '2026-12',
            acceptedPrivacyVersion: current.privacyPreferences?.acceptedPrivacyVersion || '2026-12',
          }
        : current.privacyPreferences,
    updatedAt: ts,
  };

  await userRef.set(nextProfile, { merge: true });

  // Also sync displayName on active memberships
  const orgs = await listUserOrganizations(caller.uid);
  const batch = db.batch();
  for (const s of orgs) {
    batch.set(
      db
        .collection('organizations')
        .doc(s.organization.orgId)
        .collection('members')
        .doc(caller.uid),
      { displayName: nextProfile.displayName, updatedAt: ts },
      { merge: true }
    );
  }
  await batch.commit();

  return nextProfile;
}

export async function exportUserData(caller: VerifiedCaller): Promise<Record<string, unknown>> {
  const { db } = requireFirestore();
  const userSnap = await db.collection('users').doc(caller.uid).get();
  const orgs = await listUserOrganizations(caller.uid);

  const orgExports = [];
  for (const summary of orgs) {
    const projectsSnap = await db
      .collection('organizations')
      .doc(summary.organization.orgId)
      .collection('projects')
      .limit(100)
      .get();
    orgExports.push({
      organization: summary.organization,
      role: summary.myRole,
      projects: projectsSnap.docs.map((d) => d.data()),
    });
  }

  return {
    exportedAt: nowIso(),
    user: userSnap.exists ? userSnap.data() : null,
    platformRole: caller.platformRole,
    organizations: orgExports,
  };
}

export async function deleteUserAccountSafely(caller: VerifiedCaller): Promise<{
  deleted: boolean;
  message: string;
}> {
  const { db, auth } = requireFirestore();
  const orgs = await listUserOrganizations(caller.uid);

  // Block deletion if user is Owner of any organization with other active members
  for (const summary of orgs) {
    if (summary.myRole === 'Owner' && summary.memberCount > 1) {
      throw new WorkspaceHttpError(
        `You are the sole Owner of "${summary.organization.name}" which still has ${summary.memberCount} members. Transfer organization ownership before deleting your account.`,
        409,
        'OWNER_TRANSFER_REQUIRED'
      );
    }
  }

  const batch = db.batch();
  for (const summary of orgs) {
    const orgRef = db.collection('organizations').doc(summary.organization.orgId);
    if (summary.myRole === 'Owner' && summary.memberCount <= 1) {
      batch.set(orgRef, { status: 'archived', updatedAt: nowIso() }, { merge: true });
    }
    batch.set(
      orgRef.collection('members').doc(caller.uid),
      { status: 'removed', updatedAt: nowIso() },
      { merge: true }
    );
    batch.delete(
      db.collection('userOrgs').doc(caller.uid).collection('memberships').doc(summary.organization.orgId)
    );
  }

  batch.delete(db.collection('users').doc(caller.uid).collection('private').doc('account'));
  batch.delete(db.collection('users').doc(caller.uid));
  await batch.commit();

  if (auth) {
    await auth.deleteUser(caller.uid).catch(() => undefined);
  }

  return {
    deleted: true,
    message: 'Account profile, memberships, and solo workspaces cleaned up cleanly.',
  };
}

export async function createOrganization(
  caller: VerifiedCaller,
  body: Record<string, unknown>
): Promise<OrganizationSummary> {
  const { db } = requireFirestore();
  const name = sanitizeShortString(body.name, 90);
  if (!name || name.length < 2) {
    throw new WorkspaceHttpError('Organization name must be at least 2 characters.', 400, 'INVALID_ORG_NAME');
  }
  const type =
    body.type === 'Personal Workspace' ? 'Personal Workspace' : 'Team Organization';
  const ts = nowIso();
  const orgId = createId('org');

  const org: Organization = {
    orgId,
    name,
    slug: sanitizeSlug(name),
    type,
    ownerUid: caller.uid,
    industryFocus: sanitizeShortString(body.industryFocus, 100, 'Digital Asset Listing'),
    primaryRegion: sanitizeShortString(body.primaryRegion, 60, 'Global'),
    status: 'active',
    createdAt: ts,
    updatedAt: ts,
  };

  const ownerMember: OrganizationMember = {
    uid: caller.uid,
    orgId,
    email: caller.email,
    displayName: caller.displayName,
    role: 'Owner',
    status: 'active',
    invitedByUid: null,
    joinedAt: ts,
    updatedAt: ts,
  };

  const batch = db.batch();
  batch.set(db.collection('organizations').doc(orgId), org);
  batch.set(db.collection('organizations').doc(orgId).collection('members').doc(caller.uid), ownerMember);
  batch.set(db.collection('userOrgs').doc(caller.uid).collection('memberships').doc(orgId), {
    orgId,
    role: 'Owner',
    status: 'active',
    joinedAt: ts,
    updatedAt: ts,
  });
  batch.set(db.collection('users').doc(caller.uid), { defaultOrgId: orgId, updatedAt: ts }, { merge: true });
  await batch.commit();

  return {
    organization: org,
    myRole: 'Owner',
    memberCount: 1,
    projectCount: 0,
  };
}

export async function updateOrganizationSettings(
  orgId: string,
  orgRole: OrganizationRole,
  body: Record<string, unknown>
): Promise<Organization> {
  if (!hasAtLeastOrgRole(orgRole, 'Admin')) {
    throw new WorkspaceHttpError('Only Owners and Admins can update organization settings.', 403, 'FORBIDDEN');
  }
  const { db } = requireFirestore();
  const orgRef = db.collection('organizations').doc(orgId);
  const snap = await orgRef.get();
  if (!snap.exists) {
    throw new WorkspaceHttpError('Organization not found.', 404, 'ORG_NOT_FOUND');
  }
  const current = snap.data() as Organization;
  const name = sanitizeShortString(body.name, 90, current.name);
  const updated: Organization = {
    ...current,
    name: name.length >= 2 ? name : current.name,
    slug: sanitizeSlug(name.length >= 2 ? name : current.name),
    industryFocus: sanitizeShortString(body.industryFocus, 100, current.industryFocus),
    primaryRegion: sanitizeShortString(body.primaryRegion, 60, current.primaryRegion),
    updatedAt: nowIso(),
  };
  await orgRef.set(updated, { merge: true });
  return updated;
}

export async function listOrganizationMembersAndInvites(orgId: string): Promise<{
  members: OrganizationMember[];
  invitations: OrganizationInvitation[];
}> {
  const { db } = requireFirestore();
  const orgRef = db.collection('organizations').doc(orgId);
  const [membersSnap, invitesSnap] = await Promise.all([
    orgRef.collection('members').where('status', '==', 'active').limit(100).get(),
    orgRef.collection('invitations').orderBy('createdAt', 'desc').limit(50).get(),
  ]);

  const members = membersSnap.docs.map((d) => d.data() as OrganizationMember);
  const invitations = invitesSnap.docs.map((d) => ({
    ...(d.data() as OrganizationInvitation),
    tokenHash: '[redacted]',
  }));

  return { members, invitations };
}

export async function createInvitation(
  caller: VerifiedCaller,
  orgId: string,
  orgRole: OrganizationRole,
  body: Record<string, unknown>,
  appBaseUrl: string
): Promise<{
  invitation: OrganizationInvitation;
  acceptUrl: string;
  emailDelivery: {
    delivered: boolean;
    status: string;
    message: string;
  };
}> {
  if (!hasAtLeastOrgRole(orgRole, 'Admin')) {
    throw new WorkspaceHttpError('Only Owners and Admins can invite members.', 403, 'FORBIDDEN');
  }
  const email = sanitizeShortString(body.email, 160).toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new WorkspaceHttpError('Valid recipient email address is required.', 400, 'INVALID_EMAIL');
  }

  const requestedRole = body.role as OrganizationRole;
  const allowedInviteRoles: OrganizationRole[] = ['Admin', 'Analyst', 'Member', 'Viewer'];
  if (!allowedInviteRoles.includes(requestedRole)) {
    throw new WorkspaceHttpError(
      'Invited role must be Admin, Analyst, Member, or Viewer (Owner cannot be assigned via invitation).',
      400,
      'INVALID_INVITE_ROLE'
    );
  }
  if (requestedRole === 'Admin' && orgRole !== 'Owner') {
    throw new WorkspaceHttpError(
      'Only the Organization Owner can invite new Admins.',
      403,
      'OWNER_REQUIRED_FOR_ADMIN_INVITE'
    );
  }

  const { db } = requireFirestore();
  const orgRef = db.collection('organizations').doc(orgId);
  const orgSnap = await orgRef.get();
  if (!orgSnap.exists) {
    throw new WorkspaceHttpError('Organization not found.', 404, 'ORG_NOT_FOUND');
  }
  const org = orgSnap.data() as Organization;

  // Prevent duplicate active membership
  const existingMemberSnap = await orgRef
    .collection('members')
    .where('email', '==', email)
    .where('status', '==', 'active')
    .limit(1)
    .get();
  if (!existingMemberSnap.empty) {
    throw new WorkspaceHttpError('This user is already an active member of the organization.', 409, 'ALREADY_MEMBER');
  }

  const { rawToken, tokenHash } = generateInvitationTokenAndHash();
  const ts = nowIso();
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  const invitationId = createId('inv');
  const acceptUrl = `${appBaseUrl.replace(/\/$/, '')}/#organization?invite=${encodeURIComponent(rawToken)}`;

  const delivery = await getEmailProvider().sendInvitationEmail({
    toEmail: email,
    organizationName: org.name,
    invitedByName: caller.displayName || caller.email,
    role: requestedRole,
    acceptUrl,
    expiresAt,
  });

  const invitation: OrganizationInvitation = {
    invitationId,
    orgId,
    orgName: org.name,
    invitedEmail: email,
    role: requestedRole,
    tokenHash,
    status: 'pending',
    invitedByUid: caller.uid,
    invitedByName: caller.displayName || caller.email,
    emailDeliveryStatus: delivery.delivered ? 'sent' : 'manual-link',
    expiresAt,
    createdAt: ts,
    acceptedAt: null,
    acceptedByUid: null,
  };

  await orgRef.collection('invitations').doc(invitationId).set(invitation);

  return {
    invitation: { ...invitation, tokenHash: '[redacted]' },
    acceptUrl,
    emailDelivery: {
      delivered: delivery.delivered,
      status: delivery.status,
      message: delivery.message,
    },
  };
}

export async function acceptInvitationByToken(
  caller: VerifiedCaller,
  rawToken: string
): Promise<{ organizationId: string; role: OrganizationRole; orgName: string }> {
  if (!caller.emailVerified) {
    throw new WorkspaceHttpError(
      'Please verify your email address before accepting an organization invitation.',
      403,
      'EMAIL_VERIFICATION_REQUIRED'
    );
  }
  const cleanToken = sanitizeShortString(rawToken, 256);
  if (!cleanToken) {
    throw new WorkspaceHttpError('Invitation token is required.', 400, 'MISSING_TOKEN');
  }

  const tokenHash = hashInvitationToken(cleanToken);
  const { db } = requireFirestore();

  const invSnap = await db
    .collectionGroup('invitations')
    .where('tokenHash', '==', tokenHash)
    .limit(1)
    .get();

  if (invSnap.empty) {
    throw new WorkspaceHttpError('Invitation token is invalid or no longer exists.', 404, 'INVITE_NOT_FOUND');
  }

  const invDoc = invSnap.docs[0];
  const inv = invDoc.data() as OrganizationInvitation;

  if (inv.status !== 'pending') {
    throw new WorkspaceHttpError(
      `Invitation cannot be accepted because its status is "${inv.status}".`,
      409,
      'INVITE_NOT_PENDING'
    );
  }

  if (new Date(inv.expiresAt).getTime() <= Date.now()) {
    await invDoc.ref.set({ status: 'expired' }, { merge: true });
    throw new WorkspaceHttpError('This invitation link has expired.', 410, 'INVITE_EXPIRED');
  }

  if (inv.invitedEmail.toLowerCase() !== caller.email.toLowerCase()) {
    throw new WorkspaceHttpError(
      `This invitation was issued for ${inv.invitedEmail}. Sign in with that verified email to accept.`,
      403,
      'INVITE_EMAIL_MISMATCH'
    );
  }

  const ts = nowIso();
  const member: OrganizationMember = {
    uid: caller.uid,
    orgId: inv.orgId,
    email: caller.email,
    displayName: caller.displayName,
    role: inv.role,
    status: 'active',
    invitedByUid: inv.invitedByUid,
    joinedAt: ts,
    updatedAt: ts,
  };

  const batch = db.batch();
  batch.set(
    db.collection('organizations').doc(inv.orgId).collection('members').doc(caller.uid),
    member
  );
  batch.set(db.collection('userOrgs').doc(caller.uid).collection('memberships').doc(inv.orgId), {
    orgId: inv.orgId,
    role: inv.role,
    status: 'active',
    joinedAt: ts,
    updatedAt: ts,
  });
  batch.set(
    invDoc.ref,
    {
      status: 'accepted',
      acceptedAt: ts,
      acceptedByUid: caller.uid,
    },
    { merge: true }
  );
  await batch.commit();

  return {
    organizationId: inv.orgId,
    role: inv.role,
    orgName: inv.orgName,
  };
}

export async function manageInvitation(
  caller: VerifiedCaller,
  orgId: string,
  invitationId: string,
  action: 'cancel' | 'reject' | 'resend',
  orgRole: OrganizationRole | null,
  appBaseUrl: string
): Promise<{
  invitation: OrganizationInvitation;
  acceptUrl?: string;
  emailDelivery?: { delivered: boolean; status: string; message: string };
}> {
  const { db } = requireFirestore();
  const invRef = db.collection('organizations').doc(orgId).collection('invitations').doc(invitationId);
  const snap = await invRef.get();
  if (!snap.exists) {
    throw new WorkspaceHttpError('Invitation not found.', 404, 'INVITE_NOT_FOUND');
  }
  const inv = snap.data() as OrganizationInvitation;

  if (action === 'reject') {
    if (inv.invitedEmail.toLowerCase() !== caller.email.toLowerCase()) {
      throw new WorkspaceHttpError('Only the invited recipient can reject this invitation.', 403, 'FORBIDDEN');
    }
    if (inv.status !== 'pending') {
      throw new WorkspaceHttpError('Only pending invitations can be rejected.', 409, 'INVALID_STATE');
    }
    await invRef.set({ status: 'rejected' }, { merge: true });
    return { invitation: { ...inv, status: 'rejected', tokenHash: '[redacted]' } };
  }

  if (!orgRole || !hasAtLeastOrgRole(orgRole, 'Admin')) {
    throw new WorkspaceHttpError('Only Owners and Admins can cancel or resend invitations.', 403, 'FORBIDDEN');
  }

  if (action === 'cancel') {
    if (inv.status !== 'pending') {
      throw new WorkspaceHttpError('Only pending invitations can be canceled.', 409, 'INVALID_STATE');
    }
    await invRef.set({ status: 'canceled' }, { merge: true });
    return { invitation: { ...inv, status: 'canceled', tokenHash: '[redacted]' } };
  }

  // resend
  const { rawToken, tokenHash } = generateInvitationTokenAndHash();
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  const acceptUrl = `${appBaseUrl.replace(/\/$/, '')}/#organization?invite=${encodeURIComponent(rawToken)}`;
  const delivery = await getEmailProvider().sendInvitationEmail({
    toEmail: inv.invitedEmail,
    organizationName: inv.orgName,
    invitedByName: caller.displayName || caller.email,
    role: inv.role,
    acceptUrl,
    expiresAt,
  });

  await invRef.set(
    {
      tokenHash,
      status: 'pending',
      expiresAt,
      emailDeliveryStatus: delivery.delivered ? 'sent' : 'manual-link',
    },
    { merge: true }
  );

  return {
    invitation: {
      ...inv,
      status: 'pending',
      expiresAt,
      tokenHash: '[redacted]',
    },
    acceptUrl,
    emailDelivery: {
      delivered: delivery.delivered,
      status: delivery.status,
      message: delivery.message,
    },
  };
}

export async function updateOrganizationMemberRole(
  caller: VerifiedCaller,
  orgId: string,
  actorRole: OrganizationRole,
  targetUid: string,
  nextRole: OrganizationRole
): Promise<OrganizationMember> {
  const { db } = requireFirestore();
  const memberRef = db.collection('organizations').doc(orgId).collection('members').doc(targetUid);
  const snap = await memberRef.get();
  if (!snap.exists) {
    throw new WorkspaceHttpError('Organization member not found.', 404, 'MEMBER_NOT_FOUND');
  }
  const target = snap.data() as OrganizationMember;
  if (target.status !== 'active') {
    throw new WorkspaceHttpError('Member is not active.', 409, 'MEMBER_INACTIVE');
  }

  const check = canAssignOrganizationRole({
    actorRole,
    targetCurrentRole: target.role,
    nextRole,
    isSelf: caller.uid === targetUid,
  });
  if (!check.allowed) {
    throw new WorkspaceHttpError(check.reason || 'Role change forbidden.', 403, 'ROLE_CHANGE_FORBIDDEN');
  }

  const ts = nowIso();
  const batch = db.batch();
  batch.set(memberRef, { role: nextRole, updatedAt: ts }, { merge: true });
  batch.set(
    db.collection('userOrgs').doc(targetUid).collection('memberships').doc(orgId),
    { role: nextRole, updatedAt: ts },
    { merge: true }
  );
  await batch.commit();

  return { ...target, role: nextRole, updatedAt: ts };
}

export async function removeOrganizationMember(
  caller: VerifiedCaller,
  orgId: string,
  actorRole: OrganizationRole,
  targetUid: string
): Promise<void> {
  const { db } = requireFirestore();
  const memberRef = db.collection('organizations').doc(orgId).collection('members').doc(targetUid);
  const snap = await memberRef.get();
  if (!snap.exists) {
    throw new WorkspaceHttpError('Member not found.', 404, 'MEMBER_NOT_FOUND');
  }
  const target = snap.data() as OrganizationMember;
  if (target.role === 'Owner') {
    throw new WorkspaceHttpError('Cannot remove the Organization Owner. Transfer ownership first.', 403, 'CANNOT_REMOVE_OWNER');
  }
  if (caller.uid !== targetUid && !hasAtLeastOrgRole(actorRole, 'Admin')) {
    throw new WorkspaceHttpError('Only Owners and Admins can remove other members.', 403, 'FORBIDDEN');
  }
  if (actorRole === 'Admin' && target.role === 'Admin' && caller.uid !== targetUid) {
    throw new WorkspaceHttpError('Only the Organization Owner can remove another Admin.', 403, 'FORBIDDEN');
  }

  const ts = nowIso();
  const batch = db.batch();
  batch.set(memberRef, { status: 'removed', updatedAt: ts }, { merge: true });
  batch.delete(db.collection('userOrgs').doc(targetUid).collection('memberships').doc(orgId));
  await batch.commit();
}

export async function transferOrganizationOwnership(
  caller: VerifiedCaller,
  orgId: string,
  actorRole: OrganizationRole,
  targetUid: string
): Promise<void> {
  if (actorRole !== 'Owner') {
    throw new WorkspaceHttpError('Only the current Organization Owner can transfer ownership.', 403, 'OWNER_ONLY');
  }
  if (targetUid === caller.uid) {
    throw new WorkspaceHttpError('You already own this organization.', 400, 'INVALID_TARGET');
  }
  const { db } = requireFirestore();
  const orgRef = db.collection('organizations').doc(orgId);
  const targetRef = orgRef.collection('members').doc(targetUid);
  const targetSnap = await targetRef.get();
  if (!targetSnap.exists || (targetSnap.data() as OrganizationMember).status !== 'active') {
    throw new WorkspaceHttpError('Target user must be an active member of this organization.', 404, 'MEMBER_NOT_FOUND');
  }

  const ts = nowIso();
  const batch = db.batch();
  batch.set(orgRef, { ownerUid: targetUid, updatedAt: ts }, { merge: true });
  batch.set(targetRef, { role: 'Owner', updatedAt: ts }, { merge: true });
  batch.set(orgRef.collection('members').doc(caller.uid), { role: 'Admin', updatedAt: ts }, { merge: true });
  batch.set(
    db.collection('userOrgs').doc(targetUid).collection('memberships').doc(orgId),
    { role: 'Owner', updatedAt: ts },
    { merge: true }
  );
  batch.set(
    db.collection('userOrgs').doc(caller.uid).collection('memberships').doc(orgId),
    { role: 'Admin', updatedAt: ts },
    { merge: true }
  );
  await batch.commit();
}

async function appendProjectActivity(
  orgId: string,
  projectId: string,
  caller: VerifiedCaller,
  actionType: ProjectActivityItem['actionType'],
  summary: string
) {
  const { db } = requireFirestore();
  const activityId = createId('act');
  const entry: ProjectActivityItem = {
    activityId,
    orgId,
    projectId,
    actorUid: caller.uid,
    actorName: caller.displayName || caller.email,
    actionType,
    summary,
    createdAt: nowIso(),
  };
  await db
    .collection('organizations')
    .doc(orgId)
    .collection('projects')
    .doc(projectId)
    .collection('activity')
    .doc(activityId)
    .set(entry);
}

export async function listProjects(orgId: string): Promise<WorkspaceProject[]> {
  const { db } = requireFirestore();
  const snap = await db
    .collection('organizations')
    .doc(orgId)
    .collection('projects')
    .orderBy('updatedAt', 'desc')
    .limit(100)
    .get();
  return snap.docs.map((d) => d.data() as WorkspaceProject);
}

export async function createProject(
  caller: VerifiedCaller,
  orgId: string,
  body: Record<string, unknown>
): Promise<WorkspaceProject> {
  const name = sanitizeShortString(body.name, 120);
  if (!name || name.length < 2) {
    throw new WorkspaceHttpError('Project name must be at least 2 characters.', 400, 'INVALID_PROJECT_NAME');
  }
  const { db } = requireFirestore();
  const ts = nowIso();
  const projectId = createId('proj');

  const project: WorkspaceProject = {
    projectId,
    orgId,
    name,
    tokenSymbol: sanitizeShortString(body.tokenSymbol, 20),
    assetCategory: sanitizeShortString(body.assetCategory, 60),
    developmentStage: sanitizeShortString(body.developmentStage, 60),
    description: sanitizeShortString(body.description, 1000),
    status: 'active',
    ownerUid: caller.uid,
    assessment: (body.assessment as WorkspaceProject['assessment']) ?? null,
    assessmentStep: typeof body.assessmentStep === 'number' ? body.assessmentStep : 1,
    hasCompletedAssessment: Boolean(body.hasCompletedAssessment),
    shortlistedIds: Array.isArray(body.shortlistedIds)
      ? body.shortlistedIds.filter((x): x is string => typeof x === 'string').slice(0, 30)
      : [],
    compareIds: Array.isArray(body.compareIds)
      ? body.compareIds.filter((x): x is string => typeof x === 'string').slice(0, 5)
      : [],
    costInput: (body.costInput as WorkspaceProject['costInput']) ?? null,
    timelineInput: (body.timelineInput as WorkspaceProject['timelineInput']) ?? null,
    prepPlanSession: (body.prepPlanSession as WorkspaceProject['prepPlanSession']) ?? null,
    strategyReports: Array.isArray(body.strategyReports)
      ? (body.strategyReports as WorkspaceProject['strategyReports']).slice(0, 10)
      : [],
    tags: Array.isArray(body.tags)
      ? body.tags.filter((x): x is string => typeof x === 'string').slice(0, 12)
      : [],
    fingerprintHash:
      typeof body.fingerprintHash === 'string' ? body.fingerprintHash.slice(0, 64) : undefined,
    createdAt: ts,
    updatedAt: ts,
  };

  await db
    .collection('organizations')
    .doc(orgId)
    .collection('projects')
    .doc(projectId)
    .set(project);

  await appendProjectActivity(orgId, projectId, caller, 'project_created', `Created project "${name}".`);
  return project;
}

export async function updateProject(
  caller: VerifiedCaller,
  orgId: string,
  projectId: string,
  body: Record<string, unknown>
): Promise<WorkspaceProject> {
  const { db } = requireFirestore();
  const ref = db.collection('organizations').doc(orgId).collection('projects').doc(projectId);
  const snap = await ref.get();
  if (!snap.exists) {
    throw new WorkspaceHttpError('Project not found.', 404, 'PROJECT_NOT_FOUND');
  }
  const current = snap.data() as WorkspaceProject;
  const ts = nowIso();

  const next: WorkspaceProject = {
    ...current,
    name: sanitizeShortString(body.name, 120, current.name) || current.name,
    tokenSymbol:
      body.tokenSymbol !== undefined
        ? sanitizeShortString(body.tokenSymbol, 20)
        : current.tokenSymbol,
    assetCategory:
      body.assetCategory !== undefined
        ? sanitizeShortString(body.assetCategory, 60)
        : current.assetCategory,
    developmentStage:
      body.developmentStage !== undefined
        ? sanitizeShortString(body.developmentStage, 60)
        : current.developmentStage,
    description:
      body.description !== undefined
        ? sanitizeShortString(body.description, 1000)
        : current.description,
    assessment:
      body.assessment !== undefined
        ? (body.assessment as WorkspaceProject['assessment'])
        : current.assessment,
    assessmentStep:
      typeof body.assessmentStep === 'number' ? body.assessmentStep : current.assessmentStep,
    hasCompletedAssessment:
      typeof body.hasCompletedAssessment === 'boolean'
        ? body.hasCompletedAssessment
        : current.hasCompletedAssessment,
    shortlistedIds: Array.isArray(body.shortlistedIds)
      ? body.shortlistedIds.filter((x): x is string => typeof x === 'string').slice(0, 30)
      : current.shortlistedIds,
    compareIds: Array.isArray(body.compareIds)
      ? body.compareIds.filter((x): x is string => typeof x === 'string').slice(0, 5)
      : current.compareIds,
    costInput:
      body.costInput !== undefined
        ? (body.costInput as WorkspaceProject['costInput'])
        : current.costInput,
    timelineInput:
      body.timelineInput !== undefined
        ? (body.timelineInput as WorkspaceProject['timelineInput'])
        : current.timelineInput,
    prepPlanSession:
      body.prepPlanSession !== undefined
        ? (body.prepPlanSession as WorkspaceProject['prepPlanSession'])
        : current.prepPlanSession,
    strategyReports: Array.isArray(body.strategyReports)
      ? (body.strategyReports as WorkspaceProject['strategyReports']).slice(0, 10)
      : current.strategyReports,
    tags: Array.isArray(body.tags)
      ? body.tags.filter((x): x is string => typeof x === 'string').slice(0, 12)
      : current.tags,
    updatedAt: ts,
  };

  await ref.set(next, { merge: true });
  await appendProjectActivity(orgId, projectId, caller, 'project_updated', 'Saved project workspace updates.');
  return next;
}

export async function archiveOrReopenOrDuplicateOrDeleteProject(
  caller: VerifiedCaller,
  orgId: string,
  projectId: string,
  action: 'archive' | 'reopen' | 'duplicate' | 'delete'
): Promise<{ project?: WorkspaceProject; deleted?: boolean }> {
  const { db } = requireFirestore();
  const ref = db.collection('organizations').doc(orgId).collection('projects').doc(projectId);
  const snap = await ref.get();
  if (!snap.exists) {
    throw new WorkspaceHttpError('Project not found.', 404, 'PROJECT_NOT_FOUND');
  }
  const current = snap.data() as WorkspaceProject;

  if (action === 'archive' || action === 'reopen') {
    const nextStatus = action === 'archive' ? 'archived' : 'active';
    const next = { ...current, status: nextStatus, updatedAt: nowIso() } as WorkspaceProject;
    await ref.set({ status: nextStatus, updatedAt: next.updatedAt }, { merge: true });
    await appendProjectActivity(
      orgId,
      projectId,
      caller,
      action === 'archive' ? 'project_archived' : 'project_reopened',
      action === 'archive' ? 'Archived project.' : 'Reopened project.'
    );
    return { project: next };
  }

  if (action === 'duplicate') {
    const copy = await createProject(caller, orgId, {
      ...current,
      name: `${current.name} (Copy)`.slice(0, 120),
      fingerprintHash: undefined,
    });
    await appendProjectActivity(
      orgId,
      copy.projectId,
      caller,
      'project_duplicated',
      `Duplicated from project "${current.name}".`
    );
    return { project: copy };
  }

  await ref.delete();
  return { deleted: true };
}

export async function listProjectComments(orgId: string, projectId: string): Promise<ProjectComment[]> {
  const { db } = requireFirestore();
  const snap = await db
    .collection('organizations')
    .doc(orgId)
    .collection('projects')
    .doc(projectId)
    .collection('comments')
    .orderBy('createdAt', 'desc')
    .limit(100)
    .get();
  return snap.docs.map((d) => d.data() as ProjectComment);
}

export async function addProjectComment(
  caller: VerifiedCaller,
  orgId: string,
  projectId: string,
  rawBody: unknown
): Promise<ProjectComment> {
  const body = sanitizeShortString(rawBody, 2000);
  if (!body) {
    throw new WorkspaceHttpError('Comment text cannot be empty.', 400, 'EMPTY_COMMENT');
  }
  const { db } = requireFirestore();
  const ts = nowIso();
  const commentId = createId('cmt');
  const comment: ProjectComment = {
    commentId,
    orgId,
    projectId,
    authorUid: caller.uid,
    authorName: caller.displayName || caller.email,
    authorEmail: caller.email,
    body,
    createdAt: ts,
    updatedAt: ts,
  };
  await db
    .collection('organizations')
    .doc(orgId)
    .collection('projects')
    .doc(projectId)
    .collection('comments')
    .doc(commentId)
    .set(comment);
  await appendProjectActivity(orgId, projectId, caller, 'comment_added', 'Added a team research note.');
  return comment;
}

export async function listProjectActivity(
  orgId: string,
  projectId: string
): Promise<ProjectActivityItem[]> {
  const { db } = requireFirestore();
  const snap = await db
    .collection('organizations')
    .doc(orgId)
    .collection('projects')
    .doc(projectId)
    .collection('activity')
    .orderBy('createdAt', 'desc')
    .limit(50)
    .get();
  return snap.docs.map((d) => d.data() as ProjectActivityItem);
}

export async function migrateLocalWorkspaceData(
  caller: VerifiedCaller,
  orgId: string,
  body: Record<string, unknown>
): Promise<LocalMigrationSummary> {
  const conflictMode: MigrationConflictMode =
    body.conflictMode === 'overwrite' || body.conflictMode === 'copy'
      ? body.conflictMode
      : 'skip';
  const targetProjectId =
    typeof body.targetProjectId === 'string' && SAFE_ID_REGEX.test(body.targetProjectId)
      ? body.targetProjectId
      : null;

  const snapshot = body.snapshot as Record<string, unknown> | undefined;
  if (!snapshot || typeof snapshot !== 'object') {
    throw new WorkspaceHttpError('Missing localStorage snapshot payload.', 400, 'INVALID_MIGRATION');
  }

  const { db } = requireFirestore();
  const projectsRef = db.collection('organizations').doc(orgId).collection('projects');
  const results: LocalMigrationItemResult[] = [];
  let activeProject: WorkspaceProject | null = null;

  if (targetProjectId) {
    const tSnap = await projectsRef.doc(targetProjectId).get();
    if (tSnap.exists) activeProject = tSnap.data() as WorkspaceProject;
  }

  const asmtSess = snapshot.assessmentSession as Record<string, unknown> | null | undefined;
  const intelSess = snapshot.intelligenceSession as Record<string, unknown> | null | undefined;
  const prepSess = snapshot.prepPlanSession as Record<string, unknown> | null | undefined;
  const reportsObj = snapshot.strategyReports as { items?: Array<Record<string, unknown>> } | undefined;
  const verifCustom = snapshot.verificationCustomChanges as Record<string, unknown> | null | undefined;

  if (asmtSess && asmtSess.raw && typeof asmtSess.raw === 'object') {
    const rawObj = asmtSess.raw as {
      assessment?: {
        projectName?: string;
        tokenTicker?: string;
        assetCategory?: string;
        developmentStage?: string;
        description?: string;
      };
      currentStep?: number;
      hasCompletedAssessment?: boolean;
      shortlistedIds?: string[];
    };
    const fp = computeCanonicalFingerprint(rawObj.assessment || rawObj);
    const dupSnap = await projectsRef.where('fingerprintHash', '==', fp).limit(1).get();

    if (!dupSnap.empty && conflictMode === 'skip') {
      activeProject = dupSnap.docs[0].data() as WorkspaceProject;
      results.push({
        itemType: 'assessment',
        label: rawObj.assessment?.projectName || 'Local Project Assessment',
        status: 'skipped_duplicate',
        detail: 'Matching project assessment already exists in cloud workspace.',
        targetId: activeProject.projectId,
      });
    } else if (!dupSnap.empty && conflictMode === 'overwrite') {
      const existing = dupSnap.docs[0].data() as WorkspaceProject;
      activeProject = await updateProject(caller, orgId, existing.projectId, {
        assessment: rawObj.assessment ?? existing.assessment,
        assessmentStep: rawObj.currentStep ?? existing.assessmentStep,
        hasCompletedAssessment: Boolean(rawObj.hasCompletedAssessment),
        shortlistedIds: rawObj.shortlistedIds ?? existing.shortlistedIds,
      });
      results.push({
        itemType: 'assessment',
        label: activeProject.name,
        status: 'migrated',
        detail: 'Updated existing cloud project with local assessment.',
        targetId: activeProject.projectId,
      });
    } else {
      activeProject = await createProject(caller, orgId, {
        name: rawObj.assessment?.projectName || 'Migrated Project Assessment',
        tokenSymbol: rawObj.assessment?.tokenTicker || '',
        assetCategory: rawObj.assessment?.assetCategory || '',
        developmentStage: rawObj.assessment?.developmentStage || '',
        description: rawObj.assessment?.description || '',
        assessment: rawObj.assessment ?? null,
        assessmentStep: rawObj.currentStep ?? 1,
        hasCompletedAssessment: Boolean(rawObj.hasCompletedAssessment),
        shortlistedIds: rawObj.shortlistedIds ?? [],
        fingerprintHash: conflictMode === 'copy' ? `${fp}_copy_${Date.now()}` : fp,
      });
      results.push({
        itemType: 'assessment',
        label: activeProject.name,
        status: 'migrated',
        detail: 'Migrated assessment & shortlist into cloud workspace project.',
        targetId: activeProject.projectId,
      });
    }
  }

  // Ensure a target project exists if intelligence/prep/reports are present without assessment
  if (!activeProject && (intelSess?.raw || prepSess?.raw || (reportsObj?.items?.length ?? 0) > 0)) {
    activeProject = await createProject(caller, orgId, {
      name: 'Migrated Exchange Research',
      description: 'Workspace container created automatically during localStorage migration.',
    });
  }

  if (intelSess?.raw && activeProject) {
    await updateProject(caller, orgId, activeProject.projectId, {
      costInput: (intelSess.raw as { costInput?: unknown }).costInput ?? activeProject.costInput,
      timelineInput:
        (intelSess.raw as { timelineInput?: unknown }).timelineInput ?? activeProject.timelineInput,
    });
    results.push({
      itemType: 'intelligence',
      label: 'Cost & Timeline Parameters',
      status: 'migrated',
      detail: `Saved calculator parameters into "${activeProject.name}".`,
      targetId: activeProject.projectId,
    });
  }

  if (prepSess?.raw && activeProject) {
    await updateProject(caller, orgId, activeProject.projectId, {
      prepPlanSession: prepSess.raw,
    });
    results.push({
      itemType: 'prep_plan',
      label: 'Listing Preparation Checklist & Plan',
      status: 'migrated',
      detail: `Saved preparation plan into "${activeProject.name}".`,
      targetId: activeProject.projectId,
    });
  }

  if (reportsObj && Array.isArray(reportsObj.items) && activeProject) {
    const existingIds = new Set(activeProject.strategyReports.map((r) => r.reportId));
    const incomingReports = reportsObj.items
      .map((i) => i.raw)
      .filter((r): r is WorkspaceProject['strategyReports'][number] => Boolean(r && typeof r === 'object'));

    let added = 0;
    let skipped = 0;
    const merged = [...activeProject.strategyReports];
    for (const r of incomingReports) {
      if (existingIds.has(r.reportId)) {
        if (conflictMode === 'overwrite') {
          const idx = merged.findIndex((x) => x.reportId === r.reportId);
          if (idx >= 0) merged[idx] = r;
          added++;
        } else {
          skipped++;
        }
      } else {
        merged.unshift(r);
        added++;
      }
    }
    await updateProject(caller, orgId, activeProject.projectId, {
      strategyReports: merged.slice(0, 10),
    });
    results.push({
      itemType: 'strategy_report',
      label: `${incomingReports.length} AI Strategy Report(s)`,
      status: added > 0 ? 'migrated' : 'skipped_duplicate',
      detail: `Migrated ${added}, skipped ${skipped} existing report(s).`,
      targetId: activeProject.projectId,
    });
  }

  if (verifCustom && verifCustom.hasData) {
    results.push({
      itemType: 'verification_dataset',
      label: 'Local Verification Edits (Phase 2.3)',
      status: 'requires_attention',
      detail:
        'Platform-wide exchange verification records require Platform Reviewer privileges and cannot be bulk-written from a tenant workspace migration. Export JSON from the Admin Console if you are an authorized reviewer.',
    });
  }

  if (activeProject) {
    await appendProjectActivity(
      orgId,
      activeProject.projectId,
      caller,
      'local_migrated',
      `Migrated ${results.filter((r) => r.status === 'migrated').length} browser dataset(s) to cloud.`
    );
  }

  return {
    orgId,
    targetProjectId: activeProject?.projectId ?? null,
    conflictMode,
    detectedCount: results.length,
    migratedCount: results.filter((r) => r.status === 'migrated').length,
    skippedCount: results.filter((r) => r.status === 'skipped_duplicate').length,
    attentionCount: results.filter((r) => r.status === 'requires_attention').length,
    errorCount: results.filter((r) => r.status === 'error').length,
    results,
    completedAt: nowIso(),
  };
}

export async function uploadWorkspaceDocument(
  caller: VerifiedCaller,
  orgId: string,
  projectId: string,
  file: { originalname: string; mimetype: string; size: number; buffer: Buffer },
  categoryRaw: unknown
): Promise<WorkspaceDocumentRecord> {
  const { safeFileName, mimeType, sizeBytes } = validateUploadFile(file);
  const validCategories: WorkspaceDocumentCategory[] = [
    'whitepaper',
    'tokenomics',
    'legal',
    'audit',
    'exchange-submission',
    'other',
  ];
  const category: WorkspaceDocumentCategory = validCategories.includes(
    categoryRaw as WorkspaceDocumentCategory
  )
    ? (categoryRaw as WorkspaceDocumentCategory)
    : 'other';

  const { db, storage } = requireFirestore();
  const bucketName = getConfiguredStorageBucket();
  if (!storage || !bucketName) {
    throw new WorkspaceHttpError(
      'Firebase Storage bucket is not configured on the server. Set FIREBASE_STORAGE_BUCKET to enable private document uploads.',
      503,
      'STORAGE_NOT_CONFIGURED'
    );
  }

  const projectSnap = await db
    .collection('organizations')
    .doc(orgId)
    .collection('projects')
    .doc(projectId)
    .get();
  if (!projectSnap.exists) {
    throw new WorkspaceHttpError('Target project does not exist in this organization.', 404, 'PROJECT_NOT_FOUND');
  }

  const docId = createId('doc');
  const safeStoragePath = buildPrivateDocumentStoragePath({
    orgId,
    projectId,
    docId,
    fileName: safeFileName,
  });

  const bucket = storage.bucket(bucketName);
  const gcsFile = bucket.file(safeStoragePath);
  await gcsFile.save(file.buffer, {
    contentType: mimeType,
    resumable: false,
    metadata: {
      metadata: {
        orgId,
        projectId,
        docId,
        uploadedByUid: caller.uid,
      },
    },
  });

  const record: WorkspaceDocumentRecord = {
    docId,
    orgId,
    projectId,
    fileName: safeFileName,
    safeStoragePath,
    mimeType,
    sizeBytes,
    category,
    uploadedByUid: caller.uid,
    uploadedByName: caller.displayName || caller.email,
    status: 'uploaded',
    createdAt: nowIso(),
  };

  await db
    .collection('organizations')
    .doc(orgId)
    .collection('projects')
    .doc(projectId)
    .collection('documents')
    .doc(docId)
    .set(record);

  await appendProjectActivity(
    orgId,
    projectId,
    caller,
    'document_uploaded',
    `Uploaded private document "${safeFileName}" (${Math.round(sizeBytes / 1024)} KB).`
  );

  return record;
}

export async function listWorkspaceDocuments(
  orgId: string,
  projectId: string
): Promise<WorkspaceDocumentRecord[]> {
  const { db } = requireFirestore();
  const snap = await db
    .collection('organizations')
    .doc(orgId)
    .collection('projects')
    .doc(projectId)
    .collection('documents')
    .orderBy('createdAt', 'desc')
    .limit(100)
    .get();
  return snap.docs.map((d) => d.data() as WorkspaceDocumentRecord);
}

export async function downloadWorkspaceDocumentStream(
  orgId: string,
  projectId: string,
  docId: string
): Promise<{ record: WorkspaceDocumentRecord; buffer: Buffer }> {
  const { db, storage } = requireFirestore();
  const bucketName = getConfiguredStorageBucket();
  if (!storage || !bucketName) {
    throw new WorkspaceHttpError('Firebase Storage bucket is not configured.', 503, 'STORAGE_NOT_CONFIGURED');
  }

  const docSnap = await db
    .collection('organizations')
    .doc(orgId)
    .collection('projects')
    .doc(projectId)
    .collection('documents')
    .doc(docId)
    .get();
  if (!docSnap.exists) {
    throw new WorkspaceHttpError('Document not found.', 404, 'DOC_NOT_FOUND');
  }
  const record = docSnap.data() as WorkspaceDocumentRecord;
  if (!record.safeStoragePath.startsWith(`organizations/${orgId}/projects/${projectId}/documents/`)) {
    throw new WorkspaceHttpError('Document path boundary violation.', 403, 'PATH_BOUNDARY_ERROR');
  }

  const [buffer] = await storage.bucket(bucketName).file(record.safeStoragePath).download();
  return { record, buffer };
}

export async function deleteOrArchiveWorkspaceDocument(
  caller: VerifiedCaller,
  orgId: string,
  projectId: string,
  docId: string,
  permanent: boolean
): Promise<WorkspaceDocumentRecord> {
  const { db, storage } = requireFirestore();
  const docRef = db
    .collection('organizations')
    .doc(orgId)
    .collection('projects')
    .doc(projectId)
    .collection('documents')
    .doc(docId);
  const snap = await docRef.get();
  if (!snap.exists) {
    throw new WorkspaceHttpError('Document not found.', 404, 'DOC_NOT_FOUND');
  }
  const record = snap.data() as WorkspaceDocumentRecord;

  if (permanent) {
    const bucketName = getConfiguredStorageBucket();
    if (storage && bucketName) {
      await storage.bucket(bucketName).file(record.safeStoragePath).delete({ ignoreNotFound: true });
    }
    await docRef.delete();
  } else {
    await docRef.set({ status: 'archived' }, { merge: true });
  }

  await appendProjectActivity(
    orgId,
    projectId,
    caller,
    'document_archived',
    `${permanent ? 'Permanently deleted' : 'Archived'} document "${record.fileName}".`
  );
  return record;
}

export async function logAiUsageToFirestore(record: Omit<AiUsageRecord, 'usageId' | 'createdAt'>): Promise<void> {
  const services = getFirebaseAdminServices();
  if (!services.configured || !services.db) return;
  try {
    const usageId = createId('ai');
    const full: AiUsageRecord = {
      ...record,
      usageId,
      createdAt: nowIso(),
    };
    await services.db.collection('aiUsageLogs').doc(usageId).set(full);
  } catch {
    // Usage logging should never break primary AI responses
  }
}

export async function getWorkspaceAiUsage(orgId: string): Promise<AiUsageRecord[]> {
  const { db } = requireFirestore();
  const snap = await db
    .collection('aiUsageLogs')
    .where('orgId', '==', orgId)
    .orderBy('createdAt', 'desc')
    .limit(50)
    .get();
  return snap.docs.map((d) => d.data() as AiUsageRecord);
}

// ---------------------------------------------------------------------------
// Platform Administration & Audit Logs (Strictly Server-Verified Platform RBAC)
// ---------------------------------------------------------------------------

export async function writePlatformAuditLog(
  caller: VerifiedCaller,
  entry: {
    action: string;
    targetType: PlatformAuditLog['targetType'];
    targetId: string;
    details: string;
  }
): Promise<PlatformAuditLog> {
  const { db } = requireFirestore();
  const logId = createId('audit');
  const log: PlatformAuditLog = {
    logId,
    actorUid: caller.uid,
    actorEmail: caller.email,
    actorPlatformRole: caller.platformRole || 'Support Agent',
    action: entry.action,
    targetType: entry.targetType,
    targetId: entry.targetId,
    details: entry.details,
    createdAt: nowIso(),
  };
  await db.collection('platform').doc('auditLogs').collection('entries').doc(logId).set(log);
  return log;
}

export async function getPlatformOverviewAndLogs(caller: VerifiedCaller) {
  const { db } = requireFirestore();
  const [logsSnap, rolesSnap, sourcesSnap, historySnap] = await Promise.all([
    db
      .collection('platform')
      .doc('auditLogs')
      .collection('entries')
      .orderBy('createdAt', 'desc')
      .limit(100)
      .get(),
    db.collection('platformRoles').limit(50).get(),
    db.collection('platform').doc('verificationState').collection('sources').limit(200).get(),
    db
      .collection('platform')
      .doc('verificationState')
      .collection('history')
      .orderBy('timestamp', 'desc')
      .limit(200)
      .get(),
  ]);

  return {
    callerRole: caller.platformRole,
    auditLogs: logsSnap.docs.map((d) => d.data() as PlatformAuditLog),
    platformStaff: rolesSnap.docs.map((d) => ({ uid: d.id, ...d.data() })),
    cloudSourcesCount: sourcesSnap.size,
    cloudHistoryCount: historySnap.size,
  };
}

export async function recordPlatformVerificationReview(
  caller: VerifiedCaller,
  body: Record<string, unknown>
) {
  const exchangeId = assertSafeId(body.exchangeId, 'exchangeId');
  const attributeKey = assertSafeId(body.attributeKey, 'attributeKey');
  const newStatus = sanitizeShortString(body.newStatus, 60) as VerificationStatus;
  const newValue = sanitizeShortString(body.newValue, 1000);
  const sourceId = typeof body.sourceId === 'string' && body.sourceId.trim() ? body.sourceId.trim() : null;
  const reason = sanitizeShortString(body.reason, 400);

  if (
    (newStatus === 'Verified Official' || newStatus === 'Verified Independent') &&
    !sourceId
  ) {
    throw new WorkspaceHttpError(
      'Verified statuses require linking a registered primary or authoritative source ID.',
      400,
      'SOURCE_REQUIRED'
    );
  }

  const { db } = requireFirestore();
  const ts = nowIso();
  const fieldDocId = `${exchangeId}__${attributeKey}`;
  await db
    .collection('platform')
    .doc('verificationState')
    .collection('fieldOverrides')
    .doc(fieldDocId)
    .set(
      {
        exchangeId,
        attributeKey,
        newValue,
        newStatus,
        sourceId,
        verificationNotes: sanitizeShortString(body.verificationNotes, 1000),
        reviewerUid: caller.uid,
        reviewerEmail: caller.email,
        updatedAt: ts,
      },
      { merge: true }
    );

  const historyId = createId('vhist');
  await db
    .collection('platform')
    .doc('verificationState')
    .collection('history')
    .doc(historyId)
    .set({
      historyId,
      exchangeId,
      attributeKey,
      newValue,
      newStatus,
      sourceId,
      reviewer: `${caller.displayName} (${caller.email})`,
      reviewerUid: caller.uid,
      reason,
      timestamp: ts,
      serverTimestamp: FieldValue.serverTimestamp(),
    });

  const auditLog = await writePlatformAuditLog(caller, {
    action: `verification_review:${newStatus}`,
    targetType: 'venue_field',
    targetId: `${exchangeId}.${attributeKey}`,
    details: reason || `Updated field verification status to ${newStatus}`,
  });

  return { ok: true, historyId, auditLog };
}

export async function assignPlatformStaffRole(
  caller: VerifiedCaller,
  body: Record<string, unknown>
) {
  if (caller.platformRole !== 'Platform Owner') {
    throw new WorkspaceHttpError(
      'Only the Platform Owner can assign or revoke Platform Staff roles.',
      403,
      'PLATFORM_OWNER_REQUIRED'
    );
  }
  const targetUid = assertSafeId(body.targetUid, 'targetUid');
  const role = sanitizeShortString(body.role, 40) as PlatformRole;
  const active = body.active !== false;

  const { db } = requireFirestore();
  await db.collection('platformRoles').doc(targetUid).set(
    {
      role,
      active,
      assignedByUid: caller.uid,
      updatedAt: nowIso(),
    },
    { merge: true }
  );

  const auditLog = await writePlatformAuditLog(caller, {
    action: active ? `assign_platform_role:${role}` : 'revoke_platform_role',
    targetType: 'platform_role',
    targetId: targetUid,
    details: `Platform Owner ${caller.email} set role ${role} (active=${String(active)}) for UID ${targetUid}.`,
  });

  return { ok: true, auditLog };
}
