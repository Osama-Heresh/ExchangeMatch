import type { OrganizationRole, PlatformRole } from '../types/saas.ts';

export const ORGANIZATION_ROLES: readonly OrganizationRole[] = [
  'Owner',
  'Admin',
  'Analyst',
  'Member',
  'Viewer',
] as const;

export const PLATFORM_ROLES: readonly PlatformRole[] = [
  'Platform Owner',
  'Platform Administrator',
  'Verification Reviewer',
  'Data Analyst',
  'Support Agent',
] as const;

export interface OrganizationCapabilities {
  canViewWorkspace: boolean;
  canComment: boolean;
  canEditProjects: boolean;
  canCreateProjects: boolean;
  canDeleteOrArchiveProjects: boolean;
  canRunAiResearch: boolean;
  canUploadDocuments: boolean;
  canDeleteDocuments: boolean;
  canInviteMembers: boolean;
  canManageRoles: boolean;
  canRemoveMembers: boolean;
  canEditOrgSettings: boolean;
  canTransferOwnership: boolean;
  canDeleteOrg: boolean;
}

export interface PlatformCapabilities {
  isPlatformStaff: boolean;
  canViewPlatformConsole: boolean;
  canReviewAndVerifyFields: boolean;
  canManageSources: boolean;
  canEditSchedules: boolean;
  canUseAdminAiAnalyzer: boolean;
  canViewAuditLogs: boolean;
  canManagePlatformRoles: boolean;
}

const ORG_ROLE_RANK: Record<OrganizationRole, number> = {
  Viewer: 1,
  Member: 2,
  Analyst: 3,
  Admin: 4,
  Owner: 5,
};

export function hasAtLeastOrgRole(
  userRole: OrganizationRole | null | undefined,
  requiredRole: OrganizationRole
): boolean {
  if (!userRole) return false;
  return ORG_ROLE_RANK[userRole] >= ORG_ROLE_RANK[requiredRole];
}

export function getOrganizationCapabilities(
  role: OrganizationRole | null | undefined
): OrganizationCapabilities {
  if (!role) {
    return {
      canViewWorkspace: false,
      canComment: false,
      canEditProjects: false,
      canCreateProjects: false,
      canDeleteOrArchiveProjects: false,
      canRunAiResearch: false,
      canUploadDocuments: false,
      canDeleteDocuments: false,
      canInviteMembers: false,
      canManageRoles: false,
      canRemoveMembers: false,
      canEditOrgSettings: false,
      canTransferOwnership: false,
      canDeleteOrg: false,
    };
  }

  return {
    canViewWorkspace: true,
    canComment: hasAtLeastOrgRole(role, 'Member'),
    canEditProjects: hasAtLeastOrgRole(role, 'Member'),
    canCreateProjects: hasAtLeastOrgRole(role, 'Member'),
    canDeleteOrArchiveProjects: hasAtLeastOrgRole(role, 'Analyst'),
    canRunAiResearch: hasAtLeastOrgRole(role, 'Member'),
    canUploadDocuments: hasAtLeastOrgRole(role, 'Member'),
    canDeleteDocuments: hasAtLeastOrgRole(role, 'Admin'),
    canInviteMembers: hasAtLeastOrgRole(role, 'Admin'),
    canManageRoles: hasAtLeastOrgRole(role, 'Admin'),
    canRemoveMembers: hasAtLeastOrgRole(role, 'Admin'),
    canEditOrgSettings: hasAtLeastOrgRole(role, 'Admin'),
    canTransferOwnership: role === 'Owner',
    canDeleteOrg: role === 'Owner',
  };
}

export function getPlatformCapabilities(
  role: PlatformRole | null | undefined
): PlatformCapabilities {
  if (!role) {
    return {
      isPlatformStaff: false,
      canViewPlatformConsole: false,
      canReviewAndVerifyFields: false,
      canManageSources: false,
      canEditSchedules: false,
      canUseAdminAiAnalyzer: false,
      canViewAuditLogs: false,
      canManagePlatformRoles: false,
    };
  }

  const canReview =
    role === 'Platform Owner' ||
    role === 'Platform Administrator' ||
    role === 'Verification Reviewer';
  const canAnalyze = canReview || role === 'Data Analyst';
  const canAdmin = role === 'Platform Owner' || role === 'Platform Administrator';

  return {
    isPlatformStaff: true,
    canViewPlatformConsole: true,
    canReviewAndVerifyFields: canReview,
    canManageSources: canAnalyze,
    canEditSchedules: canAdmin,
    canUseAdminAiAnalyzer: canAnalyze,
    canViewAuditLogs: canAdmin || role === 'Verification Reviewer' || role === 'Support Agent',
    canManagePlatformRoles: role === 'Platform Owner',
  };
}

export function canAssignOrganizationRole(params: {
  actorRole: OrganizationRole;
  targetCurrentRole: OrganizationRole;
  nextRole: OrganizationRole;
  isSelf: boolean;
}): { allowed: boolean; reason?: string } {
  const { actorRole, targetCurrentRole, nextRole, isSelf } = params;

  if (!hasAtLeastOrgRole(actorRole, 'Admin')) {
    return { allowed: false, reason: 'Only Organization Owners and Admins can manage member roles.' };
  }

  if (nextRole === 'Owner') {
    return {
      allowed: false,
      reason: 'Use the explicit Transfer Ownership workflow rather than role assignment to make someone Owner.',
    };
  }

  if (targetCurrentRole === 'Owner') {
    return {
      allowed: false,
      reason: 'The Organization Owner cannot be demoted directly. Transfer ownership first.',
    };
  }

  if (isSelf && ORG_ROLE_RANK[nextRole] > ORG_ROLE_RANK[actorRole]) {
    return {
      allowed: false,
      reason: 'Self-privilege escalation is forbidden.',
    };
  }

  if (actorRole === 'Admin' && targetCurrentRole === 'Admin' && !isSelf) {
    return {
      allowed: false,
      reason: 'Only the Organization Owner can change another Admin’s role.',
    };
  }

  return { allowed: true };
}
