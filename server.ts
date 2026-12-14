import 'dotenv/config';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import multer from 'multer';
import {
  createAuthMiddleware,
  type AuthMiddlewareDeps,
  type AuthenticatedRequest,
} from './server/authMiddleware.ts';
import { getFirebaseAdminStatus } from './server/firebaseAdmin.ts';
import {
  ServerAiHttpError,
  checkRateLimit,
  getAiUsageSnapshot,
  runAcademyAssistantQuery,
  runAnalyzeDocument,
  runAssistantQuery,
  runDetectConflicts,
  runExplainCostOrTimeline,
  runExplainMatch,
  runPreparationPlan,
  runStrategyReport,
} from './server/geminiServerService.ts';
import {
  getAcademyAnalyticsSummary,
  recordAcademyAnalyticsEvent,
  sanitizeAnalyticsPayload,
} from './server/academyAnalyticsService.ts';
import {
  ACADEMY_LESSONS,
  ACADEMY_PATHWAYS,
  buildAcademyAssistantKnowledgeContext,
} from './src/data/academyContent.ts';
import {
  MAX_DOCUMENT_UPLOAD_BYTES,
  WorkspaceHttpError,
  acceptInvitationByToken,
  addProjectComment,
  archiveOrReopenOrDuplicateOrDeleteProject,
  assertSafeId,
  assignPlatformStaffRole,
  bootstrapUserSession,
  createInvitation,
  createOrganization,
  createProject,
  deleteOrArchiveWorkspaceDocument,
  deleteUserAccountSafely,
  downloadWorkspaceDocumentStream,
  exportUserData,
  getPlatformOverviewAndLogs,
  getWorkspaceAiUsage,
  listOrganizationMembersAndInvites,
  listProjectActivity,
  listProjectComments,
  listProjects,
  listWorkspaceDocuments,
  logAiUsageToFirestore,
  manageInvitation,
  migrateLocalWorkspaceData,
  recordPlatformVerificationReview,
  removeOrganizationMember,
  transferOrganizationOwnership,
  updateOrganizationMemberRole,
  updateOrganizationSettings,
  updateProject,
  updateUserProfileAndOnboarding,
  uploadWorkspaceDocument,
} from './server/workspaceService.ts';
import { getPaymentProviderAdapter, listAllGatewayCapabilities } from './server/paymentProvider.ts';
import {
  assertNoRawPaymentCredentials,
  createBillingCheckoutSession,
  enrichOrganizationBillingOverview,
  executeSimulatedCheckoutOutcome,
  getCheckoutSessionById,
  getFullOrganizationBillingOverview,
  getOrgBillingProfile,
  getOrgInvoiceById,
  getPlatformFinancialAdminOverview,
  getTaxConfiguration,
  listOrgInvoices,
  listOrgRefunds,
  listOrgTransactions,
  previewSubscriptionCheckoutQuote,
  processPaymentWebhook,
  requestOrProcessRefund,
  simulateRecurringLifecycleScenario,
  updateOrgBillingProfile,
  updateTaxConfiguration,
} from './server/billingService.ts';
import { getBusinessControlCenterOverview } from './server/businessControlCenterService.ts';
import {
  validatePlatformConfiguration,
  listIncidents,
  updateIncidentStatus,
  listBackgroundJobs,
  runBackgroundJobManual,
} from './server/enterpriseSecurityService.ts';
import { runEnterpriseTestSuite } from './server/crossTenantTestRunner.ts';
import {
  adminOverrideOrgSubscription,
  changeOrganizationSubscription,
  enforceOrgFeature,
  enforceOrgQuota,
  getConfigurablePlanCatalog,
  getPlatformSubscriptionsOverview,
  incrementOrgResourceCounters,
  recordOrgAiMeteredUsage,
  recordOrgExportMeteredUsage,
  updateConfigurablePlanDefinition,
} from './server/subscriptionService.ts';
import type { GroundingContextBundle, StrategyApproach } from './src/types/ai.ts';
import type {
  PlanEntitlementFeatures,
  SubscriptionPlanId,
  SupportedProviderId,
} from './src/types/billing.ts';
import type { OrganizationRole } from './src/types/saas.ts';

const PORT = Number(process.env.PORT || 3000);
const MAX_CONTEXT_JSON_BYTES = 180_000;

const uploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_DOCUMENT_UPLOAD_BYTES,
    files: 1,
  },
});

function validateContextBundle(bundle: unknown): GroundingContextBundle {
  if (!bundle || typeof bundle !== 'object') {
    throw new ServerAiHttpError('Missing grounding contextBundle.', 400, 'INVALID_CONTEXT');
  }
  const b = bundle as GroundingContextBundle;
  if (
    typeof b.contextJson !== 'string' ||
    b.contextJson.length === 0 ||
    b.contextJson.length > MAX_CONTEXT_JSON_BYTES
  ) {
    throw new ServerAiHttpError(
      'Context payload size is invalid or exceeds limits.',
      400,
      'CONTEXT_SIZE_INVALID'
    );
  }
  if (!Array.isArray(b.validExchangeIds) || !Array.isArray(b.validSourceIds)) {
    throw new ServerAiHttpError(
      'Grounding allowlists (validExchangeIds / validSourceIds) are required.',
      400,
      'INVALID_ALLOWLISTS'
    );
  }
  return b;
}

function getRateLimitKey(req: AuthenticatedRequest): string {
  if (req.caller?.uid) {
    const orgId = typeof req.body?.orgId === 'string' ? req.body.orgId : '';
    return orgId ? `uid:${req.caller.uid}:org:${orgId}` : `uid:${req.caller.uid}`;
  }
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return `ip:${forwarded.split(',')[0].trim()}`;
  }
  return `ip:${req.ip || 'local'}`;
}

function getAppBaseUrl(req: Request): string {
  const configured = (process.env.APP_URL || '').trim();
  if (configured && !configured.startsWith('MY_')) return configured;
  const proto = req.headers['x-forwarded-proto'] || req.protocol || 'http';
  const host = req.headers['x-forwarded-host'] || req.headers.host || `localhost:${PORT}`;
  return `${proto}://${host}`;
}

function asyncRoute(
  fn: (req: AuthenticatedRequest, res: Response) => Promise<void>
): (req: Request, res: Response, next: NextFunction) => void {
  return (req, res, next) => {
    fn(req as AuthenticatedRequest, res).catch(next);
  };
}

export async function createServerApp(options?: {
  skipVite?: boolean;
  testAuthDeps?: AuthMiddlewareDeps;
}) {
  const app = express();
  app.set('trust proxy', 1);
  app.use(
    express.json({
      limit: '8mb',
      verify: (req, _res, buf) => {
        (req as Request & { rawBody?: string }).rawBody = buf.toString('utf8');
      },
    })
  );

  const {
    requireAuth,
    optionalAuth,
    requireOrgRole,
    requirePlatformRole,
    lookupOrgRole,
  } = createAuthMiddleware(options?.testAuthDeps);

  async function resolveAndEnforceOrgAiQuota(
    req: AuthenticatedRequest,
    rawOrgId: unknown,
    featureRequired?: keyof PlanEntitlementFeatures
  ): Promise<string | null> {
    if (!req.caller || typeof rawOrgId !== 'string' || !rawOrgId.trim()) {
      return null;
    }
    const safeOrgId = assertSafeId(rawOrgId, 'orgId');
    const orgRole = await lookupOrgRole(safeOrgId, req.caller.uid);
    if (!orgRole) {
      throw new WorkspaceHttpError(
        'Access denied: cannot charge AI usage to an organization you do not belong to.',
        403,
        'ORG_ACCESS_DENIED'
      );
    }
    if (featureRequired) {
      await enforceOrgFeature(safeOrgId, featureRequired);
    }
    await enforceOrgQuota(safeOrgId, 'maxMonthlyAiRequests', 1);
    return safeOrgId;
  }

  // ---------------------------------------------------------------------------
  // System Health & Auth Bootstrap
  // ---------------------------------------------------------------------------
  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      ai: getAiUsageSnapshot(),
      firebaseAdmin: getFirebaseAdminStatus(),
    });
  });

  app.get(
    '/api/me',
    requireAuth(),
    asyncRoute(async (req, res) => {
      const data = await bootstrapUserSession(req.caller!);
      res.json({
        configured: true,
        authenticated: true,
        ...data,
        firebaseAdminStatus: getFirebaseAdminStatus(),
      });
    })
  );

  app.patch(
    '/api/me',
    requireAuth(),
    asyncRoute(async (req, res) => {
      const user = await updateUserProfileAndOnboarding(req.caller!, req.body ?? {});
      res.json({ user });
    })
  );

  app.get(
    '/api/me/export',
    requireAuth(),
    asyncRoute(async (req, res) => {
      const payload = await exportUserData(req.caller!);
      res.json(payload);
    })
  );

  app.delete(
    '/api/me',
    requireAuth(),
    asyncRoute(async (req, res) => {
      const result = await deleteUserAccountSafely(req.caller!);
      res.json(result);
    })
  );

  // ---------------------------------------------------------------------------
  // Organizations, Memberships, and Secure Invitations
  // ---------------------------------------------------------------------------
  app.post(
    '/api/orgs',
    requireAuth(),
    asyncRoute(async (req, res) => {
      const summary = await createOrganization(req.caller!, req.body ?? {});
      res.status(201).json(summary);
    })
  );

  app.patch(
    '/api/orgs/:orgId',
    requireAuth(),
    requireOrgRole('Admin'),
    asyncRoute(async (req, res) => {
      const orgId = assertSafeId(req.params.orgId, 'orgId');
      const org = await updateOrganizationSettings(orgId, req.orgRole!, req.body ?? {});
      res.json({ organization: org });
    })
  );

  app.get(
    '/api/orgs/:orgId/members',
    requireAuth(),
    requireOrgRole('Viewer'),
    asyncRoute(async (req, res) => {
      const orgId = assertSafeId(req.params.orgId, 'orgId');
      const result = await listOrganizationMembersAndInvites(orgId);
      res.json(result);
    })
  );

  app.post(
    '/api/orgs/:orgId/invitations',
    requireAuth(),
    requireOrgRole('Admin'),
    asyncRoute(async (req, res) => {
      const orgId = assertSafeId(req.params.orgId, 'orgId');
      await enforceOrgFeature(orgId, 'teamCollaboration');
      await enforceOrgQuota(orgId, 'maxSeats', 1);
      const result = await createInvitation(
        req.caller!,
        orgId,
        req.orgRole!,
        req.body ?? {},
        getAppBaseUrl(req)
      );
      res.status(201).json(result);
    })
  );

  app.post(
    '/api/invitations/accept',
    requireAuth(),
    asyncRoute(async (req, res) => {
      const token = String(req.body?.token || '');
      const result = await acceptInvitationByToken(req.caller!, token);
      await incrementOrgResourceCounters(result.organizationId, { seatsDelta: 1 }, 'member_joined');
      res.json(result);
    })
  );

  app.post(
    '/api/orgs/:orgId/invitations/:invitationId/:action',
    requireAuth(),
    asyncRoute(async (req, res) => {
      const orgId = assertSafeId(req.params.orgId, 'orgId');
      const invitationId = assertSafeId(req.params.invitationId, 'invitationId');
      const action = req.params.action as 'cancel' | 'reject' | 'resend';
      if (action !== 'cancel' && action !== 'reject' && action !== 'resend') {
        throw new WorkspaceHttpError('Unsupported invitation action.', 400, 'INVALID_ACTION');
      }

      // If cancel/resend, verify Admin membership unless user is rejecting their own invite
      let orgRole: OrganizationRole | null = null;
      if (action !== 'reject') {
        await new Promise<void>((resolve, reject) => {
          requireOrgRole('Admin')(req, res, (err) => (err ? reject(err) : resolve()));
        });
        if (res.headersSent) return;
        orgRole = req.orgRole ?? null;
      }

      const result = await manageInvitation(
        req.caller!,
        orgId,
        invitationId,
        action,
        orgRole,
        getAppBaseUrl(req)
      );
      res.json(result);
    })
  );

  app.patch(
    '/api/orgs/:orgId/members/:targetUid/role',
    requireAuth(),
    requireOrgRole('Admin'),
    asyncRoute(async (req, res) => {
      const orgId = assertSafeId(req.params.orgId, 'orgId');
      const targetUid = assertSafeId(req.params.targetUid, 'targetUid');
      const member = await updateOrganizationMemberRole(
        req.caller!,
        orgId,
        req.orgRole!,
        targetUid,
        req.body?.role as OrganizationRole
      );
      res.json({ member });
    })
  );

  app.delete(
    '/api/orgs/:orgId/members/:targetUid',
    requireAuth(),
    requireOrgRole('Viewer'),
    asyncRoute(async (req, res) => {
      const orgId = assertSafeId(req.params.orgId, 'orgId');
      const targetUid = assertSafeId(req.params.targetUid, 'targetUid');
      await removeOrganizationMember(req.caller!, orgId, req.orgRole!, targetUid);
      await incrementOrgResourceCounters(orgId, { seatsDelta: -1 });
      res.json({ removed: true });
    })
  );

  app.post(
    '/api/orgs/:orgId/transfer-ownership',
    requireAuth(),
    requireOrgRole('Owner'),
    asyncRoute(async (req, res) => {
      const orgId = assertSafeId(req.params.orgId, 'orgId');
      const targetUid = assertSafeId(req.body?.targetUid, 'targetUid');
      await transferOrganizationOwnership(req.caller!, orgId, req.orgRole!, targetUid);
      res.json({ transferred: true });
    })
  );

  // ---------------------------------------------------------------------------
  // Multi-Tenant Project Workspaces, Notes, Activity & Migration
  // ---------------------------------------------------------------------------
  app.get(
    '/api/orgs/:orgId/projects',
    requireAuth(),
    requireOrgRole('Viewer'),
    asyncRoute(async (req, res) => {
      const orgId = assertSafeId(req.params.orgId, 'orgId');
      const projects = await listProjects(orgId);
      res.json({ projects });
    })
  );

  app.post(
    '/api/orgs/:orgId/projects',
    requireAuth(),
    requireOrgRole('Member'),
    asyncRoute(async (req, res) => {
      const orgId = assertSafeId(req.params.orgId, 'orgId');
      await enforceOrgFeature(orgId, 'cloudProjects');
      await enforceOrgQuota(orgId, 'maxActiveProjects', 1);
      const project = await createProject(req.caller!, orgId, req.body ?? {});
      await incrementOrgResourceCounters(orgId, { activeProjectsDelta: 1 }, 'project_created');
      res.status(201).json({ project });
    })
  );

  app.patch(
    '/api/orgs/:orgId/projects/:projectId',
    requireAuth(),
    requireOrgRole('Member'),
    asyncRoute(async (req, res) => {
      const orgId = assertSafeId(req.params.orgId, 'orgId');
      const projectId = assertSafeId(req.params.projectId, 'projectId');
      const project = await updateProject(req.caller!, orgId, projectId, req.body ?? {});
      res.json({ project });
    })
  );

  app.post(
    '/api/orgs/:orgId/projects/:projectId/:action',
    requireAuth(),
    requireOrgRole('Analyst'),
    asyncRoute(async (req, res) => {
      const orgId = assertSafeId(req.params.orgId, 'orgId');
      const projectId = assertSafeId(req.params.projectId, 'projectId');
      const action = req.params.action as 'archive' | 'reopen' | 'duplicate' | 'delete';
      if (!['archive', 'reopen', 'duplicate', 'delete'].includes(action)) {
        throw new WorkspaceHttpError('Unsupported project action.', 400, 'INVALID_ACTION');
      }
      if (action === 'duplicate' || action === 'reopen') {
        await enforceOrgQuota(orgId, 'maxActiveProjects', 1);
      }
      const result = await archiveOrReopenOrDuplicateOrDeleteProject(
        req.caller!,
        orgId,
        projectId,
        action
      );
      if (action === 'duplicate' || action === 'reopen') {
        await incrementOrgResourceCounters(orgId, { activeProjectsDelta: 1 });
      } else if (action === 'archive' || action === 'delete') {
        await incrementOrgResourceCounters(orgId, { activeProjectsDelta: -1 });
      }
      res.json(result);
    })
  );

  app.get(
    '/api/orgs/:orgId/projects/:projectId/comments',
    requireAuth(),
    requireOrgRole('Viewer'),
    asyncRoute(async (req, res) => {
      const orgId = assertSafeId(req.params.orgId, 'orgId');
      const projectId = assertSafeId(req.params.projectId, 'projectId');
      const comments = await listProjectComments(orgId, projectId);
      res.json({ comments });
    })
  );

  app.post(
    '/api/orgs/:orgId/projects/:projectId/comments',
    requireAuth(),
    requireOrgRole('Member'),
    asyncRoute(async (req, res) => {
      const orgId = assertSafeId(req.params.orgId, 'orgId');
      const projectId = assertSafeId(req.params.projectId, 'projectId');
      const comment = await addProjectComment(req.caller!, orgId, projectId, req.body?.body);
      res.status(201).json({ comment });
    })
  );

  app.get(
    '/api/orgs/:orgId/projects/:projectId/activity',
    requireAuth(),
    requireOrgRole('Viewer'),
    asyncRoute(async (req, res) => {
      const orgId = assertSafeId(req.params.orgId, 'orgId');
      const projectId = assertSafeId(req.params.projectId, 'projectId');
      const activity = await listProjectActivity(orgId, projectId);
      res.json({ activity });
    })
  );

  app.post(
    '/api/orgs/:orgId/migrate-local',
    requireAuth(),
    requireOrgRole('Member'),
    asyncRoute(async (req, res) => {
      const orgId = assertSafeId(req.params.orgId, 'orgId');
      const summary = await migrateLocalWorkspaceData(req.caller!, orgId, req.body ?? {});
      res.json(summary);
    })
  );

  // ---------------------------------------------------------------------------
  // Private Document Storage (Backend-Mediated Upload & Authenticated Download)
  // ---------------------------------------------------------------------------
  app.get(
    '/api/orgs/:orgId/projects/:projectId/documents',
    requireAuth(),
    requireOrgRole('Viewer'),
    asyncRoute(async (req, res) => {
      const orgId = assertSafeId(req.params.orgId, 'orgId');
      const projectId = assertSafeId(req.params.projectId, 'projectId');
      const documents = await listWorkspaceDocuments(orgId, projectId);
      res.json({ documents });
    })
  );

  app.post(
    '/api/orgs/:orgId/projects/:projectId/documents',
    requireAuth(),
    requireOrgRole('Member'),
    uploadMiddleware.single('file'),
    asyncRoute(async (req, res) => {
      const orgId = assertSafeId(req.params.orgId, 'orgId');
      const projectId = assertSafeId(req.params.projectId, 'projectId');
      if (!req.file) {
        throw new WorkspaceHttpError('Attach a document file to upload.', 400, 'FILE_REQUIRED');
      }
      await enforceOrgFeature(orgId, 'privateDocumentVault');
      await enforceOrgQuota(
        orgId,
        'maxStorageMb',
        Number((req.file.size / (1024 * 1024)).toFixed(4))
      );
      const existingDocs = await listWorkspaceDocuments(orgId, projectId);
      const activeDocCount = existingDocs.filter((d) => d.status !== 'archived').length;
      await enforceOrgQuota(orgId, 'maxDocumentsPerProject', 1, activeDocCount);

      const record = await uploadWorkspaceDocument(
        req.caller!,
        orgId,
        projectId,
        req.file,
        req.body?.category
      );
      await incrementOrgResourceCounters(
        orgId,
        { storageBytesDelta: record.sizeBytes, documentsUploadedDelta: 1 },
        'document_upload'
      );
      res.status(201).json({ document: record });
    })
  );

  app.get(
    '/api/orgs/:orgId/projects/:projectId/documents/:docId/download',
    requireAuth(),
    requireOrgRole('Viewer'),
    asyncRoute(async (req, res) => {
      const orgId = assertSafeId(req.params.orgId, 'orgId');
      const projectId = assertSafeId(req.params.projectId, 'projectId');
      const docId = assertSafeId(req.params.docId, 'docId');
      const { record, buffer } = await downloadWorkspaceDocumentStream(orgId, projectId, docId);
      res.setHeader('Content-Type', record.mimeType);
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${record.fileName.replace(/"/g, '')}"`
      );
      res.setHeader('Cache-Control', 'private, no-store');
      res.send(buffer);
    })
  );

  app.delete(
    '/api/orgs/:orgId/projects/:projectId/documents/:docId',
    requireAuth(),
    requireOrgRole('Admin'),
    asyncRoute(async (req, res) => {
      const orgId = assertSafeId(req.params.orgId, 'orgId');
      const projectId = assertSafeId(req.params.projectId, 'projectId');
      const docId = assertSafeId(req.params.docId, 'docId');
      const permanent = req.query.permanent === 'true';
      const removedDoc = await deleteOrArchiveWorkspaceDocument(
        req.caller!,
        orgId,
        projectId,
        docId,
        permanent
      );
      if (permanent) {
        await incrementOrgResourceCounters(orgId, {
          storageBytesDelta: -Math.max(0, removedDoc.sizeBytes || 0),
        });
      }
      res.json({ ok: true });
    })
  );

  app.get(
    '/api/orgs/:orgId/ai-usage',
    requireAuth(),
    requireOrgRole('Viewer'),
    asyncRoute(async (req, res) => {
      const orgId = assertSafeId(req.params.orgId, 'orgId');
      const logs = await getWorkspaceAiUsage(orgId);
      res.json({ logs });
    })
  );

  // ---------------------------------------------------------------------------
  // Phase 3.1 & 3.2: Subscription Plans, Entitlements, Checkout, Invoices & Billing
  // ---------------------------------------------------------------------------
  app.get(
    '/api/plans',
    asyncRoute(async (_req, res) => {
      const [plans, taxConfig] = await Promise.all([
        getConfigurablePlanCatalog(),
        getTaxConfiguration(),
      ]);
      res.json({
        plans,
        taxConfig,
        providers: listAllGatewayCapabilities(),
        paymentProviderMode: getPaymentProviderAdapter().getStatusSummary(),
      });
    })
  );

  app.get(
    '/api/billing/providers',
    asyncRoute(async (_req, res) => {
      const taxConfig = await getTaxConfiguration();
      res.json({
        providers: listAllGatewayCapabilities(),
        taxConfig,
      });
    })
  );

  app.get(
    '/api/orgs/:orgId/subscription',
    requireAuth(),
    requireOrgRole('Viewer'),
    asyncRoute(async (req, res) => {
      const orgId = assertSafeId(req.params.orgId, 'orgId');
      const overview = await getFullOrganizationBillingOverview(orgId);
      res.json(overview);
    })
  );

  app.post(
    '/api/orgs/:orgId/subscription/change',
    requireAuth(),
    requireOrgRole('Admin'),
    asyncRoute(async (req, res) => {
      const orgId = assertSafeId(req.params.orgId, 'orgId');
      assertNoRawPaymentCredentials(req.body);
      if (req.body?.action === 'cancel' && req.orgRole !== 'Owner') {
        throw new WorkspaceHttpError(
          'Only the Organization Owner can cancel an active subscription.',
          403,
          'OWNER_REQUIRED'
        );
      }
      const result = await changeOrganizationSubscription(req.caller!, orgId, req.body ?? {});
      const enrichedOverview = await enrichOrganizationBillingOverview(result.overview);
      res.json({ overview: enrichedOverview, message: result.message });
    })
  );

  app.get(
    '/api/orgs/:orgId/billing/profile',
    requireAuth(),
    requireOrgRole('Viewer'),
    asyncRoute(async (req, res) => {
      const orgId = assertSafeId(req.params.orgId, 'orgId');
      const billingProfile = await getOrgBillingProfile(orgId);
      res.json({ billingProfile });
    })
  );

  app.patch(
    '/api/orgs/:orgId/billing/profile',
    requireAuth(),
    requireOrgRole('Admin'),
    asyncRoute(async (req, res) => {
      const orgId = assertSafeId(req.params.orgId, 'orgId');
      const billingProfile = await updateOrgBillingProfile(req.caller!, orgId, req.body ?? {});
      res.json({ billingProfile });
    })
  );

  app.post(
    '/api/orgs/:orgId/billing/quote',
    requireAuth(),
    requireOrgRole('Viewer'),
    asyncRoute(async (req, res) => {
      const orgId = assertSafeId(req.params.orgId, 'orgId');
      const quoteBundle = await previewSubscriptionCheckoutQuote(orgId, req.body ?? {});
      res.json(quoteBundle);
    })
  );

  app.post(
    '/api/orgs/:orgId/billing/checkout',
    requireAuth(),
    requireOrgRole('Admin'),
    asyncRoute(async (req, res) => {
      const orgId = assertSafeId(req.params.orgId, 'orgId');
      const created = await createBillingCheckoutSession(req.caller!, orgId, req.body ?? {});
      res.status(201).json(created);
    })
  );

  app.get(
    '/api/orgs/:orgId/billing/checkout/:sessionId',
    requireAuth(),
    requireOrgRole('Viewer'),
    asyncRoute(async (req, res) => {
      const orgId = assertSafeId(req.params.orgId, 'orgId');
      const sessionId = assertSafeId(req.params.sessionId, 'sessionId');
      const session = await getCheckoutSessionById(orgId, sessionId);
      if (!session) {
        throw new WorkspaceHttpError('Checkout session not found.', 404, 'CHECKOUT_SESSION_NOT_FOUND');
      }
      const invoice = session.invoiceId
        ? await getOrgInvoiceById(orgId, session.invoiceId)
        : null;
      res.json({ session, invoice });
    })
  );

  app.post(
    '/api/orgs/:orgId/billing/checkout/:sessionId/simulate',
    requireAuth(),
    requireOrgRole('Admin'),
    asyncRoute(async (req, res) => {
      const orgId = assertSafeId(req.params.orgId, 'orgId');
      const sessionId = assertSafeId(req.params.sessionId, 'sessionId');
      const outcome = req.body?.outcome;
      const validOutcomes = new Set([
        'successful_payment',
        'declined_payment',
        'pending_payment',
        'expired_checkout',
        'canceled_order',
      ]);
      if (typeof outcome !== 'string' || !validOutcomes.has(outcome)) {
        throw new WorkspaceHttpError('Invalid simulated checkout outcome.', 400, 'INVALID_OUTCOME');
      }
      const result = await executeSimulatedCheckoutOutcome(
        req.caller!,
        orgId,
        sessionId,
        outcome as
          | 'successful_payment'
          | 'declined_payment'
          | 'pending_payment'
          | 'expired_checkout'
          | 'canceled_order'
      );
      res.json(result);
    })
  );

  app.get(
    '/api/orgs/:orgId/billing/invoices',
    requireAuth(),
    requireOrgRole('Viewer'),
    asyncRoute(async (req, res) => {
      const orgId = assertSafeId(req.params.orgId, 'orgId');
      const invoices = await listOrgInvoices(orgId);
      res.json({ invoices });
    })
  );

  app.get(
    '/api/orgs/:orgId/billing/invoices/:invoiceId',
    requireAuth(),
    requireOrgRole('Viewer'),
    asyncRoute(async (req, res) => {
      const orgId = assertSafeId(req.params.orgId, 'orgId');
      const invoiceId = assertSafeId(req.params.invoiceId, 'invoiceId');
      const invoice = await getOrgInvoiceById(orgId, invoiceId);
      if (!invoice) {
        throw new WorkspaceHttpError('Invoice not found.', 404, 'INVOICE_NOT_FOUND');
      }
      res.json({ invoice });
    })
  );

  app.get(
    '/api/orgs/:orgId/billing/transactions',
    requireAuth(),
    requireOrgRole('Viewer'),
    asyncRoute(async (req, res) => {
      const orgId = assertSafeId(req.params.orgId, 'orgId');
      const [transactions, refunds] = await Promise.all([
        listOrgTransactions(orgId),
        listOrgRefunds(orgId),
      ]);
      res.json({ transactions, refunds });
    })
  );

  app.post(
    '/api/orgs/:orgId/billing/refunds',
    requireAuth(),
    requireOrgRole('Owner'),
    asyncRoute(async (req, res) => {
      const orgId = assertSafeId(req.params.orgId, 'orgId');
      const result = await requestOrProcessRefund(req.caller!, orgId, req.body ?? {});
      res.status(201).json(result);
    })
  );

  app.post(
    '/api/orgs/:orgId/billing/simulate-lifecycle',
    requireAuth(),
    requireOrgRole('Admin'),
    asyncRoute(async (req, res) => {
      const orgId = assertSafeId(req.params.orgId, 'orgId');
      const scenario = req.body?.scenario;
      const validScenarios = new Set([
        'successful_renewal',
        'failed_recurring_payment',
        'retry_payment_succeed',
        'retry_payment_fail',
        'duplicate_webhook_test',
        'invalid_signature_webhook_test',
      ]);
      if (typeof scenario !== 'string' || !validScenarios.has(scenario)) {
        throw new WorkspaceHttpError('Invalid lifecycle simulation scenario.', 400, 'INVALID_SCENARIO');
      }
      const result = await simulateRecurringLifecycleScenario(
        req.caller!,
        orgId,
        scenario as
          | 'successful_renewal'
          | 'failed_recurring_payment'
          | 'retry_payment_succeed'
          | 'retry_payment_fail'
          | 'duplicate_webhook_test'
          | 'invalid_signature_webhook_test'
      );
      res.json(result);
    })
  );

  app.post(
    '/api/webhooks/payments/:providerId',
    asyncRoute(async (req, res) => {
      const providerId = req.params.providerId as SupportedProviderId;
      const validProviders = new Set<SupportedProviderId>([
        'mock',
        'stripe_stub',
        'paytabs_stub',
        'hyperpay_stub',
        'tap_stub',
      ]);
      if (!validProviders.has(providerId)) {
        throw new WorkspaceHttpError('Unsupported payment provider ID.', 400, 'UNKNOWN_PROVIDER');
      }
      const rawBody =
        (req as Request & { rawBody?: string }).rawBody ?? JSON.stringify(req.body ?? {});
      const sigHeader =
        (req.headers['x-mock-signature'] as string | undefined) ||
        (req.headers['x-webhook-signature'] as string | undefined) ||
        (req.headers['stripe-signature'] as string | undefined);
      const result = await processPaymentWebhook(providerId, rawBody, sigHeader);
      res.json(result);
    })
  );

  app.post(
    '/api/orgs/:orgId/usage/record-export',
    requireAuth(),
    requireOrgRole('Viewer'),
    asyncRoute(async (req, res) => {
      const orgId = assertSafeId(req.params.orgId, 'orgId');
      const exportKind = typeof req.body?.exportKind === 'string' ? req.body.exportKind : 'csv';
      const usage = await recordOrgExportMeteredUsage(orgId, exportKind);
      res.json({ ok: true, usage });
    })
  );

  // ---------------------------------------------------------------------------
  // Server-Enforced Platform Administration (Distinct from Org Roles)
  // ---------------------------------------------------------------------------
  app.get(
    '/api/platform-admin/overview',
    requireAuth(),
    requirePlatformRole([
      'Platform Owner',
      'Platform Administrator',
      'Verification Reviewer',
      'Data Analyst',
      'Support Agent',
    ]),
    asyncRoute(async (req, res) => {
      const data = await getPlatformOverviewAndLogs(req.caller!);
      res.json(data);
    })
  );

  app.post(
    '/api/platform-admin/verification/review',
    requireAuth(),
    requirePlatformRole([
      'Platform Owner',
      'Platform Administrator',
      'Verification Reviewer',
    ]),
    asyncRoute(async (req, res) => {
      const result = await recordPlatformVerificationReview(req.caller!, req.body ?? {});
      res.json(result);
    })
  );

  app.post(
    '/api/platform-admin/roles',
    requireAuth(),
    requirePlatformRole(['Platform Owner']),
    asyncRoute(async (req, res) => {
      const result = await assignPlatformStaffRole(req.caller!, req.body ?? {});
      res.json(result);
    })
  );

  app.get(
    '/api/platform-admin/subscriptions',
    requireAuth(),
    requirePlatformRole(['Platform Owner', 'Platform Administrator', 'Support Agent']),
    asyncRoute(async (req, res) => {
      const overview = await getPlatformSubscriptionsOverview(req.caller!);
      res.json(overview);
    })
  );

  app.patch(
    '/api/platform-admin/plans/:planId',
    requireAuth(),
    requirePlatformRole(['Platform Owner']),
    asyncRoute(async (req, res) => {
      const planId = req.params.planId as SubscriptionPlanId;
      const result = await updateConfigurablePlanDefinition(req.caller!, planId, req.body ?? {});
      res.json(result);
    })
  );

  app.post(
    '/api/platform-admin/subscriptions/:orgId/override',
    requireAuth(),
    requirePlatformRole(['Platform Owner', 'Platform Administrator']),
    asyncRoute(async (req, res) => {
      const orgId = assertSafeId(req.params.orgId, 'orgId');
      const result = await adminOverrideOrgSubscription(req.caller!, orgId, req.body ?? {});
      const enriched = await enrichOrganizationBillingOverview(result.overview);
      res.json({ overview: enriched });
    })
  );

  app.get(
    '/api/platform-admin/billing/overview',
    requireAuth(),
    requirePlatformRole(['Platform Owner', 'Platform Administrator', 'Support Agent']),
    asyncRoute(async (req, res) => {
      const overview = await getPlatformFinancialAdminOverview(req.caller!);
      res.json(overview);
    })
  );

  app.get(
    '/api/platform-admin/business-control-center',
    requireAuth(),
    requirePlatformRole(['Platform Owner', 'Platform Administrator', 'Support Agent', 'Data Analyst']),
    asyncRoute(async (req, res) => {
      const range = (req.query.range as string) || '30d';
      const overview = await getBusinessControlCenterOverview(req.caller!, range as any);
      res.json(overview);
    })
  );

  app.get(
    '/api/platform-admin/enterprise/config',
    requireAuth(),
    requirePlatformRole(['Platform Owner', 'Platform Administrator']),
    asyncRoute(async (_req, res) => {
      const config = validatePlatformConfiguration();
      res.json(config);
    })
  );

  app.get(
    '/api/platform-admin/enterprise/incidents',
    requireAuth(),
    requirePlatformRole(['Platform Owner', 'Platform Administrator', 'Support Agent']),
    asyncRoute(async (_req, res) => {
      const incidents = listIncidents();
      res.json({ incidents });
    })
  );

  app.patch(
    '/api/platform-admin/enterprise/incidents/:incidentId',
    requireAuth(),
    requirePlatformRole(['Platform Owner', 'Platform Administrator']),
    asyncRoute(async (req, res) => {
      const incidentId = assertSafeId(req.params.incidentId, 'incidentId');
      const updated = updateIncidentStatus(
        req.caller!,
        incidentId,
        req.body?.status,
        req.body?.resolutionNotes
      );
      res.json({ incident: updated });
    })
  );

  app.get(
    '/api/platform-admin/enterprise/jobs',
    requireAuth(),
    requirePlatformRole(['Platform Owner', 'Platform Administrator']),
    asyncRoute(async (_req, res) => {
      const jobs = listBackgroundJobs();
      res.json({ jobs });
    })
  );

  app.post(
    '/api/platform-admin/enterprise/jobs/run',
    requireAuth(),
    requirePlatformRole(['Platform Owner', 'Platform Administrator']),
    asyncRoute(async (req, res) => {
      const jobType = req.body?.jobType || 'subscription_renewal_check';
      const run = await runBackgroundJobManual(req.caller!, jobType);
      res.json(run);
    })
  );

  app.get(
    '/api/platform-admin/enterprise/test-suite',
    requireAuth(),
    requirePlatformRole(['Platform Owner', 'Platform Administrator']),
    asyncRoute(async (_req, res) => {
      const results = await runEnterpriseTestSuite();
      res.json(results);
    })
  );

  app.patch(
    '/api/platform-admin/billing/tax',
    requireAuth(),
    requirePlatformRole(['Platform Owner']),
    asyncRoute(async (req, res) => {
      const taxConfig = await updateTaxConfiguration(req.caller!, req.body ?? {});
      res.json({ taxConfig });
    })
  );

  app.post(
    '/api/platform-admin/billing/:orgId/refunds',
    requireAuth(),
    requirePlatformRole(['Platform Owner', 'Platform Administrator']),
    asyncRoute(async (req, res) => {
      const orgId = assertSafeId(req.params.orgId, 'orgId');
      const result = await requestOrProcessRefund(req.caller!, orgId, req.body ?? {});
      res.status(201).json(result);
    })
  );

  app.post(
    '/api/platform-admin/billing/:orgId/retry-or-grace',
    requireAuth(),
    requirePlatformRole(['Platform Owner', 'Platform Administrator']),
    asyncRoute(async (req, res) => {
      const orgId = assertSafeId(req.params.orgId, 'orgId');
      const scenario =
        req.body?.scenario === 'retry_payment_fail' || req.body?.scenario === 'failed_recurring_payment'
          ? req.body.scenario
          : 'retry_payment_succeed';
      const result = await simulateRecurringLifecycleScenario(req.caller!, orgId, scenario);
      res.json(result);
    })
  );

  // ---------------------------------------------------------------------------
  // Phase 2.4 Gemini AI Endpoints (Upgraded with Auth Attribution & Logging)
  // ---------------------------------------------------------------------------
  app.get('/api/ai/health', (_req, res) => {
    const usage = getAiUsageSnapshot();
    res.json({ ok: true, ...usage });
  });

  app.get('/api/ai/usage', (_req, res) => {
    res.json(getAiUsageSnapshot());
  });

  app.post(
    '/api/ai/assistant',
    optionalAuth(),
    asyncRoute(async (req, res) => {
      checkRateLimit(getRateLimitKey(req));
      const { question, contextBundle, selectedExchangeName, hasProjectAssessment, orgId, projectId } =
        req.body ?? {};
      if (typeof question !== 'string' || !question.trim()) {
        throw new ServerAiHttpError('Question is required.', 400, 'INVALID_INPUT');
      }
      const meteredOrgId = await resolveAndEnforceOrgAiQuota(req, orgId, 'aiAssistantAndMatch');
      const validBundle = validateContextBundle(contextBundle);
      const language = req.body?.language === 'ar' ? 'ar' : 'en';
      const result = await runAssistantQuery({
        question,
        contextBundle: validBundle,
        selectedExchangeName:
          typeof selectedExchangeName === 'string' ? selectedExchangeName : undefined,
        hasProjectAssessment: Boolean(hasProjectAssessment),
        language,
      });
      await logAiUsageToFirestore({
        uid: req.caller?.uid ?? null,
        orgId: meteredOrgId,
        projectId: typeof projectId === 'string' ? projectId : null,
        taskKind: 'assistant',
        model: result.meta.model,
        promptTokens: result.meta.promptTokens ?? 0,
        outputTokens: result.meta.outputTokens ?? 0,
        totalTokens: result.meta.totalTokens ?? 0,
        cached: result.meta.cached,
        status: 'success',
      });
      await recordOrgAiMeteredUsage(meteredOrgId, 'assistant', result.meta.totalTokens ?? 0);
      res.json(result);
    })
  );

  app.post(
    '/api/ai/explain-match',
    optionalAuth(),
    asyncRoute(async (req, res) => {
      checkRateLimit(getRateLimitKey(req));
      const {
        exchangeId,
        exchangeName,
        deterministicScore,
        deterministicBucket,
        contextBundle,
        orgId,
        projectId,
      } = req.body ?? {};
      if (
        typeof exchangeId !== 'string' ||
        typeof exchangeName !== 'string' ||
        typeof deterministicScore !== 'number'
      ) {
        throw new ServerAiHttpError('Invalid match explanation request.', 400, 'INVALID_INPUT');
      }
      const meteredOrgId = await resolveAndEnforceOrgAiQuota(req, orgId, 'aiAssistantAndMatch');
      const validBundle = validateContextBundle(contextBundle);
      const language = req.body?.language === 'ar' ? 'ar' : 'en';
      const result = await runExplainMatch({
        exchangeId,
        exchangeName,
        deterministicScore,
        deterministicBucket:
          typeof deterministicBucket === 'string' ? deterministicBucket : 'potential',
        contextBundle: validBundle,
        language,
      });
      await logAiUsageToFirestore({
        uid: req.caller?.uid ?? null,
        orgId: meteredOrgId,
        projectId: typeof projectId === 'string' ? projectId : null,
        taskKind: 'explain-match',
        model: result.meta.model,
        promptTokens: result.meta.promptTokens ?? 0,
        outputTokens: result.meta.outputTokens ?? 0,
        totalTokens: result.meta.totalTokens ?? 0,
        cached: result.meta.cached,
        status: 'success',
      });
      await recordOrgAiMeteredUsage(meteredOrgId, 'explain-match', result.meta.totalTokens ?? 0);
      res.json(result);
    })
  );

  app.post(
    '/api/ai/preparation-plan',
    optionalAuth(),
    asyncRoute(async (req, res) => {
      checkRateLimit(getRateLimitKey(req));
      const { exchangeId, exchangeName, projectName, contextBundle, orgId, projectId } =
        req.body ?? {};
      if (typeof exchangeId !== 'string' || typeof exchangeName !== 'string') {
        throw new ServerAiHttpError('Invalid preparation plan request.', 400, 'INVALID_INPUT');
      }
      const meteredOrgId = await resolveAndEnforceOrgAiQuota(
        req,
        orgId,
        'aiPrepAndStrategyReports'
      );
      const validBundle = validateContextBundle(contextBundle);
      const language = req.body?.language === 'ar' ? 'ar' : 'en';
      const result = await runPreparationPlan({
        exchangeId,
        exchangeName,
        projectName: typeof projectName === 'string' ? projectName : 'Digital Asset Project',
        contextBundle: validBundle,
        language,
      });
      await logAiUsageToFirestore({
        uid: req.caller?.uid ?? null,
        orgId: meteredOrgId,
        projectId: typeof projectId === 'string' ? projectId : null,
        taskKind: 'preparation-plan',
        model: result.meta.model,
        promptTokens: result.meta.promptTokens ?? 0,
        outputTokens: result.meta.outputTokens ?? 0,
        totalTokens: result.meta.totalTokens ?? 0,
        cached: result.meta.cached,
        status: 'success',
      });
      await recordOrgAiMeteredUsage(meteredOrgId, 'preparation-plan', result.meta.totalTokens ?? 0);
      res.json(result);
    })
  );

  // Admin AI Documentation Analysis & Conflict Detection: Strictly gated to verified Platform Staff!
  app.post(
    '/api/ai/analyze-document',
    requireAuth(),
    requirePlatformRole([
      'Platform Owner',
      'Platform Administrator',
      'Verification Reviewer',
      'Data Analyst',
    ]),
    asyncRoute(async (req, res) => {
      checkRateLimit(getRateLimitKey(req));
      const {
        exchangeId,
        exchangeName,
        documentName,
        textContent,
        fileBase64,
        fileMimeType,
        contextBundle,
      } = req.body ?? {};
      if (typeof exchangeId !== 'string' || typeof exchangeName !== 'string') {
        throw new ServerAiHttpError('Exchange selection is required.', 400, 'INVALID_INPUT');
      }
      const validBundle = validateContextBundle(contextBundle);
      const language = req.body?.language === 'ar' ? 'ar' : 'en';
      const result = await runAnalyzeDocument({
        exchangeId,
        exchangeName,
        documentName:
          typeof documentName === 'string' && documentName.trim()
            ? documentName
            : 'Supplied Source Material',
        textContent: typeof textContent === 'string' ? textContent : undefined,
        fileBase64: typeof fileBase64 === 'string' ? fileBase64 : undefined,
        fileMimeType: typeof fileMimeType === 'string' ? fileMimeType : undefined,
        contextBundle: validBundle,
        language,
      });
      await logAiUsageToFirestore({
        uid: req.caller?.uid ?? null,
        orgId: null,
        projectId: null,
        taskKind: 'analyze-document',
        model: result.meta.model,
        promptTokens: result.meta.promptTokens ?? 0,
        outputTokens: result.meta.outputTokens ?? 0,
        totalTokens: result.meta.totalTokens ?? 0,
        cached: result.meta.cached,
        status: 'success',
      });
      res.json(result);
    })
  );

  app.post(
    '/api/ai/detect-conflicts',
    requireAuth(),
    requirePlatformRole([
      'Platform Owner',
      'Platform Administrator',
      'Verification Reviewer',
      'Data Analyst',
    ]),
    asyncRoute(async (req, res) => {
      checkRateLimit(getRateLimitKey(req));
      const { exchangeId, exchangeName, newEvidenceText, sourceTitle, contextBundle } =
        req.body ?? {};
      if (
        typeof exchangeId !== 'string' ||
        typeof exchangeName !== 'string' ||
        typeof newEvidenceText !== 'string'
      ) {
        throw new ServerAiHttpError('Invalid conflict detection payload.', 400, 'INVALID_INPUT');
      }
      const validBundle = validateContextBundle(contextBundle);
      const language = req.body?.language === 'ar' ? 'ar' : 'en';
      const result = await runDetectConflicts({
        exchangeId,
        exchangeName,
        newEvidenceText,
        sourceTitle: typeof sourceTitle === 'string' ? sourceTitle : 'New Evidence',
        contextBundle: validBundle,
        language,
      });
      await logAiUsageToFirestore({
        uid: req.caller?.uid ?? null,
        orgId: null,
        projectId: null,
        taskKind: 'detect-conflicts',
        model: result.meta.model,
        promptTokens: result.meta.promptTokens ?? 0,
        outputTokens: result.meta.outputTokens ?? 0,
        totalTokens: result.meta.totalTokens ?? 0,
        cached: result.meta.cached,
        status: 'success',
      });
      res.json(result);
    })
  );

  app.post(
    '/api/ai/explain-cost-timeline',
    optionalAuth(),
    asyncRoute(async (req, res) => {
      checkRateLimit(getRateLimitKey(req));
      const { focus, exchangeId, exchangeName, question, contextBundle, orgId, projectId } =
        req.body ?? {};
      if (
        (focus !== 'cost' && focus !== 'timeline') ||
        typeof exchangeId !== 'string' ||
        typeof exchangeName !== 'string' ||
        typeof question !== 'string'
      ) {
        throw new ServerAiHttpError('Invalid explanation payload.', 400, 'INVALID_INPUT');
      }
      const meteredOrgId = await resolveAndEnforceOrgAiQuota(req, orgId, 'aiAssistantAndMatch');
      const validBundle = validateContextBundle(contextBundle);
      const language = req.body?.language === 'ar' ? 'ar' : 'en';
      const result = await runExplainCostOrTimeline({
        focus,
        exchangeId,
        exchangeName,
        question,
        contextBundle: validBundle,
        language,
      });
      await logAiUsageToFirestore({
        uid: req.caller?.uid ?? null,
        orgId: meteredOrgId,
        projectId: typeof projectId === 'string' ? projectId : null,
        taskKind: 'explain-cost-timeline',
        model: result.meta.model,
        promptTokens: result.meta.promptTokens ?? 0,
        outputTokens: result.meta.outputTokens ?? 0,
        totalTokens: result.meta.totalTokens ?? 0,
        cached: result.meta.cached,
        status: 'success',
      });
      await recordOrgAiMeteredUsage(
        meteredOrgId,
        'explain-cost-timeline',
        result.meta.totalTokens ?? 0
      );
      res.json(result);
    })
  );

  app.post(
    '/api/ai/strategy-report',
    optionalAuth(),
    asyncRoute(async (req, res) => {
      checkRateLimit(getRateLimitKey(req));
      const { projectName, strategyApproach, selectedExchangeIds, contextBundle, orgId, projectId } =
        req.body ?? {};
      if (
        typeof projectName !== 'string' ||
        typeof strategyApproach !== 'string' ||
        !Array.isArray(selectedExchangeIds)
      ) {
        throw new ServerAiHttpError('Invalid strategy report request.', 400, 'INVALID_INPUT');
      }
      const meteredOrgId = await resolveAndEnforceOrgAiQuota(
        req,
        orgId,
        'aiPrepAndStrategyReports'
      );
      const validBundle = validateContextBundle(contextBundle);
      const language = req.body?.language === 'ar' ? 'ar' : 'en';
      const result = await runStrategyReport({
        projectName,
        strategyApproach: strategyApproach as StrategyApproach,
        selectedExchangeIds: selectedExchangeIds.filter(
          (id): id is string => typeof id === 'string'
        ),
        contextBundle: validBundle,
        language,
      });
      await logAiUsageToFirestore({
        uid: req.caller?.uid ?? null,
        orgId: meteredOrgId,
        projectId: typeof projectId === 'string' ? projectId : null,
        taskKind: 'strategy-report',
        model: result.meta.model,
        promptTokens: result.meta.promptTokens ?? 0,
        outputTokens: result.meta.outputTokens ?? 0,
        totalTokens: result.meta.totalTokens ?? 0,
        cached: result.meta.cached,
        status: 'success',
      });
      await recordOrgAiMeteredUsage(meteredOrgId, 'strategy-report', result.meta.totalTokens ?? 0);
      res.json(result);
    })
  );

  // ---------------------------------------------------------------------------
  // Phase 3.6 ExchangeMatch™ Academy: Public Curriculum, AI Tutor & Analytics
  // ---------------------------------------------------------------------------
  app.get('/api/academy/content/summary', (_req, res) => {
    res.json({
      pathwayCount: ACADEMY_PATHWAYS.length,
      lessonCount: ACADEMY_LESSONS.length,
      pathways: ACADEMY_PATHWAYS.map((p) => ({
        id: p.id,
        number: p.number,
        title: p.title,
        difficulty: p.difficulty,
      })),
      governance: {
        editorialOwner: ACADEMY_LESSONS[0]?.editorialOwner ?? 'ExchangeMatch Curriculum Editorial Board',
        lastReviewedAt: ACADEMY_LESSONS[0]?.lastReviewedAt ?? '2026-12-14',
      },
    });
  });

  app.post(
    '/api/academy/analytics/event',
    asyncRoute(async (req, res) => {
      const sanitized = sanitizeAnalyticsPayload(req.body);
      if (!sanitized) {
        throw new WorkspaceHttpError('Invalid Academy analytics payload.', 400, 'INVALID_ANALYTICS_EVENT');
      }
      const result = await recordAcademyAnalyticsEvent(sanitized);
      res.status(201).json(result);
    })
  );

  app.post(
    '/api/academy/assistant',
    optionalAuth(),
    asyncRoute(async (req, res) => {
      checkRateLimit(getRateLimitKey(req));
      const { question, difficulty, language, currentPathId, currentLessonId } = req.body ?? {};
      if (typeof question !== 'string' || !question.trim()) {
        throw new ServerAiHttpError('Educational question is required.', 400, 'INVALID_INPUT');
      }
      const lang = language === 'ar' ? 'ar' : 'en';
      const result = await runAcademyAssistantQuery({
        question,
        difficulty: difficulty === 'experienced' ? 'experienced' : 'beginner',
        language: lang,
        currentPathId: typeof currentPathId === 'string' ? currentPathId : undefined,
        currentLessonId: typeof currentLessonId === 'string' ? currentLessonId : undefined,
        academyKnowledgeContext: buildAcademyAssistantKnowledgeContext(),
      });
      await recordAcademyAnalyticsEvent({
        eventType: 'assistant_query',
        pathId: typeof currentPathId === 'string' ? (currentPathId as any) : undefined,
        lessonId: typeof currentLessonId === 'string' ? currentLessonId : undefined,
        language: lang,
        sessionHash: req.caller?.uid ? `usr_${req.caller.uid.slice(0, 12)}` : 'public_visitor',
      });
      res.json(result);
    })
  );

  app.get(
    '/api/platform-admin/academy-analytics',
    requireAuth(),
    requirePlatformRole([
      'Platform Owner',
      'Platform Administrator',
      'Data Analyst',
      'Support Agent',
    ]),
    asyncRoute(async (_req, res) => {
      const summary = await getAcademyAnalyticsSummary();
      res.json(summary);
    })
  );

  // Centralized API Error Handler
  app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
    if (!req.path.startsWith('/api/')) {
      next(err);
      return;
    }
    if (err instanceof ServerAiHttpError) {
      res.status(err.status).json({ error: err.message, code: err.code });
      return;
    }
    if (err instanceof WorkspaceHttpError) {
      res.status(err.status).json({
        error: err.message,
        code: err.code,
        ...(err.details ? { details: err.details } : {}),
      });
      return;
    }
    if ((err as { code?: string })?.code === 'LIMIT_FILE_SIZE') {
      res.status(413).json({
        error: 'Uploaded file exceeds the 10 MB maximum file size.',
        code: 'FILE_TOO_LARGE',
      });
      return;
    }
    const status = (err as { status?: number })?.status === 413 ? 413 : 500;
    const message =
      status === 413
        ? 'Request payload exceeds maximum allowed size.'
        : 'Unexpected server error occurred.';
    res.status(status).json({ error: message, code: 'INTERNAL_SERVER_ERROR' });
  });

  if (!options?.skipVite) {
    if (process.env.NODE_ENV !== 'production') {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: 'spa',
      });
      app.use(vite.middlewares);
    } else {
      const distDir = path.resolve(process.cwd(), 'dist');
      if (fs.existsSync(distDir)) {
        app.use(express.static(distDir));
        app.get('*all', (_req, res) => {
          res.sendFile(path.join(distDir, 'index.html'));
        });
      }
    }
  }

  return app;
}

const isDirectExecution =
  typeof process.argv[1] === 'string' &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isDirectExecution) {
  createServerApp()
    .then((app) => {
      app.listen(PORT, '0.0.0.0', () => {
        console.log(`ExchangeMatch server listening on http://0.0.0.0:${PORT}`);
      });
    })
    .catch((err) => {
      console.error('Failed to start ExchangeMatch server:', err);
      process.exit(1);
    });
}
