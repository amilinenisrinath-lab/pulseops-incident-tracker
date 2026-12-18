export function SeverityBadge({ severity }) {
  const cls = {
    'SEV-1': 'sev-1',
    'SEV-2': 'sev-2',
    'SEV-3': 'sev-3',
    'SEV-4': 'sev-4',
  }[severity] || 'sev-4';

  return <span className={`badge ${cls}`}>{severity}</span>;
}

export function StatusBadge({ status }) {
  const cls = {
    Open: 'status-open',
    Investigating: 'status-investigating',
    Mitigated: 'status-mitigated',
    Resolved: 'status-resolved',
  }[status] || '';

  return <span className={`badge ${cls}`}>{status}</span>;
}

export function HealthBadge({ health }) {
  const cls = {
    Outage: 'health-outage',
    Degraded: 'health-degraded',
    Healthy: 'health-healthy',
  }[health] || 'health-healthy';

  return <span className={`badge ${cls}`}>{health}</span>;
}