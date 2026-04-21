const express = require('express');
const router  = express.Router();

const BLOOD_BANKS = [
  { id:1, name:'Rajendra Institute Blood Bank', city:'Ranchi',      address:'Bariatu Road, Ranchi',   phone:'0651-2542200', stock:{'A+':12,'A-':4,'B+':8,'B-':2,'O+':15,'O-':5,'AB+':6,'AB-':1} },
  { id:2, name:'Bokaro General Hospital BB',    city:'Bokaro',      address:'Bokaro Steel City',      phone:'06542-233333', stock:{'A+':7,'A-':2,'B+':10,'B-':3,'O+':9,'O-':4,'AB+':3,'AB-':2} },
  { id:3, name:'Tata Main Hospital Blood Bank', city:'Jamshedpur',  address:'C Road, Bistupur',       phone:'0657-6629999', stock:{'A+':5,'A-':3,'B+':6,'B-':1,'O+':11,'O-':2,'AB+':4,'AB-':0} },
  { id:4, name:'PMCH Blood Bank',               city:'Dhanbad',     address:'Aam Bagan, Dhanbad',     phone:'0326-2300233', stock:{'A+':9,'A-':1,'B+':7,'B-':4,'O+':13,'O-':6,'AB+':2,'AB-':3} },
  { id:5, name:'HMC Blood Bank',                city:'Hazaribagh',  address:'Martindih, Hazaribagh',  phone:'06546-222274', stock:{'A+':3,'A-':1,'B+':5,'B-':0,'O+':7,'O-':2,'AB+':1,'AB-':0} },
];

router.get('/', (req, res) => {
  const { city } = req.query;
  const result = city
    ? BLOOD_BANKS.filter(b => b.city.toLowerCase().includes(city.toLowerCase()))
    : BLOOD_BANKS;
  res.json(result);
});

router.get('/:id', (req, res) => {
  const bank = BLOOD_BANKS.find(b => b.id === parseInt(req.params.id));
  if (!bank) return res.status(404).json({ error: 'Blood bank not found' });
  res.json(bank);
});

module.exports = router;
