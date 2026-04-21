/**
 * routes/auth.js
 * Register / Login / Me
 * v3: role ('donor'|'receiver') is required on register.
 * Donors also provide blood_group during registration.
 */

const express = require('express');
const router  = express.Router();
const bcrypt  = require('bcryptjs');
const jwt     = require('jsonwebtoken');
const db      = require('../db');
const { authenticate } = require('../middleware/auth');

const SECRET = process.env.JWT_SECRET || 'bloodconnect_v3_secret_2024';

function makeToken(user) {
  return jwt.sign(
    { id: user.id, name: user.name, email: user.email, role: user.role, city: user.city },
    SECRET,
    { expiresIn: '7d' }
  );
}

// POST /api/auth/register
router.post('/register', (req, res) => {
  const { name, email, password, role, city = '', phone = '', blood_group = '' } = req.body;

  if (!name || !email || !password)
    return res.status(400).json({ error: 'Name, email and password are required' });
  if (!['donor', 'receiver'].includes(role))
    return res.status(400).json({ error: 'Role must be "donor" or "receiver"' });
  if (role === 'donor' && !blood_group)
    return res.status(400).json({ error: 'Blood group is required for donors' });

  const hashed = bcrypt.hashSync(password, 10);
  try {
    const result = db.prepare(
      'INSERT INTO users (name, email, password, role, city, phone, blood_group) VALUES (?,?,?,?,?,?,?)'
    ).run(name, email, hashed, role, city, phone, blood_group);

    // If donor — also create their donor profile automatically
    if (role === 'donor' && city && phone) {
      try {
        db.prepare(
          'INSERT INTO donors (name, blood_group, city, phone, email, available, user_id) VALUES (?,?,?,?,?,1,?)'
        ).run(name, blood_group, city, phone, email, result.lastInsertRowid);
      } catch (_) { /* donor profile creation is non-fatal */ }
    }

    const user = db.prepare('SELECT id,name,email,role,city,phone,blood_group FROM users WHERE id=?')
                   .get(result.lastInsertRowid);
    res.json({ token: makeToken(user), user });
  } catch (e) {
    if (e.message.includes('UNIQUE')) return res.status(400).json({ error: 'Email already registered' });
    res.status(500).json({ error: e.message });
  }
});

// POST /api/auth/login
router.post('/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Email and password required' });

  const user = db.prepare('SELECT * FROM users WHERE email=?').get(email);
  if (!user || !bcrypt.compareSync(password, user.password))
    return res.status(400).json({ error: 'Invalid email or password' });

  const safe = { id: user.id, name: user.name, email: user.email, role: user.role,
                 city: user.city, phone: user.phone, blood_group: user.blood_group };
  res.json({ token: makeToken(safe), user: safe });
});

// GET /api/auth/me
router.get('/me', authenticate, (req, res) => {
  const user = db.prepare('SELECT id,name,email,role,city,phone,blood_group,created_at FROM users WHERE id=?')
                 .get(req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json(user);
});

module.exports = router;
