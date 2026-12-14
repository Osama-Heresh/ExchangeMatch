import type { NextFunction, Request, Response } from 'express';
import {
  getOrganizationCapabilities,
  getPlatformCapabilities,
  hasAtLeastOrgRole,
} from '../src/engine/rbac.ts';
import type { OrganizationRole, PlatformRole } from '../src/types/saas.ts';
import { getFirebaseAdminServices } from './firebaseAdmin.ts';

export interface VerifiedCaller {
  uid: string;
  email: string;
  emailVerified: boolean;
  displayName: string;
  platformRole: PlatformRole | null;
}

export interface AuthenticatedRequest extends Request {
  caller?: VerifiedCaller;
  orgRole?: OrganizationRole;
}

export interface AuthMiddlewareDeps {
  verifyToken?: (token: string) => Promise<{
    uid: string;
    email?: string;
    email_verified?: boolean;
    name?: string;
  }>;
  lookupPlatformRole?: (uid: string, email: string, emailVerified: boolean) => Promise<PlatformRole | null>;
  lookupOrgRole?: (orgId: string, uid: string) => Promise<OrganizationRole | null>;
}

const VALID_PLATFORM_ROLES: ReadonlySet<PlatformRole> = new Set<PlatformRole>([
  'Platform Owner',
  'Platform Administrator',
  'Verification Reviewer',
  'Data Analyst',
  'Support Agent',
]);

const VALID_ORG_ROLES: ReadonlySet<OrganizationRole> = new Set<OrganizationRole>([
  'Owner',
  'Admin',
  'Analyst',
  'Member',
  'Viewer',
]);

async function defaultVerifyToken(token: string) {
  const { configured, auth } = getFirebaseAdminServices();
  if (!configured || !auth) {
    const err = new Error(
      'Firebase Admin SDK is not configured on the server. Supply Firebase server credentials to verify user sessions.'
    ) as Error & { status?: number; code?: string };
    err.status = 503;
    err.code = 'FIREBASE_ADMIN_NOT_CONFIGURED';
    throw err;
  }
  return auth.verifyIdToken(token);
}

async function defaultLookupPlatformRole(
  uid: string,
  email: string,
  emailVerified: boolean
): Promise<PlatformRole | null> {
  const ownerEmail = (process.env.PLATFORM_OWNER_EMAIL || '').trim().toLowerCase();
  if (ownerEmail && emailVerified && email.toLowerCase() === ownerEmail) {
    return 'Platform Owner';
  }

  const { configured, db } = getFirebaseAdminServices();
  if (!configured || !db) return null;

  const snap = await db.collection('platformRoles').doc(uid).get();
  if (!snap.exists) return null;
  const data = snap.data() as { role?: unknown; active?: boolean } | undefined;
  if (!data || data.active === false) return null;
  if (typeof data.role === 'string' && VALID_PLATFORM_ROLES.has(data.role as PlatformRole)) {
    return data.role as PlatformRole;
  }
  return null;
}

async function defaultLookupOrgRole(orgId: string, uid: string): Promise<OrganizationRole | null> {
  const { configured, db } = getFirebaseAdminServices();
  if (!configured || !db) return null;
  const memberSnap = await db
    .collection('organizations')
    .doc(orgId)
    .collection('members')
    .doc(uid)
    .get();
  if (!memberSnap.exists) return null;
  const data = memberSnap.data() as { role?: unknown; status?: string } | undefined;
  if (!data || data.status === 'removed') return null;
  if (typeof data.role === 'string' && VALID_ORG_ROLES.has(data.role as OrganizationRole)) {
    return data.role as OrganizationRole;
  }
  return null;
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (typeof header !== 'string') return null;
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : null;
}

export function createAuthMiddleware(deps: AuthMiddlewareDeps = {}) {
  const verifyToken = deps.verifyToken ?? defaultVerifyToken;
  const lookupPlatformRole = deps.lookupPlatformRole ?? defaultLookupPlatformRole;
  const lookupOrgRole = deps.lookupOrgRole ?? defaultLookupOrgRole;

  async function resolveCaller(req: Request): Promise<VerifiedCaller | null> {
    const token = extractBearerToken(req);
    if (!token) return null;
    const decoded = await verifyToken(token);
    const email = (decoded.email || '').trim().toLowerCase();
    const emailVerified = Boolean(decoded.email_verified);
    const platformRole = await lookupPlatformRole(decoded.uid, email, emailVerified);
    return {
      uid: decoded.uid,
      email,
      emailVerified,
      displayName: decoded.name || email.split('@')[0] || 'User',
      platformRole,
    };
  }

  function requireAuth() {
    return async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      const token = extractBearerToken(req);
      if (!token) {
        res.status(401).json({
          error: 'Authentication required. Sign in with Firebase Authentication to continue.',
          code: 'AUTH_REQUIRED',
        });
        return;
      }
      try {
        const caller = await resolveCaller(req);
        if (!caller) {
          res.status(401).json({ error: 'Invalid authentication token.', code: 'AUTH_INVALID' });
          return;
        }
        req.caller = caller;
        next();
      } catch (err) {
        const status = (err as { status?: number })?.status;
        const code = (err as { code?: string })?.code;
        if (status === 503) {
          res.status(503).json({
            error: err instanceof Error ? err.message : 'Firebase Admin SDK unavailable.',
            code: code || 'FIREBASE_ADMIN_NOT_CONFIGURED',
          });
          return;
        }
        res.status(401).json({
          error: 'Authentication token verification failed or expired.',
          code: 'AUTH_TOKEN_REJECTED',
        });
      }
    };
  }

  function optionalAuth() {
    return async (req: AuthenticatedRequest, _res: Response, next: NextFunction) => {
      const token = extractBearerToken(req);
      if (!token) {
        next();
        return;
      }
      try {
        const caller = await resolveCaller(req);
        if (caller) req.caller = caller;
      } catch {
        // Public routes continue unauthenticated if optional token is absent/invalid
      }
      next();
    };
  }

  function requireOrgRole(minRole: OrganizationRole) {
    return async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      if (!req.caller) {
        res.status(401).json({ error: 'Authentication required.', code: 'AUTH_REQUIRED' });
        return;
      }
      const orgId = String(req.params.orgId || '').trim();
      if (!/^[a-zA-Z0-9_-]{3,128}$/.test(orgId)) {
        res.status(400).json({ error: 'Invalid organization ID.', code: 'INVALID_ORG_ID' });
        return;
      }
      try {
        const orgRole = await lookupOrgRole(orgId, req.caller.uid);
        if (!orgRole) {
          res.status(403).json({
            error: 'Access denied: you are not an active member of this organization.',
            code: 'ORG_ACCESS_DENIED',
          });
          return;
        }
        if (!hasAtLeastOrgRole(orgRole, minRole)) {
          res.status(403).json({
            error: `Insufficient organization role (${orgRole}). Requires at least ${minRole}.`,
            code: 'ORG_ROLE_INSUFFICIENT',
          });
          return;
        }
        req.orgRole = orgRole;
        next();
      } catch (err) {
        next(err);
      }
    };
  }

  function requirePlatformRole(allowedRoles: PlatformRole[]) {
    return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      if (!req.caller) {
        res.status(401).json({ error: 'Authentication required.', code: 'AUTH_REQUIRED' });
        return;
      }
      const role = req.caller.platformRole;
      if (!role || !allowedRoles.includes(role)) {
        res.status(403).json({
          error:
            'Access denied: platform-level staff authorization is required for this endpoint. Organization Owners/Admins do not automatically have platform admin privileges.',
          code: 'PLATFORM_ROLE_REQUIRED',
        });
        return;
      }
      next();
    };
  }

  return {
    requireAuth,
    optionalAuth,
    requireOrgRole,
    requirePlatformRole,
    lookupOrgRole,
    getOrgCapabilities: getOrganizationCapabilities,
    getPlatformCapabilities,
  };
}
