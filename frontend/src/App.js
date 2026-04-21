/**
 * App.js — BloodConnect v3
 * Role-based routing: donor and receiver see completely different UIs.
 */
import React, { useState, useEffect } from 'react';
import { api } from './api';

// Shared components
import Navbar from './components/Navbar';
import ToastContainer, { useToast } from './components/Toast';

// Pages
import AuthPage         from './pages/AuthPage';
import DonorDashboard   from './pages/DonorDashboard';
import DonorRequests    from './pages/DonorRequests';
import DonorProfile     from './pages/DonorProfile';
import ReceiverDashboard from './pages/ReceiverDashboard';
import ReceiverRequests  from './pages/ReceiverRequests';
import FindDonors        from './pages/FindDonors';
import BloodBanks        from './pages/BloodBanks';

export default function App() {
  const [user,    setUser]    = useState(null);
  const [page,    setPage]    = useState('dashboard');
  const [booting, setBooting] = useState(true);
  const { toasts, toast, remove } = useToast();

  // Restore session on mount
  useEffect(() => {
    const token = localStorage.getItem('bc_token');
    if (token) {
      api.me()
        .then(u => { setUser(u); document.body.className = `role-${u.role}`; })
        .catch(() => localStorage.removeItem('bc_token'))
        .finally(() => setBooting(false));
    } else {
      setBooting(false);
    }
  }, []);

  const onLogin = (u) => {
    setUser(u);
    setPage('dashboard');
    document.body.className = `role-${u.role}`;
  };

  const onLogout = () => {
    localStorage.removeItem('bc_token');
    setUser(null);
    setPage('dashboard');
    document.body.className = '';
  };

  if (booting) {
    return (
      <div style={{ minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', flexDirection:'column', gap:12, color:'var(--gray-500)' }}>
        <div style={{ fontSize:'2.5rem' }}>🩸</div>
        <div style={{ fontFamily:'Poppins,sans-serif', fontWeight:600 }}>BloodConnect</div>
        <div style={{ fontSize:'0.85rem' }}>Loading…</div>
      </div>
    );
  }

  if (!user) return <AuthPage onLogin={onLogin} />;

  // ── Donor routing ──────────────────────────────────────────────────────────
  const renderDonor = () => {
    switch (page) {
      case 'dashboard':  return <DonorDashboard user={user} />;
      case 'requests':   return <DonorRequests  user={user} toast={toast} />;
      case 'profile':    return <DonorProfile   user={user} toast={toast} />;
      case 'bloodbanks': return <BloodBanks />;
      default:           return <DonorDashboard user={user} />;
    }
  };

  // ── Receiver routing ───────────────────────────────────────────────────────
  const renderReceiver = () => {
    switch (page) {
      case 'dashboard':   return <ReceiverDashboard user={user} setPage={setPage} />;
      case 'my-requests': return <ReceiverRequests  user={user} toast={toast} />;
      case 'donors':      return <FindDonors         user={user} toast={toast} />;
      case 'bloodbanks':  return <BloodBanks />;
      default:            return <ReceiverDashboard  user={user} setPage={setPage} />;
    }
  };

  return (
    <>
      <Navbar user={user} page={page} setPage={setPage} onLogout={onLogout} />
      <main>
        {user.role === 'donor'    && renderDonor()}
        {user.role === 'receiver' && renderReceiver()}
      </main>
      <ToastContainer toasts={toasts} remove={remove} />
    </>
  );
}
