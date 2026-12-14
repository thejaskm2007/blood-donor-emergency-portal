import { useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { CheckCircle2, MapPin, Search, Send, UserCheck, X } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  BLOOD_COMPATIBILITY,
  BLOOD_GROUPS,
  type BloodGroup,
  type DonorProfile,
} from '../types';

interface FindBloodPageProps {
  donors: DonorProfile[];
  initialBloodGroup?: BloodGroup | 'ALL';
  currentUser: User | null;
  onOpenLogin: () => void;
}

export function FindBloodPage({
  donors,
  initialBloodGroup = 'ALL',
  currentUser,
  onOpenLogin,
}: FindBloodPageProps) {
  const [selectedGroup, setSelectedGroup] = useState<BloodGroup | 'ALL'>(
    initialBloodGroup,
  );
  const [includeCompatible, setIncludeCompatible] = useState(true);
  const [cityQuery, setCityQuery] = useState('');
  const [onlyAvailable, setOnlyAvailable] = useState(true);

  const [contactTarget, setContactTarget] = useState<DonorProfile | null>(null);
  const [hospitalName, setHospitalName] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const filteredDonors = useMemo(() => {
    const q = cityQuery.trim().toLowerCase();
    return donors.filter((d) => {
      if (onlyAvailable && !d.isAvailable) return false;
      if (selectedGroup !== 'ALL') {
        if (includeCompatible) {
          const allowed = BLOOD_COMPATIBILITY[selectedGroup].canReceiveFrom;
          if (!allowed.includes(d.bloodGroup)) return false;
        } else if (d.bloodGroup !== selectedGroup) {
          return false;
        }
      }
      if (q) {
        const hay = `${d.city} ${d.state} ${d.displayName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [donors, selectedGroup, includeCompatible, cityQuery, onlyAvailable]);

  const handleSendInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactTarget || !currentUser) return;
    if (hospitalName.trim().length < 2 || message.trim().length < 4) return;

    setSubmitting(true);
    setFeedback(null);
    try {
      await addDoc(collection(db, 'donorInquiries'), {
        donorId: contactTarget.id,
        donorUid: contactTarget.uid,
        senderUid: currentUser.uid,
        senderName: (currentUser.displayName || currentUser.email || 'Patient').slice(0, 100),
        bloodGroup: contactTarget.bloodGroup,
        hospitalName: hospitalName.trim().slice(0, 160),
        message: message.trim().slice(0, 500),
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setFeedback(`Coordination message sent to ${contactTarget.displayName}.`);
      setHospitalName('');
      setMessage('');
      setContactTarget(null);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'donorInquiries');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-10">
      <div className="space-y-3 max-w-2xl">
        <div className="text-xs font-mono uppercase tracking-wider text-red-400">
          Donor Discovery Directory
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight [text-wrap:balance]">
          Find Compatible Blood Donors
        </h1>
        <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
          Filter registered voluntary donors by blood group, compatibility match, and city location.
        </p>
      </div>

      {/* Filter Bar */}
      <div className="glass-panel rounded-2xl p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-5 space-y-2">
            <label
              htmlFor="city-search"
              className="block text-xs font-mono uppercase tracking-wider text-slate-400"
            >
              City, State, or Donor Name
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="city-search"
                type="text"
                value={cityQuery}
                onChange={(e) => setCityQuery(e.target.value)}
                placeholder="Search by city or region..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-black/50 border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-red-500"
              />
            </div>
          </div>

          <div className="md:col-span-7 flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none px-3 py-2.5 rounded-xl bg-white/[0.03] border border-white/10">
              <input
                type="checkbox"
                checked={includeCompatible}
                onChange={(e) => setIncludeCompatible(e.target.checked)}
                className="accent-red-600 rounded"
              />
              Include all medically compatible groups
            </label>
            <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none px-3 py-2.5 rounded-xl bg-white/[0.03] border border-white/10">
              <input
                type="checkbox"
                checked={onlyAvailable}
                onChange={(e) => setOnlyAvailable(e.target.checked)}
                className="accent-red-600 rounded"
              />
              Available donors only
            </label>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelectedGroup('ALL')}
            className={`px-3.5 py-2 rounded-lg text-xs font-mono font-semibold transition-colors border ${
              selectedGroup === 'ALL'
                ? 'bg-red-700 border-red-400 text-white'
                : 'bg-white/[0.03] border-white/10 text-slate-300 hover:text-white'
            }`}
          >
            All Groups
          </button>
          {BLOOD_GROUPS.map((group) => (
            <button
              key={group}
              type="button"
              onClick={() => setSelectedGroup(group)}
              className={`px-3.5 py-2 rounded-lg text-xs font-mono font-semibold transition-colors border ${
                selectedGroup === group
                  ? 'bg-red-700 border-red-400 text-white'
                  : 'bg-white/[0.03] border-white/10 text-slate-300 hover:text-white'
              }`}
            >
              {group}
            </button>
          ))}
        </div>
      </div>

      {feedback && (
        <div className="rounded-xl border border-emerald-500/35 bg-emerald-950/40 px-5 py-3.5 text-sm text-emerald-200 flex items-center justify-between gap-4">
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            {feedback}
          </span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-emerald-300 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Donor Grid */}
      {filteredDonors.length === 0 ? (
        <div className="glass-panel rounded-2xl p-12 text-center space-y-3">
          <div className="font-display text-lg font-semibold text-white">
            No Matching Donors Found
          </div>
          <p className="text-sm text-slate-400 max-w-md mx-auto">
            Try clearing the city filter, toggling off &ldquo;Available donors only&rdquo;, or enabling compatible blood group matching.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredDonors.map((donor) => (
            <div
              key={donor.id}
              className="glass-panel-crimson rounded-2xl p-6 flex flex-col justify-between space-y-5 transition-transform duration-200 hover:-translate-y-0.5"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-lg font-semibold text-white">
                      {donor.displayName}
                    </h3>
                    <div className="flex items-center gap-1.5 text-xs text-slate-400 mt-1">
                      <MapPin className="w-3.5 h-3.5 text-red-400 shrink-0" />
                      <span>
                        {donor.city}
                        {donor.state ? `, ${donor.state}` : ''}
                      </span>
                    </div>
                  </div>
                  <div className="px-3 py-1.5 rounded-lg bg-red-950/70 border border-red-500/35 font-mono text-base font-bold text-red-300">
                    {donor.bloodGroup}
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-400 pt-3 border-t border-white/10">
                  <span className="inline-flex items-center gap-1.5">
                    <UserCheck className="w-3.5 h-3.5 text-slate-400" />
                    {donor.isAvailable ? (
                      <span className="text-emerald-400 font-medium">Available</span>
                    ) : (
                      <span className="text-slate-400">Currently Resting</span>
                    )}
                  </span>
                  <span className="font-mono tabular-nums">
                    {donor.donationCount} {donor.donationCount === 1 ? 'donation' : 'donations'}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (!currentUser || !currentUser.emailVerified) {
                    onOpenLogin();
                  } else {
                    setContactTarget(donor);
                  }
                }}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-white/5 hover:bg-red-700 border border-white/15 hover:border-red-500 text-xs font-semibold text-white transition-colors"
              >
                <Send className="w-3.5 h-3.5" />
                {!currentUser
                  ? 'Sign In to Contact Donor'
                  : !currentUser.emailVerified
                    ? 'Verify Email to Contact Donor'
                    : 'Send Coordination Request'}
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Donor Coordination Modal */}
      {contactTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleSendInquiry}
            className="glass-panel-crimson rounded-2xl max-w-md w-full p-6 sm:p-7 space-y-5"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-xs font-mono uppercase text-red-400">
                  Donor Request · {contactTarget.bloodGroup}
                </div>
                <h2 className="font-display text-xl font-bold text-white mt-1">
                  Contact {contactTarget.displayName}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setContactTarget(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label
                  htmlFor="inq-hospital"
                  className="block text-xs font-medium text-slate-300 mb-1.5"
                >
                  Hospital / Medical Center
                </label>
                <input
                  id="inq-hospital"
                  required
                  minLength={2}
                  maxLength={160}
                  value={hospitalName}
                  onChange={(e) => setHospitalName(e.target.value)}
                  placeholder="Enter hospital name and ward"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-red-500"
                />
              </div>
              <div>
                <label
                  htmlFor="inq-msg"
                  className="block text-xs font-medium text-slate-300 mb-1.5"
                >
                  Urgency &amp; Coordination Note
                </label>
                <textarea
                  id="inq-msg"
                  required
                  minLength={4}
                  maxLength={500}
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share units required, timeframe, and how to reach the hospital coordinator."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-red-500"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setContactTarget(null)}
                className="px-4 py-2 rounded-lg text-xs font-medium text-slate-300 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2.5 rounded-xl bg-red-700 hover:bg-red-600 disabled:opacity-50 text-white text-xs font-semibold transition-colors"
              >
                {submitting ? 'Sending...' : 'Send Request'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
