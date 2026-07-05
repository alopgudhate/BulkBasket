'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Resident } from '@bulkbasket/shared-types';
import { approveFlatMapping, getToken, listResidents, rejectFlatMapping } from '@/lib/api';

export default function AdminFlatMappingsPage() {
  const router = useRouter();
  const [residents, setResidents] = useState<Resident[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actioningId, setActioningId] = useState<string | null>(null);

  useEffect(() => {
    if (!getToken()) {
      router.push('/admin/login');
      return;
    }
    refresh();
  }, [router]);

  async function refresh() {
    setLoading(true);
    try {
      setResidents(await listResidents('pending_approval'));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load residents');
    } finally {
      setLoading(false);
    }
  }

  async function handleApprove(id: string) {
    setActioningId(id);
    try {
      await approveFlatMapping(id);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to approve');
    } finally {
      setActioningId(null);
    }
  }

  async function handleReject(id: string) {
    setActioningId(id);
    try {
      await rejectFlatMapping(id);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reject');
    } finally {
      setActioningId(null);
    }
  }

  return (
    <main style={{ maxWidth: 800, margin: '2rem auto', fontFamily: 'sans-serif' }}>
      <h1>Flat Mapping Requests</h1>

      {error && <p style={{ color: 'crimson' }}>{error}</p>}
      {loading ? (
        <p>Loading…</p>
      ) : residents.length === 0 ? (
        <p>No pending flat-mapping requests.</p>
      ) : (
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th style={{ textAlign: 'left' }}>Resident</th>
              <th style={{ textAlign: 'left' }}>Mobile</th>
              <th style={{ textAlign: 'left' }}>Society</th>
              <th style={{ textAlign: 'left' }}>Flat</th>
              <th style={{ textAlign: 'left' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {residents.map((resident) => (
              <tr key={resident.id}>
                <td>{resident.name}</td>
                <td>{resident.mobile}</td>
                <td>{resident.flat?.society?.name}</td>
                <td>{resident.flat?.flatNumber}</td>
                <td>
                  <button onClick={() => handleApprove(resident.id)} disabled={actioningId === resident.id}>
                    Approve
                  </button>
                  <button onClick={() => handleReject(resident.id)} disabled={actioningId === resident.id}>
                    Reject
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  );
}
