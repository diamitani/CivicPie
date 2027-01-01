'use client';

import { useEffect, useState } from 'react';

interface Meeting {
  id: number;
  gov_name: string;
  body: string | null;
  title: string;
  starts_at: string;
  location: string | null;
  agenda_url: string | null;
}

const fmt = (s: string) => {
  const d = new Date(s);
  return Number.isNaN(d.getTime())
    ? s
    : d.toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
};

// Upcoming Chicago City Council meetings, loaded from the City Clerk's eLMS calendar.
export default function MeetingsList() {
  const [meetings, setMeetings] = useState<Meeting[] | null>(null);

  useEffect(() => {
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago' }).format(new Date());
    fetch('/api/data?dataset=meetings&state=il&q=chicago%20city')
      .then((r) => r.json())
      .then((j) => setMeetings(((j.rows || []) as Meeting[]).filter((m) => m.gov_name === 'Chicago city' && m.starts_at >= today).slice(0, 10)))
      .catch(() => setMeetings([]));
  }, []);

  if (!meetings) return <p className="font-body text-[14px] text-white/40">Loading meetings…</p>;
  if (meetings.length === 0) {
    return (
      <p className="font-body text-[14px] text-white/55">
        No upcoming Chicago City Council meetings are listed here right now. Check the City Clerk&apos;s calendar.
      </p>
    );
  }

  return (
    <div>
      <p className="font-body text-[13px] text-white/40 mb-4">
        Upcoming Chicago City Council meetings, from the City Clerk&apos;s official calendar. Times are Chicago time.
        Confirm before you go.
      </p>
      <div className="space-y-3">
        {meetings.map((m) => (
          <div key={m.id} className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-5">
            <div className="font-display text-[16px] font-bold text-white">{m.body || m.title}</div>
            <div className="font-body text-[13px] text-white/55 mt-1">{fmt(m.starts_at)}</div>
            {m.location && <div className="font-body text-[13px] text-white/40 mt-0.5">{m.location}</div>}
            {m.agenda_url && (
              <a href={m.agenda_url} target="_blank" rel="noopener noreferrer" className="inline-block mt-2 font-body text-[13px] text-gold">
                Notice or agenda ↗
              </a>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
