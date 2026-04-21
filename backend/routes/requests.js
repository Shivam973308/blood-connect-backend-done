/**
 * routes/requests.js
 * Blood request CRUD + matching + accept + email on accept
 *
 * Route order matters — static paths MUST come before /:id
 *   /emergency      before /:id
 *   /mine           before /:id
 *   /:id/accept     registered with full path (no conflict)
 *   /:id/match      registered with full path
 */

const express  = require('express');
const router   = express.Router();
const db       = require('../db');
const { authenticate, requireRole } = require('../middleware/auth');
const { notifyDonors, notifyReceiverOnAccept } = require('../services/emailService');

// ── Blood group compatibility map ─────────────────────────────────────────────
const COMPATIBLE = {
  'O-':  ['O-'],
  'O+':  ['O-','O+'],
  'A-':  ['O-','A-'],
  'A+':  ['O-','O+','A-','A+'],
  'B-':  ['O-','B-'],
  'B+':  ['O-','O+','B-','B+'],
  'AB-': ['O-','A-','B-','AB-'],
  'AB+': ['O-','O+','A-','A+','B-','B+','AB-','AB+'],
};

function findMatchedDonors(blood_group, preferCity) {
  const groups = COMPATIBLE[blood_group] || [blood_group];
  const ph = groups.map(() => '?').join(',');
  const donors = db.prepare(
    `SELECT * FROM donors WHERE blood_group IN (${ph}) AND available = 1`
  ).all(...groups);
  return donors.sort((a, b) => {
    const ac = a.city.toLowerCase() === preferCity.toLowerCase() ? 0 : 1;
    const bc = b.city.toLowerCase() === preferCity.toLowerCase() ? 0 : 1;
    return ac - bc;
  });
}

// ── GET /api/requests/mine — RECEIVER sees their own requests ─────────────────
// MUST be before /:id to prevent "mine" being treated as an ID
router.get('/mine', authenticate, requireRole('receiver'), (req, res) => {
  try {
    const reqs = db.prepare(
      'SELECT * FROM requests WHERE user_id = ? ORDER BY created_at DESC'
    ).all(req.user.id);
    res.json(reqs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── POST /api/requests/emergency — RECEIVER only ──────────────────────────────
// MUST be before /:id
router.post('/emergency', authenticate, requireRole('receiver'), async (req, res) => {
  const { patient_name, blood_group, city, hospital, phone, units } = req.body;
  if (!patient_name || !blood_group || !city || !hospital || !phone)
    return res.status(400).json({ error: 'All fields are required' });

  try {
    const receiver = db.prepare('SELECT email FROM users WHERE id = ?').get(req.user.id);
    const result = db.prepare(
      `INSERT INTO requests
        (patient_name, blood_group, city, hospital, phone, units, urgency, is_emergency, receiver_email, user_id)
       VALUES (?, ?, ?, ?, ?, ?, 'critical', 1, ?, ?)`
    ).run(patient_name, blood_group, city, hospital, phone, units || 1, receiver?.email || '', req.user.id);

    const newReq = db.prepare('SELECT * FROM requests WHERE id = ?').get(result.lastInsertRowid);
    const matched = findMatchedDonors(blood_group, city);

    notifyDonors(matched, newReq, true).catch(console.error);
    res.status(201).json({ ...newReq, matched_count: matched.length });
  } catch (err) {
    console.error('POST /emergency error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ── GET /api/requests — DONOR browses all open requests ──────────────────────
router.get('/', authenticate, requireRole('donor'), (req, res) => {
  const { blood_group, city, sort } = req.query;
  let query  = "SELECT * FROM requests WHERE status = 'open'";
  const params = [];

  if (blood_group) { query += ' AND blood_group = ?'; params.push(blood_group); }
  if (city)        { query += ' AND city LIKE ?';     params.push(`%${city}%`); }

  query += sort === 'emergency'
    ? ' ORDER BY is_emergency DESC, created_at DESC'
    : ' ORDER BY created_at DESC';

  try {
    res.json(db.prepare(query).all(...params));
  } catch (err) {
    console.error('GET /requests error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ── POST /api/requests — RECEIVER creates a request ──────────────────────────
router.post('/', authenticate, requireRole('receiver'), async (req, res) => {
  const { patient_name, blood_group, city, hospital, phone, units, urgency } = req.body;
  if (!patient_name || !blood_group || !city || !hospital || !phone)
    return res.status(400).json({ error: 'All fields are required' });

  try {
    const receiver = db.prepare('SELECT email FROM users WHERE id = ?').get(req.user.id);
    const result = db.prepare(
      `INSERT INTO requests
        (patient_name, blood_group, city, hospital, phone, units, urgency, is_emergency, receiver_email, user_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`
    ).run(patient_name, blood_group, city, hospital, phone, units || 1, urgency || 'normal', receiver?.email || '', req.user.id);

    const newReq = db.prepare('SELECT * FROM requests WHERE id = ?').get(result.lastInsertRowid);
    const matched = findMatchedDonors(blood_group, city);

    notifyDonors(matched, newReq, false).catch(console.error);
    res.status(201).json({ ...newReq, matched_count: matched.length });
  } catch (err) {
    console.error('POST /requests error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ── POST /api/requests/:id/accept — DONOR accepts a request ──────────────────
router.post('/:id/accept', authenticate, requireRole('donor'), async (req, res) => {
  try {
    const request = db.prepare('SELECT * FROM requests WHERE id = ?').get(req.params.id);
    if (!request)
      return res.status(404).json({ error: 'Request not found' });
    if (request.status !== 'open')
      return res.status(400).json({ error: 'This request has already been accepted or closed' });

    // Get donor's full profile for email
    const donorProfile = db.prepare('SELECT * FROM donors WHERE user_id = ?').get(req.user.id) || {
      name: req.user.name, phone: '', blood_group: '', city: req.user.city || ''
    };

    // Mark as accepted
    db.prepare(
      `UPDATE requests
       SET status = 'accepted',
           accepted_by_donor_id = ?,
           accepted_by_name = ?,
           accepted_at = CURRENT_TIMESTAMP
       WHERE id = ?`
    ).run(req.user.id, req.user.name, req.params.id);

    const updated = db.prepare('SELECT * FROM requests WHERE id = ?').get(req.params.id);

    // Email the receiver
    if (request.receiver_email) {
      notifyReceiverOnAccept(request.receiver_email, request, donorProfile).catch(console.error);
    }

    res.json({ message: 'Request accepted successfully!', request: updated });
  } catch (err) {
    console.error('POST /:id/accept error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ── GET /api/requests/:id/match — RECEIVER sees matched donors ────────────────
router.get('/:id/match', authenticate, requireRole('receiver'), (req, res) => {
  try {
    const request = db.prepare('SELECT * FROM requests WHERE id = ?').get(req.params.id);
    if (!request) return res.status(404).json({ error: 'Request not found' });
    res.json({ request, matched_donors: findMatchedDonors(request.blood_group, request.city) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── PUT /api/requests/:id — RECEIVER updates their request ───────────────────
router.put('/:id', authenticate, requireRole('receiver'), (req, res) => {
  const { status, urgency } = req.body;
  try {
    const existing = db.prepare('SELECT * FROM requests WHERE id = ?').get(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Request not found' });

    db.prepare('UPDATE requests SET status = ?, urgency = ? WHERE id = ?')
      .run(status ?? existing.status, urgency ?? existing.urgency, req.params.id);
    res.json(db.prepare('SELECT * FROM requests WHERE id = ?').get(req.params.id));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── DELETE /api/requests/:id — RECEIVER deletes own request ──────────────────
router.delete('/:id', authenticate, requireRole('receiver'), (req, res) => {
  try {
    const result = db.prepare('DELETE FROM requests WHERE id = ? AND user_id = ?')
      .run(req.params.id, req.user.id);
    if (result.changes === 0)
      return res.status(404).json({ error: 'Request not found or not yours' });
    res.json({ message: 'Request deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
