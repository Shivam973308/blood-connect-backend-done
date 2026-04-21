/**
 * api.js — Centralised API layer for BloodConnect v3
 */

const BASE = 'http://localhost:5000/api';

function token() { return localStorage.getItem('bc_token'); }

async function req(method, path, body) {
  const ctrl = new AbortController();
  const tid   = setTimeout(() => ctrl.abort(), 15000);
  try {
    const res = await fetch(`${BASE}${path}`, {
      method,
      signal: ctrl.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(token() ? { Authorization: `Bearer ${token()}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    clearTimeout(tid);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
    return data;
  } catch (e) {
    clearTimeout(tid);
    if (e.name === 'AbortError') throw new Error('Request timed out — is the backend running?');
    throw e;
  }
}

export const api = {
  // Auth
  register:   (d) => req('POST', '/auth/register', d),
  login:      (d) => req('POST', '/auth/login', d),
  me:         ()  => req('GET',  '/auth/me'),

  // Donors (receiver browsing)
  getDonors:  (p = {}) => req('GET', `/donors?${new URLSearchParams(p)}`),
  addDonor:   (d)      => req('POST', '/donors', d),
  updateDonor:(id, d)  => req('PUT',  `/donors/${id}`, d),
  deleteDonor:(id)     => req('DELETE',`/donors/${id}`),
  importDonors:(d)     => req('POST', '/donors/import/bulk', d),

  // Requests (donor browsing + accept)
  getRequests:    (p = {}) => req('GET', `/requests?${new URLSearchParams(p)}`),
  getMyRequests:  ()       => req('GET', '/requests/mine'),
  addRequest:     (d)      => req('POST', '/requests', d),
  addEmergency:   (d)      => req('POST', '/requests/emergency', d),
  updateRequest:  (id, d)  => req('PUT',  `/requests/${id}`, d),
  deleteRequest:  (id)     => req('DELETE',`/requests/${id}`),
  acceptRequest:  (id)     => req('POST', `/requests/${id}/accept`),
  matchDonors:    (id)     => req('GET',  `/requests/${id}/match`),

  // Blood Banks
  getBloodBanks: (p = {}) => req('GET', `/bloodbanks?${new URLSearchParams(p)}`),

  // Stats
  getStats: () => req('GET', '/stats'),
};
