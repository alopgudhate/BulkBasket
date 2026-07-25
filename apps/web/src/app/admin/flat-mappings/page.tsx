'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Resident } from '@bulkbasket/shared-types';
import {
  approveFlatMapping,
  getToken,
  listResidents,
  rejectFlatMapping,
  unmapFlatMapping,
} from '@/lib/api';

function DuplicateWarning({ resident }: { resident: Resident }) {
  if (!resident.duplicateFlatWarning || resident.duplicateFlatWarning.length === 0) {
    return null;
  }
  return (
    <div style={{ color: '#b45309', fontSize: 12 }}>
      ⚠ Possible duplicate of{' '}
      {resident.duplicateFlatWarning
        .map((w) => `"${w.flatNumber}" (${w.residentName}, ${w.status})`)
        .join(', ')}
    </div>
  );
}

export default function AdminFlatMappingsPage() {
  const router = useRouter();
  const [pending, setPending] = useState<Resident[]>([]);
  const [approved, setApproved] = useState<Resident[]>([]);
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
      const [pendingData, approvedData] = await Promise.all([
        listResidents('pending_approval'),
        listResidents('approved'),
      ]);
      setPending(pendingData);
      setApproved(approvedData);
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

  async function handleUnmap(id: string) {
    setActioningId(id);
    try {
      await unmapFlatMapping(id);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to unmap');
    } finally {
      setActioningId(null);
    }
  }

  return (
    <main style={{ maxWidth: 800, margin: '2rem auto', fontFamily: 'sans-serif' }}>
      <h1>Flat Mapping Requests</h1>
      {error && <p style={{ color: 'crimson' }}>{error}</p>}

      <h2>Pending requests</h2>
      {loading ? (
        <p>Loading…</p>
      ) : pending.length === 0 ? (
        <p>No pending flat-mapping requests.</p>
      ) : (
        <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 32 }}>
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
            {pending.map((resident) => (
              <tr key={resident.id}>
                <td>{resident.name}</td>
                <td>{resident.mobile}</td>
                <td>{resident.flat?.society?.name}</td>
                <td>
                  {resident.flat?.flatNumber}
                  <DuplicateWarning resident={resident} />
                </td>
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

      <h2>Approved residents</h2>
      {loading ? (
        <p>Loading…</p>
      ) : approved.length === 0 ? (
        <p>No approved residents yet.</p>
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
            {approved.map((resident) => (
              <tr key={resident.id}>
                <td>{resident.name}</td>
                <td>{resident.mobile}</td>
                <td>{resident.flat?.society?.name}</td>
                <td>
                  {resident.flat?.flatNumber}
                  <DuplicateWarning resident={resident} />
                </td>
                <td>
                  <button onClick={() => handleUnmap(resident.id)} disabled={actioningId === resident.id}>
                    {actioningId === resident.id ? 'Unmapping…' : 'Unmap'}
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
