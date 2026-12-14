import { useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Droplets,
  Edit3,
  GraduationCap,
  ImagePlus,
  KeyRound,
  LogIn,
  LogOut,
  Mail,
  Plus,
  RefreshCw,
  Save,
  Search,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  db,
  handleFirestoreError,
  OperationType,
  reloadCurrentUser,
  resendVerificationWithEmail,
  sendVerificationToCurrentUser,
  signInWithEmail,
  uploadPortalImage,
} from '../firebase';
import {
  BLOOD_GROUPS,
  BOOTSTRAPPED_ADMIN_EMAIL,
  type BloodGroup,
  type CollegeInfo,
  type DonorInquiry,
  type DonorProfile,
  type EmergencyRequest,
  type PortalRoute,
  type RequestStatus,
  type RequestUrgency,
  type TeamMember,
} from '../types';

interface AdminDashboardPageProps {
  currentUser: User | null;
  isAdmin: boolean;
  checkingAdminRole?: boolean;
  collegeInfo: CollegeInfo;
  teamMembers: TeamMember[];
  donors: DonorProfile[];
  emergencies: EmergencyRequest[];
  onSignInGoogle: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onAuthRefreshed: (user: User | null) => void;
  onNavigate: (route: PortalRoute) => void;
}

type AdminTab = 'website' | 'donors' | 'emergencies' | 'inquiries';

interface AdminRecord {
  uid: string;
  email: string;
  displayName: string;
}

export function AdminDashboardPage({
  currentUser,
  isAdmin,
  checkingAdminRole = false,
  collegeInfo,
  teamMembers,
  donors,
  emergencies,
  onSignInGoogle,
  onSignOut,
  onAuthRefreshed,
  onNavigate,
}: AdminDashboardPageProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('website');

  // Admin Login & Email Verification Form State
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [resendingVerification, setResendingVerification] = useState(false);
  const [refreshingVerification, setRefreshingVerification] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authWarning, setAuthWarning] = useState<string | null>(null);
  const [authSuccess, setAuthSuccess] = useState<string | null>(null);

  // Website Content State
  const [collegeForm, setCollegeForm] = useState<CollegeInfo>(collegeInfo);
  const [teamForms, setTeamForms] = useState<TeamMember[]>(
    [...teamMembers].sort((a, b) => a.order - b.order),
  );
  const [savingCollege, setSavingCollege] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [savingMemberId, setSavingMemberId] = useState<string | null>(null);
  const [uploadingMemberId, setUploadingMemberId] = useState<string | null>(null);

  // Donor Records State
  const [donorSearch, setDonorSearch] = useState('');
  const [donorGroupFilter, setDonorGroupFilter] = useState<BloodGroup | 'ALL'>('ALL');
  const [showAddDonor, setShowAddDonor] = useState(false);
  const [editingDonor, setEditingDonor] = useState<DonorProfile | null>(null);
  const [confirmDeleteDonorId, setConfirmDeleteDonorId] = useState<string | null>(null);
  const [newDonor, setNewDonor] = useState({
    displayName: '',
    bloodGroup: 'O+' as BloodGroup,
    city: '',
    state: '',
    isAvailable: true,
    donationCount: 0,
    lastDonationDate: '',
    phone: '',
    email: '',
  });
  const [savingDonor, setSavingDonor] = useState(false);

  // Emergency Records State
  const [emStatusFilter, setEmStatusFilter] = useState<RequestStatus | 'ALL'>('ALL');
  const [showAddEmergency, setShowAddEmergency] = useState(false);
  const [confirmDeleteEmId, setConfirmDeleteEmId] = useState<string | null>(null);
  const [newEm, setNewEm] = useState({
    patientLabel: '',
    bloodGroup: 'O+' as BloodGroup,
    unitsRequired: 1,
    hospitalName: '',
    city: '',
    urgency: 'critical' as RequestUrgency,
    notes: '',
    contactPhone: '',
    contactEmail: '',
  });
  const [savingEm, setSavingEm] = useState(false);

  // Inquiries & Admins State
  const [inquiries, setInquiries] = useState<DonorInquiry[]>([]);
  const [loadingInquiries, setLoadingInquiries] = useState(false);
  const [confirmDeleteInqId, setConfirmDeleteInqId] = useState<string | null>(null);
  const [adminsList, setAdminsList] = useState<AdminRecord[]>([]);
  const [newAdminUid, setNewAdminUid] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminName, setNewAdminName] = useState('');

  const [statusBanner, setStatusBanner] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    setCollegeForm(collegeInfo);
  }, [collegeInfo]);

  useEffect(() => {
    setTeamForms([...teamMembers].sort((a, b) => a.order - b.order));
  }, [teamMembers]);

  // Load Inquiries & Admin directory when authenticated as Admin
  const loadAdminExtras = async () => {
    if (!currentUser || !isAdmin) return;
    setLoadingInquiries(true);
    try {
      const inqSnap = await getDocs(
        query(collection(db, 'donorInquiries'), orderBy('createdAt', 'desc'), limit(50)),
      );
      setInquiries(
        inqSnap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<DonorInquiry, 'id'>),
        })),
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'donorInquiries');
    } finally {
      setLoadingInquiries(false);
    }

    try {
      const admSnap = await getDocs(query(collection(db, 'admins'), limit(25)));
      setAdminsList(
        admSnap.docs.map((d) => ({
          uid: d.id,
          email: String(d.data().email || ''),
          displayName: String(d.data().displayName || ''),
        })),
      );
    } catch {
      // Optional list if admins collection is empty
    }
  };

  useEffect(() => {
    if (isAdmin && currentUser) {
      void loadAdminExtras();
    }
  }, [isAdmin, currentUser]);

  // Filtered Donors & Emergencies
  const filteredDonors = useMemo(() => {
    const q = donorSearch.trim().toLowerCase();
    return donors.filter((d) => {
      if (donorGroupFilter !== 'ALL' && d.bloodGroup !== donorGroupFilter) return false;
      if (q) {
        const hay = `${d.displayName} ${d.city} ${d.state} ${d.bloodGroup}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [donors, donorSearch, donorGroupFilter]);

  const filteredEmergencies = useMemo(() => {
    return emergencies.filter((e) =>
      emStatusFilter === 'ALL' ? true : e.status === emStatusFilter,
    );
  }, [emergencies, emStatusFilter]);

  const mapFirebaseAuthError = (err: unknown): string => {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('auth/operation-not-allowed')) {
      return 'Email/Password sign-in is not enabled in Firebase Authentication -> Sign-in method.';
    }
    if (
      msg.includes('auth/invalid-credential') ||
      msg.includes('auth/wrong-password') ||
      msg.includes('auth/user-not-found')
    ) {
      return 'Invalid email or password. Please verify your Firebase Authentication credentials.';
    }
    if (msg.includes('auth/invalid-email')) {
      return 'Please enter a valid admin email address.';
    }
    if (msg.includes('auth/too-many-requests')) {
      return 'Too many verification or sign-in requests. Please wait a moment before trying again.';
    }
    if (msg.includes('auth/network-request-failed')) {
      return 'Network error while contacting Firebase Authentication. Please try again.';
    }
    return msg;
  };

  // Auth Handlers
  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError(null);
    setAuthWarning(null);
    setAuthSuccess(null);

    try {
      const user = await signInWithEmail(loginEmail, loginPassword);
      await user.reload();
      if (!user.emailVerified) {
        setAuthWarning(
          'Your email address is not verified yet. Please check your inbox and verify your email before accessing the Admin Dashboard.',
        );
        return;
      }
      await user.getIdToken(true);
      onAuthRefreshed(user);
    } catch (err) {
      setAuthError(mapFirebaseAuthError(err));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleResendFromLogin = async () => {
    setAuthError(null);
    setAuthWarning(null);
    setAuthSuccess(null);

    if (!loginEmail.trim() || !loginPassword) {
      setAuthError(
        'Enter your admin email and password above, then click Resend Verification Email.',
      );
      return;
    }

    setResendingVerification(true);
    try {
      const { user, alreadyVerified } = await resendVerificationWithEmail(
        loginEmail,
        loginPassword,
      );
      if (alreadyVerified) {
        onAuthRefreshed(user);
        setAuthSuccess(
          'Your email address is already verified. Verifying administrator access...',
        );
      } else {
        setAuthWarning(
          'Your email address is not verified yet. Please verify your email before accessing the Admin Dashboard.',
        );
        setAuthSuccess(
          `Verification email sent to ${user.email || loginEmail.trim()}. Please check your inbox (and spam folder), click the link, then click "I Have Verified — Refresh".`,
        );
      }
    } catch (err) {
      setAuthError(mapFirebaseAuthError(err));
    } finally {
      setResendingVerification(false);
    }
  };

  const handleResendVerification = async () => {
    setAuthError(null);
    setAuthSuccess(null);
    setResendingVerification(true);
    try {
      await sendVerificationToCurrentUser();
      const reloaded = await reloadCurrentUser();
      if (reloaded?.emailVerified) {
        onAuthRefreshed(reloaded);
        setAuthWarning(null);
        setAuthSuccess('Your email is already verified. Checking administrator access...');
      } else {
        setAuthWarning(
          'Your email address is not verified yet. Please check your inbox and click the verification link.',
        );
        setAuthSuccess(
          `Verification email sent to ${currentUser?.email || 'your email'}. Please check your inbox (and spam folder), then click "I Have Verified — Refresh".`,
        );
      }
    } catch (err) {
      setAuthError(mapFirebaseAuthError(err));
    } finally {
      setResendingVerification(false);
    }
  };

  const handleRefreshVerification = async () => {
    setAuthError(null);
    setAuthSuccess(null);
    setRefreshingVerification(true);
    try {
      const refreshed = await reloadCurrentUser();
      onAuthRefreshed(refreshed);
      if (refreshed && !refreshed.emailVerified) {
        setAuthWarning(
          'Email is still unverified. Click the verification link in your inbox first, then refresh again.',
        );
      } else if (refreshed?.emailVerified) {
        setAuthWarning(null);
      }
    } catch (err) {
      setAuthError(mapFirebaseAuthError(err));
    } finally {
      setRefreshingVerification(false);
    }
  };

  const handleSignOutFromAdmin = async () => {
    setAuthError(null);
    setAuthWarning(null);
    setAuthSuccess(null);
    await onSignOut();
  };

  // Website Content Handlers
  const handleSaveCollege = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !isAdmin) return;
    setSavingCollege(true);
    setStatusBanner(null);

    try {
      await setDoc(doc(db, 'siteContent', 'collegeInfo'), {
        collegeName: collegeForm.collegeName.trim().slice(0, 160),
        collegeLogoUrl: collegeForm.collegeLogoUrl.trim().slice(0, 2048),
        department: collegeForm.department.trim().slice(0, 160),
        academicYear: collegeForm.academicYear.trim().slice(0, 40),
        projectGuideName: collegeForm.projectGuideName.trim().slice(0, 120),
        updatedAt: serverTimestamp(),
        updatedBy: currentUser.uid,
      });
      setStatusBanner({
        type: 'success',
        text: 'College information updated successfully.',
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'siteContent/collegeInfo');
    } finally {
      setSavingCollege(false);
    }
  };

  const handleUploadCollegeLogo = async (file: File) => {
    if (!currentUser || !isAdmin) return;
    setUploadingLogo(true);
    setStatusBanner(null);
    try {
      const url = await uploadPortalImage(
        file,
        `portal/college/logo_${Date.now()}.webp`,
      );
      const updated = { ...collegeForm, collegeLogoUrl: url };
      setCollegeForm(updated);
      await setDoc(doc(db, 'siteContent', 'collegeInfo'), {
        collegeName: updated.collegeName.trim().slice(0, 160),
        collegeLogoUrl: url.slice(0, 2048),
        department: updated.department.trim().slice(0, 160),
        academicYear: updated.academicYear.trim().slice(0, 40),
        projectGuideName: updated.projectGuideName.trim().slice(0, 120),
        updatedAt: serverTimestamp(),
        updatedBy: currentUser.uid,
      });
      setStatusBanner({
        type: 'success',
        text: 'College logo uploaded to Firebase Storage and saved.',
      });
    } catch (error) {
      const msg =
        error instanceof Error
          ? error.message
          : 'Failed to upload college logo to Firebase Storage.';
      setStatusBanner({
        type: 'error',
        text: `${msg} Ensure Firebase Storage is enabled and Storage rules allow authenticated admin writes, or paste a hosted image URL.`,
      });
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleRemoveCollegeLogo = async () => {
    if (!currentUser || !isAdmin) return;
    setSavingCollege(true);
    setStatusBanner(null);
    try {
      const updated = { ...collegeForm, collegeLogoUrl: '' };
      setCollegeForm(updated);
      await setDoc(doc(db, 'siteContent', 'collegeInfo'), {
        collegeName: updated.collegeName.trim().slice(0, 160),
        collegeLogoUrl: '',
        department: updated.department.trim().slice(0, 160),
        academicYear: updated.academicYear.trim().slice(0, 40),
        projectGuideName: updated.projectGuideName.trim().slice(0, 120),
        updatedAt: serverTimestamp(),
        updatedBy: currentUser.uid,
      });
      setStatusBanner({ type: 'success', text: 'College logo removed.' });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'siteContent/collegeInfo');
    } finally {
      setSavingCollege(false);
    }
  };

  const handleSaveTeamMember = async (member: TeamMember) => {
    if (!currentUser || !isAdmin) return;
    if (member.name.trim().length < 1) return;

    setSavingMemberId(member.id);
    setStatusBanner(null);
    try {
      await setDoc(doc(db, 'teamMembers', member.id), {
        order: member.order,
        name: member.name.trim().slice(0, 100),
        roleLabel: (member.roleLabel.trim() || 'Team Member').slice(0, 60),
        description: member.description.trim().slice(0, 320),
        photoUrl: member.photoUrl.trim().slice(0, 2048),
        updatedAt: serverTimestamp(),
        updatedBy: currentUser.uid,
      });
      setStatusBanner({
        type: 'success',
        text: `Updated team member "${member.name.trim()}".`,
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `teamMembers/${member.id}`);
    } finally {
      setSavingMemberId(null);
    }
  };

  const handleSaveAllTeamMembers = async () => {
    if (!currentUser || !isAdmin) return;
    setSavingMemberId('all');
    setStatusBanner(null);
    try {
      await Promise.all(
        teamForms.map((member) =>
          setDoc(doc(db, 'teamMembers', member.id), {
            order: member.order,
            name: (member.name.trim() || 'Team Member').slice(0, 100),
            roleLabel: (member.roleLabel.trim() || 'Team Member').slice(0, 60),
            description: member.description.trim().slice(0, 320),
            photoUrl: member.photoUrl.trim().slice(0, 2048),
            updatedAt: serverTimestamp(),
            updatedBy: currentUser.uid,
          }),
        ),
      );
      setStatusBanner({
        type: 'success',
        text: 'All 4 team member profiles saved to Cloud Firestore.',
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'teamMembers');
    } finally {
      setSavingMemberId(null);
    }
  };

  const handleUploadTeamPhoto = async (member: TeamMember, file: File) => {
    if (!currentUser || !isAdmin) return;
    setUploadingMemberId(member.id);
    setStatusBanner(null);
    try {
      const url = await uploadPortalImage(
        file,
        `portal/team/${member.id}_${Date.now()}.webp`,
      );
      const updatedMember = { ...member, photoUrl: url };
      setTeamForms((prev) =>
        prev.map((m) => (m.id === member.id ? updatedMember : m)),
      );
      await setDoc(doc(db, 'teamMembers', member.id), {
        order: updatedMember.order,
        name: updatedMember.name.trim().slice(0, 100),
        roleLabel: (updatedMember.roleLabel.trim() || 'Team Member').slice(0, 60),
        description: updatedMember.description.trim().slice(0, 320),
        photoUrl: url.slice(0, 2048),
        updatedAt: serverTimestamp(),
        updatedBy: currentUser.uid,
      });
      setStatusBanner({
        type: 'success',
        text: `Uploaded photograph for ${updatedMember.name}.`,
      });
    } catch (error) {
      const msg =
        error instanceof Error
          ? error.message
          : 'Failed to upload team member photograph.';
      setStatusBanner({
        type: 'error',
        text: `${msg} Ensure Firebase Storage is enabled in your Firebase Console, or paste an image URL directly.`,
      });
    } finally {
      setUploadingMemberId(null);
    }
  };

  const updateLocalMember = (id: string, patch: Partial<TeamMember>) => {
    setTeamForms((prev) =>
      prev.map((m) => (m.id === id ? { ...m, ...patch } : m)),
    );
  };

  // Donor Records CRUD
  const handleAddDonor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !isAdmin) return;
    setSavingDonor(true);
    setStatusBanner(null);

    const newRef = doc(collection(db, 'donors'));
    try {
      await setDoc(newRef, {
        uid: currentUser.uid,
        displayName: newDonor.displayName.trim().slice(0, 100),
        bloodGroup: newDonor.bloodGroup,
        city: newDonor.city.trim().slice(0, 100),
        state: newDonor.state.trim().slice(0, 100),
        isAvailable: newDonor.isAvailable,
        lastDonationDate: newDonor.lastDonationDate.trim().slice(0, 30),
        donationCount: Math.max(0, Math.min(200, Number(newDonor.donationCount) || 0)),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      if (newDonor.phone.trim() || newDonor.email.trim()) {
        await setDoc(doc(db, 'donors', newRef.id, 'private', 'contact'), {
          uid: currentUser.uid,
          phone: newDonor.phone.trim().slice(0, 30),
          email: newDonor.email.trim().slice(0, 200),
          preferredContactMethod: 'both',
          updatedAt: serverTimestamp(),
        });
      }

      setShowAddDonor(false);
      setNewDonor({
        displayName: '',
        bloodGroup: 'O+',
        city: '',
        state: '',
        isAvailable: true,
        donationCount: 0,
        lastDonationDate: '',
        phone: '',
        email: '',
      });
      setStatusBanner({ type: 'success', text: 'Donor record added.' });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `donors/${newRef.id}`);
    } finally {
      setSavingDonor(false);
    }
  };

  const handleSaveEditedDonor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDonor || !isAdmin) return;
    setSavingDonor(true);
    setStatusBanner(null);
    try {
      await updateDoc(doc(db, 'donors', editingDonor.id), {
        displayName: editingDonor.displayName.trim().slice(0, 100),
        bloodGroup: editingDonor.bloodGroup,
        city: editingDonor.city.trim().slice(0, 100),
        state: editingDonor.state.trim().slice(0, 100),
        isAvailable: editingDonor.isAvailable,
        lastDonationDate: editingDonor.lastDonationDate.trim().slice(0, 30),
        donationCount: Math.max(0, Math.min(200, Number(editingDonor.donationCount) || 0)),
        updatedAt: serverTimestamp(),
      });
      setStatusBanner({
        type: 'success',
        text: `Updated donor record for ${editingDonor.displayName}.`,
      });
      setEditingDonor(null);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `donors/${editingDonor.id}`);
    } finally {
      setSavingDonor(false);
    }
  };

  const handleToggleDonorAvailability = async (donor: DonorProfile) => {
    try {
      await updateDoc(doc(db, 'donors', donor.id), {
        isAvailable: !donor.isAvailable,
        updatedAt: serverTimestamp(),
      });
      setStatusBanner({
        type: 'success',
        text: `${donor.displayName} marked as ${!donor.isAvailable ? 'Available' : 'Resting'}.`,
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `donors/${donor.id}`);
    }
  };

  const handleDeleteDonor = async (donorId: string) => {
    try {
      await deleteDoc(doc(db, 'donors', donorId));
      setConfirmDeleteDonorId(null);
      setStatusBanner({ type: 'success', text: 'Donor record deleted.' });
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `donors/${donorId}`);
    }
  };

  // Emergency Records CRUD
  const handleAddEmergency = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !isAdmin) return;
    setSavingEm(true);
    setStatusBanner(null);
    const newRef = doc(collection(db, 'emergencyRequests'));
    try {
      await setDoc(newRef, {
        requesterUid: currentUser.uid,
        patientLabel: newEm.patientLabel.trim().slice(0, 100),
        bloodGroup: newEm.bloodGroup,
        unitsRequired: Math.max(1, Math.min(20, Number(newEm.unitsRequired) || 1)),
        hospitalName: newEm.hospitalName.trim().slice(0, 160),
        city: newEm.city.trim().slice(0, 100),
        urgency: newEm.urgency,
        status: 'open',
        notes: newEm.notes.trim().slice(0, 500),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      if (newEm.contactPhone.trim() || newEm.contactEmail.trim()) {
        await setDoc(doc(db, 'emergencyRequests', newRef.id, 'private', 'contact'), {
          requesterUid: currentUser.uid,
          contactPhone: newEm.contactPhone.trim().slice(0, 30),
          contactEmail: newEm.contactEmail.trim().slice(0, 200),
          updatedAt: serverTimestamp(),
        });
      }

      setShowAddEmergency(false);
      setNewEm({
        patientLabel: '',
        bloodGroup: 'O+',
        unitsRequired: 1,
        hospitalName: '',
        city: '',
        urgency: 'critical',
        notes: '',
        contactPhone: '',
        contactEmail: '',
      });
      setStatusBanner({ type: 'success', text: 'Emergency request record created.' });
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.CREATE,
        `emergencyRequests/${newRef.id}`,
      );
    } finally {
      setSavingEm(false);
    }
  };

  const handleUpdateEmergency = async (
    req: EmergencyRequest,
    patch: Partial<Pick<EmergencyRequest, 'status' | 'urgency'>>,
  ) => {
    try {
      await updateDoc(doc(db, 'emergencyRequests', req.id), {
        ...patch,
        updatedAt: serverTimestamp(),
      });
      setStatusBanner({ type: 'success', text: 'Emergency request updated.' });
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.UPDATE,
        `emergencyRequests/${req.id}`,
      );
    }
  };

  const handleDeleteEmergency = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'emergencyRequests', id));
      setConfirmDeleteEmId(null);
      setStatusBanner({ type: 'success', text: 'Emergency request deleted.' });
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `emergencyRequests/${id}`);
    }
  };

  // Inquiries & Admins CRUD
  const handleUpdateInquiryStatus = async (
    inq: DonorInquiry,
    status: 'pending' | 'accepted' | 'declined',
  ) => {
    try {
      await updateDoc(doc(db, 'donorInquiries', inq.id), {
        status,
        updatedAt: serverTimestamp(),
      });
      setInquiries((prev) =>
        prev.map((item) => (item.id === inq.id ? { ...item, status } : item)),
      );
      setStatusBanner({ type: 'success', text: `Inquiry marked ${status}.` });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `donorInquiries/${inq.id}`);
    }
  };

  const handleDeleteInquiry = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'donorInquiries', id));
      setInquiries((prev) => prev.filter((item) => item.id !== id));
      setConfirmDeleteInqId(null);
      setStatusBanner({ type: 'success', text: 'Inquiry deleted.' });
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `donorInquiries/${id}`);
    }
  };

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !isAdmin) return;
    const uid = newAdminUid.trim();
    if (!/^[a-zA-Z0-9_-]+$/.test(uid)) {
      setStatusBanner({
        type: 'error',
        text: 'Admin UID may contain only letters, numbers, underscores, and hyphens.',
      });
      return;
    }
    try {
      await setDoc(doc(db, 'admins', uid), {
        uid,
        email: newAdminEmail.trim().slice(0, 200),
        displayName: (newAdminName.trim() || newAdminEmail.trim()).slice(0, 120),
        createdAt: serverTimestamp(),
        createdBy: currentUser.uid,
      });
      setNewAdminUid('');
      setNewAdminEmail('');
      setNewAdminName('');
      await loadAdminExtras();
      setStatusBanner({ type: 'success', text: 'Administrator added.' });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `admins/${uid}`);
    }
  };

  const handleRemoveAdmin = async (uid: string) => {
    try {
      await deleteDoc(doc(db, 'admins', uid));
      setAdminsList((prev) => prev.filter((a) => a.uid !== uid));
      setStatusBanner({ type: 'success', text: 'Administrator removed.' });
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `admins/${uid}`);
    }
  };

  // Unauthenticated Login View
  if (!currentUser) {
    return (
      <div className="relative z-10 max-w-md mx-auto px-4 sm:px-6 py-16 sm:py-24">
        <div className="glass-panel-crimson rounded-3xl p-7 sm:p-9 space-y-6">
          <div className="space-y-2 text-center">
            <div className="w-12 h-12 rounded-2xl bg-red-950/70 border border-red-500/35 flex items-center justify-center mx-auto text-red-400">
              <KeyRound className="w-6 h-6" />
            </div>
            <h1 className="font-display text-2xl font-bold text-white">
              Admin Sign In
            </h1>
            <p className="text-sm text-slate-400">
              Sign in to manage website content and portal records.
            </p>
          </div>

          {authError && (
            <div className="rounded-xl border border-red-500/40 bg-red-950/50 p-3.5 text-xs text-red-200 leading-relaxed">
              {authError}
            </div>
          )}

          {authWarning && (
            <div className="rounded-xl border border-amber-500/40 bg-amber-950/40 p-3.5 text-xs text-amber-200 leading-relaxed">
              {authWarning}
            </div>
          )}

          {authSuccess && (
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/40 p-3.5 text-xs text-emerald-200 leading-relaxed flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>{authSuccess}</span>
            </div>
          )}

          <form onSubmit={handleEmailAuth} className="space-y-4">
            <div>
              <label htmlFor="admin-email" className="block text-xs font-medium text-slate-300 mb-1.5">
                Admin Email
              </label>
              <input
                id="admin-email"
                type="email"
                required
                autoComplete="email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="Enter admin email"
                className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-red-500"
              />
            </div>

            <div>
              <label htmlFor="admin-password" className="block text-xs font-medium text-slate-300 mb-1.5">
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                required
                minLength={6}
                autoComplete="current-password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-red-500"
              />
            </div>

            <div className="space-y-2.5">
              <button
                type="submit"
                disabled={authLoading || resendingVerification}
                className="w-full py-3 px-5 rounded-xl bg-red-700 hover:bg-red-600 disabled:opacity-50 text-white text-sm font-semibold border border-red-500/40 transition-colors"
              >
                {authLoading ? 'Signing in...' : 'Sign In'}
              </button>

              <button
                type="button"
                disabled={authLoading || resendingVerification}
                onClick={handleResendFromLogin}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-white/5 hover:bg-white/10 disabled:opacity-50 text-slate-200 text-xs font-medium border border-white/15 transition-colors"
              >
                <Mail className="w-3.5 h-3.5 text-red-400" />
                {resendingVerification
                  ? 'Sending Verification Email...'
                  : 'Resend Verification Email'}
              </button>
            </div>
          </form>

          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-white/10" />
            <span className="mx-3 text-[11px] font-mono uppercase text-slate-500">
              Or
            </span>
            <div className="flex-grow border-t border-white/10" />
          </div>

          <button
            type="button"
            onClick={onSignInGoogle}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-white/5 hover:bg-white/10 text-white text-sm font-medium border border-white/15 transition-colors"
          >
            <LogIn className="w-4 h-4 text-red-400" />
            Sign in with Google
          </button>
        </div>
      </div>
    );
  }

  // Signed in, but email not verified yet
  if (currentUser && !currentUser.emailVerified) {
    return (
      <div className="relative z-10 max-w-xl mx-auto px-4 sm:px-6 py-16">
        <div className="glass-panel-crimson rounded-3xl p-8 sm:p-10 space-y-5 text-center">
          <Mail className="w-10 h-10 text-amber-400 mx-auto" />
          <div className="space-y-2">
            <h1 className="font-display text-2xl font-bold text-white">
              Verify Admin Email Address
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              Signed in as <span className="text-white font-medium">{currentUser.email}</span>. Please verify your email address before accessing the Admin Dashboard.
            </p>
          </div>

          {authSuccess && (
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/40 p-3.5 text-xs text-emerald-200 flex items-start justify-center gap-2 text-left">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>{authSuccess}</span>
            </div>
          )}

          {authWarning && !authSuccess && (
            <div className="rounded-xl border border-amber-500/40 bg-amber-950/40 p-3.5 text-xs text-amber-200">
              {authWarning}
            </div>
          )}

          {authError && (
            <div className="rounded-xl border border-red-500/40 bg-red-950/50 p-3.5 text-xs text-red-200">
              {authError}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              disabled={resendingVerification || refreshingVerification}
              onClick={handleResendVerification}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 disabled:opacity-50 text-xs font-semibold text-white transition-colors"
            >
              <Mail className="w-3.5 h-3.5 text-red-400" />
              {resendingVerification
                ? 'Sending...'
                : 'Resend Verification Email'}
            </button>
            <button
              type="button"
              disabled={resendingVerification || refreshingVerification}
              onClick={handleRefreshVerification}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-red-700 hover:bg-red-600 disabled:opacity-50 text-xs font-semibold text-white transition-colors"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${refreshingVerification ? 'animate-spin' : ''}`}
              />
              I Have Verified — Refresh
            </button>
            <button
              type="button"
              onClick={handleSignOutFromAdmin}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-black/40 hover:bg-black/60 border border-white/10 text-xs font-medium text-slate-300 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Checking verified admin role / custom claims
  if (checkingAdminRole) {
    return (
      <div className="relative z-10 max-w-md mx-auto px-4 sm:px-6 py-24">
        <div className="glass-panel-crimson rounded-3xl p-8 text-center space-y-3">
          <RefreshCw className="w-8 h-8 text-red-400 mx-auto animate-spin" />
          <h1 className="font-display text-lg font-semibold text-white">
            Verifying Administrator Role
          </h1>
          <p className="text-xs text-slate-400">
            Validating verified credentials and administrator permissions...
          </p>
        </div>
      </div>
    );
  }

  // Signed in & verified, but not an authorized Admin
  if (!isAdmin) {
    return (
      <div className="relative z-10 max-w-3xl mx-auto px-4 sm:px-6 py-16">
        <div className="glass-panel-crimson rounded-3xl p-8 sm:p-10 space-y-5 text-center">
          <AlertCircle className="w-10 h-10 text-amber-400 mx-auto" />
          <div className="space-y-2">
            <h1 className="font-display text-2xl font-bold text-white">
              Administrator Access Restricted
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed max-w-lg mx-auto">
              Signed in as <span className="text-white font-medium">{currentUser.email}</span>. Administrator role verification is required to access this portal.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="px-5 py-2.5 rounded-xl bg-red-700 hover:bg-red-600 text-sm font-semibold text-white border border-red-500/40 transition-colors"
            >
              Go to User Account
            </button>
            <button
              type="button"
              onClick={() => onNavigate('about')}
              className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-sm font-medium text-white transition-colors"
            >
              Return to About Us
            </button>
            <button
              type="button"
              onClick={handleSignOutFromAdmin}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-black/40 hover:bg-black/60 border border-white/15 text-sm font-medium text-slate-300 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-10">
      {/* Header & KPI Strip */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-red-400">
            <ShieldCheck className="w-4 h-4" />
            Admin Portal · {currentUser.email}
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight">
            Website &amp; Records Administration
          </h1>
          <p className="text-sm text-slate-300">
            Manage About Us college information, team profiles, blood donor records, emergency blood requests, and coordination inquiries.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('about')}
          className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          View Public About Us
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-panel rounded-2xl p-5 space-y-1">
          <div className="text-xs font-mono uppercase text-slate-400">Registered Donors</div>
          <div className="font-mono text-2xl font-bold tabular-nums text-white">
            {donors.length}
          </div>
          <div className="text-xs text-emerald-400 tabular-nums">
            {donors.filter((d) => d.isAvailable).length} available
          </div>
        </div>
        <div className="glass-panel rounded-2xl p-5 space-y-1">
          <div className="text-xs font-mono uppercase text-slate-400">Emergency Requests</div>
          <div className="font-mono text-2xl font-bold tabular-nums text-white">
            {emergencies.length}
          </div>
          <div className="text-xs text-red-400 tabular-nums">
            {emergencies.filter((e) => e.status === 'open').length} open
          </div>
        </div>
        <div className="glass-panel rounded-2xl p-5 space-y-1">
          <div className="text-xs font-mono uppercase text-slate-400">Inquiries</div>
          <div className="font-mono text-2xl font-bold tabular-nums text-white">
            {inquiries.length}
          </div>
          <div className="text-xs text-amber-300 tabular-nums">
            {inquiries.filter((i) => i.status === 'pending').length} pending
          </div>
        </div>
        <div className="glass-panel rounded-2xl p-5 space-y-1">
          <div className="text-xs font-mono uppercase text-slate-400">Team Profiles</div>
          <div className="font-mono text-2xl font-bold tabular-nums text-white">
            {teamForms.length}
          </div>
          <div className="text-xs text-slate-400">
            {collegeForm.collegeName ? 'College set' : 'College placeholder'}
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex flex-wrap items-center gap-2 p-1.5 rounded-2xl bg-white/[0.03] border border-white/10">
        {(
          [
            { id: 'website', label: 'Website Content' },
            { id: 'donors', label: `Donor Records (${donors.length})` },
            { id: 'emergencies', label: `Emergency Requests (${emergencies.length})` },
            { id: 'inquiries', label: 'Inquiries & Admins' },
          ] as { id: AdminTab; label: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setActiveTab(tab.id);
              setStatusBanner(null);
            }}
            className={`px-4 py-2.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              activeTab === tab.id
                ? 'bg-red-700 text-white'
                : 'text-slate-300 hover:text-white hover:bg-white/5'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {statusBanner && (
        <div
          className={`rounded-xl px-5 py-3.5 text-sm flex items-center justify-between gap-3 border ${
            statusBanner.type === 'success'
              ? 'border-emerald-500/35 bg-emerald-950/40 text-emerald-200'
              : 'border-red-500/40 bg-red-950/50 text-red-200'
          }`}
        >
          <span className="inline-flex items-center gap-2.5">
            {statusBanner.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            )}
            <span>{statusBanner.text}</span>
          </span>
          <button
            type="button"
            onClick={() => setStatusBanner(null)}
            className="text-slate-300 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* TAB 1: WEBSITE CONTENT */}
      {activeTab === 'website' && (
        <div className="space-y-10">
          <form
            onSubmit={handleSaveCollege}
            className="glass-panel-crimson rounded-3xl p-6 sm:p-8 space-y-6"
          >
            <div className="flex items-center gap-2.5">
              <GraduationCap className="w-5 h-5 text-red-400" />
              <h2 className="font-display text-xl font-bold text-white">
                College Information &amp; Logo
              </h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-4 rounded-2xl border border-white/10 bg-black/40 p-5 space-y-4">
                <div className="text-xs font-mono uppercase tracking-wider text-slate-400">
                  College Logo
                </div>
                <div className="w-32 h-32 mx-auto rounded-2xl border border-white/15 bg-black/50 flex items-center justify-center overflow-hidden p-2">
                  {collegeForm.collegeLogoUrl ? (
                    <img
                      src={collegeForm.collegeLogoUrl}
                      alt="College logo preview"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <span className="text-xs text-slate-500 text-center px-2">
                      No logo uploaded
                    </span>
                  )}
                </div>

                <div className="flex flex-col gap-2">
                  <label className="w-full cursor-pointer inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-red-700 hover:bg-red-600 text-white text-xs font-semibold transition-colors">
                    <ImagePlus className="w-4 h-4" />
                    {uploadingLogo ? 'Uploading...' : 'Upload College Logo'}
                    <input
                      type="file"
                      accept="image/*"
                      disabled={uploadingLogo}
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) void handleUploadCollegeLogo(file);
                        e.target.value = '';
                      }}
                    />
                  </label>

                  {collegeForm.collegeLogoUrl && (
                    <button
                      type="button"
                      onClick={handleRemoveCollegeLogo}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl border border-white/10 text-xs text-slate-300 hover:text-red-300 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Remove Logo
                    </button>
                  )}
                </div>
              </div>

              <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label htmlFor="adm-cname" className="block text-xs font-medium text-slate-300 mb-1.5">
                    College Name
                  </label>
                  <input
                    id="adm-cname"
                    maxLength={160}
                    value={collegeForm.collegeName}
                    onChange={(e) =>
                      setCollegeForm((p) => ({ ...p, collegeName: e.target.value }))
                    }
                    placeholder="Enter engineering college name"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-red-500"
                  />
                </div>

                <div>
                  <label htmlFor="adm-dept" className="block text-xs font-medium text-slate-300 mb-1.5">
                    Department
                  </label>
                  <input
                    id="adm-dept"
                    maxLength={160}
                    value={collegeForm.department}
                    onChange={(e) =>
                      setCollegeForm((p) => ({ ...p, department: e.target.value }))
                    }
                    placeholder="e.g., Computer Science & Engineering"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-red-500"
                  />
                </div>

                <div>
                  <label htmlFor="adm-year" className="block text-xs font-medium text-slate-300 mb-1.5">
                    Academic Year
                  </label>
                  <input
                    id="adm-year"
                    maxLength={40}
                    value={collegeForm.academicYear}
                    onChange={(e) =>
                      setCollegeForm((p) => ({ ...p, academicYear: e.target.value }))
                    }
                    placeholder="e.g., 2025 - 2026"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-red-500"
                  />
                </div>

                <div>
                  <label htmlFor="adm-guide" className="block text-xs font-medium text-slate-300 mb-1.5">
                    Project Guide Name
                  </label>
                  <input
                    id="adm-guide"
                    maxLength={120}
                    value={collegeForm.projectGuideName}
                    onChange={(e) =>
                      setCollegeForm((p) => ({
                        ...p,
                        projectGuideName: e.target.value,
                      }))
                    }
                    placeholder="Enter faculty project guide name"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-red-500"
                  />
                </div>

                <div>
                  <label htmlFor="adm-logourl" className="block text-xs font-medium text-slate-300 mb-1.5">
                    College Logo URL (Optional Direct URL)
                  </label>
                  <input
                    id="adm-logourl"
                    maxLength={2048}
                    value={collegeForm.collegeLogoUrl}
                    onChange={(e) =>
                      setCollegeForm((p) => ({
                        ...p,
                        collegeLogoUrl: e.target.value,
                      }))
                    }
                    placeholder="https://..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-red-500"
                  />
                </div>

                <div className="sm:col-span-2 pt-2">
                  <button
                    type="submit"
                    disabled={savingCollege}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-red-700 hover:bg-red-600 disabled:opacity-50 text-white text-sm font-semibold border border-red-500/40 transition-colors"
                  >
                    <Save className="w-4 h-4" />
                    {savingCollege ? 'Saving...' : 'Save College Information'}
                  </button>
                </div>
              </div>
            </div>
          </form>

          <section className="glass-panel rounded-3xl p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <Users className="w-5 h-5 text-red-400" />
                <h2 className="font-display text-xl font-bold text-white">
                  Manage Team Member Names &amp; Photographs
                </h2>
              </div>

              <button
                type="button"
                disabled={savingMemberId === 'all'}
                onClick={handleSaveAllTeamMembers}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/10 hover:bg-red-700 disabled:opacity-50 text-xs font-semibold text-white transition-colors self-start sm:self-auto"
              >
                <Save className="w-3.5 h-3.5" />
                {savingMemberId === 'all' ? 'Saving All...' : 'Save All 4 Team Profiles'}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {teamForms.map((member) => {
                const isSaving = savingMemberId === member.id;
                const isUploading = uploadingMemberId === member.id;

                return (
                  <div
                    key={member.id}
                    className="rounded-2xl border border-white/10 bg-black/40 p-5 space-y-4"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-16 h-16 rounded-xl border border-red-500/30 bg-[#0d0f14] overflow-hidden flex items-center justify-center shrink-0">
                        {member.photoUrl ? (
                          <img
                            src={member.photoUrl}
                            alt={member.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="font-mono text-xs text-slate-400">
                            No Photo
                          </span>
                        )}
                      </div>

                      <div className="flex-1 min-w-0 space-y-2">
                        <label className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/10 hover:bg-red-700 text-xs font-medium text-white transition-colors">
                          <ImagePlus className="w-3.5 h-3.5" />
                          {isUploading ? 'Uploading...' : 'Upload Photograph'}
                          <input
                            type="file"
                            accept="image/*"
                            disabled={isUploading}
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) void handleUploadTeamPhoto(member, file);
                              e.target.value = '';
                            }}
                          />
                        </label>
                        {member.photoUrl && (
                          <button
                            type="button"
                            onClick={() => updateLocalMember(member.id, { photoUrl: '' })}
                            className="ml-2 text-xs text-slate-400 hover:text-red-300"
                          >
                            Clear
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-300 mb-1">
                          Team Member Name
                        </label>
                        <input
                          required
                          maxLength={100}
                          value={member.name}
                          onChange={(e) =>
                            updateLocalMember(member.id, { name: e.target.value })
                          }
                          className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-sm text-white focus:outline-none focus:border-red-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-300 mb-1">
                          Short Project Description
                        </label>
                        <textarea
                          rows={2}
                          maxLength={320}
                          value={member.description}
                          onChange={(e) =>
                            updateLocalMember(member.id, {
                              description: e.target.value,
                            })
                          }
                          className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-xs text-white focus:outline-none focus:border-red-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-300 mb-1">
                          Photo URL (Optional Direct URL)
                        </label>
                        <input
                          maxLength={2048}
                          value={member.photoUrl}
                          onChange={(e) =>
                            updateLocalMember(member.id, { photoUrl: e.target.value })
                          }
                          placeholder="https://..."
                          className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-red-500"
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={isSaving || member.name.trim().length < 1}
                      onClick={() => handleSaveTeamMember(member)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-700 hover:bg-red-600 disabled:opacity-50 text-white text-xs font-semibold transition-colors"
                    >
                      <Save className="w-3.5 h-3.5" />
                      {isSaving ? 'Saving...' : 'Save Team Member'}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: DONOR RECORDS */}
      {activeTab === 'donors' && (
        <section className="glass-panel rounded-3xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <Droplets className="w-5 h-5 text-red-400" />
              <h2 className="font-display text-xl font-bold text-white">
                Blood Donor Records
              </h2>
            </div>

            <button
              type="button"
              onClick={() => setShowAddDonor((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-red-700 hover:bg-red-600 text-white text-xs font-semibold transition-colors self-start sm:self-auto"
            >
              <Plus className="w-4 h-4" />
              {showAddDonor ? 'Close Form' : 'Add Donor Record'}
            </button>
          </div>

          {showAddDonor && (
            <form
              onSubmit={handleAddDonor}
              className="rounded-2xl border border-red-500/30 bg-black/45 p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
            >
              <div>
                <label className="block text-xs text-slate-300 mb-1">Full Name</label>
                <input
                  required
                  minLength={2}
                  maxLength={100}
                  value={newDonor.displayName}
                  onChange={(e) =>
                    setNewDonor((p) => ({ ...p, displayName: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-lg bg-black/60 border border-white/15 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Blood Group</label>
                <select
                  value={newDonor.bloodGroup}
                  onChange={(e) =>
                    setNewDonor((p) => ({
                      ...p,
                      bloodGroup: e.target.value as BloodGroup,
                    }))
                  }
                  className="w-full px-3 py-2 rounded-lg bg-black/80 border border-white/15 text-xs text-white"
                >
                  {BLOOD_GROUPS.map((bg) => (
                    <option key={bg} value={bg}>
                      {bg}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">City</label>
                <input
                  required
                  minLength={2}
                  maxLength={100}
                  value={newDonor.city}
                  onChange={(e) => setNewDonor((p) => ({ ...p, city: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg bg-black/60 border border-white/15 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">State</label>
                <input
                  maxLength={100}
                  value={newDonor.state}
                  onChange={(e) => setNewDonor((p) => ({ ...p, state: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg bg-black/60 border border-white/15 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Phone (Private)</label>
                <input
                  maxLength={30}
                  value={newDonor.phone}
                  onChange={(e) => setNewDonor((p) => ({ ...p, phone: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg bg-black/60 border border-white/15 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Email (Private)</label>
                <input
                  type="email"
                  maxLength={200}
                  value={newDonor.email}
                  onChange={(e) => setNewDonor((p) => ({ ...p, email: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg bg-black/60 border border-white/15 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Donations</label>
                <input
                  type="number"
                  min={0}
                  max={200}
                  value={newDonor.donationCount}
                  onChange={(e) =>
                    setNewDonor((p) => ({
                      ...p,
                      donationCount: Number(e.target.value),
                    }))
                  }
                  className="w-full px-3 py-2 rounded-lg bg-black/60 border border-white/15 text-xs text-white font-mono"
                />
              </div>
              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={savingDonor}
                  className="w-full py-2 px-4 rounded-lg bg-red-700 hover:bg-red-600 text-xs font-semibold text-white"
                >
                  {savingDonor ? 'Saving...' : 'Save Donor'}
                </button>
              </div>
            </form>
          )}

          {/* Filter controls */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={donorSearch}
                onChange={(e) => setDonorSearch(e.target.value)}
                placeholder="Search donor name or city..."
                className="w-full pl-10 pr-4 py-2 rounded-xl bg-black/50 border border-white/15 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-red-500"
              />
            </div>
            <select
              value={donorGroupFilter}
              onChange={(e) =>
                setDonorGroupFilter(e.target.value as BloodGroup | 'ALL')
              }
              className="px-3.5 py-2 rounded-xl bg-black/70 border border-white/15 text-xs text-white"
            >
              <option value="ALL">All Blood Groups</option>
              {BLOOD_GROUPS.map((bg) => (
                <option key={bg} value={bg}>
                  {bg}
                </option>
              ))}
            </select>
          </div>

          {filteredDonors.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-black/30 p-8 text-center text-sm text-slate-400">
              No donor records match your filter.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[680px]">
                <thead>
                  <tr className="border-b border-white/10 text-xs font-mono text-slate-400">
                    <th className="py-3 pr-4">Name</th>
                    <th className="py-3 px-3">Group</th>
                    <th className="py-3 px-3">Location</th>
                    <th className="py-3 px-3">Donations</th>
                    <th className="py-3 px-3">Availability</th>
                    <th className="py-3 pl-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-sm">
                  {filteredDonors.map((donor) => (
                    <tr key={donor.id} className="hover:bg-white/[0.02]">
                      <td className="py-3 pr-4 font-medium text-white">
                        {donor.displayName}
                      </td>
                      <td className="py-3 px-3 font-mono font-bold text-red-400">
                        {donor.bloodGroup}
                      </td>
                      <td className="py-3 px-3 text-xs text-slate-300">
                        {donor.city}
                        {donor.state ? `, ${donor.state}` : ''}
                      </td>
                      <td className="py-3 px-3 font-mono tabular-nums text-xs text-slate-300">
                        {donor.donationCount}
                      </td>
                      <td className="py-3 px-3">
                        <button
                          type="button"
                          onClick={() => handleToggleDonorAvailability(donor)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-medium border ${
                            donor.isAvailable
                              ? 'bg-emerald-950/50 border-emerald-500/35 text-emerald-300'
                              : 'bg-white/5 border-white/10 text-slate-400'
                          }`}
                        >
                          {donor.isAvailable ? 'Available' : 'Resting'}
                        </button>
                      </td>
                      <td className="py-3 pl-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingDonor(donor)}
                            aria-label={`Edit ${donor.displayName}`}
                            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          {confirmDeleteDonorId === donor.id ? (
                            <button
                              type="button"
                              onClick={() => handleDeleteDonor(donor.id)}
                              className="px-2.5 py-1 rounded-lg bg-red-700 hover:bg-red-600 text-xs font-semibold text-white"
                            >
                              Confirm Delete
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteDonorId(donor.id)}
                              aria-label={`Delete ${donor.displayName}`}
                              className="p-1.5 rounded-lg bg-white/5 hover:bg-red-950 text-slate-300 hover:text-red-300"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Edit Donor Modal */}
          {editingDonor && (
            <div
              role="dialog"
              aria-modal="true"
              className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
            >
              <form
                onSubmit={handleSaveEditedDonor}
                className="glass-panel-crimson rounded-2xl max-w-md w-full p-6 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-lg font-bold text-white">
                    Edit Donor Record
                  </h3>
                  <button
                    type="button"
                    onClick={() => setEditingDonor(null)}
                    className="p-1 text-slate-400 hover:text-white"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="col-span-2">
                    <label className="block text-xs text-slate-300 mb-1">Full Name</label>
                    <input
                      required
                      minLength={2}
                      maxLength={100}
                      value={editingDonor.displayName}
                      onChange={(e) =>
                        setEditingDonor((p) =>
                          p ? { ...p, displayName: e.target.value } : null,
                        )
                      }
                      className="w-full px-3 py-2 rounded-lg bg-black/60 border border-white/15 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-300 mb-1">Blood Group</label>
                    <select
                      value={editingDonor.bloodGroup}
                      onChange={(e) =>
                        setEditingDonor((p) =>
                          p ? { ...p, bloodGroup: e.target.value as BloodGroup } : null,
                        )
                      }
                      className="w-full px-3 py-2 rounded-lg bg-black/80 border border-white/15 text-sm text-white"
                    >
                      {BLOOD_GROUPS.map((bg) => (
                        <option key={bg} value={bg}>
                          {bg}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-slate-300 mb-1">Donations</label>
                    <input
                      type="number"
                      min={0}
                      max={200}
                      value={editingDonor.donationCount}
                      onChange={(e) =>
                        setEditingDonor((p) =>
                          p ? { ...p, donationCount: Number(e.target.value) } : null,
                        )
                      }
                      className="w-full px-3 py-2 rounded-lg bg-black/60 border border-white/15 text-sm text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-300 mb-1">City</label>
                    <input
                      required
                      minLength={2}
                      maxLength={100}
                      value={editingDonor.city}
                      onChange={(e) =>
                        setEditingDonor((p) =>
                          p ? { ...p, city: e.target.value } : null,
                        )
                      }
                      className="w-full px-3 py-2 rounded-lg bg-black/60 border border-white/15 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-300 mb-1">State</label>
                    <input
                      maxLength={100}
                      value={editingDonor.state}
                      onChange={(e) =>
                        setEditingDonor((p) =>
                          p ? { ...p, state: e.target.value } : null,
                        )
                      }
                      className="w-full px-3 py-2 rounded-lg bg-black/60 border border-white/15 text-sm text-white"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2 text-xs text-slate-300">
                  <input
                    type="checkbox"
                    checked={editingDonor.isAvailable}
                    onChange={(e) =>
                      setEditingDonor((p) =>
                        p ? { ...p, isAvailable: e.target.checked } : null,
                      )
                    }
                    className="accent-red-600"
                  />
                  Available for donation
                </label>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setEditingDonor(null)}
                    className="px-4 py-2 rounded-lg text-xs text-slate-300 hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingDonor}
                    className="px-5 py-2 rounded-xl bg-red-700 hover:bg-red-600 text-xs font-semibold text-white"
                  >
                    {savingDonor ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            </div>
          )}
        </section>
      )}

      {/* TAB 3: EMERGENCY REQUESTS */}
      {activeTab === 'emergencies' && (
        <section className="glass-panel rounded-3xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <AlertTriangle className="w-5 h-5 text-red-400" />
              <h2 className="font-display text-xl font-bold text-white">
                Emergency Blood Request Records
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <select
                value={emStatusFilter}
                onChange={(e) =>
                  setEmStatusFilter(e.target.value as RequestStatus | 'ALL')
                }
                className="px-3.5 py-2 rounded-xl bg-black/70 border border-white/15 text-xs text-white"
              >
                <option value="ALL">All Statuses</option>
                <option value="open">Open</option>
                <option value="matched">Matched</option>
                <option value="fulfilled">Fulfilled</option>
                <option value="cancelled">Cancelled</option>
              </select>

              <button
                type="button"
                onClick={() => setShowAddEmergency((p) => !p)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-red-700 hover:bg-red-600 text-white text-xs font-semibold transition-colors"
              >
                <Plus className="w-4 h-4" />
                {showAddEmergency ? 'Close Form' : 'New Request'}
              </button>
            </div>
          </div>

          {showAddEmergency && (
            <form
              onSubmit={handleAddEmergency}
              className="rounded-2xl border border-red-500/30 bg-black/45 p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
            >
              <div>
                <label className="block text-xs text-slate-300 mb-1">Patient Label</label>
                <input
                  required
                  minLength={2}
                  maxLength={100}
                  value={newEm.patientLabel}
                  onChange={(e) =>
                    setNewEm((p) => ({ ...p, patientLabel: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-lg bg-black/60 border border-white/15 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Blood Group</label>
                <select
                  value={newEm.bloodGroup}
                  onChange={(e) =>
                    setNewEm((p) => ({
                      ...p,
                      bloodGroup: e.target.value as BloodGroup,
                    }))
                  }
                  className="w-full px-3 py-2 rounded-lg bg-black/80 border border-white/15 text-xs text-white"
                >
                  {BLOOD_GROUPS.map((bg) => (
                    <option key={bg} value={bg}>
                      {bg}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Units</label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={newEm.unitsRequired}
                  onChange={(e) =>
                    setNewEm((p) => ({
                      ...p,
                      unitsRequired: Number(e.target.value),
                    }))
                  }
                  className="w-full px-3 py-2 rounded-lg bg-black/60 border border-white/15 text-xs text-white font-mono"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Urgency</label>
                <select
                  value={newEm.urgency}
                  onChange={(e) =>
                    setNewEm((p) => ({
                      ...p,
                      urgency: e.target.value as RequestUrgency,
                    }))
                  }
                  className="w-full px-3 py-2 rounded-lg bg-black/80 border border-white/15 text-xs text-white"
                >
                  <option value="critical">Critical</option>
                  <option value="urgent">Urgent</option>
                  <option value="standard">Standard</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs text-slate-300 mb-1">Hospital Name</label>
                <input
                  required
                  minLength={2}
                  maxLength={160}
                  value={newEm.hospitalName}
                  onChange={(e) =>
                    setNewEm((p) => ({ ...p, hospitalName: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-lg bg-black/60 border border-white/15 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">City</label>
                <input
                  required
                  minLength={2}
                  maxLength={100}
                  value={newEm.city}
                  onChange={(e) => setNewEm((p) => ({ ...p, city: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg bg-black/60 border border-white/15 text-xs text-white"
                />
              </div>
              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={savingEm}
                  className="w-full py-2 px-4 rounded-lg bg-red-700 hover:bg-red-600 text-xs font-semibold text-white"
                >
                  {savingEm ? 'Saving...' : 'Create Request'}
                </button>
              </div>
            </form>
          )}

          {filteredEmergencies.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-black/30 p-8 text-center text-sm text-slate-400">
              No emergency requests found for this status.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredEmergencies.map((req) => (
                <div
                  key={req.id}
                  className="rounded-2xl border border-white/10 bg-black/40 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-base font-bold text-red-400">
                        {req.bloodGroup}
                      </span>
                      <span className="font-semibold text-white">
                        {req.hospitalName}
                      </span>
                      <span className="text-xs text-slate-400">· {req.city}</span>
                    </div>
                    <div className="text-xs text-slate-300">
                      Patient: {req.patientLabel} · {req.unitsRequired}{' '}
                      {req.unitsRequired === 1 ? 'unit' : 'units'}
                      {req.notes ? ` · ${req.notes}` : ''}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      aria-label={`Urgency for ${req.patientLabel}`}
                      value={req.urgency}
                      onChange={(e) =>
                        handleUpdateEmergency(req, {
                          urgency: e.target.value as RequestUrgency,
                        })
                      }
                      className="px-3 py-1.5 rounded-lg bg-black/70 border border-white/15 text-xs text-amber-300"
                    >
                      <option value="critical">Critical</option>
                      <option value="urgent">Urgent</option>
                      <option value="standard">Standard</option>
                    </select>

                    <select
                      aria-label={`Status for ${req.patientLabel}`}
                      value={req.status}
                      onChange={(e) =>
                        handleUpdateEmergency(req, {
                          status: e.target.value as RequestStatus,
                        })
                      }
                      className="px-3 py-1.5 rounded-lg bg-black/70 border border-white/15 text-xs text-white"
                    >
                      <option value="open">Open</option>
                      <option value="matched">Matched</option>
                      <option value="fulfilled">Fulfilled</option>
                      <option value="cancelled">Cancelled</option>
                    </select>

                    {confirmDeleteEmId === req.id ? (
                      <button
                        type="button"
                        onClick={() => handleDeleteEmergency(req.id)}
                        className="px-3 py-1.5 rounded-lg bg-red-700 hover:bg-red-600 text-xs font-semibold text-white"
                      >
                        Confirm Delete
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteEmId(req.id)}
                        aria-label={`Delete request ${req.patientLabel}`}
                        className="p-1.5 rounded-lg bg-white/5 hover:bg-red-950 text-slate-300 hover:text-red-300"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB 4: INQUIRIES & ADMINS */}
      {activeTab === 'inquiries' && (
        <div className="space-y-8">
          <section className="glass-panel rounded-3xl p-6 sm:p-8 space-y-5">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <Mail className="w-5 h-5 text-red-400" />
                <h2 className="font-display text-xl font-bold text-white">
                  Donor Coordination Inquiries
                </h2>
              </div>
              <button
                type="button"
                onClick={() => void loadAdminExtras()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-slate-300"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Refresh
              </button>
            </div>

            {loadingInquiries ? (
              <div className="text-sm text-slate-400">Loading inquiries...</div>
            ) : inquiries.length === 0 ? (
              <div className="rounded-xl border border-white/10 bg-black/30 p-8 text-center text-sm text-slate-400">
                No donor coordination inquiries recorded yet.
              </div>
            ) : (
              <div className="space-y-3">
                {inquiries.map((inq) => (
                  <div
                    key={inq.id}
                    className="rounded-2xl border border-white/10 bg-black/40 p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-sm">
                        <span className="font-semibold text-white">
                          {inq.senderName}
                        </span>
                        <span className="font-mono text-xs text-red-400">
                          {inq.bloodGroup}
                        </span>
                        <span className="text-xs text-slate-400">
                          · {inq.hospitalName}
                        </span>
                      </div>
                      <p className="text-xs text-slate-300">{inq.message}</p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <select
                        value={inq.status}
                        onChange={(e) =>
                          handleUpdateInquiryStatus(
                            inq,
                            e.target.value as 'pending' | 'accepted' | 'declined',
                          )
                        }
                        className="px-3 py-1.5 rounded-lg bg-black/70 border border-white/15 text-xs text-white"
                      >
                        <option value="pending">Pending</option>
                        <option value="accepted">Accepted</option>
                        <option value="declined">Declined</option>
                      </select>

                      {confirmDeleteInqId === inq.id ? (
                        <button
                          type="button"
                          onClick={() => handleDeleteInquiry(inq.id)}
                          className="px-3 py-1.5 rounded-lg bg-red-700 hover:bg-red-600 text-xs font-semibold text-white"
                        >
                          Confirm
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteInqId(inq.id)}
                          aria-label="Delete inquiry"
                          className="p-1.5 rounded-lg bg-white/5 hover:bg-red-950 text-slate-300 hover:text-red-300"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="glass-panel rounded-3xl p-6 sm:p-8 space-y-5">
            <div className="flex items-center gap-2.5">
              <UserPlus className="w-5 h-5 text-red-400" />
              <h2 className="font-display text-xl font-bold text-white">
                Authorized Administrators
              </h2>
            </div>

            <p className="text-xs text-slate-400">
              Primary administrator <span className="font-mono text-slate-200">{BOOTSTRAPPED_ADMIN_EMAIL}</span> always has full verified access. You can grant additional Firebase Auth UIDs below.
            </p>

            <form
              onSubmit={handleAddAdmin}
              className="grid grid-cols-1 sm:grid-cols-4 gap-3"
            >
              <input
                required
                placeholder="Firebase User UID"
                value={newAdminUid}
                onChange={(e) => setNewAdminUid(e.target.value)}
                className="px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-xs text-white"
              />
              <input
                required
                type="email"
                placeholder="Admin Email"
                value={newAdminEmail}
                onChange={(e) => setNewAdminEmail(e.target.value)}
                className="px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-xs text-white"
              />
              <input
                placeholder="Display Name"
                value={newAdminName}
                onChange={(e) => setNewAdminName(e.target.value)}
                className="px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-xs text-white"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-red-700 hover:bg-red-600 text-xs font-semibold text-white"
              >
                Grant Admin Role
              </button>
            </form>

            {adminsList.length > 0 && (
              <div className="space-y-2">
                {adminsList.map((adm) => (
                  <div
                    key={adm.uid}
                    className="flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-black/35 px-4 py-2.5 text-xs"
                  >
                    <div>
                      <span className="font-medium text-white">{adm.displayName}</span>
                      <span className="text-slate-400 ml-2">{adm.email}</span>
                      <span className="font-mono text-slate-500 ml-2">({adm.uid})</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveAdmin(adm.uid)}
                      className="text-slate-400 hover:text-red-300"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
