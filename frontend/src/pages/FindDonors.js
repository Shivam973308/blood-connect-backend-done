/**
 * FindDonors.js — Receiver only
 * Browse donors filtered by blood group + city (read-only, no edit/delete).
 */
import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../api';

const BLOOD_GROUPS = ['A+','A-','B+','B-','O+','O-','AB+','AB-'];
const CITIES = ['Ranchi','Dhanbad','Bokaro','Jamshedpur','Hazaribagh','Giridih','Deoghar','Adityapur','Medininagar'];

const COMPATIBLE = {
  'O-':['O-'],'O+':['O-','O+'],'A-':['O-','A-'],'A+':['O-','O+','A-','A+'],
  'B-':['O-','B-'],'B+':['O-','O+','B-','B+'],
  'AB-':['O-','A-','B-','AB-'],'AB+':['O-','O+','A-','A+','B-','B+','AB-','AB+'],
};

export default function FindDonors({ user, toast }) {
  const [donors,  setDonors]  = useState([]);
  const [loading, setLoading] = useState(false);
  const [search,  setSearch]  = useState({ blood_group:'', city:'', available:'true', q:'' });

  const load = useCallback(async () => {
    setLoading(true);
    const params = { available: 'true' };
    if (search.blood_group) params.blood_group = search.blood_group;
    if (search.city)        params.city        = search.city;
    try { setDonors(await api.getDonors(params)); }
    catch (e) { toast(e.message, 'error'); }
    setLoading(false);
  }, [search, toast]);

  useEffect(() => { load(); }, [load]);

  // Filter: same city first, then quick search
  const visible = donors
    .filter(d => {
      if (!search.q) return true;
      const q = search.q.toLowerCase();
      return d.name.toLowerCase().includes(q) || d.city.toLowerCase().includes(q);
    })
    .sort((a, b) => {
      const aC = a.city.toLowerCase() === search.city.toLowerCase() ? 0 : 1;
      const bC = b.city.toLowerCase() === search.city.toLowerCase() ? 0 : 1;
      return aC - bC;
    });

  return (
    <div className="page">
      <div className="page-header">
        <div><h2>🩸 Find Donors</h2><p>Browse compatible donors — contact them directly to request blood</p></div>
        <div className="page-actions">
          <span style={{ fontSize:'0.83rem', color:'var(--gray-500)' }}>{visible.length} donor{visible.length !== 1 ? 's' : ''} found</span>
        </div>
      </div>

      <div className="search-panel">
        <h4>🔍 Filter Donors</h4>
        <div className="search-row">
          <div className="form-group" style={{ flex: 2, minWidth: 200 }}>
            <label className="form-label">Quick Search</label>
            <input className="form-input" placeholder="Name or city…" value={search.q} onChange={e => setSearch(p => ({...p, q: e.target.value}))} />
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
          <div className="search-actions">
            <button className="btn btn-green btn-sm" onClick={load}>Search</button>
            <button className="btn btn-secondary btn-sm" onClick={() => setSearch({ blood_group:'', city:'', available:'true', q:'' })}>Clear</button>
          </div>
        </div>

        {search.blood_group && (
          <div style={{ marginTop:'0.75rem', fontSize:'0.8rem', color:'var(--gray-500)' }}>
            💡 Compatible donors for <strong>{search.blood_group}</strong>:&nbsp;
            {(COMPATIBLE[search.blood_group] || [search.blood_group]).join(', ')}
          </div>
        )}
      </div>

      {loading ? (
        <div className="loading"><span className="spinner dark" style={{ borderTopColor:'var(--green)' }} /> Loading donors…</div>
      ) : visible.length === 0 ? (
        <div className="empty"><div className="empty-icon">🩸</div><h3>No donors found</h3><p>Try adjusting your search filters.</p></div>
      ) : (
        <div className="donor-cards">
          {visible.map(d => {
            const isLocal = search.city && d.city.toLowerCase() === search.city.toLowerCase();
            const initials = d.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
            return (
              <div key={d.id} className={`donor-card ${isLocal ? 'same-city' : ''}`}>
                <div className="donor-card-head">
                  <div className={`donor-initials ${isLocal ? 'green' : ''}`}>{initials}</div>
                  <div>
                    <div className="donor-name">{d.name}</div>
                    <div className="donor-city">📍 {d.city} {isLocal && <span className="badge badge-green" style={{ marginLeft:4, fontSize:'0.65rem' }}>Nearby</span>}</div>
                  </div>
                </div>
                <div className="donor-details">
                  <div className="donor-detail">
                    <span className="blood-badge" style={{ fontSize:'0.72rem', padding:'1px 7px' }}>{d.blood_group}</span>
                    <span style={{ color:'var(--gray-500)' }}>Blood Group</span>
                  </div>
                  <div className="donor-detail">📞 <strong>{d.phone}</strong></div>
                  {d.email && <div className="donor-detail">✉ {d.email}</div>}
                  {d.age > 0 && <div className="donor-detail">🎂 Age {d.age}</div>}
                </div>
                <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginTop:10 }}>
                  <span className="badge badge-green">● Available</span>
                  <a href={`tel:${d.phone}`} className="btn btn-green btn-sm" style={{ textDecoration:'none' }}>📞 Call</a>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
