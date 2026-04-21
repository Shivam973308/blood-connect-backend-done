require('dotenv').config();
const express = require('express');
const cors    = require('cors');
const db      = require('./db');

const app  = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: ['http://localhost:3000','http://127.0.0.1:3000'], credentials: true }));
app.use(express.json({ limit: '10mb' }));

// Routes
app.use('/api/auth',       require('./routes/auth'));
app.use('/api/donors',     require('./routes/donors'));
app.use('/api/requests',   require('./routes/requests'));
app.use('/api/bloodbanks', require('./routes/bloodbanks'));

// Stats (no role guard — used by both dashboards)
const { authenticate } = require('./middleware/auth');
app.get('/api/stats', authenticate, (req, res) => {
  try {
    res.json({
      totalDonors:     db.prepare('SELECT COUNT(*) as c FROM donors').get().c,
      availableDonors: db.prepare('SELECT COUNT(*) as c FROM donors WHERE available=1').get().c,
      totalRequests:   db.prepare('SELECT COUNT(*) as c FROM requests').get().c,
      openRequests:    db.prepare("SELECT COUNT(*) as c FROM requests WHERE status='open'").get().c,
      emergencies:     db.prepare("SELECT COUNT(*) as c FROM requests WHERE is_emergency=1 AND status='open'").get().c,
      acceptedRequests:db.prepare("SELECT COUNT(*) as c FROM requests WHERE status='accepted'").get().c,
      byBloodGroup:    db.prepare('SELECT blood_group, COUNT(*) as count FROM donors GROUP BY blood_group ORDER BY count DESC').all(),
    });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/api/health', (req, res) => {
  try {
    res.json({ status:'ok', donors: db.prepare('SELECT COUNT(*) as c FROM donors').get().c, ts: new Date().toISOString() });
  } catch (err) { res.status(500).json({ status:'error', message: err.message }); }
});

app.get('/', (req, res) => res.json({ message: 'BloodConnect API v3 ✅' }));

app.use((err, req, res, next) => {
  console.error('Server error:', err.message);
  res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`\n🩸  BloodConnect v3 running at http://localhost:${PORT}`);
  console.log(`💚  Health: http://localhost:${PORT}/api/health\n`);
});
