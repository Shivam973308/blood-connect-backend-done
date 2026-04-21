import React, { useState } from 'react';
import { api } from '../api';

const BLOOD_GROUPS = ['A+','A-','B+','B-','O+','O-','AB+','AB-'];
const CITIES = ['Ranchi','Dhanbad','Bokaro','Jamshedpur','Hazaribagh','Giridih','Deoghar','Adityapur','Medininagar'];

export default function AuthPage({ onLogin }) {
  const [tab,  setTab]  = useState('login');
  const [role, setRole] = useState(''); // 'donor' | 'receiver'
  const [form, setForm] = useState({ name:'', email:'', password:'', city:'', phone:'', blood_group:'' });
  const [errs, setErrs] = useState({});
  const [apiErr, setApiErr] = useState('');
  const [loading, setLoading] = useState(false);

  const f = k => e => { setForm(p => ({...p, [k]: e.target.value})); setErrs(p => ({...p, [k]:''})); };

  const validate = () => {
    const e = {};
    if (!role) { e.role = 'Please select your role'; }
    if (tab === 'register' && !form.name.trim()) e.name = 'Name required';
    if (!form.email.includes('@')) e.email = 'Valid email required';
    if (form.password.length < 6)  e.password = 'Min. 6 characters';
    if (tab === 'register' && role === 'donor' && !form.blood_group) e.blood_group = 'Blood group required for donors';
    setErrs(e);
    return Object.keys(e).length === 0;
  };

  const submit = async () => {
    if (!validate()) return;
    setApiErr(''); setLoading(true);
    try {
      const payload = tab === 'login'
        ? { email: form.email, password: form.password }
        : { ...form, role };
      const res = tab === 'login' ? await api.login(payload) : await api.register(payload);
      localStorage.setItem('bc_token', res.token);
      onLogin(res.user);
    } catch (e) { setApiErr(e.message); }
    setLoading(false);
  };

  const switchTab = t => { setTab(t); setApiErr(''); setErrs({}); };

  const visualContent = role === 'receiver'
    ? { icon: '🏥', title: 'Need Blood?', desc: 'Find compatible donors near you instantly. Post a request and get matched in seconds.' }
    : role === 'donor'
    ? { icon: '🩸', title: 'Save Lives', desc: 'Your blood donation can save up to 3 lives. Register as a donor and help those in need.' }
    : { icon: '🩸', title: 'BloodConnect', desc: 'Connecting blood donors with those in need across Jharkhand. Every drop counts.' };

  return (
    <div className="auth-page">
      {/* Left Visual Panel */}
      <div className={`auth-visual ${role || 'donor'}`}>
        <div className="auth-visual-inner">
          <div className="auth-visual-icon">{visualContent.icon}</div>
          <h1>{visualContent.title}</h1>
          <p>{visualContent.desc}</p>
          <div className="auth-visual-badges">
            <div className="auth-badge"><div className="num">500+</div><div className="lbl">Donors</div></div>
            <div className="auth-badge"><div className="num">8</div><div className="lbl">Blood Types</div></div>
            <div className="auth-badge"><div className="num">24/7</div><div className="lbl">Available</div></div>
          </div>
        </div>
      </div>

      {/* Right Form Panel */}
      <div className="auth-form-side">
        <div className="auth-form-box">
          <h2>{tab === 'login' ? 'Welcome back' : 'Create account'}</h2>
          <p>{tab === 'login' ? 'Sign in to your BloodConnect account.' : 'Join BloodConnect and make a difference.'}</p>

          {/* Tab Switch */}
          <div className="auth-tabs">
            <button className={`auth-tab ${tab==='login' ? `active ${role||'donor'}` : ''}`} onClick={() => switchTab('login')}>Sign In</button>
            <button className={`auth-tab ${tab==='register' ? `active ${role||'donor'}` : ''}`} onClick={() => switchTab('register')}>Register</button>
          </div>

          {apiErr && <div className="auth-err">⚠ {apiErr}</div>}
          {errs.role && <div className="auth-err">⚠ {errs.role}</div>}

          {/* Role Picker — shown on both login and register */}
          <div style={{ marginBottom: '1.25rem' }}>
            <div className="form-label" style={{ marginBottom: 8 }}>I am a… <span className="req">*</span></div>
            <div className="role-picker">
              <div className={`role-card ${role==='donor' ? 'selected donor' : ''}`} onClick={() => setRole('donor')}>
                <div className="role-card-icon">🩸</div>
                <div className="role-card-title">Donor</div>
                <div className="role-card-desc">I want to donate blood</div>
              </div>
              <div className={`role-card ${role==='receiver' ? 'selected receiver' : ''}`} onClick={() => setRole('receiver')}>
                <div className="role-card-icon">🏥</div>
                <div className="role-card-title">Receiver</div>
                <div className="role-card-desc">I need blood for a patient</div>
              </div>
            </div>
          </div>

          {/* Register-only fields */}
          {tab === 'register' && (
            <div className="form-group">
              <label className="form-label">Full Name <span className="req">*</span></label>
              <input className={`form-input ${errs.name ? 'err' : ''}`} placeholder="Your full name" value={form.name} onChange={f('name')} />
              {errs.name && <div className="form-err">{errs.name}</div>}
            </div>
          )}

          <div className="form-group">
            <label className="form-label">Email Address <span className="req">*</span></label>
            <input className={`form-input ${errs.email ? 'err' : ''}`} type="email" placeholder="you@example.com" value={form.email} onChange={f('email')} />
            {errs.email && <div className="form-err">{errs.email}</div>}
          </div>

          <div className="form-group">
            <label className="form-label">Password <span className="req">*</span></label>
            <input className={`form-input ${errs.password ? 'err' : ''}`} type="password" placeholder="Min. 6 characters" value={form.password} onChange={f('password')} onKeyDown={e => e.key === 'Enter' && submit()} />
            {errs.password && <div className="form-err">{errs.password}</div>}
          </div>

          {/* Extra donor/receiver fields on register */}
          {tab === 'register' && (
            <>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">City</label>
                  <select className="form-select" value={form.city} onChange={f('city')}>
                    <option value="">Select city</option>
                    {CITIES.map(c => <option key={c}>{c}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input className="form-input" placeholder="10-digit number" value={form.phone} onChange={f('phone')} />
                </div>
              </div>

              {role === 'donor' && (
                <div className="form-group">
                  <label className="form-label">Blood Group <span className="req">*</span></label>
                  <select className={`form-select ${errs.blood_group ? 'err' : ''}`} value={form.blood_group} onChange={f('blood_group')}>
                    <option value="">Select blood group</option>
                    {BLOOD_GROUPS.map(g => <option key={g}>{g}</option>)}
                  </select>
                  {errs.blood_group && <div className="form-err">{errs.blood_group}</div>}
                </div>
              )}
            </>
          )}

          <button
            className={`btn btn-full ${role === 'receiver' ? 'btn-green' : 'btn-primary'}`}
            onClick={submit} disabled={loading}
          >
            {loading ? <span className="spinner" /> : null}
            {loading ? 'Please wait...' : tab === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </div>
      </div>
    </div>
  );
}
