import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { CheckCircle2, HeartHandshake, LogIn, Mail } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  BLOOD_GROUPS,
  type BloodGroup,
  type DonorInquiry,
  type DonorProfile,
} from '../types';

interface RegisterDonorPageProps {
  currentUser: User | null;
  donors: DonorProfile[];
  onSignIn: () => Promise<void>;
  onOpenLogin: () => void;
}

export function RegisterDonorPage({
  currentUser,
  donors,
  onSignIn,
  onOpenLogin,
}: RegisterDonorPageProps) {
  const existingProfile = currentUser
    ? donors.find((d) => d.uid === currentUser.uid)
    : undefined;

  const [displayName, setDisplayName] = useState(
    existingProfile?.displayName || currentUser?.displayName || '',
  );
  const [bloodGroup, setBloodGroup] = useState<BloodGroup>(
    existingProfile?.bloodGroup || 'O+',
  );
  const [city, setCity] = useState(existingProfile?.city || '');
  const [stateName, setStateName] = useState(existingProfile?.state || '');
  const [isAvailable, setIsAvailable] = useState(
    existingProfile?.isAvailable ?? true,
  );
  const [lastDonationDate, setLastDonationDate] = useState(
    existingProfile?.lastDonationDate || '',
  );
  const [donationCount, setDonationCount] = useState(
    existingProfile?.donationCount ?? 0,
  );
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [preferredContactMethod, setPreferredContactMethod] = useState<
    'phone' | 'email' | 'both'
  >('both');

  const [inquiries, setInquiries] = useState<DonorInquiry[]>([]);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    if (existingProfile) {
      setDisplayName(existingProfile.displayName);
      setBloodGroup(existingProfile.bloodGroup);
      setCity(existingProfile.city);
      setStateName(existingProfile.state);
      setIsAvailable(existingProfile.isAvailable);
      setLastDonationDate(existingProfile.lastDonationDate);
      setDonationCount(existingProfile.donationCount);
    } else if (currentUser) {
      setDisplayName((prev) => prev || currentUser.displayName || '');
      setEmail((prev) => prev || currentUser.email || '');
    }
  }, [existingProfile, currentUser]);

  useEffect(() => {
    if (!currentUser || !currentUser.emailVerified) {
      setInquiries([]);
      return;
    }

    const loadPrivateAndInquiries = async () => {
      try {
        const privRef = doc(db, 'donors', currentUser.uid, 'private', 'contact');
        const privSnap = await getDoc(privRef);
        if (privSnap.exists()) {
          const data = privSnap.data();
          setPhone(String(data.phone || ''));
          setEmail(String(data.email || currentUser.email || ''));
          if (
            data.preferredContactMethod === 'phone' ||
            data.preferredContactMethod === 'email' ||
            data.preferredContactMethod === 'both'
          ) {
            setPreferredContactMethod(data.preferredContactMethod);
          }
        }
      } catch (error) {
        handleFirestoreError(
          error,
          OperationType.GET,
          `donors/${currentUser.uid}/private/contact`,
        );
      }

      try {
        const q = query(
          collection(db, 'donorInquiries'),
          where('donorUid', '==', currentUser.uid),
          limit(25),
        );
        const snap = await getDocs(q);
        setInquiries(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<DonorInquiry, 'id'>) })),
        );
      } catch (error) {
        handleFirestoreError(error, OperationType.LIST, 'donorInquiries');
      }
    };

    void loadPrivateAndInquiries();
  }, [currentUser]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      onOpenLogin();
      return;
    }
    if (!currentUser.emailVerified) {
      onOpenLogin();
      return;
    }

    setSaving(true);
    setSavedMsg(null);
    const donorDocRef = doc(db, 'donors', currentUser.uid);
    const privDocRef = doc(db, 'donors', currentUser.uid, 'private', 'contact');

    try {
      if (existingProfile) {
        await updateDoc(donorDocRef, {
          displayName: displayName.trim().slice(0, 100),
          bloodGroup,
          city: city.trim().slice(0, 100),
          state: stateName.trim().slice(0, 100),
          isAvailable,
          lastDonationDate: lastDonationDate.trim().slice(0, 30),
          donationCount: Math.max(0, Math.min(200, Number(donationCount) || 0)),
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(donorDocRef, {
          uid: currentUser.uid,
          displayName: displayName.trim().slice(0, 100),
          bloodGroup,
          city: city.trim().slice(0, 100),
          state: stateName.trim().slice(0, 100),
          isAvailable,
          lastDonationDate: lastDonationDate.trim().slice(0, 30),
          donationCount: Math.max(0, Math.min(200, Number(donationCount) || 0)),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      await setDoc(privDocRef, {
        uid: currentUser.uid,
        phone: phone.trim().slice(0, 30),
        email: (email.trim() || currentUser.email || '').slice(0, 200),
        preferredContactMethod,
        updatedAt: serverTimestamp(),
      });

      setSavedMsg('Your donor profile and availability have been saved.');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `donors/${currentUser.uid}`);
    } finally {
      setSaving(false);
    }
  };

  const handleInquiryStatus = async (
    inquiry: DonorInquiry,
    status: 'accepted' | 'declined',
  ) => {
    try {
      await updateDoc(doc(db, 'donorInquiries', inquiry.id), {
        status,
        updatedAt: serverTimestamp(),
      });
      setInquiries((prev) =>
        prev.map((item) => (item.id === inquiry.id ? { ...item, status } : item)),
      );
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.UPDATE,
        `donorInquiries/${inquiry.id}`,
      );
    }
  };

  return (
    <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-12">
      <div className="space-y-3 max-w-2xl">
        <div className="text-xs font-mono uppercase tracking-wider text-red-400">
          Voluntary Donor Network
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight [text-wrap:balance]">
          Register as a Blood Donor
        </h1>
        <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
          Join the voluntary blood donor directory, keep your availability status current, and respond to patient coordination requests.
        </p>
      </div>

      {!currentUser ? (
        <div className="glass-panel-crimson rounded-2xl p-8 sm:p-10 max-w-xl space-y-5">
          <HeartHandshake className="w-8 h-8 text-red-400" />
          <div className="space-y-2">
            <h2 className="font-display text-2xl font-bold text-white">
              Sign In to Register Your Donor Profile
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Sign in with Email/Password or Google so you can manage your donor availability anytime while keeping your personal phone and email privately isolated.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onOpenLogin}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-red-700 hover:bg-red-600 text-white text-sm font-semibold border border-red-500/40 transition-colors"
            >
              <Mail className="w-4 h-4" />
              User Login / Register
            </button>
            <button
              type="button"
              onClick={onSignIn}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white/5 hover:bg-white/10 text-white text-sm font-semibold border border-white/15 transition-colors"
            >
              <LogIn className="w-4 h-4 text-red-400" />
              Continue with Google
            </button>
          </div>
        </div>
      ) : !currentUser.emailVerified ? (
        <div className="glass-panel-crimson rounded-2xl p-8 sm:p-10 max-w-xl space-y-5">
          <Mail className="w-8 h-8 text-amber-400" />
          <div className="space-y-2">
            <h2 className="font-display text-2xl font-bold text-white">
              Verify Your Email to Continue
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Signed in as <span className="text-white font-medium">{currentUser.email}</span>. Please verify your email address in your User Account before creating or updating your donor profile.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenLogin}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-red-700 hover:bg-red-600 text-white text-sm font-semibold border border-red-500/40 transition-colors"
          >
            <Mail className="w-4 h-4" />
            Verify Email in Account
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form
            onSubmit={handleSave}
            className="lg:col-span-7 glass-panel-crimson rounded-2xl p-6 sm:p-8 space-y-5"
          >
            <h2 className="font-display text-xl font-semibold text-white">
              {existingProfile ? 'Update Donor Profile' : 'Create Donor Profile'}
            </h2>

            {savedMsg && (
              <div className="rounded-xl border border-emerald-500/35 bg-emerald-950/40 px-4 py-3 text-xs text-emerald-200 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                {savedMsg}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="dn-name" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Full Name
                </label>
                <input
                  id="dn-name"
                  required
                  minLength={2}
                  maxLength={100}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/15 text-sm text-white focus:outline-none focus:border-red-500"
                />
              </div>

              <div>
                <label htmlFor="dn-bg" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Blood Group
                </label>
                <select
                  id="dn-bg"
                  value={bloodGroup}
                  onChange={(e) => setBloodGroup(e.target.value as BloodGroup)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black/70 border border-white/15 text-sm text-white focus:outline-none focus:border-red-500"
                >
                  {BLOOD_GROUPS.map((bg) => (
                    <option key={bg} value={bg}>
                      {bg}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="dn-city" className="block text-xs font-medium text-slate-300 mb-1.5">
                  City
                </label>
                <input
                  id="dn-city"
                  required
                  minLength={2}
                  maxLength={100}
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Your city"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/15 text-sm text-white focus:outline-none focus:border-red-500"
                />
              </div>

              <div>
                <label htmlFor="dn-state" className="block text-xs font-medium text-slate-300 mb-1.5">
                  State / Region
                </label>
                <input
                  id="dn-state"
                  maxLength={100}
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  placeholder="State or province"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/15 text-sm text-white focus:outline-none focus:border-red-500"
                />
              </div>

              <div>
                <label htmlFor="dn-date" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Last Donation Date (Optional)
                </label>
                <input
                  id="dn-date"
                  type="date"
                  value={lastDonationDate}
                  onChange={(e) => setLastDonationDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/15 text-sm text-white focus:outline-none focus:border-red-500"
                />
              </div>

              <div>
                <label htmlFor="dn-count" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Total Donations Completed
                </label>
                <input
                  id="dn-count"
                  type="number"
                  min={0}
                  max={200}
                  value={donationCount}
                  onChange={(e) => setDonationCount(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/15 text-sm text-white font-mono tabular-nums focus:outline-none focus:border-red-500"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-white/10 space-y-4">
              <div className="text-xs font-mono uppercase tracking-wider text-slate-400">
                Private Contact Information (Not Shown Publicly)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="dn-phone" className="block text-xs font-medium text-slate-300 mb-1.5">
                    Phone
                  </label>
                  <input
                    id="dn-phone"
                    maxLength={30}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 ..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/15 text-sm text-white focus:outline-none focus:border-red-500"
                  />
                </div>
                <div>
                  <label htmlFor="dn-email" className="block text-xs font-medium text-slate-300 mb-1.5">
                    Email
                  </label>
                  <input
                    id="dn-email"
                    type="email"
                    maxLength={200}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/15 text-sm text-white focus:outline-none focus:border-red-500"
                  />
                </div>
                <div>
                  <label htmlFor="dn-pref" className="block text-xs font-medium text-slate-300 mb-1.5">
                    Preferred Channel
                  </label>
                  <select
                    id="dn-pref"
                    value={preferredContactMethod}
                    onChange={(e) =>
                      setPreferredContactMethod(
                        e.target.value as 'phone' | 'email' | 'both',
                      )
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-black/70 border border-white/15 text-sm text-white focus:outline-none focus:border-red-500"
                  >
                    <option value="both">Phone &amp; Email</option>
                    <option value="phone">Phone</option>
                    <option value="email">Email</option>
                  </select>
                </div>
              </div>
            </div>

            <label className="flex items-center gap-3 p-3.5 rounded-xl bg-white/[0.03] border border-white/10 cursor-pointer">
              <input
                type="checkbox"
                checked={isAvailable}
                onChange={(e) => setIsAvailable(e.target.checked)}
                className="accent-red-600 w-4 h-4"
              />
              <span className="text-sm text-slate-200">
                Mark me as currently available for emergency blood donation requests
              </span>
            </label>

            <button
              type="submit"
              disabled={saving}
              className="px-6 py-3 rounded-xl bg-red-700 hover:bg-red-600 disabled:opacity-50 text-white text-sm font-semibold border border-red-500/40 transition-colors"
            >
              {saving ? 'Saving Profile...' : 'Save Donor Profile'}
            </button>
          </form>

          {/* Incoming Donor Inquiries */}
          <div className="lg:col-span-5 glass-panel rounded-2xl p-6 sm:p-7 space-y-5">
            <div className="flex items-center gap-2.5">
              <Mail className="w-5 h-5 text-red-400" />
              <h2 className="font-display text-lg font-semibold text-white">
                Coordination Requests Received
              </h2>
            </div>

            {inquiries.length === 0 ? (
              <p className="text-sm text-slate-400 leading-relaxed">
                When patients or hospitals send a coordination request to your donor profile, it will appear here.
              </p>
            ) : (
              <div className="space-y-3">
                {inquiries.map((inq) => (
                  <div
                    key={inq.id}
                    className="rounded-xl border border-white/10 bg-white/[0.03] p-4 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-white">
                        {inq.senderName}
                      </span>
                      <span className="text-xs font-mono uppercase text-slate-400">
                        {inq.status}
                      </span>
                    </div>
                    <div className="text-xs text-red-300 font-medium">
                      {inq.hospitalName} · Group {inq.bloodGroup}
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {inq.message}
                    </p>
                    {inq.status === 'pending' && (
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => handleInquiryStatus(inq, 'accepted')}
                          className="px-3 py-1.5 rounded-lg bg-emerald-700/80 hover:bg-emerald-600 text-xs font-medium text-white"
                        >
                          Accept
                        </button>
                        <button
                          type="button"
                          onClick={() => handleInquiryStatus(inq, 'declined')}
                          className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-medium text-slate-200"
                        >
                          Decline
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
