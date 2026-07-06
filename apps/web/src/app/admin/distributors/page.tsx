'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Distributor, DistributorSocietyAssignment, Society } from '@bulkbasket/shared-types';
import {
  createAssignment,
  createDistributor,
  deleteAssignment,
  getToken,
  listAssignments,
  listDistributors,
  listSocieties,
} from '@/lib/api';

export default function AdminDistributorsPage() {
  const router = useRouter();
  const [distributors, setDistributors] = useState<Distributor[]>([]);
  const [societies, setSocieties] = useState<Society[]>([]);
  const [assignments, setAssignments] = useState<DistributorSocietyAssignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [distributorForm, setDistributorForm] = useState({ name: '', mobile: '', password: '' });
  const [submittingDistributor, setSubmittingDistributor] = useState(false);

  const [assignmentForm, setAssignmentForm] = useState({ distributorId: '', societyId: '' });
  const [submittingAssignment, setSubmittingAssignment] = useState(false);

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
      const [d, s, a] = await Promise.all([listDistributors(), listSocieties(), listAssignments()]);
      setDistributors(d);
      setSocieties(s);
      setAssignments(a);
      setError(null);
      setAssignmentForm((prev) => ({
        distributorId: prev.distributorId || d[0]?.id || '',
        societyId: prev.societyId || s[0]?.id || '',
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load distributors');
    } finally {
      setLoading(false);
    }
  }

  async function handleAddDistributor(event: React.FormEvent) {
    event.preventDefault();
    setSubmittingDistributor(true);
    try {
      await createDistributor(distributorForm);
      setDistributorForm({ name: '', mobile: '', password: '' });
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create distributor');
    } finally {
      setSubmittingDistributor(false);
    }
  }

  async function handleAssign(event: React.FormEvent) {
    event.preventDefault();
    setSubmittingAssignment(true);
    try {
      await createAssignment(assignmentForm);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to assign distributor');
    } finally {
      setSubmittingAssignment(false);
    }
  }

  async function handleUnassign(id: string) {
    try {
      await deleteAssignment(id);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to unassign');
    }
  }

  return (
    <main style={{ maxWidth: 800, margin: '2rem auto', fontFamily: 'sans-serif' }}>
      <h1>Distributors</h1>

      <h2>Add distributor</h2>
      <form onSubmit={handleAddDistributor} style={{ display: 'flex', gap: 8, marginBottom: 24, flexWrap: 'wrap' }}>
        <input
          placeholder="Name"
          value={distributorForm.name}
          onChange={(e) => setDistributorForm({ ...distributorForm, name: e.target.value })}
          required
        />
        <input
          placeholder="Mobile"
          value={distributorForm.mobile}
          onChange={(e) => setDistributorForm({ ...distributorForm, mobile: e.target.value })}
          required
        />
        <input
          placeholder="Password"
          type="password"
          value={distributorForm.password}
          onChange={(e) => setDistributorForm({ ...distributorForm, password: e.target.value })}
          required
        />
        <button type="submit" disabled={submittingDistributor}>
          {submittingDistributor ? 'Adding…' : 'Add distributor'}
        </button>
      </form>

      <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 24 }}>
        <thead>
          <tr>
            <th style={{ textAlign: 'left' }}>Name</th>
            <th style={{ textAlign: 'left' }}>Mobile</th>
          </tr>
        </thead>
        <tbody>
          {distributors.map((distributor) => (
            <tr key={distributor.id}>
              <td>{distributor.name}</td>
              <td>{distributor.mobile}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2>Assign to society</h2>
      <form onSubmit={handleAssign} style={{ display: 'flex', gap: 8, marginBottom: 24, flexWrap: 'wrap' }}>
        <select
          value={assignmentForm.distributorId}
          onChange={(e) => setAssignmentForm({ ...assignmentForm, distributorId: e.target.value })}
          required
        >
          <option value="" disabled>
            Select distributor
          </option>
          {distributors.map((distributor) => (
            <option key={distributor.id} value={distributor.id}>
              {distributor.name}
            </option>
          ))}
        </select>
        <select
          value={assignmentForm.societyId}
          onChange={(e) => setAssignmentForm({ ...assignmentForm, societyId: e.target.value })}
          required
        >
          <option value="" disabled>
            Select society
          </option>
          {societies.map((society) => (
            <option key={society.id} value={society.id}>
              {society.name}
            </option>
          ))}
        </select>
        <button
          type="submit"
          disabled={submittingAssignment || !assignmentForm.distributorId || !assignmentForm.societyId}
        >
          {submittingAssignment ? 'Assigning…' : 'Assign'}
        </button>
      </form>

      {error && <p style={{ color: 'crimson' }}>{error}</p>}
      {loading ? (
        <p>Loading…</p>
      ) : (
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th style={{ textAlign: 'left' }}>Distributor</th>
              <th style={{ textAlign: 'left' }}>Society</th>
              <th style={{ textAlign: 'left' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {assignments.map((assignment) => (
              <tr key={assignment.id}>
                <td>{assignment.distributor?.name}</td>
                <td>{assignment.society?.name}</td>
                <td>
                  <button onClick={() => handleUnassign(assignment.id)}>Unassign</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  );
}
