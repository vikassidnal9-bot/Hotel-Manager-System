const express = require('express');
const cors = require('cors');
const Database = require('better-sqlite3');
const path = require('path');

const app = express();
const PORT = 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Database Setup
const db = new Database(path.join(__dirname, 'data.db'));

// Initialize Database Table
db.exec(`
  CREATE TABLE IF NOT EXISTS rooms (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    roomNumber TEXT UNIQUE NOT NULL,
    roomType TEXT NOT NULL,
    price REAL NOT NULL,
    status TEXT NOT NULL,
    guestName TEXT,
    guestPhone TEXT,
    checkInDate TEXT,
    checkOutDate TEXT
  )
`);

// --- Helper Validation Function ---
const validateRoomData = (data) => {
  const { roomNumber, roomType, price, status, guestPhone, checkInDate, checkOutDate } = data;

  if (!roomNumber || roomNumber.trim() === '') return 'Room number is required.';
  if (roomNumber.length > 10) return 'Room number cannot exceed 10 characters.';

  const allowedTypes = ['Single', 'Double', 'Deluxe', 'Suite'];
  if (!allowedTypes.includes(roomType)) return 'Invalid room type.';

  if (isNaN(price) || Number(price) <= 0) return 'Price must be a positive number.';

  const allowedStatus = ['Available', 'Booked', 'Occupied'];
  if (!allowedStatus.includes(status)) return 'Invalid room status.';

  if (guestPhone && guestPhone.trim() !== '') {
    if (!/^\d{10}$/.test(guestPhone.trim())) return 'Guest phone must contain exactly 10 digits.';
  }

  if (checkInDate && checkOutDate) {
    if (new Date(checkOutDate) < new Date(checkInDate)) return 'Check-out date cannot be before check-in date.';
  }

  return null;
};

// --- REST API ENDPOINTS ---

// GET /rooms - Get all rooms
app.get('/rooms', (req, res) => {
  try {
    const rooms = db.prepare('SELECT * FROM rooms ORDER BY roomNumber ASC').all();
    res.json(rooms);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /available - Get only available rooms
app.get('/available', (req, res) => {
  try {
    const rooms = db.prepare("SELECT * FROM rooms WHERE status = 'Available' ORDER BY roomNumber ASC").all();
    res.json(rooms);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /booked - Get booked and occupied rooms
app.get('/booked', (req, res) => {
  try {
    const rooms = db.prepare("SELECT * FROM rooms WHERE status IN ('Booked', 'Occupied') ORDER BY roomNumber ASC").all();
    res.json(rooms);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /search - Search by room number
app.get('/search', (req, res) => {
  try {
    const { room } = req.query;
    if (!room) return res.status(400).json({ error: 'Search query parameter "room" is required.' });
    
    const rooms = db.prepare('SELECT * FROM rooms WHERE roomNumber LIKE ? ORDER BY roomNumber ASC').all(`${room}%`);
    res.json(rooms);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /rooms/:id - Get one room
app.get('/rooms/:id', (req, res) => {
  try {
    const room = db.prepare('SELECT * FROM rooms WHERE id = ?').get(req.params.id);
    if (!room) return res.status(404).json({ error: 'Room not found.' });
    res.json(room);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST /rooms - Add a new room
app.post('/rooms', (req, res) => {
  try {
    const errorMsg = validateRoomData(req.body);
    if (errorMsg) return res.status(400).json({ error: errorMsg });

    const { roomNumber, roomType, price, status, guestName, guestPhone, checkInDate, checkOutDate } = req.body;

    // Check for unique room number
    const existing = db.prepare('SELECT id FROM rooms WHERE roomNumber = ?').get(roomNumber);
    if (existing) return res.status(400).json({ error: 'Room number already exists.' });

    const stmt = db.prepare(`
      INSERT INTO rooms (roomNumber, roomType, price, status, guestName, guestPhone, checkInDate, checkOutDate)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    const result = stmt.run(roomNumber, roomType, price, status, guestName || null, guestPhone || null, checkInDate || null, checkOutDate || null);
    res.status(201).json({ id: result.lastInsertRowid, message: 'Room added successfully!' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PUT /rooms/:id - Update room information
app.put('/rooms/:id', (req, res) => {
  try {
    const errorMsg = validateRoomData(req.body);
    if (errorMsg) return res.status(400).json({ error: errorMsg });

    const { roomNumber, roomType, price, status, guestName, guestPhone, checkInDate, checkOutDate } = req.body;
    const { id } = req.params;

    // Check if room exists
    const currentRoom = db.prepare('SELECT id FROM rooms WHERE id = ?').get(id);
    if (!currentRoom) return res.status(404).json({ error: 'Room not found.' });

    // Check if new room number conflicts with another room
    const duplicate = db.prepare('SELECT id FROM rooms WHERE roomNumber = ? AND id != ?').get(roomNumber, id);
    if (duplicate) return res.status(400).json({ error: 'Room number already in use by another room.' });

    const stmt = db.prepare(`
      UPDATE rooms 
      SET roomNumber = ?, roomType = ?, price = ?, status = ?, guestName = ?, guestPhone = ?, checkInDate = ?, checkOutDate = ?
      WHERE id = ?
    `);

    stmt.run(roomNumber, roomType, price, status, guestName || null, guestPhone || null, checkInDate || null, checkOutDate || null, id);
    res.json({ message: 'Room updated successfully!' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE /rooms/:id - Delete a room
app.delete('/rooms/:id', (req, res) => {
  try {
    const stmt = db.prepare('DELETE FROM rooms WHERE id = ?');
    const result = stmt.run(req.params.id);
    
    if (result.changes === 0) return res.status(404).json({ error: 'Room not found.' });
    res.json({ message: 'Room deleted successfully!' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Start the server
app.listen(PORT, () => {
  console.log(`🚀 Server flying high on http://localhost:${PORT}`);
});