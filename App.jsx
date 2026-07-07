import React, { useState, useEffect } from 'react';
import './App.css';

const API_BASE = 'http://localhost:5000';

const initialFormState = {
  roomNumber: '',
  roomType: 'Single',
  price: '',
  status: 'Available',
  guestName: '',
  guestPhone: '',
  checkInDate: '',
  checkOutDate: ''
};

export default function App() {
  const [rooms, setRooms] = useState([]);
  const [formData, setFormData] = useState(initialFormState);
  const [isEditing, setIsEditing] = useState(false);
  const [editId, setEditId] = useState(null);
  
  // Search and Filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('All'); // All, Available, Booked, Occupied
  
  // Notice & Feedback states
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  // Statistics
  const [stats, setStats] = useState({ total: 0, available: 0, booked: 0, occupied: 0 });

  // Load rooms on mount
  useEffect(() => {
    fetchRooms();
  }, []);

  // Compute stats whenever the master rooms list changes
  useEffect(() => {
    const total = rooms.length;
    const available = rooms.filter(r => r.status === 'Available').length;
    const booked = rooms.filter(r => r.status === 'Booked').length;
    const occupied = rooms.filter(r => r.status === 'Occupied').length;
    setStats({ total, available, booked, occupied });
  }, [rooms]);

  const fetchRooms = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/rooms`);
      if (!res.ok) throw new Error('Failed to fetch rooms data.');
      const data = await res.json();
      setRooms(data);
    } catch (err) {
      showNotice(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const showNotice = (msg, type = 'success') => {
    if (type === 'error') {
      setError(msg);
      setSuccess('');
    } else {
      setSuccess(msg);
      setError('');
    }
    setTimeout(() => {
      setError('');
      setSuccess('');
    }, 4000);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  // Live client-side validations
  const validateForm = () => {
    if (!formData.roomNumber.trim()) return false;
    if (formData.roomNumber.length > 10) return false;
    if (parseFloat(formData.price) <= 0 || isNaN(formData.price)) return false;
    
    if (formData.guestPhone.trim() && !/^\d{10}$/.test(formData.guestPhone.trim())) {
      return false;
    }
    if (formData.checkInDate && formData.checkOutDate) {
      if (new Date(formData.checkOutDate) < new Date(formData.checkInDate)) return false;
    }
    return true;
  };

  const handleClear = () => {
    setFormData(initialFormState);
    setIsEditing(false);
    setEditId(null);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/rooms`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Something went sideways.');

      showNotice(data.message);
      handleClear();
      fetchRooms();
    } catch (err) {
      showNotice(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!validateForm() || !editId) return;

    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/rooms/${editId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Update failed.');

      showNotice(data.message);
      handleClear();
      fetchRooms();
    } catch (err) {
      showNotice(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleEditClick = (room) => {
    setFormData({
      roomNumber: room.roomNumber,
      roomType: room.roomType,
      price: room.price,
      status: room.status,
      guestName: room.guestName || '',
      guestPhone: room.guestPhone || '',
      checkInDate: room.checkInDate || '',
      checkOutDate: room.checkOutDate || ''
    });
    setIsEditing(true);
    setEditId(room.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you absolute sure you want to delete this room setup? 🚨')) return;

    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/rooms/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not delete room.');

      showNotice(data.message);
      if (editId === id) handleClear();
      fetchRooms();
    } catch (err) {
      showNotice(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  // Filtering and Searching Logic
  const filteredRooms = rooms.filter(room => {
    const matchesSearch = room.roomNumber.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFilter = activeFilter === 'All' || room.status === activeFilter;
    return matchesSearch && matchesFilter;
  });

  const isValid = validateForm();

  return (
    <div className="dashboard-container">
      <header className="dashboard-header">
        <h1>Grand Horizon Resort</h1>
        <p className="subtitle">Premium Management Console Dashboard</p>
      </header>

      {/* Notifications Banner */}
      {error && <div className="toast alert-error">⚠️ {error}</div>}
      {success && <div className="toast alert-success">✨ {success}</div>}

      {/* Statistics Panels */}
      <section className="stats-grid">
        <div className="stat-card total">
          <h3>Total Rooms</h3>
          <p className="stat-number">{stats.total}</p>
        </div>
        <div className="stat-card available">
          <h3>Available</h3>
          <p className="stat-number">{stats.available}</p>
        </div>
        <div className="stat-card booked">
          <h3>Booked</h3>
          <p className="stat-number">{stats.booked}</p>
        </div>
        <div className="stat-card occupied">
          <h3>Occupied</h3>
          <p className="stat-number">{stats.occupied}</p>
        </div>
      </section>

      {/* Dynamic Workflow Area */}
      <div className="main-layout">
        
        {/* Room Action Form */}
        <section className="form-wrapper glass-panel">
          <h2>{isEditing ? '⚡ Update Room Config' : '➕ Add Premium Room'}</h2>
          <form className="room-form">
            <div className="form-grid">
              <div className="input-group">
                <label>Room Number *</label>
                <input 
                  type="text" 
                  name="roomNumber" 
                  maxLength="10"
                  value={formData.roomNumber} 
                  onChange={handleInputChange} 
                  placeholder="e.g. 101-A"
                />
              </div>

              <div className="input-group">
                <label>Room Type *</label>
                <select name="roomType" value={formData.roomType} onChange={handleInputChange}>
                  <option value="Single">Single</option>
                  <option value="Double">Double</option>
                  <option value="Deluxe">Deluxe</option>
                  <option value="Suite">Suite</option>
                </select>
              </div>

              <div className="input-group">
                <label>Nightly Price ($) *</label>
                <input 
                  type="number" 
                  name="price" 
                  min="0.01" 
                  step="any"
                  value={formData.price} 
                  onChange={handleInputChange} 
                  placeholder="0.00"
                />
              </div>

              <div className="input-group">
                <label>Current Status *</label>
                <select name="status" value={formData.status} onChange={handleInputChange}>
                  <option value="Available">Available</option>
                  <option value="Booked">Booked</option>
                  <option value="Occupied">Occupied</option>
                </select>
              </div>

              <div className="input-group">
                <label>Guest Full Name</label>
                <input 
                  type="text" 
                  name="guestName" 
                  value={formData.guestName} 
                  onChange={handleInputChange} 
                  placeholder="John Doe"
                  disabled={formData.status === 'Available'}
                />
              </div>

              <div className="input-group">
                <label>Guest Phone (10 digits)</label>
                <input 
                  type="text" 
                  name="guestPhone" 
                  value={formData.guestPhone} 
                  onChange={handleInputChange} 
                  placeholder="1234567890"
                  disabled={formData.status === 'Available'}
                />
              </div>

              <div className="input-group">
                <label>Check-In Date</label>
                <input 
                  type="date" 
                  name="checkInDate" 
                  value={formData.checkInDate} 
                  onChange={handleInputChange} 
                  disabled={formData.status === 'Available'}
                />
              </div>

              <div className="input-group">
                <label>Check-Out Date</label>
                <input 
                  type="date" 
                  name="checkOutDate" 
                  value={formData.checkOutDate} 
                  onChange={handleInputChange} 
                  disabled={formData.status === 'Available'}
                />
              </div>
            </div>

            <div className="button-cluster">
              {!isEditing ? (
                <button 
                  type="submit" 
                  onClick={handleSave} 
                  className="btn btn-save" 
                  disabled={!isValid || loading}
                >
                  Save Room
                </button>
              ) : (
                <button 
                  type="submit" 
                  onClick={handleUpdate} 
                  className="btn btn-update" 
                  disabled={!isValid || loading}
                >
                  Update Info
                </button>
              )}
              <button type="button" onClick={handleClear} className="btn btn-clear">Clear Form</button>
            </div>
          </form>
        </section>

        {/* List View Filtering & Table */}
        <section className="table-wrapper glass-panel">
          <div className="table-controls">
            <div className="search-box">
              <input 
                type="text" 
                placeholder="🔍 Quick filter by room number..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            
            <div className="filter-tabs">
              {['All', 'Available', 'Booked', 'Occupied'].map((tab) => (
                <button
                  key={tab}
                  className={`tab-btn ${activeFilter === tab ? 'active' : ''}`}
                  onClick={() => setActiveFilter(tab)}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          {loading && <div className="loading-spinner-container"><div className="spinner"></div></div>}

          <div className="responsive-table-holder">
            <table className="luxury-table">
              <thead>
                <tr>
                  <th>Room No.</th>
                  <th>Type</th>
                  <th>Price</th>
                  <th>Status</th>
                  <th>Guest Profile</th>
                  <th>Phone</th>
                  <th>Check-In</th>
                  <th>Check-Out</th>
                  <th style={{ textAlign: 'center' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredRooms.length > 0 ? (
                  filteredRooms.map((room) => (
                    <tr key={room.id} className="table-row-animate">
                      <td className="bold-text">{room.roomNumber}</td>
                      <td>{room.roomType}</td>
                      <td className="price-tag">${parseFloat(room.price).toFixed(2)}</td>
                      <td>
                        <span className={`status-badge badge-${room.status.toLowerCase()}`}>
                          {room.status}
                        </span>
                      </td>
                      <td>{room.guestName || <span className="dim-text">—</span>}</td>
                      <td>{room.guestPhone || <span className="dim-text">—</span>}</td>
                      <td className="date-cell">{room.checkInDate || '—'}</td>
                      <td className="date-cell">{room.checkOutDate || '—'}</td>
                      <td className="action-cells">
                        <button onClick={() => handleEditClick(room)} className="row-btn edit-btn">Edit</button>
                        <button onClick={() => handleDelete(room.id)} className="row-btn delete-btn">Delete</button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="9" className="no-data-msg">No structured rooms fit the selected viewing parameters.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}