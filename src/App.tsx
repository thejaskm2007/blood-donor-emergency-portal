import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
} from 'firebase/firestore';
import { BloodCellCanvas } from './components/BloodCellCanvas';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  signInWithGoogle,
  signOutUser,
} from './firebase';
import { AboutUsPage } from './pages/AboutUsPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { CompatibilityPage } from './pages/CompatibilityPage';
import { EmergencyPage } from './pages/EmergencyPage';
import { FindBloodPage } from './pages/FindBloodPage';
import { HomePage } from './pages/HomePage';
import { RegisterDonorPage } from './pages/RegisterDonorPage';
import { UserLoginPage } from './pages/UserLoginPage';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  DEFAULT_COLLEGE_INFO,
  DEFAULT_TEAM_MEMBERS,
  type BloodGroup,
  type CollegeInfo,
  type DonorProfile,
  type EmergencyRequest,
  type PortalRoute,
  type TeamMember,
} from './types';

const VALID_ROUTES: PortalRoute[] = [
  'home',
  'find-blood',
  'compatibility',
  'emergency',
  'register-donor',
  'about',
  'login',
  'admin',
];

function parseHashRoute(): PortalRoute {
  const raw = window.location.hash.replace(/^#\/?/, '').trim() as PortalRoute;
  return VALID_ROUTES.includes(raw) ? raw : 'about';
}

function PortalShell() {
  const [route, setRoute] = useState<PortalRoute>(() => parseHashRoute());
  const [preselectedGroup, setPreselectedGroup] = useState<BloodGroup | 'ALL'>('ALL');

  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [checkingAdminRole, setCheckingAdminRole] = useState(true);
  const [, setAuthRevision] = useState(0);

  const [collegeInfo, setCollegeInfo] = useState<CollegeInfo>(DEFAULT_COLLEGE_INFO);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>(DEFAULT_TEAM_MEMBERS);
  const [donors, setDonors] = useState<DonorProfile[]>([]);
  const [emergencies, setEmergencies] = useState<EmergencyRequest[]>([]);

  const handleNavigate = useCallback(
    (nextRoute: PortalRoute, bloodGroup?: BloodGroup) => {
      if (bloodGroup) {
        setPreselectedGroup(bloodGroup);
      } else if (nextRoute === 'find-blood') {
        setPreselectedGroup('ALL');
      }
      setRoute(nextRoute);
      window.location.hash = `#${nextRoute}`;
    },
    [],
  );

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHashRoute());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const evaluateAdminStatus = useCallback(async (user: User | null) => {
    setCurrentUser(user);
    setAuthRevision((r) => r + 1);
    if (!user || !user.emailVerified) {
      setIsAdmin(false);
      setCheckingAdminRole(false);
      return;
    }
    setCheckingAdminRole(true);
    try {
      const tokenResult = await user.getIdTokenResult();
      if (tokenResult.claims.admin === true || tokenResult.claims.role === 'admin') {
        setIsAdmin(true);
        return;
      }
      if (user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()) {
        setIsAdmin(true);
        return;
      }
      const adminSnap = await getDoc(doc(db, 'admins', user.uid));
      setIsAdmin(adminSnap.exists());
    } catch {
      setIsAdmin(false);
    } finally {
      setCheckingAdminRole(false);
    }
  }, []);

  // Auth & Admin check
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      void evaluateAdminStatus(user);
    });
    return unsubscribe;
  }, [evaluateAdminStatus]);

  // Public College Info subscription
  useEffect(() => {
    const ref = doc(db, 'siteContent', 'collegeInfo');
    const unsubscribe = onSnapshot(
      ref,
      (snap) => {
        if (snap.exists()) {
          const d = snap.data();
          setCollegeInfo({
            collegeName: String(d.collegeName || ''),
            collegeLogoUrl: String(d.collegeLogoUrl || ''),
            department: String(d.department || ''),
            academicYear: String(d.academicYear || ''),
            projectGuideName: String(d.projectGuideName || ''),
          });
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, 'siteContent/collegeInfo');
      },
    );
    return unsubscribe;
  }, []);

  // Public Team Members subscription (merged over defaults)
  useEffect(() => {
    const q = query(collection(db, 'teamMembers'), limit(10));
    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        if (snap.empty) {
          setTeamMembers(DEFAULT_TEAM_MEMBERS);
          return;
        }
        const byId = new Map<string, TeamMember>();
        for (const def of DEFAULT_TEAM_MEMBERS) {
          byId.set(def.id, def);
        }
        for (const docSnap of snap.docs) {
          const d = docSnap.data();
          byId.set(docSnap.id, {
            id: docSnap.id,
            order: typeof d.order === 'number' ? d.order : 99,
            name: String(d.name || ''),
            roleLabel: String(d.roleLabel || 'Team Member'),
            description: String(d.description || ''),
            photoUrl: String(d.photoUrl || ''),
          });
        }
        setTeamMembers(Array.from(byId.values()).sort((a, b) => a.order - b.order));
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'teamMembers');
      },
    );
    return unsubscribe;
  }, []);

  // Public Donors directory subscription
  useEffect(() => {
    const q = query(
      collection(db, 'donors'),
      orderBy('updatedAt', 'desc'),
      limit(100),
    );
    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        setDonors(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<DonorProfile, 'id'>),
          })),
        );
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'donors');
      },
    );
    return unsubscribe;
  }, []);

  // Public Emergency Requests subscription
  useEffect(() => {
    const q = query(
      collection(db, 'emergencyRequests'),
      orderBy('createdAt', 'desc'),
      limit(50),
    );
    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        setEmergencies(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<EmergencyRequest, 'id'>),
          })),
        );
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'emergencyRequests');
      },
    );
    return unsubscribe;
  }, []);

  const handleSignIn = async () => {
    await signInWithGoogle();
  };

  const handleSignOut = async () => {
    await signOutUser();
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#060608] text-slate-100 relative overflow-x-hidden">
      <BloodCellCanvas />

      <Navbar
        currentRoute={route}
        currentUser={currentUser}
        onNavigate={(r) => handleNavigate(r)}
      />

      <main className="flex-1">
        {route === 'home' && (
          <HomePage
            donors={donors}
            emergencies={emergencies}
            onNavigate={handleNavigate}
          />
        )}
        {route === 'find-blood' && (
          <FindBloodPage
            donors={donors}
            initialBloodGroup={preselectedGroup}
            currentUser={currentUser}
            onOpenLogin={() => handleNavigate('login')}
          />
        )}
        {route === 'compatibility' && (
          <CompatibilityPage onNavigate={handleNavigate} />
        )}
        {route === 'emergency' && (
          <EmergencyPage
            emergencies={emergencies}
            currentUser={currentUser}
            isAdmin={isAdmin}
            onSignIn={handleSignIn}
            onOpenLogin={() => handleNavigate('login')}
          />
        )}
        {route === 'register-donor' && (
          <RegisterDonorPage
            currentUser={currentUser}
            donors={donors}
            onSignIn={handleSignIn}
            onOpenLogin={() => handleNavigate('login')}
          />
        )}
        {route === 'about' && (
          <AboutUsPage
            teamMembers={teamMembers}
            collegeInfo={collegeInfo}
            isAdmin={isAdmin}
            onNavigate={(r) => handleNavigate(r)}
          />
        )}
        {route === 'login' && (
          <UserLoginPage
            currentUser={currentUser}
            isAdmin={isAdmin}
            checkingAdminRole={checkingAdminRole}
            onSignInGoogle={handleSignIn}
            onSignOut={handleSignOut}
            onAuthRefreshed={(u) => void evaluateAdminStatus(u)}
            onNavigate={(r) => handleNavigate(r)}
          />
        )}
        {route === 'admin' && (
          <AdminDashboardPage
            currentUser={currentUser}
            isAdmin={isAdmin}
            checkingAdminRole={checkingAdminRole}
            collegeInfo={collegeInfo}
            teamMembers={teamMembers}
            donors={donors}
            emergencies={emergencies}
            onSignInGoogle={handleSignIn}
            onSignOut={handleSignOut}
            onAuthRefreshed={(u) => void evaluateAdminStatus(u)}
            onNavigate={(r) => handleNavigate(r)}
          />
        )}
      </main>

      <Footer
        currentUser={currentUser}
        isAdmin={isAdmin}
        onNavigate={(r) => handleNavigate(r)}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <PortalShell />
    </ErrorBoundary>
  );
}
