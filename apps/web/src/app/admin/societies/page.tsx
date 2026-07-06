'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { OrderCycle, Society } from '@bulkbasket/shared-types';
import { createSociety, getToken, listOrderCycles, listSocieties, openOrderCycle, updateSociety } from '@/lib/api';

type EditForm = { name: string; address: string; pincode: string; cutoffDayOfMonth: string; status: string };

function toEditForm(society: Society): EditForm {
  return {
    name: society.name,
    address: society.address,
    pincode: society.pincode,
    cutoffDayOfMonth: String(society.cutoffDayOfMonth),
    status: society.status,
  };
}

export default function AdminSocietiesPage() {
  const router = useRouter();
  const [societies, setSocieties] = useState<Society[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({ name: '', address: '', pincode: '', cutoffDayOfMonth: '' });
  const [submitting, setSubmitting] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<EditForm | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [openCycleBySociety, setOpenCycleBySociety] = useState<Record<string, OrderCycle | undefined>>({});
  const [biddingCycleBySociety, setBiddingCycleBySociety] = useState<Record<string, OrderCycle | undefined>>({});
  const [openingCycleFor, setOpeningCycleFor] = useState<string | null>(null);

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
      const data = await listSocieties();
      setSocieties(data);
      setError(null);

      const cycleEntries = await Promise.all(
        data.map(async (society) => {
          const cycles = await listOrderCycles(society.id);
          return [
            society.id,
            cycles.find((c) => c.status === 'open'),
            cycles.find((c) => c.status === 'bidding'),
          ] as const;
        }),
      );
      setOpenCycleBySociety(
        Object.fromEntries(cycleEntries.map(([id, open]) => [id, open])),
      );
      setBiddingCycleBySociety(
        Object.fromEntries(cycleEntries.map(([id, , bidding]) => [id, bidding])),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load societies');
    } finally {
      setLoading(false);
    }
  }

  async function handleOpenCycle(societyId: string) {
    setOpeningCycleFor(societyId);
    try {
      await openOrderCycle({ societyId });
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to open new cycle');
    } finally {
      setOpeningCycleFor(null);
    }
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    try {
      await createSociety({
        name: form.name,
        address: form.address,
        pincode: form.pincode,
        cutoffDayOfMonth: Number(form.cutoffDayOfMonth),
      });
      setForm({ name: '', address: '', pincode: '', cutoffDayOfMonth: '' });
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create society');
    } finally {
      setSubmitting(false);
    }
  }

  function startEdit(society: Society) {
    setEditingId(society.id);
    setEditForm(toEditForm(society));
  }

  function cancelEdit() {
    setEditingId(null);
    setEditForm(null);
  }

  async function saveEdit(id: string) {
    if (!editForm) return;
    setSavingEdit(true);
    try {
      await updateSociety(id, {
        name: editForm.name,
        address: editForm.address,
        pincode: editForm.pincode,
        cutoffDayOfMonth: Number(editForm.cutoffDayOfMonth),
        status: editForm.status as Society['status'],
      });
      cancelEdit();
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update society');
    } finally {
      setSavingEdit(false);
    }
  }

  return (
    <main style={{ maxWidth: 760, margin: '2rem auto', fontFamily: 'sans-serif' }}>
      <h1>Societies</h1>

      <form onSubmit={handleSubmit} style={{ display: 'flex', gap: 8, marginBottom: 24, flexWrap: 'wrap' }}>
        <input
          placeholder="Name"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          required
        />
        <input
          placeholder="Address"
          value={form.address}
          onChange={(e) => setForm({ ...form, address: e.target.value })}
          required
        />
        <input
          placeholder="Pincode"
          value={form.pincode}
          onChange={(e) => setForm({ ...form, pincode: e.target.value })}
          required
        />
        <input
          placeholder="Cutoff day (1-31)"
          type="number"
          min={1}
          max={31}
          value={form.cutoffDayOfMonth}
          onChange={(e) => setForm({ ...form, cutoffDayOfMonth: e.target.value })}
          required
        />
        <button type="submit" disabled={submitting}>
          {submitting ? 'Adding…' : 'Add society'}
        </button>
      </form>

      {error && <p style={{ color: 'crimson' }}>{error}</p>}
      {loading ? (
        <p>Loading…</p>
      ) : (
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th style={{ textAlign: 'left' }}>Name</th>
              <th style={{ textAlign: 'left' }}>Address</th>
              <th style={{ textAlign: 'left' }}>Pincode</th>
              <th style={{ textAlign: 'left' }}>Cutoff day</th>
              <th style={{ textAlign: 'left' }}>Status</th>
              <th style={{ textAlign: 'left' }}>Cycle</th>
              <th style={{ textAlign: 'left' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {societies.map((society) =>
              editingId === society.id && editForm ? (
                <tr key={society.id}>
                  <td>
                    <input
                      value={editForm.name}
                      onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                    />
                  </td>
                  <td>
                    <input
                      value={editForm.address}
                      onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                    />
                  </td>
                  <td>
                    <input
                      value={editForm.pincode}
                      onChange={(e) => setEditForm({ ...editForm, pincode: e.target.value })}
                    />
                  </td>
                  <td>
                    <input
                      type="number"
                      min={1}
                      max={31}
                      value={editForm.cutoffDayOfMonth}
                      onChange={(e) => setEditForm({ ...editForm, cutoffDayOfMonth: e.target.value })}
                    />
                  </td>
                  <td>
                    <select
                      value={editForm.status}
                      onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                    >
                      <option value="active">active</option>
                      <option value="inactive">inactive</option>
                    </select>
                  </td>
                  <td />
                  <td>
                    <button onClick={() => saveEdit(society.id)} disabled={savingEdit}>
                      {savingEdit ? 'Saving…' : 'Save'}
                    </button>
                    <button onClick={cancelEdit} disabled={savingEdit}>
                      Cancel
                    </button>
                  </td>
                </tr>
              ) : (
                <tr key={society.id}>
                  <td>{society.name}</td>
                  <td>{society.address}</td>
                  <td>{society.pincode}</td>
                  <td>{society.cutoffDayOfMonth}</td>
                  <td>{society.status}</td>
                  <td>
                    {openCycleBySociety[society.id]
                      ? `Open (${openCycleBySociety[society.id]?.cycleMonth})`
                      : biddingCycleBySociety[society.id]
                        ? `Bidding (${biddingCycleBySociety[society.id]?.cycleMonth})`
                        : 'None'}
                  </td>
                  <td>
                    <button onClick={() => startEdit(society)}>Edit</button>
                    {!openCycleBySociety[society.id] && !biddingCycleBySociety[society.id] && (
                      <button
                        onClick={() => handleOpenCycle(society.id)}
                        disabled={openingCycleFor === society.id}
                      >
                        {openingCycleFor === society.id ? 'Opening…' : 'Open new cycle'}
                      </button>
                    )}
                    {biddingCycleBySociety[society.id] && (
                      <button
                        onClick={() =>
                          router.push(
                            `/admin/order-cycles/${biddingCycleBySociety[society.id]?.id}/bids`,
                          )
                        }
                      >
                        View bids
                      </button>
                    )}
                  </td>
                </tr>
              ),
            )}
          </tbody>
        </table>
      )}
    </main>
  );
}
