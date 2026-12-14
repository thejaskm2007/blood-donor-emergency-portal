import { useState } from 'react';
import { ArrowRight, CheckCircle2, XCircle } from 'lucide-react';
import {
  BLOOD_COMPATIBILITY,
  BLOOD_GROUPS,
  type BloodGroup,
  type PortalRoute,
} from '../types';

interface CompatibilityPageProps {
  onNavigate: (route: PortalRoute, preselectedGroup?: BloodGroup) => void;
}

export function CompatibilityPage({ onNavigate }: CompatibilityPageProps) {
  const [selectedGroup, setSelectedGroup] = useState<BloodGroup>('O+');
  const [mode, setMode] = useState<'recipient' | 'donor'>('recipient');

  const info = BLOOD_COMPATIBILITY[selectedGroup];
  const compatibleList =
    mode === 'recipient' ? info.canReceiveFrom : info.canDonateTo;

  return (
    <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-12">
      <div className="space-y-3 max-w-2xl">
        <div className="text-xs font-mono uppercase tracking-wider text-red-400">
          Interactive Compatibility Checker
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight [text-wrap:balance]">
          Blood Group Compatibility Matrix
        </h1>
        <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
          Verify safe red blood cell and plasma compatibility before coordinating a donation. Select a blood group and role below.
        </p>
      </div>

      {/* Interactive Selector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 glass-panel-crimson rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-white/[0.04] border border-white/10">
            <button
              type="button"
              onClick={() => setMode('recipient')}
              className={`flex-1 py-2.5 px-3 rounded-lg text-xs font-semibold transition-colors ${
                mode === 'recipient'
                  ? 'bg-red-700 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Patient Needs Blood
            </button>
            <button
              type="button"
              onClick={() => setMode('donor')}
              className={`flex-1 py-2.5 px-3 rounded-lg text-xs font-semibold transition-colors ${
                mode === 'donor'
                  ? 'bg-red-700 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Donor Wants to Give
            </button>
          </div>

          <div className="space-y-3">
            <div className="text-xs font-mono uppercase tracking-wider text-slate-400">
              Select {mode === 'recipient' ? 'Recipient' : 'Donor'} Blood Group
            </div>
            <div className="grid grid-cols-4 gap-2.5">
              {BLOOD_GROUPS.map((group) => {
                const active = selectedGroup === group;
                return (
                  <button
                    key={group}
                    type="button"
                    onClick={() => setSelectedGroup(group)}
                    className={`py-3 rounded-xl font-mono text-base font-bold border transition-all ${
                      active
                        ? 'bg-red-700 border-red-400 text-white shadow-[0_0_20px_rgba(220,38,38,0.35)]'
                        : 'bg-white/[0.03] border-white/10 text-slate-300 hover:border-red-500/40 hover:text-white'
                    }`}
                  >
                    {group}
                  </button>
                );
              })}
            </div>
          </div>

          <p className="text-xs text-slate-300 leading-relaxed pt-2 border-t border-white/10">
            {info.clinicalNote}
          </p>
        </div>

        {/* Result Breakdown */}
        <div className="lg:col-span-7 glass-panel rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-xs font-mono uppercase tracking-wider text-slate-400">
                {mode === 'recipient'
                  ? `Compatible Donors for ${selectedGroup}`
                  : `Compatible Recipients for ${selectedGroup}`}
              </div>
              <h2 className="font-display text-2xl font-bold text-white mt-1">
                {compatibleList.length} Compatible {compatibleList.length === 1 ? 'Group' : 'Groups'}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('find-blood', selectedGroup)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-red-700 hover:bg-red-600 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              Find Compatible Donors
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {BLOOD_GROUPS.map((group) => {
              const ok = compatibleList.includes(group);
              return (
                <div
                  key={group}
                  className={`rounded-xl p-4 border flex items-center justify-between ${
                    ok
                      ? 'bg-emerald-950/35 border-emerald-500/35 text-emerald-200'
                      : 'bg-white/[0.02] border-white/10 text-slate-500'
                  }`}
                >
                  <span className="font-mono text-lg font-bold">{group}</span>
                  <span className="inline-flex items-center gap-1 text-xs font-medium">
                    {ok ? (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                        Match
                      </>
                    ) : (
                      <>
                        <XCircle className="w-4 h-4 text-slate-600" />
                        No
                      </>
                    )}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="rounded-xl bg-white/[0.03] border border-white/10 p-4 space-y-1.5">
            <div className="text-xs font-mono uppercase tracking-wider text-slate-400">
              Plasma Compatibility (Receives Plasma From)
            </div>
            <div className="text-sm font-mono text-slate-200">
              {info.plasmaCompatibleFrom.join(' · ')}
            </div>
          </div>
        </div>
      </div>

      {/* Full 8x8 Reference Table */}
      <div className="glass-panel rounded-2xl p-6 sm:p-8 space-y-4 overflow-x-auto">
        <h2 className="font-display text-lg font-semibold text-white">
          Full Red Blood Cell Compatibility Reference
        </h2>
        <table className="w-full text-left border-collapse min-w-[640px]">
          <thead>
            <tr className="border-b border-white/10 text-xs font-mono text-slate-400">
              <th className="py-3 pr-4">Recipient</th>
              {BLOOD_GROUPS.map((donor) => (
                <th key={donor} className="py-3 px-2 text-center">
                  {donor}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5 text-sm">
            {BLOOD_GROUPS.map((recipient) => (
              <tr key={recipient} className="hover:bg-white/[0.02]">
                <td className="py-3 pr-4 font-mono font-bold text-white">
                  {recipient}
                </td>
                {BLOOD_GROUPS.map((donor) => {
                  const match =
                    BLOOD_COMPATIBILITY[recipient].canReceiveFrom.includes(donor);
                  return (
                    <td key={donor} className="py-3 px-2 text-center">
                      {match ? (
                        <span className="inline-flex items-center justify-center text-emerald-400 font-mono text-xs">
                          ✓
                        </span>
                      ) : (
                        <span className="text-slate-700 font-mono text-xs">·</span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
