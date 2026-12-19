import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { extractErrorMessage, incidentApi } from '../api/client';
import { SeverityBadge, StatusBadge } from '../components/Badges';

const ALLOWED_TRANSITIONS = {
  Open: ['Investigating', 'Mitigated'],
  Investigating: ['Mitigated', 'Resolved'],
  Mitigated: ['Investigating', 'Resolved'],
  Resolved: [],
};

export default function IncidentDetailPage() {
  const { id } = useParams();
  const [incident, setIncident] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [rootCause, setRootCause] = useState('');
  const [comment, setComment] = useState('');
  const [actor, setActor] = useState('Srinath A.');
  const [transitionBusy, setTransitionBusy] = useState(false);
  const [commentBusy, setCommentBusy] = useState(false);

  async function fetchIncident() {
    setLoading(true);
    setError('');
    try {
      const data = await incidentApi.getById(id);
      setIncident(data);
      if (data.rootCause) setRootCause(data.rootCause);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchIncident();
  }, [id]);

  async function handleTransition(nextStatus) {
    setActionError('');
    if (nextStatus === 'Resolved' && !rootCause.trim()) {
      setActionError('Please enter a Root Cause summary before resolving this incident.');
      return;
    }

    setTransitionBusy(true);
    try {
      const updated = await incidentApi.updateStatus(id, {
        status: nextStatus,
        rootCause: nextStatus === 'Resolved' ? rootCause.trim() : undefined,
        actor: actor.trim() || 'On-Call Engineer',
      });
      setIncident(updated);
    } catch (err) {
      setActionError(extractErrorMessage(err));
    } finally {
      setTransitionBusy(false);
    }
  }

  async function handleAddComment(e) {
    e.preventDefault();
    if (!comment.trim()) {
      setActionError('Please write a timeline update message.');
      return;
    }

    setCommentBusy(true);
    setActionError('');
    try {
      const updated = await incidentApi.addTimeline(id, {
        message: comment.trim(),
        actor: actor.trim() || 'On-Call Engineer',
      });
      setIncident(updated);
      setComment('');
    } catch (err) {
      setActionError(extractErrorMessage(err));
    } finally {
      setCommentBusy(false);
    }
  }

  if (loading) return <p style={{ color: 'var(--muted)' }}>Loading incident details...</p>;
  if (error) return <div className="alert-error">{error}</div>;
  if (!incident) return <div className="alert-error">Incident not found.</div>;

  const nextStatuses = ALLOWED_TRANSITIONS[incident.status] || [];
  const service = incident.serviceId;
  const rootCauseInvalid = Boolean(actionError && nextStatuses.includes('Resolved') && !rootCause.trim());
  const commentInvalid = Boolean(actionError && !comment.trim() && actionError.includes('timeline'));

  return (
    <div>
      <div style={{ marginBottom: 14 }}>
        <Link to="/" style={{ color: '#93c5fd', fontSize: '0.9rem' }}>&larr; Back to Incidents</Link>
      </div>

      <div className="page-header">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 6 }}>
            <span style={{ fontWeight: 700, color: '#93c5fd' }}>{incident.incidentKey}</span>
            <SeverityBadge severity={incident.severity} />
            <StatusBadge status={incident.status} />
          </div>
          <h1 className="page-title">{incident.title}</h1>
          <p className="page-subtitle">
            Assignee: {incident.assignee || 'Unassigned'} &middot; Opened: {new Date(incident.createdAt).toLocaleString()}
            {incident.resolvedAt ? ` · Resolved: ${new Date(incident.resolvedAt).toLocaleString()}` : ''}
          </p>
        </div>
      </div>

      {actionError && (
        <div className="alert-error" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>{actionError}</span>
          <button type="button" className="btn" style={{ padding: '2px 8px' }} onClick={() => setActionError('')}>
            &times;
          </button>
        </div>
      )}

      <div className="detail-grid">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card">
            <h3 style={{ marginTop: 0 }}>Description</h3>
            <p style={{ margin: 0, color: 'var(--muted)' }}>
              {incident.description || 'No additional description provided.'}
            </p>
          </div>

          <div className="card">
            <h3 style={{ marginTop: 0 }}>Workflow Transition</h3>
            {nextStatuses.length === 0 ? (
              <div>
                <p style={{ margin: '0 0 8px', color: '#6ee7b7', fontWeight: 600 }}>
                  Incident is Resolved
                </p>
                <p style={{ margin: 0, color: 'var(--muted)' }}>
                  <strong>Root Cause:</strong> {incident.rootCause}
                </p>
              </div>
            ) : (
              <div>
                {nextStatuses.includes('Resolved') && (
                  <div className="form-group">
                    <label className="form-label">Root Cause Summary (required to mark Resolved)</label>
                    <textarea
                      className={`textarea ${rootCauseInvalid ? 'input-error' : ''}`}
                      rows={2}
                      placeholder="Explain root cause and remediation taken..."
                      value={rootCause}
                      onChange={(e) => setRootCause(e.target.value)}
                    />
                  </div>
                )}

                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  {nextStatuses.map((status) => (
                    <button
                      key={status}
                      disabled={transitionBusy}
                      className={`btn ${status === 'Resolved' ? 'btn-success' : 'btn-primary'}`}
                      onClick={() => handleTransition(status)}
                    >
                      {transitionBusy ? 'Updating...' : `Move to ${status}`}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="card">
            <h3 style={{ marginTop: 0 }}>Activity Timeline</h3>
            <div style={{ marginBottom: 18 }}>
              {(incident.timeline || []).length > 0 ? (
                incident.timeline.map((entry, idx) => (
                  <div className="timeline-item" key={entry._id || idx}>
                    <div style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>
                      <strong>{entry.actor || 'System'}</strong> &middot; {entry.status} &middot;{' '}
                      {new Date(entry.timestamp).toLocaleString()}
                    </div>
                    <div style={{ marginTop: 3 }}>{entry.message}</div>
                  </div>
                ))
              ) : (
                <p style={{ color: 'var(--muted)', textAlign: 'center', padding: '16px 0' }}>
                  No timeline entries yet.
                </p>
              )}
            </div>

            <form onSubmit={handleAddComment}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr auto', gap: 10 }}>
                <input
                  className="input"
                  placeholder="Your name"
                  value={actor}
                  onChange={(e) => setActor(e.target.value)}
                />
                <input
                  className={`input ${commentInvalid ? 'input-error' : ''}`}
                  placeholder="Add an investigation update..."
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                />
                <button type="submit" className="btn btn-primary" disabled={commentBusy}>
                  {commentBusy ? 'Posting...' : 'Post Update'}
                </button>
              </div>
            </form>
          </div>
        </div>

        <div className="card" style={{ height: 'fit-content' }}>
          <h3 style={{ marginTop: 0 }}>Affected Service & Runbook</h3>
          {service ? (
            <div>
              <div style={{ fontWeight: 700, fontSize: '1.08rem', marginBottom: 4 }}>{service.name}</div>
              <div style={{ color: 'var(--muted)', fontSize: '0.88rem', marginBottom: 14 }}>
                {service.tier} &middot; Owner: {service.ownerTeam}
              </div>

              {service.runbookUrl && (
                <p style={{ marginBottom: 14 }}>
                  <a
                    href={service.runbookUrl}
                    target="_blank"
                    rel="noreferrer"
                    style={{ color: '#93c5fd', textDecoration: 'underline', fontSize: '0.9rem' }}
                  >
                    Open External Runbook &#8599;
                  </a>
                </p>
              )}

              <div className="form-label" style={{ marginBottom: 8 }}>Runbook Checklist</div>
              {service.runbookSteps?.length ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {service.runbookSteps.map((step, i) => (
                    <label key={i} style={{ display: 'flex', gap: 8, alignItems: 'flex-start', fontSize: '0.9rem' }}>
                      <input type="checkbox" style={{ marginTop: 4 }} />
                      <span>{step}</span>
                    </label>
                  ))}
                </div>
              ) : (
                <p style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>No runbook steps documented.</p>
              )}
            </div>
          ) : (
            <p style={{ color: 'var(--muted)' }}>Service info unavailable.</p>
          )}
        </div>
      </div>
    </div>
  );
}