'use client';

import { useEffect, useState } from 'react';
import { fmtDate, STATES, type Election } from '@/lib/civic/open';

export default function UpcomingElections() {
  const [state, setState] = useState('');
  const [rows, setRows] = useState<Election[] | null>(null);
  useEffect(() => {
    setRows(null);
    fetch(`/api/elections${state ? `?state=${state}` : ''}`)
      .then((r) => r.json())
      .then((b) => setRows(b.data || []))
      .catch(() => setRows([]));
  }, [state]);
  const list = (rows || []).filter((r) => state || r.scope === 'statewide').slice(0, 25);
  return (
    <div className="space-y-3">
      <label className="flex items-center gap-3 font-body text-[13px] text-white/50">
        State
        <select value={state} onChange={(e) => setState(e.target.value)} className="rounded-lg border border-white/[0.12] bg-[#001B3D] px-3 py-2 font-body text-[14px] text-white">
          <option value="">All states (statewide only)</option>
          {Object.entries(STATES).map(([k, v]) => (<option key={k} value={k}>{v}</option>))}
        </select>
      </label>
      {rows === null && <p className="font-body text-[14px] text-white/50">Loading dates…</p>}
      {rows !== null && list.length === 0 && (
        <p className="font-body text-[14px] text-white/50">No dates on file for this state yet. Check your state election office.</p>
      )}
      {list.map((e) => (
        <div key={`${e.state}-${e.election_date}-${e.scope}`} className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-4">
          <div className="font-display text-[16px] font-bold text-white">{fmtDate(e.election_date)} · {STATES[e.state] || e.state}</div>
          <div className="font-body text-[13px] text-white/60 mt-1">
            {e.name} · <a href={e.source_url} target="_blank" rel="noopener noreferrer" className="text-gold">official source ↗</a>
          </div>
        </div>
      ))}
    </div>
  );
}
