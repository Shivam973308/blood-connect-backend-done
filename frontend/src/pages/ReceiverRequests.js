/**
 * ReceiverRequests.js
 * Receiver: create requests, view their own requests, see matched donors.
 * Emergency button available. Read-only donor cards on match.
 */
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { api } from '../api';
import Modal from '../components/Modal';

const BLOOD_GROUPS = ['A+','A-','B+','B-','O+','O-','AB+','AB-'];
const CITIES = ['Ranchi','Dhanbad','Bokaro','Jamshedpur','Hazaribagh','Giridih','Deoghar','Adityapur','Medininagar'];

function urgencyBadge(r) {
  if (r.is_emergency) return <span className="badge badge-red">🚨 Emergency</span>;
  if (r.urgency === 'critical') return <span className="badge badge-red">Critical</span>;
  if (r.urgency === 'urgent')   return <span className="badge badge-orange">Urgent</span>;
  return <span className="badge badge-gray">Normal</span>;
}

function RequestForm({ onSubmit, onClose, loading }) {
  const [form, setForm] = useState({ patient_name:'', blood_group:'A+', city:'', hospital:'', phone:'', units:1, urgency:'normal' });
  const f = k => e => setForm(p => ({...p, [k]: e.target.value}));
  return (
    <>
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">Patient Name <span className="req">*</span></label>
          <input className="form-input" value={form.patient_name} onChange={f('patient_name')} placeholder="Full name" />
        </div>
        <div className="form-group">
          <label className="form-label">Blood Group <span className="req">*</span></label>
          <select className="form-select" value={form.blood_group} onChange={f('blood_group')}>
            {BLOOD_GROUPS.map(g => <option key={g}>{g}</option>)}
          </select>
        </div>
      </div>
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">City <span className="req">*</span></label>
          <select className="form-select" value={form.city} onChange={f('city')}>
            <option value="">Select city</option>
            {CITIES.map(c => <option key={c}>{c}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Hospital <span className="req">*</span></label>
          <input className="form-input" value={form.hospital} onChange={f('hospital')} placeholder="Hospital name" />
        </div>
      </div>
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">Contact Phone <span className="req">*</span></label>
          <input className="form-input" value={form.phone} onChange={f('phone')} placeholder="10-digit number" />
        </div>
        <div className="form-group">
          <label className="form-label">Units Needed</label>
          <input className="form-input" type="number" min="1" value={form.units} onChange={f('units')} />
        </div>
      </div>
      <div className="form-group">
        <label className="form-label">Urgency</label>
        <select className="form-select" value={form.urgency} onChange={f('urgency')}>
          <option value="normal">Normal</option>
          <option value="urgent">Urgent</option>
          <option value="critical">Critical</option>
        </select>
      </div>
      <div style={{ display: 'flex', gap: '0.75rem' }}>
        <button className="btn btn-green btn-full" disabled={loading} onClick={() => onSubmit(form)}>
          {loading ? <span className="spinner" /> : '📋'}
          {loading ? 'Submitting…' : 'Submit Request'}
        </button>
        <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
      </div>
    </>
  );
}

function EmergencyForm({ onSubmit, onClose, loading }) {
  const [form, setForm] = useState({ patient_name:'', blood_group:'O+', city:'', hospital:'', phone:'', units:1 });
  const f = k => e => setForm(p => ({...p, [k]: e.target.value}));
  return (
    <>
      <div style={{ background:'var(--red-bg)', border:'1px solid var(--red-border)', borderRadius:8, padding:'10px 14px', marginBottom:'1rem', fontSize:'0.82rem', color:'var(--red)' }}>
        ⚡ Emergency alerts will be sent to <strong>all compatible donors</strong> immediately via email.
      </div>
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">Patient Name <span className="req">*</span></label>
          <input className="form-input" value={form.patient_name} onChange={f('patient_name')} placeholder="Full name" />
        </div>
        <div className="form-group">
          <label className="form-label">Blood Group <span className="req">*</span></label>
          <select className="form-select" value={form.blood_group} onChange={f('blood_group')}>
            {BLOOD_GROUPS.map(g => <option key={g}>{g}</option>)}
          </select>
        </div>
      </div>
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">City <span className="req">*</span></label>
          <select className="form-select" value={form.city} onChange={f('city')}>
            <option value="">Select city</option>
            {CITIES.map(c => <option key={c}>{c}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Hospital <span className="req">*</span></label>
          <input className="form-input" value={form.hospital} onChange={f('hospital')} placeholder="Hospital name" />
        </div>
      </div>
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">Phone <span className="req">*</span></label>
          <input className="form-input" value={form.phone} onChange={f('phone')} placeholder="10-digit number" />
        </div>
        <div className="form-group">
          <label className="form-label">Units</label>
          <input className="form-input" type="number" min="1" value={form.units} onChange={f('units')} />
        </div>
      </div>
      <div style={{ display: 'flex', gap: '0.75rem' }}>
        <button className="btn btn-emergency btn-full" disabled={loading} onClick={() => onSubmit(form)}>
          {loading ? <span className="spinner" /> : '🚨'}
          {loading ? 'Sending alerts…' : 'Send Emergency Alert'}
        </button>
        <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
      </div>
    </>
  );
}

function MatchModal({ requestId, onClose }) {
  const [data, setData]     = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.matchDonors(requestId).then(setData).catch(() => {}).finally(() => setLoading(false));
  }, [requestId]);

  if (loading) return (
    <Modal title="Finding Compatible Donors…" onClose={onClose}>
      <div className="loading"><span className="spinner dark" /></div>
    </Modal>
  );
  if (!data) return null;

  const { request, matched_donors } = data;
  const sameCity = matched_donors.filter(d => d.city.toLowerCase() === request.city.toLowerCase());
  const other    = matched_donors.filter(d => d.city.toLowerCase() !== request.city.toLowerCase());

  return (
    <Modal title={`Compatible Donors for ${request.patient_name}`} onClose={onClose} wide>
      <div style={{ background:'var(--gray-50)', border:'1px solid var(--gray-200)', borderRadius:8, padding:'10px 14px', marginBottom:'1.25rem', fontSize:'0.83rem' }}>
        Need <span className="blood-badge" style={{ fontSize:'0.75rem' }}>{request.blood_group}</span> in <strong>{request.city}</strong>
        &nbsp;— <strong>{matched_donors.length}</strong> compatible donor{matched_donors.length !== 1 ? 's' : ''} found
        &nbsp;(read-only view — donors will contact you)
      </div>

      {matched_donors.length === 0 ? (
        <div className="empty"><div className="empty-icon">😔</div><h3>No compatible donors</h3><p>No available donors match this request right now.</p></div>
      ) : (
        <>
          {sameCity.length > 0 && (
            <>
              <div style={{ fontSize:'0.75rem', fontWeight:600, color:'var(--green)', marginBottom:'0.6rem', textTransform:'uppercase', letterSpacing:'0.05em' }}>
                📍 Same City — {request.city} ({sameCity.length})
              </div>
              <div className="donor-cards" style={{ marginBottom:'1rem' }}>
                {sameCity.map(d => <DonorCard key={d.id} donor={d} highlight />)}
              </div>
            </>
          )}
          {other.length > 0 && (
            <>
              <div style={{ fontSize:'0.75rem', fontWeight:600, color:'var(--gray-500)', marginBottom:'0.6rem', textTransform:'uppercase', letterSpacing:'0.05em' }}>
                Other Cities ({other.length})
              </div>
              <div className="donor-cards">
                {other.map(d => <DonorCard key={d.id} donor={d} />)}
              </div>
            </>
          )}
        </>
      )}
    </Modal>
  );
}

function DonorCard({ donor, highlight }) {
  const initials = donor.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
  return (
    <div className={`donor-card ${highlight ? 'same-city' : ''}`}>
      <div className="donor-card-head">
        <div className={`donor-initials ${highlight ? 'green' : ''}`}>{initials}</div>
        <div>
          <div className="donor-name">{donor.name}</div>
          <div className="donor-city">📍 {donor.city}</div>
        </div>
      </div>
      <div className="donor-details">
        <div className="donor-detail"><span className="blood-badge" style={{ fontSize:'0.72rem', padding:'1px 7px' }}>{donor.blood_group}</span> Blood Group</div>
        <div className="donor-detail">📞 {donor.phone}</div>
        {donor.email && <div className="donor-detail">✉ {donor.email}</div>}
        {donor.age > 0 && <div className="donor-detail">🎂 Age {donor.age}</div>}
      </div>
      {highlight && (
        <div style={{ marginTop:8, textAlign:'right' }}>
          <span className="badge badge-green">✓ Same City</span>
        </div>
      )}
    </div>
  );
}

export default function ReceiverRequests({ user, toast }) {
  const [requests, setRequests] = useState([]);
  const [loading,  setLoading]  = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [showEmg,  setShowEmg]  = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [matchId,  setMatchId]  = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try { setRequests(await api.getMyRequests()); }
    catch (e) { toast(e.message, 'error'); }
    setLoading(false);
  }, [toast]);

  useEffect(() => { load(); }, [load]);

  const submit = async (form, emergency = false) => {
    if (!form.patient_name || !form.city || !form.hospital || !form.phone)
      return toast('All fields are required', 'error');
    setSubmitting(true);
    try {
      const res = emergency ? await api.addEmergency(form) : await api.addRequest(form);
      toast(`Request submitted! ${res.matched_count ?? 0} donor(s) notified.`, 'success');
      setShowForm(false); setShowEmg(false); load();
    } catch (e) { toast(e.message, 'error'); }
    setSubmitting(false);
  };

  const del = async (id) => {
    if (!window.confirm('Delete this request?')) return;
    try { await api.deleteRequest(id); toast('Request deleted', 'success'); load(); }
    catch (e) { toast(e.message, 'error'); }
  };

  const toggleStatus = async (r) => {
    try {
      await api.updateRequest(r.id, { status: r.status === 'open' ? 'closed' : 'open' });
      load();
    } catch (e) { toast(e.message, 'error'); }
  };

  return (
    <div className="page">
      <div className="page-header">
        <div><h2>📋 My Blood Requests</h2><p>Manage your blood requests and view matched donors</p></div>
        <div className="page-actions">
          <button className="btn btn-emergency btn-sm" onClick={() => setShowEmg(true)}>🚨 Emergency</button>
          <button className="btn btn-green btn-sm" onClick={() => setShowForm(true)}>+ New Request</button>
        </div>
      </div>

      {loading ? (
        <div className="loading"><span className="spinner dark" /> Loading…</div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>#</th><th>Patient</th><th>Blood</th><th>City</th><th>Hospital</th><th>Units</th><th>Priority</th><th>Status</th><th>Accepted By</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {requests.length === 0 ? (
                <tr><td colSpan={10}>
                  <div className="empty"><div className="empty-icon">📋</div><h3>No requests yet</h3><p>Post a blood request to get started.</p></div>
                </td></tr>
              ) : requests.map((r, i) => (
                <tr key={r.id} className={r.is_emergency ? 'emergency-row' : r.status === 'accepted' ? 'accepted-row' : ''}>
                  <td style={{ color:'var(--gray-400)', fontSize:'0.77rem' }}>{i+1}</td>
                  <td><strong>{r.patient_name}</strong></td>
                  <td><span className="blood-badge">{r.blood_group}</span></td>
                  <td>{r.city}</td>
                  <td style={{ maxWidth:140, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{r.hospital}</td>
                  <td style={{ textAlign:'center' }}>{r.units}</td>
                  <td>{urgencyBadge(r)}</td>
                  <td>
                    <span className={`badge ${r.status === 'accepted' ? 'badge-green' : r.status === 'open' ? 'badge-orange' : 'badge-gray'}`}>
                      {r.status}
                    </span>
                  </td>
                  <td style={{ fontWeight: r.accepted_by_name ? 600 : 400, color: r.accepted_by_name ? 'var(--green-dark)' : 'var(--gray-400)' }}>
                    {r.accepted_by_name || '—'}
                  </td>
                  <td>
                    <div style={{ display:'flex', gap:'0.35rem', flexWrap:'wrap' }}>
                      <button className="btn btn-success btn-sm" onClick={() => setMatchId(r.id)} title="View matched donors">🔍 Match</button>
                      {r.status === 'open' && <button className="btn btn-secondary btn-sm" onClick={() => toggleStatus(r)}>Close</button>}
                      <button className="btn btn-danger btn-sm" onClick={() => del(r.id)}>Del</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showForm && (
        <Modal title="New Blood Request" onClose={() => setShowForm(false)}>
          <RequestForm onClose={() => setShowForm(false)} loading={submitting} onSubmit={f => submit(f, false)} />
        </Modal>
      )}
      {showEmg && (
        <Modal title="🚨 Emergency Blood Request" onClose={() => setShowEmg(false)}>
          <EmergencyForm onClose={() => setShowEmg(false)} loading={submitting} onSubmit={f => submit(f, true)} />
        </Modal>
      )}
      {matchId && <MatchModal requestId={matchId} onClose={() => setMatchId(null)} />}
    </div>
  );
}
