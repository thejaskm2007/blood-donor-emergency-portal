import { motion } from 'motion/react';
import {
  Activity,
  ArrowRight,
  Droplets,
  HeartPulse,
  Search,
  ShieldAlert,
  UserPlus,
} from 'lucide-react';
import {
  BLOOD_GROUPS,
  type BloodGroup,
  type DonorProfile,
  type EmergencyRequest,
  type PortalRoute,
} from '../types';

interface HomePageProps {
  donors: DonorProfile[];
  emergencies: EmergencyRequest[];
  onNavigate: (route: PortalRoute, preselectedGroup?: BloodGroup) => void;
}

export function HomePage({ donors, emergencies, onNavigate }: HomePageProps) {
  const availableDonors = donors.filter((d) => d.isAvailable);
  const openEmergencies = emergencies.filter((e) => e.status === 'open');

  const countByGroup = BLOOD_GROUPS.reduce<Record<BloodGroup, number>>(
    (acc, group) => {
      acc[group] = availableDonors.filter((d) => d.bloodGroup === group).length;
      return acc;
    },
    {
      'A+': 0,
      'A-': 0,
      'B+': 0,
      'B-': 0,
      'AB+': 0,
      'AB-': 0,
      'O+': 0,
      'O-': 0,
    },
  );

  return (
    <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-16">
      {/* Hero Section */}
      <motion.section
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch"
      >
        <div className="lg:col-span-7 glass-panel-crimson rounded-2xl p-7 sm:p-10 flex flex-col justify-between space-y-8">
          <div className="space-y-5">
            <div className="text-xs font-mono tracking-wider uppercase text-red-400">
              Emergency Coordination Network
            </div>
            <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-white leading-[1.1] [text-wrap:balance]">
              Connect Blood Donors with Patients in Critical Need
            </h1>
            <p className="text-base text-slate-300 leading-relaxed max-w-2xl">
              Search verified available blood donors by group and location, verify red cell compatibility in seconds, and coordinate emergency blood requests without delay.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => onNavigate('find-blood')}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-red-700 hover:bg-red-600 text-white text-sm font-semibold border border-red-500/40 transition-colors"
            >
              <Search className="w-4 h-4" />
              Find Blood Donors
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('register-donor')}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white/5 hover:bg-white/10 text-white text-sm font-semibold border border-white/15 transition-colors"
            >
              <UserPlus className="w-4 h-4 text-red-400" />
              Register as Donor
            </button>
            <button
              type="button"
              onClick={() => onNavigate('about')}
              className="inline-flex items-center gap-1.5 px-4 py-3 text-sm font-medium text-slate-300 hover:text-white transition-colors"
            >
              About Portal
            </button>
          </div>
        </div>

        {/* Live Blood Availability Matrix */}
        <div className="lg:col-span-5 glass-panel rounded-2xl p-7 sm:p-8 flex flex-col justify-between space-y-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-white">
                Registered Availability
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Select a blood group to search matching donors
              </p>
            </div>
            <Droplets className="w-5 h-5 text-red-400 shrink-0" />
          </div>

          <div className="grid grid-cols-4 gap-3">
            {BLOOD_GROUPS.map((group) => (
              <button
                key={group}
                type="button"
                onClick={() => onNavigate('find-blood', group)}
                className="group rounded-xl p-3 bg-white/[0.03] hover:bg-red-950/40 border border-white/10 hover:border-red-500/40 transition-all text-center"
              >
                <div className="font-mono text-lg font-bold text-white group-hover:text-red-300">
                  {group}
                </div>
                <div className="font-mono text-xs tabular-nums text-slate-400 mt-1">
                  {countByGroup[group]} ready
                </div>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-4 pt-2 border-t border-white/10">
            <div>
              <div className="text-xs text-slate-400">Available Donors</div>
              <div className="font-mono text-2xl font-bold tabular-nums text-white mt-0.5">
                {availableDonors.length}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Open Emergencies</div>
              <div className="font-mono text-2xl font-bold tabular-nums text-red-400 mt-0.5">
                {openEmergencies.length}
              </div>
            </div>
          </div>
        </div>
      </motion.section>

      {/* Core Capabilities */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <button
          type="button"
          onClick={() => onNavigate('compatibility')}
          className="glass-panel rounded-2xl p-7 text-left hover:border-red-500/35 transition-colors space-y-4 group"
        >
          <div className="w-11 h-11 rounded-xl bg-red-950/60 border border-red-500/25 flex items-center justify-center text-red-400">
            <Activity className="w-5 h-5" />
          </div>
          <div className="space-y-2">
            <h3 className="font-display text-lg font-semibold text-white group-hover:text-red-300 transition-colors">
              Compatibility Checker
            </h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Instantly verify compatible red blood cell and plasma groups before reaching out to donors.
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('emergency')}
          className="glass-panel rounded-2xl p-7 text-left hover:border-red-500/35 transition-colors space-y-4 group"
        >
          <div className="w-11 h-11 rounded-xl bg-red-950/60 border border-red-500/25 flex items-center justify-center text-red-400">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div className="space-y-2">
            <h3 className="font-display text-lg font-semibold text-white group-hover:text-red-300 transition-colors">
              Emergency Blood Requests
            </h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Post urgent hospital blood requirements with blood group, units needed, and urgency level.
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('about')}
          className="glass-panel rounded-2xl p-7 text-left hover:border-red-500/35 transition-colors space-y-4 group"
        >
          <div className="w-11 h-11 rounded-xl bg-red-950/60 border border-red-500/25 flex items-center justify-center text-red-400">
            <HeartPulse className="w-5 h-5" />
          </div>
          <div className="space-y-2">
            <h3 className="font-display text-lg font-semibold text-white group-hover:text-red-300 transition-colors">
              Mission, Team &amp; Project
            </h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Explore our objectives, project team, technical stack, and engineering college details.
            </p>
          </div>
        </button>
      </section>

      {/* Active Emergency Feed Preview */}
      <section className="glass-panel rounded-2xl p-7 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-white">
              Active Emergency Requests
            </h2>
            <p className="text-sm text-slate-400 mt-1">
              Recent hospital requests awaiting compatible donors
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('emergency')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-red-400 hover:text-red-300 transition-colors whitespace-nowrap shrink-0"
          >
            View All &amp; Submit Request
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {openEmergencies.length === 0 ? (
          <div className="rounded-xl border border-white/10 bg-white/[0.02] p-8 text-center text-sm text-slate-400">
            No open emergency requests at the moment. You can submit an emergency blood request anytime on the Emergency page.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {openEmergencies.slice(0, 3).map((req) => (
              <div
                key={req.id}
                className="rounded-xl border border-red-500/25 bg-[#0e1016]/90 p-5 space-y-3"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="font-mono text-lg font-bold text-red-400">
                    {req.bloodGroup}
                  </span>
                  <span className="text-xs font-mono uppercase text-amber-300">
                    {req.urgency} · {req.unitsRequired} {req.unitsRequired === 1 ? 'unit' : 'units'}
                  </span>
                </div>
                <div className="text-sm font-semibold text-white truncate">
                  {req.hospitalName}
                </div>
                <div className="text-xs text-slate-400">
                  {req.city} · Patient: {req.patientLabel}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
