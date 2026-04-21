/**
 * routes/donors.js
 * GET /api/donors        — receivers can browse; donors cannot
 * POST /api/donors       — donors only (or admin add)
 * PUT/DELETE /api/donors/:id — authenticated only
 * POST /api/donors/import/bulk — bulk import (MUST be above /:id)
 */

const express = require('express');
const router  = express.Router();
const db      = require('../db');
const { authenticate, requireRole } = require('../middleware/auth');

// GET /api/donors?city=&blood_group=&available=
// Receivers and public can search donors
router.get('/', authenticate, requireRole('receiver'), (req, res) => {
  const { blood_group, city, available } = req.query;
  let query  = 'SELECT * FROM donors WHERE 1=1';
  const params = [];

  if (blood_group) { query += ' AND blood_group = ?'; params.push(blood_group); }
  if (city)        { query += ' AND city LIKE ?';     params.push(`%${city}%`); }
  if (available !== undefined) {
    query += ' AND available = ?';
    params.push(available === 'true' ? 1 : 0);
  }
  query += ' ORDER BY created_at DESC';

  try { res.json(db.prepare(query).all(...params)); }
  catch (err) { res.status(500).json({ error: err.message }); }
});

// ── CRITICAL: /import/bulk BEFORE /:id ───────────────────────────────────────
router.post('/import/bulk', authenticate, (req, res) => {
  const donors = req.body;
  if (!Array.isArray(donors) || donors.length === 0)
    return res.status(400).json({ error: 'Expected a non-empty JSON array' });

  const VALID = ['A+','A-','B+','B-','O+','O-','AB+','AB-'];
  const errors = [];
  const valid  = [];

  donors.forEach((d, i) => {
    if (!d.name)                         errors.push(`Row ${i+1}: name required`);
    else if (!VALID.includes(d.blood_group)) errors.push(`Row ${i+1}: invalid blood_group`);
    else if (!d.city)                    errors.push(`Row ${i+1}: city required`);
    else if (!d.phone)                   errors.push(`Row ${i+1}: phone required`);
    else valid.push(d);
  });

  if (errors.length) return res.status(422).json({ error: 'Validation errors', details: errors, valid_count: valid.length });

  const ins = db.prepare('INSERT INTO donors (name,blood_group,city,phone,email,age,available) VALUES (?,?,?,?,?,?,?)');
  try {
    db.transaction(rows => rows.forEach(d =>
      ins.run(d.name.trim(), d.blood_group, d.city.trim(), d.phone.trim(),
              d.email||'', d.age||0, d.available?1:0)
    ))(valid);
    res.json({ message: `Imported ${valid.length} donors`, count: valid.length });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// POST /api/donors — only donors can register themselves
router.post('/', authenticate, requireRole('donor'), (req, res) => {
  const { name, blood_group, city, phone, email, age, available } = req.body;
  if (!name || !blood_group || !city || !phone)
    return res.status(400).json({ error: 'Name, blood_group, city and phone required' });

  try {
    const result = db.prepare(
      'INSERT INTO donors (name,blood_group,city,phone,email,age,available,user_id) VALUES (?,?,?,?,?,?,?,?)'
    ).run(name, blood_group, city, phone, email||'', age||0, available?1:0, req.user.id);
    res.status(201).json(db.prepare('SELECT * FROM donors WHERE id=?').get(result.lastInsertRowid));
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET /api/donors/:id
router.get('/:id', authenticate, (req, res) => {
  const donor = db.prepare('SELECT * FROM donors WHERE id=?').get(req.params.id);
  if (!donor) return res.status(404).json({ error: 'Donor not found' });
  res.json(donor);
});

// PUT /api/donors/:id — donor updates own profile
router.put('/:id', authenticate, requireRole('donor'), (req, res) => {
  const { name, blood_group, city, phone, email, age, available } = req.body;
  const donor = db.prepare('SELECT * FROM donors WHERE id=?').get(req.params.id);
  if (!donor) return res.status(404).json({ error: 'Donor not found' });

  db.prepare('UPDATE donors SET name=?,blood_group=?,city=?,phone=?,email=?,age=?,available=? WHERE id=?')
    .run(
      name        ?? donor.name,
      blood_group ?? donor.blood_group,
      city        ?? donor.city,
      phone       ?? donor.phone,
      email       ?? donor.email,
      age         ?? donor.age,
      available !== undefined ? (available?1:0) : donor.available,
      req.params.id
    );
  res.json(db.prepare('SELECT * FROM donors WHERE id=?').get(req.params.id));
});

// DELETE /api/donors/:id
router.delete('/:id', authenticate, requireRole('donor'), (req, res) => {
  const result = db.prepare('DELETE FROM donors WHERE id=?').run(req.params.id);
  if (result.changes === 0) return res.status(404).json({ error: 'Donor not found' });
  res.json({ message: 'Donor deleted' });
});

module.exports = router;
