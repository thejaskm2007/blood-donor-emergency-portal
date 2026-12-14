import { useState } from 'react';
import type { User } from 'firebase/auth';
import {
  collection,
  doc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { AlertTriangle, CheckCircle2, MapPin, PlusCircle } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  BLOOD_GROUPS,
  type BloodGroup,
  type EmergencyRequest,
  type RequestStatus,
  type RequestUrgency,
} from '../types';

interface EmergencyPageProps {
  emergencies: EmergencyRequest[];
  currentUser: User | null;
  isAdmin: boolean;
  onSignIn: () => Promise<void>;
  onOpenLogin: () => void;
}

export function EmergencyPage({
  emergencies,
  currentUser,
  isAdmin,
  onSignIn,
  onOpenLogin,
}: EmergencyPageProps) {
  const [patientLabel, setPatientLabel] = useState('');
  const [bloodGroup, setBloodGroup] = useState<BloodGroup>('O+');
  const [unitsRequired, setUnitsRequired] = useState(1);
  const [hospitalName, setHospitalName] = useState('');
  const [city, setCity] = useState('');
  const [urgency, setUrgency] = useState<RequestUrgency>('critical');
  const [notes, setNotes] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !currentUser.emailVerified) {
      onOpenLogin();
      return;
    }

    setSubmitting(true);
    setSuccessMsg(null);
    const newRef = doc(collection(db, 'emergencyRequests'));
    const path = `emergencyRequests/${newRef.id}`;
    try {
      await setDoc(newRef, {
        requesterUid: currentUser.uid,
        patientLabel: patientLabel.trim().slice(0, 100),
        bloodGroup,
        unitsRequired: Math.max(1, Math.min(20, Number(unitsRequired) || 1)),
        hospitalName: hospitalName.trim().slice(0, 160),
        city: city.trim().slice(0, 100),
        urgency,
        status: 'open',
        notes: notes.trim().slice(0, 500),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await setDoc(doc(db, 'emergencyRequests', newRef.id, 'private', 'contact'), {
        requesterUid: currentUser.uid,
        contactPhone: contactPhone.trim().slice(0, 30),
        contactEmail: (contactEmail.trim() || currentUser.email || '').slice(0, 200),
        updatedAt: serverTimestamp(),
      });

      setSuccessMsg('Emergency blood request published.');
      setPatientLabel('');
      setHospitalName('');
      setCity('');
      setNotes('');
      setContactPhone('');
      setContactEmail('');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (req: EmergencyRequest, nextStatus: RequestStatus) => {
    const path = `emergencyRequests/${req.id}`;
    try {
      await updateDoc(doc(db, 'emergencyRequests', req.id), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  return (
    <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-12">
      <div className="space-y-3 max-w-2xl">
        <div className="text-xs font-mono uppercase tracking-wider text-red-400">
          Emergency Response Board
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight [text-wrap:balance]">
          Emergency Blood Requests
        </h1>
        <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
          Submit urgent blood requirements for hospitalized patients or review active requests that need immediate donor coordination.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Submit Emergency Request Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 glass-panel-crimson rounded-2xl p-6 sm:p-7 space-y-5"
        >
          <div className="flex items-center gap-2.5">
            <PlusCircle className="w-5 h-5 text-red-400" />
            <h2 className="font-display text-xl font-semibold text-white">
              Submit Emergency Request
            </h2>
          </div>

          {successMsg && (
            <div className="rounded-xl border border-emerald-500/35 bg-emerald-950/40 px-4 py-3 text-xs text-emerald-200 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              {successMsg}
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label htmlFor="em-patient" className="block text-xs font-medium text-slate-300 mb-1.5">
                Patient Reference Label
              </label>
              <input
                id="em-patient"
                required
                minLength={2}
                maxLength={100}
                value={patientLabel}
                onChange={(e) => setPatientLabel(e.target.value)}
                placeholder="e.g., ICU Case #42 or First Name"
                className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-red-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="em-bg" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Blood Group
                </label>
                <select
                  id="em-bg"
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
                <label htmlFor="em-units" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Units Required
                </label>
                <input
                  id="em-units"
                  type="number"
                  min={1}
                  max={20}
                  required
                  value={unitsRequired}
                  onChange={(e) => setUnitsRequired(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/15 text-sm text-white font-mono tabular-nums focus:outline-none focus:border-red-500"
                />
              </div>
            </div>

            <div>
              <label htmlFor="em-hosp" className="block text-xs font-medium text-slate-300 mb-1.5">
                Hospital Name
              </label>
              <input
                id="em-hosp"
                required
                minLength={2}
                maxLength={160}
                value={hospitalName}
                onChange={(e) => setHospitalName(e.target.value)}
                placeholder="Hospital & Blood Bank Center"
                className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-red-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="em-city" className="block text-xs font-medium text-slate-300 mb-1.5">
                  City
                </label>
                <input
                  id="em-city"
                  required
                  minLength={2}
                  maxLength={100}
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="City"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-red-500"
                />
              </div>
              <div>
                <label htmlFor="em-urg" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Urgency Level
                </label>
                <select
                  id="em-urg"
                  value={urgency}
                  onChange={(e) => setUrgency(e.target.value as RequestUrgency)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black/70 border border-white/15 text-sm text-white focus:outline-none focus:border-red-500"
                >
                  <option value="critical">Critical</option>
                  <option value="urgent">Urgent</option>
                  <option value="standard">Standard</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="em-phone" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Private Contact Phone
                </label>
                <input
                  id="em-phone"
                  maxLength={30}
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="Stored privately"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-red-500"
                />
              </div>
              <div>
                <label htmlFor="em-email" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Private Contact Email
                </label>
                <input
                  id="em-email"
                  type="email"
                  maxLength={200}
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  placeholder={currentUser?.email || 'Stored privately'}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-red-500"
                />
              </div>
            </div>

            <div>
              <label htmlFor="em-notes" className="block text-xs font-medium text-slate-300 mb-1.5">
                Additional Clinical Notes
              </label>
              <textarea
                id="em-notes"
                rows={2}
                maxLength={500}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ward details, blood component needed (whole blood, platelets, plasma)..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-red-500"
              />
            </div>
          </div>

          {!currentUser ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onOpenLogin}
                className="w-full py-3 px-4 rounded-xl bg-red-700 hover:bg-red-600 text-white text-xs font-semibold border border-red-500/40 transition-colors"
              >
                User Login / Register
              </button>
              <button
                type="button"
                onClick={onSignIn}
                className="w-full py-3 px-4 rounded-xl bg-white/5 hover:bg-white/10 text-white text-xs font-semibold border border-white/15 transition-colors"
              >
                Continue with Google
              </button>
            </div>
          ) : !currentUser.emailVerified ? (
            <button
              type="button"
              onClick={onOpenLogin}
              className="w-full py-3 px-5 rounded-xl bg-amber-700 hover:bg-amber-600 text-white text-sm font-semibold border border-amber-500/40 transition-colors"
            >
              Verify Email in Account to Publish
            </button>
          ) : (
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 px-5 rounded-xl bg-red-700 hover:bg-red-600 disabled:opacity-50 text-white text-sm font-semibold border border-red-500/40 transition-colors"
            >
              {submitting ? 'Publishing...' : 'Publish Emergency Request'}
            </button>
          )}
        </form>

        {/* Active Requests List */}
        <div className="lg:col-span-7 space-y-4">
          {emergencies.length === 0 ? (
            <div className="glass-panel rounded-2xl p-10 text-center space-y-2">
              <AlertTriangle className="w-7 h-7 text-red-400 mx-auto" />
              <div className="font-display text-lg font-semibold text-white">
                No Emergency Requests Posted
              </div>
              <p className="text-sm text-slate-400">
                Active hospital requests submitted through the portal appear here in real time.
              </p>
            </div>
          ) : (
            emergencies.map((req) => {
              const canEdit =
                isAdmin ||
                (currentUser?.uid === req.requesterUid &&
                  req.status !== 'fulfilled' &&
                  req.status !== 'cancelled');
              return (
                <div
                  key={req.id}
                  className="glass-panel rounded-2xl p-6 space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-red-950/70 border border-red-500/35 flex items-center justify-center font-mono text-lg font-bold text-red-300">
                        {req.bloodGroup}
                      </div>
                      <div>
                        <h3 className="font-display text-lg font-semibold text-white">
                          {req.hospitalName}
                        </h3>
                        <div className="flex items-center gap-2 text-xs text-slate-400 mt-0.5">
                          <MapPin className="w-3.5 h-3.5 text-red-400" />
                          <span>{req.city}</span>
                          <span aria-hidden="true">·</span>
                          <span>Patient: {req.patientLabel}</span>
                        </div>
                      </div>
                    </div>

                    <div className="text-right space-y-1">
                      <div className="text-xs font-mono uppercase text-amber-300">
                        {req.urgency} · {req.unitsRequired} {req.unitsRequired === 1 ? 'unit' : 'units'}
                      </div>
                      <div className="text-xs font-mono uppercase text-slate-300">
                        Status: {req.status}
                      </div>
                    </div>
                  </div>

                  {req.notes && (
                    <p className="text-sm text-slate-300 leading-relaxed">
                      {req.notes}
                    </p>
                  )}

                  {canEdit && (
                    <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-white/10">
                      <span className="text-xs text-slate-400 mr-2">Update status:</span>
                      {(['matched', 'fulfilled', 'cancelled'] as RequestStatus[]).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => handleStatusChange(req, st)}
                          className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-slate-200 capitalize transition-colors"
                        >
                          Mark {st}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
