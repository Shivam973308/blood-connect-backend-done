import React, { useState, useEffect } from 'react';
import { api } from '../api';

export default function ReceiverDashboard({ user, setPage }) {
  const [stats,   setStats]   = useState(null);
  const [myReqs,  setMyReqs]  = useState([]);

  useEffect(() => {
    api.getStats().then(setStats).catch(() => {});
    api.getMyRequests().then(setMyReqs).catch(() => {});
  }, []);

  const open     = myReqs.filter(r => r.status === 'open').length;
  const accepted = myReqs.filter(r => r.status === 'accepted').length;

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2>Welcome, {user.name} 👋</h2>
          <p>You are logged in as a <strong>Receiver</strong> — post blood requests and find donors</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-green" onClick={() => setPage('my-requests')}>+ New Blood Request</button>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card red">
          <div className="stat-icon red">📋</div>
          <div className="stat-num">{myReqs.length}</div>
          <div className="stat-label">My Requests</div>
        </div>
        <div className="stat-card orange">
          <div className="stat-icon orange">🔓</div>
          <div className="stat-num">{open}</div>
          <div className="stat-label">Open</div>
        </div>
        <div className="stat-card green">
          <div className="stat-icon green">✅</div>
          <div className="stat-num">{accepted}</div>
          <div className="stat-label">Fulfilled</div>
        </div>
        <div className="stat-card blue">
          <div className="stat-icon blue">🩸</div>
          <div className="stat-num">{stats?.availableDonors ?? '—'}</div>
          <div className="stat-label">Available Donors</div>
        </div>
      </div>

      {myReqs.length > 0 && (
        <div className="card">
          <div className="card-header">
            <h3>Recent Requests</h3>
            <button className="btn btn-secondary btn-sm" onClick={() => setPage('my-requests')}>View All</button>
          </div>
          <div className="table-wrap" style={{ borderRadius: 0, border: 'none', boxShadow: 'none' }}>
            <table>
              <thead><tr><th>Patient</th><th>Blood</th><th>City</th><th>Hospital</th><th>Status</th><th>Accepted By</th></tr></thead>
              <tbody>
                {myReqs.slice(0, 5).map(r => (
                  <tr key={r.id} className={r.status === 'accepted' ? 'accepted-row' : r.is_emergency ? 'emergency-row' : ''}>
                    <td><strong>{r.patient_name}</strong></td>
                    <td><span className="blood-badge">{r.blood_group}</span></td>
                    <td>{r.city}</td>
                    <td>{r.hospital}</td>
                    <td>
                      <span className={`badge ${r.status === 'accepted' ? 'badge-green' : r.status === 'open' ? 'badge-orange' : 'badge-gray'}`}>
                        {r.status}
                      </span>
                    </td>
                    <td style={{ color: 'var(--green-dark)', fontWeight: r.accepted_by_name ? 600 : 400 }}>
                      {r.accepted_by_name || <span style={{ color: 'var(--gray-400)' }}>—</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {myReqs.length === 0 && (
        <div className="card">
          <div className="card-body">
            <div className="empty">
              <div className="empty-icon">📋</div>
              <h3>No requests yet</h3>
              <p>Post a blood request to find compatible donors near you.</p>
              <button className="btn btn-green" style={{ marginTop: '1rem' }} onClick={() => setPage('my-requests')}>
                + Post First Request
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
