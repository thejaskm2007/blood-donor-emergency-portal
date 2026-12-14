import { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Building2,
  Calendar,
  Check,
  Compass,
  Eye,
  GraduationCap,
  HeartPulse,
  Search,
  Settings,
  Target,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { PROJECT_TECHNOLOGIES } from '../components/TechIcons';
import type { CollegeInfo, PortalRoute, TeamMember } from '../types';

interface AboutUsPageProps {
  teamMembers: TeamMember[];
  collegeInfo: CollegeInfo;
  isAdmin: boolean;
  onNavigate: (route: PortalRoute) => void;
}

const OBJECTIVES = [
  'Connect blood donors and recipients through a common platform.',
  'Make blood donor searching easier.',
  'Provide an interactive blood compatibility checker.',
  'Support emergency blood requests.',
  'Maintain organized donor information.',
  'Encourage voluntary blood donation.',
  'Improve communication between donors and recipients.',
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'TM';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function TeamAvatar({ member }: { member: TeamMember }) {
  const [imgError, setImgError] = useState(false);
  const showImage = Boolean(member.photoUrl) && !imgError;

  if (showImage) {
    return (
      <div className="relative w-24 h-24 mx-auto rounded-2xl overflow-hidden border border-red-500/35 bg-[#0c0e14] shadow-[0_0_24px_rgba(185,28,28,0.28)]">
        <img
          src={member.photoUrl}
          alt={member.name}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      aria-label={`${member.name} profile placeholder`}
      className="relative w-24 h-24 mx-auto rounded-2xl border border-red-500/35 bg-gradient-to-b from-[#1a0d12] to-[#0a0b10] flex flex-col items-center justify-center shadow-[0_0_24px_rgba(185,28,28,0.24)] overflow-hidden"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 64 64"
        className="w-16 h-16 text-red-400/75"
        fill="none"
      >
        <circle
          cx="32"
          cy="24"
          r="10"
          stroke="currentColor"
          strokeWidth="1.75"
          fill="rgba(185,28,28,0.14)"
        />
        <path
          d="M14 54C15.5 43.5 22.8 38 32 38C41.2 38 48.5 43.5 50 54"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          fill="rgba(185,28,28,0.1)"
        />
      </svg>
      <span className="absolute bottom-1.5 right-2 font-mono text-[10px] font-semibold text-red-300/80">
        {getInitials(member.name)}
      </span>
    </div>
  );
}

function CollegeLogoSlot({ logoUrl, collegeName }: { logoUrl: string; collegeName: string }) {
  const [imgError, setImgError] = useState(false);
  const showImage = Boolean(logoUrl) && !imgError;

  if (showImage) {
    return (
      <div className="w-28 h-28 rounded-2xl border border-red-500/30 bg-white/95 p-2.5 flex items-center justify-center shrink-0 overflow-hidden shadow-[0_0_25px_rgba(185,28,28,0.25)]">
        <img
          src={logoUrl}
          alt={collegeName ? `${collegeName} logo` : 'College logo'}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-contain"
        />
      </div>
    );
  }

  return (
    <div className="w-28 h-28 rounded-2xl border border-dashed border-red-500/35 bg-[#0e1016]/90 p-3 flex flex-col items-center justify-center text-center gap-1.5 shrink-0">
      <GraduationCap className="w-7 h-7 text-red-400/80" />
      <span className="text-[11px] font-medium text-slate-400 leading-tight">
        College Logo Placeholder
      </span>
    </div>
  );
}

export function AboutUsPage({
  teamMembers,
  collegeInfo,
  isAdmin,
  onNavigate,
}: AboutUsPageProps) {
  const sortedTeam = [...teamMembers].sort((a, b) => a.order - b.order);

  return (
    <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-20">
      {/* 1. ABOUT OUR WEBSITE */}
      <motion.section
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="glass-panel-crimson rounded-3xl p-7 sm:p-12 space-y-8"
      >
        <div className="space-y-4 max-w-4xl">
          <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-red-400">
            <HeartPulse className="w-4 h-4" />
            About Our Website
          </div>
          <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-white leading-[1.1] [text-wrap:balance]">
            BLOOD DONOR &amp; EMERGENCY BLOOD AVAILABILITY PORTAL
          </h1>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start pt-2 border-t border-white/10">
          <div className="lg:col-span-8 space-y-4 text-base text-slate-200 leading-relaxed">
            <p>
              The Blood Donor &amp; Emergency Blood Availability Portal is a web-based application developed to connect blood donors with patients who require blood during medical emergencies.
            </p>
            <p>
              The platform provides an efficient way to register as a blood donor, search for available donors, check blood group compatibility, submit emergency blood requests, and manage donation information.
            </p>
            <p className="text-slate-300">
              Our main aim is to simplify the process of finding compatible blood donors and improve communication between donors and people in need.
            </p>
          </div>

          <div className="lg:col-span-4 rounded-2xl border border-white/10 bg-black/40 p-6 space-y-4">
            <div className="text-xs font-mono uppercase tracking-wider text-red-400">
              Core Platform Capabilities
            </div>
            <ul className="space-y-2.5 text-sm text-slate-300">
              <li className="flex items-center gap-2.5">
                <Check className="w-4 h-4 text-red-400 shrink-0" />
                <span>Blood Donor Registration</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Check className="w-4 h-4 text-red-400 shrink-0" />
                <span>Available Donor Discovery</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Check className="w-4 h-4 text-red-400 shrink-0" />
                <span>Blood Group Compatibility Checker</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Check className="w-4 h-4 text-red-400 shrink-0" />
                <span>Emergency Blood Request Board</span>
              </li>
            </ul>
          </div>
        </div>
      </motion.section>

      {/* 2. OUR MISSION & 3. OUR VISION */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
        <motion.article
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-40px' }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="glass-panel-crimson rounded-2xl p-7 sm:p-9 space-y-5 flex flex-col justify-between"
        >
          <div className="space-y-4">
            <div className="w-11 h-11 rounded-xl bg-red-950/70 border border-red-500/30 flex items-center justify-center text-red-400">
              <Compass className="w-5 h-5" />
            </div>
            <h2 className="font-display text-2xl font-bold text-white tracking-tight">
              OUR MISSION
            </h2>
            <p className="text-base text-slate-200 leading-relaxed">
              Our mission is to create a digital platform that makes blood donor discovery easier, faster, and more accessible.
            </p>
            <p className="text-base text-slate-300 leading-relaxed">
              We aim to encourage voluntary blood donation, improve emergency coordination, and contribute to saving lives through technology.
            </p>
          </div>
        </motion.article>

        <motion.article
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-40px' }}
          transition={{ duration: 0.4, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
          className="glass-panel rounded-2xl p-7 sm:p-9 space-y-5 flex flex-col justify-between"
        >
          <div className="space-y-4">
            <div className="w-11 h-11 rounded-xl bg-red-950/70 border border-red-500/30 flex items-center justify-center text-red-400">
              <Eye className="w-5 h-5" />
            </div>
            <h2 className="font-display text-2xl font-bold text-white tracking-tight">
              OUR VISION
            </h2>
            <p className="text-base text-slate-200 leading-relaxed">
              Our vision is to build a reliable and user-friendly blood donation network where people can connect with potential donors and access blood availability information when needed.
            </p>
          </div>
        </motion.article>
      </section>

      {/* 4. OUR OBJECTIVES */}
      <motion.section
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-40px' }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="glass-panel rounded-3xl p-7 sm:p-10 space-y-8"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-red-400">
              <Target className="w-4 h-4" />
              Portal Goals
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
              OUR OBJECTIVES
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {OBJECTIVES.map((objective, idx) => (
            <div
              key={objective}
              className="rounded-xl border border-white/10 bg-white/[0.025] p-5 flex items-start gap-4 hover:border-red-500/35 transition-colors"
            >
              <span className="font-mono text-sm font-bold text-red-400 tabular-nums shrink-0 mt-0.5">
                {String(idx + 1).padStart(2, '0')}.
              </span>
              <p className="text-sm text-slate-200 leading-relaxed">{objective}</p>
            </div>
          ))}
        </div>
      </motion.section>

      {/* 5. MEET OUR TEAM */}
      <section className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="text-xs font-mono uppercase tracking-wider text-red-400">
              Our Project Team
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight">
              MEET OUR TEAM
            </h2>
            <p className="text-base text-slate-300">
              Four minds. One mission. A commitment to saving lives through technology.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('admin')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 hover:border-red-500/40 text-xs font-medium text-slate-200 transition-colors self-start md:self-auto whitespace-nowrap shrink-0"
          >
            <Settings className="w-3.5 h-3.5 text-red-400" />
            {isAdmin ? 'Edit Team & Photos' : 'Admin: Manage Team'}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {sortedTeam.map((member, index) => (
            <motion.article
              key={member.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-30px' }}
              transition={{
                duration: 0.4,
                delay: index * 0.08,
                ease: [0.16, 1, 0.3, 1],
              }}
              whileHover={{ y: -5 }}
              className="glass-panel-crimson rounded-2xl p-6 text-center flex flex-col justify-between space-y-5 transition-colors duration-200"
            >
              <div className="space-y-4">
                <TeamAvatar member={member} />

                <div className="space-y-1.5">
                  <div className="text-xs font-mono uppercase tracking-wider text-red-400">
                    {member.roleLabel || 'Team Member'}
                  </div>
                  <h3 className="font-display text-xl font-bold text-white tracking-tight">
                    {member.name}
                  </h3>
                </div>

                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  {member.description}
                </p>
              </div>
            </motion.article>
          ))}
        </div>
      </section>

      {/* 6. PROJECT TECHNOLOGIES */}
      <section className="space-y-8">
        <div className="space-y-2 max-w-2xl">
          <div className="text-xs font-mono uppercase tracking-wider text-red-400">
            Technical Stack
          </div>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight">
            PROJECT TECHNOLOGIES
          </h2>
          <p className="text-sm sm:text-base text-slate-300">
            Built on modern web, 3D graphics, and cloud infrastructure tools.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {PROJECT_TECHNOLOGIES.map((tech, idx) => (
            <motion.div
              key={tech.name}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-20px' }}
              transition={{ duration: 0.35, delay: idx * 0.04, ease: [0.16, 1, 0.3, 1] }}
              className="glass-panel rounded-2xl p-5 flex items-center gap-4 hover:border-red-500/35 transition-colors"
            >
              <div className="w-12 h-12 rounded-xl bg-black/50 border border-white/10 flex items-center justify-center shrink-0">
                {tech.icon}
              </div>
              <div className="min-w-0">
                <h3 className="font-display text-base font-semibold text-white truncate">
                  {tech.name}
                </h3>
                <div className="text-xs text-slate-400 mt-0.5 truncate">
                  {tech.category}
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* 7. OUR COLLEGE INFORMATION */}
      <motion.section
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-40px' }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="glass-panel-crimson rounded-3xl p-7 sm:p-10 space-y-8"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="text-xs font-mono uppercase tracking-wider text-red-400">
              Academic Context
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
              DEVELOPED AS AN ENGINEERING COLLEGE PROJECT
            </h2>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('admin')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/5 hover:bg-red-700/80 border border-white/15 hover:border-red-500/50 text-xs font-semibold text-white transition-colors self-start md:self-auto whitespace-nowrap shrink-0"
          >
            <Settings className="w-3.5 h-3.5" />
            {isAdmin ? 'Update College Info & Logo' : 'Admin: Update College Info'}
          </button>
        </div>

        <div className="flex flex-col md:flex-row items-start md:items-center gap-8 pt-2 border-t border-white/10">
          <CollegeLogoSlot
            logoUrl={collegeInfo.collegeLogoUrl}
            collegeName={collegeInfo.collegeName}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 flex-1 w-full">
            <div className="rounded-xl border border-white/10 bg-black/35 p-4 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-slate-400">
                <Building2 className="w-3.5 h-3.5 text-red-400" />
                College Name
              </div>
              <div className="text-sm sm:text-base font-medium text-white">
                {collegeInfo.collegeName || (
                  <span className="text-slate-500 italic">
                    Editable placeholder — Set in Admin Dashboard
                  </span>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-black/35 p-4 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-slate-400">
                <GraduationCap className="w-3.5 h-3.5 text-red-400" />
                Department
              </div>
              <div className="text-sm sm:text-base font-medium text-white">
                {collegeInfo.department || (
                  <span className="text-slate-500 italic">
                    Editable placeholder — Set in Admin Dashboard
                  </span>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-black/35 p-4 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-slate-400">
                <Calendar className="w-3.5 h-3.5 text-red-400" />
                Academic Year
              </div>
              <div className="text-sm sm:text-base font-medium text-white font-mono tabular-nums">
                {collegeInfo.academicYear || (
                  <span className="font-sans text-slate-500 italic">
                    Editable placeholder — Set in Admin Dashboard
                  </span>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-black/35 p-4 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-slate-400">
                <UserCheck className="w-3.5 h-3.5 text-red-400" />
                Project Guide Name
              </div>
              <div className="text-sm sm:text-base font-medium text-white">
                {collegeInfo.projectGuideName || (
                  <span className="text-slate-500 italic">
                    Editable placeholder — Set in Admin Dashboard
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </motion.section>

      {/* 8. CALL TO ACTION */}
      <motion.section
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-40px' }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="glass-panel-crimson rounded-3xl p-8 sm:p-14 text-center space-y-6"
      >
        <div className="space-y-3 max-w-3xl mx-auto">
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight [text-wrap:balance]">
            BE THE REASON SOMEONE GETS A SECOND CHANCE.
          </h2>
          <p className="text-base text-slate-300 leading-relaxed">
            Join our platform, become a donor, and help connect people with the gift of life.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
          <button
            type="button"
            onClick={() => onNavigate('register-donor')}
            className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-red-700 hover:bg-red-600 text-white text-sm font-semibold tracking-wide uppercase border border-red-500/40 transition-colors"
          >
            <UserPlus className="w-4 h-4" />
            REGISTER AS DONOR
            <ArrowRight className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('find-blood')}
            className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-white/5 hover:bg-white/10 text-white text-sm font-semibold tracking-wide uppercase border border-white/15 hover:border-red-500/40 transition-colors"
          >
            <Search className="w-4 h-4 text-red-400" />
            FIND BLOOD
          </button>
        </div>
      </motion.section>
    </div>
  );
}
