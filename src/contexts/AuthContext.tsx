import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  getOrganizationCapabilities,
  getPlatformCapabilities,
  type OrganizationCapabilities,
  type PlatformCapabilities,
} from '../engine/rbac';
import {
  getFirebaseClient,
  getFirebaseClientStatus,
  signOutFirebaseUser,
  testFirestoreConnectionOnce,
  type FirebaseClientConfigStatus,
} from '../lib/firebaseClient';
import { saasApiClient } from '../services/apiClient';
import type {
  AccountBootstrapResponse,
  OrganizationInvitation,
  OrganizationRole,
  OrganizationSummary,
  PlatformRole,
  UserProfile,
} from '../types/saas';

interface AuthContextValue {
  authReady: boolean;
  firebaseStatus: FirebaseClientConfigStatus;
  adminStatus: AccountBootstrapResponse['firebaseAdminStatus'] | null;
  firebaseUser: User | null;
  userProfile: UserProfile | null;
  platformRole: PlatformRole | null;
  platformCapabilities: PlatformCapabilities;
  organizations: OrganizationSummary[];
  activeOrgId: string | null;
  activeOrganization: OrganizationSummary | null;
  activeOrgRole: OrganizationRole | null;
  activeOrgCapabilities: OrganizationCapabilities;
  pendingInvitations: OrganizationInvitation[];
  bootstrapError: string | null;
  loadingSession: boolean;
  setActiveOrgId: (orgId: string) => void;
  refreshSession: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const ACTIVE_ORG_STORAGE_KEY = 'exchangematch.phase30.active_org_id';

export function AuthProvider({ children }: { children: ReactNode }) {
  const firebaseStatus = useMemo(() => getFirebaseClientStatus(), []);
  const [authReady, setAuthReady] = useState(!firebaseStatus.configured);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [platformRole, setPlatformRole] = useState<PlatformRole | null>(null);
  const [organizations, setOrganizations] = useState<OrganizationSummary[]>([]);
  const [pendingInvitations, setPendingInvitations] = useState<OrganizationInvitation[]>([]);
  const [adminStatus, setAdminStatus] = useState<
    AccountBootstrapResponse['firebaseAdminStatus'] | null
  >(null);
  const [activeOrgId, setActiveOrgIdState] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    try {
      return window.localStorage.getItem(ACTIVE_ORG_STORAGE_KEY);
    } catch {
      return null;
    }
  });
  const [bootstrapError, setBootstrapError] = useState<string | null>(null);
  const [loadingSession, setLoadingSession] = useState(false);

  const setActiveOrgId = useCallback((orgId: string) => {
    setActiveOrgIdState(orgId);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(ACTIVE_ORG_STORAGE_KEY, orgId);
      } catch {
        // Ignore storage quota issues
      }
    }
  }, []);

  const refreshSession = useCallback(async () => {
    const client = getFirebaseClient();
    if (!client.configured || !client.auth?.currentUser) {
      setUserProfile(null);
      setPlatformRole(null);
      setOrganizations([]);
      setPendingInvitations([]);
      return;
    }

    setLoadingSession(true);
    setBootstrapError(null);
    try {
      const data = await saasApiClient.bootstrapMe();
      setUserProfile(data.user);
      setPlatformRole(data.platformRole);
      setOrganizations(data.organizations);
      setPendingInvitations(data.pendingInvitations);
      setAdminStatus(data.firebaseAdminStatus);

      if (data.organizations.length > 0) {
        setActiveOrgIdState((prev) => {
          if (prev && data.organizations.some((s) => s.organization.orgId === prev)) {
            return prev;
          }
          const next =
            (data.user?.defaultOrgId &&
              data.organizations.find((s) => s.organization.orgId === data.user?.defaultOrgId)
                ?.organization.orgId) ||
            data.organizations[0].organization.orgId;
          if (typeof window !== 'undefined') {
            try {
              window.localStorage.setItem(ACTIVE_ORG_STORAGE_KEY, next);
            } catch {
              // Ignore
            }
          }
          return next;
        });
      }
    } catch (err) {
      setBootstrapError(
        err instanceof Error ? err.message : 'Failed to synchronize workspace session.'
      );
    } finally {
      setLoadingSession(false);
    }
  }, []);

  useEffect(() => {
    saasApiClient
      .getSystemHealth()
      .then((h) => setAdminStatus(h.firebaseAdmin))
      .catch(() => undefined);

    const client = getFirebaseClient();
    if (!client.configured || !client.auth) {
      setAuthReady(true);
      return;
    }

    void testFirestoreConnectionOnce();
    const unsub = onAuthStateChanged(client.auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (user) {
        void refreshSession();
      } else {
        setUserProfile(null);
        setPlatformRole(null);
        setOrganizations([]);
        setPendingInvitations([]);
        setBootstrapError(null);
      }
    });

    return () => unsub();
  }, [refreshSession]);

  const activeOrganization = useMemo(
    () =>
      organizations.find((o) => o.organization.orgId === activeOrgId) ??
      organizations[0] ??
      null,
    [organizations, activeOrgId]
  );

  const activeOrgRole = activeOrganization?.myRole ?? null;
  const activeOrgCapabilities = useMemo(
    () => getOrganizationCapabilities(activeOrgRole),
    [activeOrgRole]
  );
  const platformCapabilities = useMemo(
    () => getPlatformCapabilities(platformRole),
    [platformRole]
  );

  const signOut = useCallback(async () => {
    await signOutFirebaseUser();
    setFirebaseUser(null);
    setUserProfile(null);
    setPlatformRole(null);
    setOrganizations([]);
    setPendingInvitations([]);
  }, []);

  const value: AuthContextValue = {
    authReady,
    firebaseStatus,
    adminStatus,
    firebaseUser,
    userProfile,
    platformRole,
    platformCapabilities,
    organizations,
    activeOrgId: activeOrganization?.organization.orgId ?? activeOrgId,
    activeOrganization,
    activeOrgRole,
    activeOrgCapabilities,
    pendingInvitations,
    bootstrapError,
    loadingSession,
    setActiveOrgId,
    refreshSession,
    signOut,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside <AuthProvider>.');
  }
  return ctx;
}
