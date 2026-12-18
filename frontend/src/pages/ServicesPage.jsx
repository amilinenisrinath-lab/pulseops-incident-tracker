import { useEffect, useState } from 'react';
import { extractErrorMessage, serviceApi } from '../api/client';
import { HealthBadge } from '../components/Badges';
import ServiceModal from '../components/ServiceModal';

export default function ServicesPage() {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);

  async function loadServices() {
    setLoading(true);
    setError('');
    try {
      const data = await serviceApi.list();
      setServices(data || []);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadServices();
  }, []);

  async function handleDelete(id) {
    setError('');
    try {
      await serviceApi.remove(id);
      loadServices();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Services & Runbooks</h1>
          <p className="page-subtitle">
            Health status is computed dynamically from open incidents (SEV-1 â†’ Outage, other open â†’ Degraded).
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          + Add Service
        </button>
      </div>

      {error && <div className="alert-error" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><span>{error}</span><button type="button" className="btn" style={{ padding: '2px 8px' }} onClick={() => setError('')}>×</button></div>}

      {loading ? (
        <p style={{ color: 'var(--muted)' }}>Loading services...</p>
      ) : services.length === 0 ? (
        <div className="card">
          <p style={{ margin: 0, color: 'var(--muted)' }}>No services registered yet.</p>
        </div>
      ) : (
        <div className="services-grid">
          {services.map((svc) => (
            <div className="card" key={svc._id}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                <div>
                  <h3 style={{ margin: '0 0 4px' }}>{svc.name}</h3>
                  <div style={{ fontSize: '0.85rem', color: 'var(--muted)' }}>
                    {svc.tier} Â· Owner: {svc.ownerTeam}
                  </div>
                </div>
                <HealthBadge health={svc.healthStatus} />
              </div>

              <div style={{ margin: '12px 0', fontSize: '0.88rem', color: 'var(--muted)' }}>
                Active Incidents: <strong style={{ color: 'var(--text)' }}>{svc.activeIncidentCount}</strong>
              </div>

              {svc.runbookSteps?.length > 0 && (
                <ul style={{ margin: '0 0 14px', paddingLeft: 18, fontSize: '0.88rem', color: 'var(--muted)' }}>
                  {svc.runbookSteps.slice(0, 3).map((step, i) => (
                    <li key={i}>{step}</li>
                  ))}
                </ul>
              )}

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                {svc.runbookUrl ? (
                  <a
                    href={svc.runbookUrl}
                    target="_blank"
                    rel="noreferrer"
                    style={{ color: '#93c5fd', fontSize: '0.85rem' }}
                  >
                    Runbook â†—
                  </a>
                ) : (
                  <span />
                )}
                <button className="btn btn-danger" onClick={() => handleDelete(svc._id)}>
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <ServiceModal
          onClose={() => setShowModal(false)}
          onCreated={() => {
            setShowModal(false);
            loadServices();
          }}
        />
      )}
    </div>
  );
}