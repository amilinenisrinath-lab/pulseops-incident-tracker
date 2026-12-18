import { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { healthApi } from '../api/client';

export default function Navbar() {
  const [healthy, setHealthy] = useState(null);

  useEffect(() => {
    let mounted = true;
    healthApi
      .check()
      .then((res) => mounted && setHealthy(res.db === 'connected'))
      .catch(() => mounted && setHealthy(false));
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
          <NavLink to="/" className="brand">
            <span className="brand-dot" />
            <span>PulseOps</span>
          </NavLink>
          <nav className="nav-links">
            <NavLink to="/" end className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              Incidents
            </NavLink>
            <NavLink to="/services" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              Services & Runbooks
            </NavLink>
          </nav>
        </div>

        <div className="health-pill">
          <span className={healthy ? 'dot-ok' : 'dot-err'} />
          <span>{healthy === null ? 'Checking API...' : healthy ? 'API & MongoDB Online' : 'API Offline'}</span>
        </div>
      </div>
    </header>
  );
}