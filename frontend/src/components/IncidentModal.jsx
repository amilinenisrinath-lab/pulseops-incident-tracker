import { useState } from 'react';
import { extractErrorMessage, incidentApi } from '../api/client';

export default function IncidentModal({ services, onClose, onCreated }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [serviceId, setServiceId] = useState(services[0]?._id || '');
  const [severity, setSeverity] = useState('SEV-2');
  const [assignee, setAssignee] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    if (title.trim().length < 3) {
      setError('Incident title must be at least 3 characters.');
      return;
    }
    if (!serviceId) {
      setError('Please select a service (create one under Services first if none exist).');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const created = await incidentApi.create({
        title: title.trim(),
        description: description.trim(),
        serviceId,
        severity,
        assignee: assignee.trim(),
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
          <h3 style={{ margin: 0 }}>Declare New Incident</h3>
          <button type="button" className="btn" onClick={onClose}>Close</button>
        </div>

        {error && <div className="alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Incident Title *</label>
            <input
              className="input"
              placeholder="e.g., Auth API 502 spike on login endpoint"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="form-group">
              <label className="form-label">Affected Service *</label>
              <select className="select" value={serviceId} onChange={(e) => setServiceId(e.target.value)}>
                {services.length === 0 && <option value="">No services found</option>}
                {services.map((s) => (
                  <option key={s._id} value={s._id}>{s.name} ({s.tier})</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Severity *</label>
              <select className="select" value={severity} onChange={(e) => setSeverity(e.target.value)}>
                <option value="SEV-1">SEV-1 (Critical Outage)</option>
                <option value="SEV-2">SEV-2 (Major Degradation)</option>
                <option value="SEV-3">SEV-3 (Minor Impact)</option>
                <option value="SEV-4">SEV-4 (Low)</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Assignee</label>
            <input
              className="input"
              placeholder="e.g., Srinath A."
              value={assignee}
              onChange={(e) => setAssignee(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Description & Symptoms</label>
            <textarea
              className="textarea"
              rows={3}
              placeholder="What alerts fired? Which regions or customers are affected?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Creating...' : 'Create Incident'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}