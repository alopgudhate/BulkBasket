'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { io } from 'socket.io-client';
import type { ActivityEvent, BidAward } from '@bulkbasket/shared-types';
import { getToken, listActivity } from '@/lib/api';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000/api/v1';
const SOCKET_URL = API_BASE_URL.replace(/\/api\/v1\/?$/, '');

export default function AdminActivityPage() {
  const router = useRouter();
  const [awards, setAwards] = useState<BidAward[]>([]);
  const [liveEvents, setLiveEvents] = useState<ActivityEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      router.push('/admin/login');
      return;
    }

    listActivity()
      .then(setAwards)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load activity'))
      .finally(() => setLoading(false));

    const socket = io(SOCKET_URL, { auth: { token } });
    socket.on('activity', (event: ActivityEvent) => {
      setLiveEvents((prev) => [event, ...prev]);
    });

    return () => {
      socket.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

  return (
    <main style={{ maxWidth: 800, margin: '2rem auto', fontFamily: 'sans-serif' }}>
      <h1>Activity</h1>
      {error && <p style={{ color: 'crimson' }}>{error}</p>}

      {liveEvents.length > 0 && (
        <>
          <h2>Live</h2>
          <ul>
            {liveEvents.map((event, i) => (
              <li key={`${event.orderCycleId}-${event.at}-${i}`}>
                {event.type === 'bid_submitted' ? (
                  <>
                    Bid submitted — {event.vendorName ?? 'A vendor'} for {event.societyName} (
                    {event.cycleMonth}), total {event.totalAmount}
                  </>
                ) : (
                  <>
                    Bid awarded — {event.societyName} ({event.cycleMonth}), total {event.totalAmount}
                    {event.isLowestBid ? '' : ' (override)'}
                  </>
                )}
                {' — '}
                {new Date(event.at).toLocaleTimeString()}
              </li>
            ))}
          </ul>
        </>
      )}

      <h2>Recent awards</h2>
      {loading ? (
        <p>Loading…</p>
      ) : awards.length === 0 ? (
        <p>No awards yet.</p>
      ) : (
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th style={{ textAlign: 'left' }}>Society</th>
              <th style={{ textAlign: 'left' }}>Cycle</th>
              <th style={{ textAlign: 'left' }}>Vendor</th>
              <th style={{ textAlign: 'left' }}>Lowest?</th>
              <th style={{ textAlign: 'left' }}>Override reason</th>
              <th style={{ textAlign: 'left' }}>Awarded at</th>
            </tr>
          </thead>
          <tbody>
            {awards.map((award) => (
              <tr key={award.id}>
                <td>{award.orderCycle.society.name}</td>
                <td>{award.orderCycle.cycleMonth}</td>
                <td>{award.vendor.name}</td>
                <td>{award.isLowestBid ? 'Yes' : 'No'}</td>
                <td>{award.overrideReason ?? '—'}</td>
                <td>{new Date(award.awardedAt).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  );
}
