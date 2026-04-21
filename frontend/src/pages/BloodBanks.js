import React, { useState, useEffect } from 'react';
import { api } from '../api';

const CITIES = ['Ranchi','Dhanbad','Bokaro','Jamshedpur','Hazaribagh'];

export default function BloodBanks() {
  const [banks,  setBanks]  = useState([]);
  const [city,   setCity]   = useState('');

  useEffect(() => { api.getBloodBanks().then(setBanks).catch(() => {}); }, []);

  const filtered = banks.filter(b => !city || b.city.toLowerCase().includes(city.toLowerCase()));

  return (
    <div className="page">
      <div className="page-header">
        <div><h2>🏥 Blood Banks</h2><p>Registered blood banks across Jharkhand with current stock</p></div>
      </div>
      <div className="search-panel">
        <div className="search-row">
          <div className="form-group">
            <label className="form-label">Filter by City</label>
            <select className="form-select" value={city} onChange={e => setCity(e.target.value)}>
              <option value="">All Cities</option>
              {CITIES.map(c => <option key={c}>{c}</option>)}
            </select>
          </div>
          <button className="btn btn-secondary btn-sm" onClick={() => setCity('')}>Clear</button>
        </div>
      </div>
      <div className="bank-grid">
        {filtered.map(b => (
          <div key={b.id} className="bank-card">
            <div className="bank-card-head">
              <h3>{b.name}</h3>
              <p>📍 {b.address} &nbsp;|&nbsp; 📞 {b.phone}</p>
            </div>
            <div className="bank-stock">
              {Object.entries(b.stock).map(([bg, n]) => (
                <div key={bg} className="stock-item">
                  <div className="stock-bg">{bg}</div>
                  <div className="stock-n">{n}</div>
                  <div className="stock-u">units</div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
