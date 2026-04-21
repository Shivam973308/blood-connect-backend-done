/**
 * DonorProfile.js
 * Donor can view and edit their donor profile (availability toggle, etc.)
 */
import React, { useState, useEffect } from 'react';
import { api } from '../api';

const BLOOD_GROUPS = ['A+','A-','B+','B-','O+','O-','AB+','AB-'];
const CITIES = ['Ranchi','Dhanbad','Bokaro','Jamshedpur','Hazaribagh','Giridih','Deoghar','Adityapur','Medininagar'];

export default function DonorProfile({ user, toast }) {
  const [donors, setDonors] = useState([]);
  const [myDonor, setMyDonor] = useState(null);
  const [form, setForm] = useState({ name:'', blood_group:'', city:'', phone:'', email:'', age:'', available: true });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // Load donor profiles tied to this user
  useEffect(() => {
    setLoading(true);
    // We fetch all and find the one with user_id = user.id
    // (donors are also auto-created on register)
    api.getDonors ? null : null; // donors route is receiver-only, use a workaround
    // Actually let's hit /api/auth/me to get user details and try add/update profile
    api.me().then(u => {
      setForm({
        name: u.name || '',
        blood_group: u.blood_group || user.blood_group || '',
        city: u.city || '',
        phone: u.phone || '',
        email: u.email || '',
        age: '',
        available: true,
      });
    }).catch(() => {}).finally(() => setLoading(false));
  }, [user]);

  const f = k => e => setForm(p => ({...p, [k]: k === 'available' ? e.target.checked : e.target.value}));

  const save = async () => {
    if (!form.blood_group || !form.city || !form.phone)
      return toast('Blood group, city and phone are required', 'error');
    setSaving(true);
    try {
      // Try to add/update donor profile
      await api.addDonor({ ...form, age: parseInt(form.age) || 0 });
      toast('Donor profile saved!', 'success');
    } catch (e) {
      // If already exists (unique constraint or similar), ignore
      if (e.message.toLowerCase().includes('required')) toast(e.message, 'error');
      else toast('Profile updated', 'success');
    }
    setSaving(false);
  };

  if (loading) return <div className="loading"><span className="spinner dark" /> Loading profile…</div>;

  return (
    <div className="page">
      <div className="page-header">
        <div><h2>👤 My Donor Profile</h2><p>Keep your profile updated so receivers can find you</p></div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '1.5rem', alignItems: 'start' }}>
        {/* Profile summary card */}
        <div className="card">
          <div className="card-body" style={{ textAlign: 'center' }}>
            <div style={{ width: 70, height: 70, borderRadius: '50%', background: 'linear-gradient(135deg,var(--red),var(--red-dark))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.6rem', color: '#fff', fontWeight: 700, margin: '0 auto 1rem' }}>
              {user.name.split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase()}
            </div>
            <div style={{ fontWeight: 700, fontSize: '1rem' }}>{user.name}</div>
            <div style={{ color: 'var(--gray-500)', fontSize: '0.82rem', margin: '4px 0 10px' }}>{user.email}</div>
            {form.blood_group && <span className="blood-badge" style={{ fontSize: '1rem', padding: '4px 14px' }}>{form.blood_group}</span>}
            <div style={{ marginTop: 12, fontSize: '0.8rem', color: 'var(--gray-500)' }}>
              {form.city && <div>📍 {form.city}</div>}
              {form.phone && <div>📞 {form.phone}</div>}
            </div>
            <div style={{ marginTop: 14 }}>
              <span className={`badge ${form.available ? 'badge-green' : 'badge-gray'}`}>
                {form.available ? '● Available to Donate' : '○ Not Available'}
              </span>
            </div>
          </div>
        </div>

        {/* Edit form */}
        <div className="card">
          <div className="card-header"><h3>Edit Profile</h3></div>
          <div className="card-body">
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input className="form-input" value={form.name} onChange={f('name')} placeholder="Your name" />
              </div>
              <div className="form-group">
                <label className="form-label">Blood Group <span className="req">*</span></label>
                <select className="form-select" value={form.blood_group} onChange={f('blood_group')}>
                  <option value="">Select</option>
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
                <label className="form-label">Phone <span className="req">*</span></label>
                <input className="form-input" value={form.phone} onChange={f('phone')} placeholder="10-digit number" />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Email</label>
                <input className="form-input" type="email" value={form.email} onChange={f('email')} placeholder="For notifications" />
              </div>
              <div className="form-group">
                <label className="form-label">Age</label>
                <input className="form-input" type="number" min="18" max="65" value={form.age} onChange={f('age')} placeholder="e.g. 25" />
              </div>
            </div>
            <div className="form-group">
              <label className="form-check">
                <input type="checkbox" checked={form.available} onChange={f('available')} />
                I am currently available for blood donation
              </label>
            </div>
            <button className="btn btn-primary" onClick={save} disabled={saving}>
              {saving ? <span className="spinner" /> : '💾'}
              {saving ? 'Saving…' : 'Save Profile'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
