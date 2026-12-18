import { useState } from 'react';
import { extractErrorMessage, serviceApi } from '../api/client';

export default function ServiceModal({ onClose, onCreated }) {
  const [name, setName] = useState('');
  const [tier, setTier] = useState('Tier-1');
  const [ownerTeam, setOwnerTeam] = useState('');
  const [runbookUrl, setRunbookUrl] = useState('');
  const [stepsText, setStepsText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    if (name.trim().length < 2 || !ownerTeam.trim()) {
      setError('Service name and owner team are required.');
      return;
    }

    const runbookSteps = stepsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    setSubmitting(true);
    setError('');
    try {
      const created = await serviceApi.create({
        name: name.trim(),
        tier,
        ownerTeam: ownerTeam.trim(),
        runbookUrl: runbookUrl.trim(),
        runbookSteps,
      });
      onCreated(created);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <h3 style={{ margin: 0 }}>Register New Service</h3>
          <button type="button" className="btn" onClick={onClose}>Close</button>
        </div>

        {error && <div className="alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Service Name *</label>
            <input
              className="input"
              placeholder="e.g., Search Indexer"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="form-group">
              <label className="form-label">Criticality Tier *</label>
              <select className="select" value={tier} onChange={(e) => setTier(e.target.value)}>
                <option value="Tier-1">Tier-1 (Critical)</option>
                <option value="Tier-2">Tier-2 (Important)</option>
                <option value="Tier-3">Tier-3 (Standard)</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Owner Team *</label>
              <input
                className="input"
                placeholder="e.g., Core Infra"
                value={ownerTeam}
                onChange={(e) => setOwnerTeam(e.target.value)}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Runbook URL (optional)</label>
            <input
              className="input"
              placeholder="https://runbooks.example.com/search"
              value={runbookUrl}
              onChange={(e) => setRunbookUrl(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Runbook Steps (one per line)</label>
            <textarea
              className="textarea"
              rows={3}
              placeholder={"Check pod CPU/memory saturation\nInspect error logs in CloudWatch"}
              value={stepsText}
              onChange={(e) => setStepsText(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Saving...' : 'Add Service'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}