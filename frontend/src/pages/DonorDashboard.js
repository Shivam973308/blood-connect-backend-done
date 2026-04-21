import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../api';

export default function DonorDashboard({ user }) {
  const [stats, setStats] = useState(null);

  useEffect(() => { api.getStats().then(setStats).catch(() => {}); }, []);

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2>Welcome back, {user.name} 👋</h2>
          <p>You are registered as a <strong>Blood Donor</strong> — {user.blood_group && <span>Blood Group: <span className="blood-badge">{user.blood_group}</span></span>}</p>
        </div>
      </div>

      {stats?.emergencies > 0 && (
        <div className="emergency-banner">
          <span style={{ fontSize: '1.4rem' }}>🚨</span>
          <div>
            <div style={{ fontWeight: 700 }}>{stats.emergencies} Emergency Request{stats.emergencies > 1 ? 's' : ''} Active</div>
            <div style={{ fontSize: '0.82rem', opacity: .85 }}>Go to Blood Requests and filter by Emergency to respond.</div>
          </div>
        </div>
      )}

      <div className="stats-grid">
        <div className="stat-card red">
          <div className="stat-icon red">🩸</div>
          <div className="stat-num">{stats?.totalDonors ?? '—'}</div>
          <div className="stat-label">Total Donors</div>
        </div>
        <div className="stat-card orange">
          <div className="stat-icon orange">📋</div>
          <div className="stat-num">{stats?.openRequests ?? '—'}</div>
          <div className="stat-label">Open Requests</div>
        </div>
        <div className="stat-card green">
          <div className="stat-icon green">✅</div>
          <div className="stat-num">{stats?.acceptedRequests ?? '—'}</div>
          <div className="stat-label">Requests Fulfilled</div>
        </div>
        <div className="stat-card blue">
          <div className="stat-icon blue">🚨</div>
          <div className="stat-num">{stats?.emergencies ?? '—'}</div>
          <div className="stat-label">Emergencies Open</div>
        </div>
      </div>

      {stats?.byBloodGroup?.length > 0 && (
        <div className="card">
          <div className="card-header"><h3>Donor Inventory by Blood Group</h3></div>
          <div className="card-body" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
            {stats.byBloodGroup.map(g => (
              <div key={g.blood_group} style={{ textAlign: 'center', background: 'var(--gray-50)', border: '1px solid var(--gray-200)', borderRadius: 12, padding: '1rem 1.5rem', minWidth: 80 }}>
                <div className="blood-badge" style={{ display: 'block', marginBottom: 8 }}>{g.blood_group}</div>
                <div style={{ fontWeight: 700, fontSize: '1.5rem' }}>{g.count}</div>
                <div style={{ fontSize: '0.7rem', color: 'var(--gray-500)' }}>donors</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
