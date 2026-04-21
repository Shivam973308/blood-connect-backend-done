import React from 'react';

const NAV_DONOR = [
  { id: 'dashboard', label: 'Dashboard', icon: '📊' },
  { id: 'requests',  label: 'Blood Requests', icon: '🆘' },
  { id: 'profile',   label: 'My Profile', icon: '👤' },
  { id: 'bloodbanks',label: 'Blood Banks', icon: '🏥' },
];

const NAV_RECEIVER = [
  { id: 'dashboard', label: 'Dashboard', icon: '📊' },
  { id: 'my-requests',label: 'My Requests', icon: '📋' },
  { id: 'donors',    label: 'Find Donors', icon: '🩸' },
  { id: 'bloodbanks',label: 'Blood Banks', icon: '🏥' },
];

export default function Navbar({ user, page, setPage, onLogout }) {
  const role = user.role;
  const items = role === 'donor' ? NAV_DONOR : NAV_RECEIVER;
  const initials = user.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();

  return (
    <nav className="navbar">
      <div className="navbar-brand">
        <div className={`brand-icon ${role}`}>🩸</div>
        <span>Blood<span className={`brand-accent ${role}`}>Connect</span></span>
      </div>

      <div className="nav-links">
        {items.map(n => (
          <button key={n.id} className={`nav-btn ${page === n.id ? `active ${role}` : ''}`}
            onClick={() => setPage(n.id)}>
            {n.icon} {n.label}
          </button>
        ))}
        <div className="nav-sep" />
        <div className={`nav-avatar ${role}`}>{initials}</div>
        <span style={{ fontSize: '0.82rem', color: 'var(--gray-600)', margin: '0 4px' }}>{user.name}</span>
        <span className={`nav-role-chip ${role}`}>{role === 'donor' ? '🩸 Donor' : '🏥 Receiver'}</span>
        <div className="nav-sep" />
        <button className="nav-logout" onClick={onLogout}>Sign Out</button>
      </div>
    </nav>
  );
}
