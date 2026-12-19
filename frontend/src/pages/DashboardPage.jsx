import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { extractErrorMessage, incidentApi, serviceApi } from '../api/client';
import { SeverityBadge, StatusBadge } from '../components/Badges';
import IncidentModal from '../components/IncidentModal';

function timeAgo(iso) {
  const diffMins = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
  if (diffMins < 60) return `${diffMins}m ago`;
  const hrs = Math.floor(diffMins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const [incidents, setIncidents] = useState([]);
  const [services, setServices] = useState([]);
  const [metrics, setMetrics] = useState(null);
  const [filters, setFilters] = useState({ status: '', severity: '', serviceId: '', search: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const isFirstRender = useRef(true);

  async function loadData(activeFilters = filters) {
    setLoading(true);
    setError('');
    try {
      const cleanParams = Object.fromEntries(
        Object.entries(activeFilters).filter(([, val]) => val !== '')
      );
      const [incRes, svcList, metricsData] = await Promise.all([
        incidentApi.list(cleanParams),
        serviceApi.list(),
        incidentApi.metrics(),
      ]);
      setIncidents(incRes.data || []);
      setServices(svcList || []);
      setMetrics(metricsData);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData(filters);
  }, [filters.status, filters.severity, filters.serviceId]);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    const timer = setTimeout(() => {
      loadData(filters);
    }, 300);
    return () => clearTimeout(timer);
  }, [filters.search]);

  function handleSearchSubmit(e) {
    e.preventDefault();
    loadData(filters);
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Incident Operations</h1>
          <p className="page-subtitle">Track active outages, enforce response workflows, and monitor MTTR.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          + New Incident
        </button>
      </div>

      {error && (
        <div className="alert-error" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>{error}</span>
          <button type="button" className="btn" style={{ padding: '2px 8px' }} onClick={() => setError('')}>
            &times;
          </button>
        </div>
      )}

      <div className="kpi-grid">
        <div className="card">
          <div className="kpi-label">Open Incidents</div>
          <div className="kpi-value">{metrics ? metrics.totalOpen : '--'}</div>
        </div>
        <div className="card">
          <div className="kpi-label">Active SEV-1</div>
          <div className="kpi-value" style={{ color: metrics?.sev1Open > 0 ? '#fca5a5' : 'inherit' }}>
            {metrics ? metrics.sev1Open : '--'}
          </div>
        </div>
        <div className="card">
          <div className="kpi-label">MTTR (Resolved)</div>
          <div className="kpi-value">{metrics ? `${metrics.mttrMinutes}m` : '--'}</div>
        </div>
        <div className="card">
          <div className="kpi-label">Services Impacted</div>
          <div className="kpi-value">{metrics ? metrics.impactedServices : '--'}</div>
        </div>
      </div>

      <div className="card">
        <form className="filters-bar" onSubmit={handleSearchSubmit}>
          <input
            className="input"
            style={{ flex: '1 1 220px' }}
            placeholder="Search by key (INC-101) or title..."
            value={filters.search}
            onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
          />
          <select
            className="select"
            value={filters.status}
            onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}
          >
            <option value="">All Statuses</option>
            <option value="Open">Open</option>
            <option value="Investigating">Investigating</option>
            <option value="Mitigated">Mitigated</option>
            <option value="Resolved">Resolved</option>
          </select>
          <select
            className="select"
            value={filters.severity}
            onChange={(e) => setFilters((f) => ({ ...f, severity: e.target.value }))}
          >
            <option value="">All Severities</option>
            <option value="SEV-1">SEV-1</option>
            <option value="SEV-2">SEV-2</option>
            <option value="SEV-3">SEV-3</option>
            <option value="SEV-4">SEV-4</option>
          </select>
          <select
            className="select"
            value={filters.serviceId}
            onChange={(e) => setFilters((f) => ({ ...f, serviceId: e.target.value }))}
          >
            <option value="">All Services</option>
            {services.map((s) => (
              <option key={s._id} value={s._id}>{s.name}</option>
            ))}
          </select>
          <button type="submit" className="btn" disabled={loading}>
            {loading ? 'Loading...' : 'Search'}
          </button>
        </form>

        {loading ? (
          <p style={{ color: 'var(--muted)' }}>Loading incidents...</p>
        ) : incidents.length === 0 ? (
          <p style={{ color: 'var(--muted)' }}>No incidents match the current filters.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Key</th>
                  <th>Title</th>
                  <th>Service</th>
                  <th>Severity</th>
                  <th>Status</th>
                  <th>Assignee</th>
                  <th>Opened</th>
                </tr>
              </thead>
              <tbody>
                {incidents.map((inc) => (
                  <tr key={inc._id} onClick={() => navigate(`/incidents/${inc._id}`)}>
                    <td style={{ fontWeight: 600, color: '#93c5fd' }}>{inc.incidentKey}</td>
                    <td>{inc.title}</td>
                    <td>{inc.serviceId?.name || 'Unknown'}</td>
                    <td><SeverityBadge severity={inc.severity} /></td>
                    <td><StatusBadge status={inc.status} /></td>
                    <td style={{ color: 'var(--muted)' }}>{inc.assignee || 'Unassigned'}</td>
                    <td style={{ color: 'var(--muted)' }}>{timeAgo(inc.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <IncidentModal
          services={services}
          onClose={() => setShowModal(false)}
          onCreated={() => {
            setShowModal(false);
            loadData(filters);
          }}
        />
      )}
    </div>
  );
}