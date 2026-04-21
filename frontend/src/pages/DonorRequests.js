/**
 * DonorRequests.js
 * Donors browse ALL open blood requests with search, filter, sort.
 * Each card has an "Accept Request" button.
 */
import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../api';

const BLOOD_GROUPS = ['A+','A-','B+','B-','O+','O-','AB+','AB-'];
const CITIES = ['Ranchi','Dhanbad','Bokaro','Jamshedpur','Hazaribagh','Giridih','Deoghar','Adityapur','Medininagar'];

function urgencyBadge(r) {
  if (r.is_emergency) return <span className="badge badge-red">🚨 Emergency</span>;
  if (r.urgency === 'critical') return <span className="badge badge-red">Critical</span>;
  if (r.urgency === 'urgent')   return <span className="badge badge-orange">Urgent</span>;
  return <span className="badge badge-gray">Normal</span>;
}

function timeAgo(dateStr) {
  const diff = Math.floor((Date.now() - new Date(dateStr)) / 60000);
  if (diff < 1)  return 'just now';
  if (diff < 60) return `${diff}m ago`;
  if (diff < 1440) return `${Math.floor(diff/60)}h ago`;
  return `${Math.floor(diff/1440)}d ago`;
}

export default function DonorRequests({ user, toast }) {
  const [requests,  setRequests]  = useState([]);
  const [loading,   setLoading]   = useState(false);
  const [accepting, setAccepting] = useState(null);
  const [search, setSearch] = useState({ blood_group: '', city: '', sort: 'latest', q: '' });

  const load = useCallback(async () => {
    setLoading(true);
    const params = { sort: search.sort };
    if (search.blood_group) params.blood_group = search.blood_group;
    if (search.city)        params.city        = search.city;
    try { setRequests(await api.getRequests(params)); }
    catch (e) { toast(e.message, 'error'); }
    setLoading(false);
  }, [search, toast]);

  useEffect(() => { load(); }, [load]);

  const accept = async (id) => {
    if (!window.confirm('Accept this blood request? The receiver will be notified.')) return;
    setAccepting(id);
    try {
      await api.acceptRequest(id);
      toast('Request accepted! The receiver has been notified by email.', 'success');
      load();
    } catch (e) { toast(e.message, 'error'); }
    setAccepting(null);
  };

  // Client-side quick search on name/hospital/city
  const visible = requests.filter(r => {
    if (!search.q) return true;
    const q = search.q.toLowerCase();
    return r.patient_name.toLowerCase().includes(q) ||
           r.hospital.toLowerCase().includes(q) ||
           r.city.toLowerCase().includes(q);
  });

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2>🆘 Blood Requests</h2>
          <p>Browse all open requests — accept one to help a patient</p>
        </div>
        <div className="page-actions">
          <span style={{ fontSize: '0.83rem', color: 'var(--gray-500)' }}>{visible.length} request{visible.length !== 1 ? 's' : ''} found</span>
        </div>
      </div>

      {/* Search / Filter / Sort Panel */}
      <div className="search-panel">
        <h4>🔍 Filter & Sort</h4>
        <div className="search-row">
          <div className="form-group" style={{ flex: 2, minWidth: 200 }}>
            <label className="form-label">Quick Search</label>
            <input className="form-input" placeholder="Patient name, hospital, city…"
              value={search.q} onChange={e => setSearch(p => ({...p, q: e.target.value}))} />
          </div>
          <div className="form-group">
            <label className="form-label">Blood Group</label>
            <select className="form-select" value={search.blood_group} onChange={e => setSearch(p => ({...p, blood_group: e.target.value}))}>
              <option value="">All Groups</option>
              {BLOOD_GROUPS.map(g => <option key={g}>{g}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">City</label>
            <select className="form-select" value={search.city} onChange={e => setSearch(p => ({...p, city: e.target.value}))}>
              <option value="">All Cities</option>
              {CITIES.map(c => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Sort By</label>
            <select className="form-select" value={search.sort} onChange={e => setSearch(p => ({...p, sort: e.target.value}))}>
              <option value="latest">Latest First</option>
              <option value="emergency">Emergency First</option>
            </select>
          </div>
          <div className="search-actions">
            <button className="btn btn-primary btn-sm" onClick={load}>Search</button>
            <button className="btn btn-secondary btn-sm" onClick={() => setSearch({ blood_group:'', city:'', sort:'latest', q:'' })}>Clear</button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="loading"><span className="spinner dark" /> Loading requests…</div>
      ) : visible.length === 0 ? (
        <div className="empty"><div className="empty-icon">📋</div><h3>No requests found</h3><p>Try adjusting your filters.</p></div>
      ) : (
        <div className="req-cards">
          {visible.map(r => (
            <div key={r.id} className={`req-card ${r.is_emergency ? 'emergency' : ''} ${r.status === 'accepted' ? 'accepted' : ''}`}>
              <div className="req-card-top">
                <div>
                  <div className="req-card-name">{r.patient_name}</div>
                  <div className="req-card-hospital">🏥 {r.hospital}</div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
                  <span className="blood-badge">{r.blood_group}</span>
                  {urgencyBadge(r)}
                </div>
              </div>

              <div className="req-card-meta">
                <div className="req-meta-item"><strong>📍 {r.city}</strong>City</div>
                <div className="req-meta-item"><strong>💉 {r.units} unit{r.units > 1 ? 's' : ''}</strong>Units needed</div>
                <div className="req-meta-item"><strong>📞 {r.phone}</strong>Contact</div>
                <div className="req-meta-item"><strong>🕐 {timeAgo(r.created_at)}</strong>Posted</div>
              </div>

              {r.status === 'accepted' ? (
                <div style={{ textAlign: 'center', padding: '0.5rem', background: 'var(--green-bg)', borderRadius: 8, color: 'var(--green-dark)', fontWeight: 600, fontSize: '0.83rem' }}>
                  ✅ Accepted{r.accepted_by_name ? ` by ${r.accepted_by_name}` : ''}
                </div>
              ) : (
                <div className="req-card-footer">
                  <button
                    className="btn btn-primary btn-sm"
                    disabled={accepting === r.id}
                    onClick={() => accept(r.id)}
                  >
                    {accepting === r.id ? <span className="spinner" /> : '✋'}
                    {accepting === r.id ? 'Accepting…' : 'Accept Request'}
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
