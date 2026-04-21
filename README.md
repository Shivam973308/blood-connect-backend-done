# 🩸 BloodConnect v3 — Role-Based Blood Donation System
### SQLite + Node.js + React | College Project Demo

---

## 📁 Project Structure (29 files)

```
bloodconnect-v3/
├── backend/
│   ├── middleware/
│   │   └── auth.js              # JWT verify + requireRole() guard
│   ├── routes/
│   │   ├── auth.js              # Register (with role), Login, Me
│   │   ├── donors.js            # CRUD — receiver-only read, donor-only write
│   │   ├── requests.js          # CRUD + accept + emergency + match
│   │   └── bloodbanks.js        # Mock blood bank data
│   ├── services/
│   │   └── emailService.js      # Nodemailer — donor alerts + accept notification
│   ├── db.js                    # SQLite schema (v3: role, blood_group, accepted_by)
│   ├── server.js                # Express app
│   ├── package.json
│   └── .env                     # JWT_SECRET + optional SMTP config
├── frontend/
│   ├── public/index.html        # Poppins font
│   └── src/
│       ├── components/
│       │   ├── Modal.js         # Reusable modal
│       │   ├── Navbar.js        # Role-aware navigation
│       │   └── Toast.js         # Toast notification system
│       ├── pages/
│       │   ├── AuthPage.js      # Login/Register with role picker cards
│       │   ├── DonorDashboard.js
│       │   ├── DonorRequests.js # Browse + filter + accept requests
│       │   ├── DonorProfile.js  # Manage donor profile
│       │   ├── ReceiverDashboard.js
│       │   ├── ReceiverRequests.js # Create requests + emergency + match donors
│       │   ├── FindDonors.js    # Read-only donor browser (receiver only)
│       │   └── BloodBanks.js    # Blood bank listings
│       ├── App.js               # Role-based routing
│       ├── api.js               # All API calls
│       ├── index.js
│       └── index.css            # Full modern styling (Poppins)
├── database/
│   └── donors.json              # Sample seed data (auto-loaded on first run)
└── package.json                 # Root: runs both servers
```

---

## 🚀 Setup & Run

### Step 1 — Install
```bash
# From the bloodconnect-v3/ folder:
npm install                        # root (installs concurrently)
cd backend && npm install && cd ..
cd frontend && npm install && cd ..
```

### Step 2 — Run both servers
```bash
npm run dev
```
- **Backend** → http://localhost:5000
- **Frontend** → http://localhost:3000

### Health check
Open http://localhost:5000/api/health — should return `{ "status": "ok", "donors": 10 }`

---

## ✨ v3 Features

### Role System
| | Donor 🩸 | Receiver 🏥 |
|---|---|---|
| Register with | Name, email, password, blood group, city | Name, email, password, city |
| Dashboard | Stats + emergency alert | My requests summary |
| Browse requests | ✅ Full list with filters | ❌ Cannot see donor list |
| Accept request | ✅ One-click accept | ❌ |
| Create requests | ❌ | ✅ Normal + Emergency |
| Find donors | ❌ | ✅ Read-only cards |
| Blood banks | ✅ | ✅ |

### Accept Request Flow
1. Donor clicks **Accept Request** on a blood request card
2. Request is marked `accepted` — no other donor can accept it
3. Receiver gets an email with donor name, phone, blood group, city
4. Accepted card turns green in the donor's view

### Emergency Request
- Receiver clicks **🚨 Emergency** button
- Request marked `is_emergency = 1`, urgency = "critical"
- Email sent to ALL compatible donors immediately
- Emergency requests float to top when sorted by "Emergency First"
- Red pulsing banner shown on donor dashboard

### Email Notifications
- **On request created** — matching donors notified (Ethereal demo by default)
- **On emergency** — all compatible donors notified instantly
- **On donor accepts** — receiver notified with full donor contact details

### Filtering & Search (Donor view)
- Quick text search (patient name, hospital, city)
- Filter by blood group
- Filter by city
- Sort: Latest First / Emergency First

---

## 📧 Email Setup

### Demo mode (default — no config needed)
Auto-creates Ethereal test account. Check terminal for preview URL after any request.
Visit https://ethereal.email/messages to read sent emails.

### Real SMTP (optional)
Edit `backend/.env`:
```
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your@gmail.com
SMTP_PASS=your_app_password
```
For Gmail: generate an App Password at https://myaccount.google.com/apppasswords

---

## 🔌 API Reference

| Method | Endpoint | Role | Description |
|--------|----------|------|-------------|
| POST | /api/auth/register | Public | Register with role |
| POST | /api/auth/login | Public | Login |
| GET  | /api/auth/me | Any | Current user |
| GET  | /api/donors?city=&blood_group= | Receiver | Search donors |
| POST | /api/donors | Donor | Add donor profile |
| PUT  | /api/donors/:id | Donor | Update profile |
| GET  | /api/requests?blood_group=&city=&sort= | Donor | Browse open requests |
| GET  | /api/requests/mine | Receiver | My requests |
| POST | /api/requests | Receiver | Create request |
| POST | /api/requests/emergency | Receiver | Emergency request |
| POST | /api/requests/:id/accept | Donor | Accept request |
| GET  | /api/requests/:id/match | Receiver | See matched donors |
| GET  | /api/bloodbanks | Any | Blood bank list |
| GET  | /api/stats | Any | Dashboard stats |
| GET  | /api/health | Public | Health check |

---

## 🛡️ Access Control

Backend enforces role via `requireRole()` middleware on every protected route.
Frontend hides role-inappropriate nav items and pages entirely.

- Donors hitting receiver-only endpoints → **403 Forbidden**
- Receivers hitting donor-only endpoints → **403 Forbidden**
- Unauthenticated users → **401 Unauthorized**

---

## 🩸 Blood Compatibility

| Patient needs | Compatible donors |
|---|---|
| O- | O- |
| O+ | O-, O+ |
| A- | O-, A- |
| A+ | O-, O+, A-, A+ |
| B- | O-, B- |
| B+ | O-, O+, B-, B+ |
| AB- | O-, A-, B-, AB- |
| AB+ | All groups (Universal Recipient) |
