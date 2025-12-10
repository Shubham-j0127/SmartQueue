const express = require('express');
const jwt = require('jsonwebtoken');
const db = require('../database');
const { io } = require('../server');

const router = express.Router();

// Middleware to verify JWT token
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid token' });
    }
    req.user = user;
    next();
  });
};

// Get all queue entries
router.get('/', authenticateToken, async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM queue ORDER BY joined_at ASC');
    res.json(rows);
  } catch (error) {
    console.error('Get queue error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Join queue
router.post('/join', authenticateToken, async (req, res) => {
  try {
    const { service } = req.body;
    const userId = req.user.id;

    // Check if user is already in queue
    const [existing] = await db.query('SELECT id FROM queue WHERE customer_id = ? AND status = "waiting"', [userId]);
    if (existing.length > 0) {
      return res.status(400).json({ error: 'Already in queue' });
    }

    // Get customer details
    const [customers] = await db.query('SELECT name FROM customers WHERE id = ?', [userId]);
    if (customers.length === 0) {
      return res.status(404).json({ error: 'Customer not found' });
    }

    const customerName = customers[0].name;

    // Generate token number
    const [lastToken] = await db.query('SELECT MAX(CAST(REPLACE(token_number, "TKN", "") AS UNSIGNED)) as last FROM queue');
    const tokenNumber = `TKN${String((lastToken[0].last || 0) + 1).padStart(4, '0')}`;

    const queueEntry = {
      id: `queue-${Date.now()}`,
      token_number: tokenNumber,
      customer_id: userId,
      customer_name: customerName,
      service,
      joined_at: new Date(),
      status: 'waiting',
      is_emergency: false
    };

    await db.query(
      'INSERT INTO queue (id, token_number, customer_id, customer_name, service, joined_at, status, is_emergency) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [queueEntry.id, queueEntry.token_number, queueEntry.customer_id, queueEntry.customer_name, queueEntry.service, queueEntry.joined_at, queueEntry.status, queueEntry.is_emergency]
    );

    res.status(201).json(queueEntry);
  } catch (error) {
    console.error('Join queue error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Call next customer (marks as completed)
router.post('/call/:tokenNumber', authenticateToken, async (req, res) => {
  try {
    const { tokenNumber } = req.params;

    // Check if admin
    if (req.user.type !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }

    const [rows] = await db.query('SELECT * FROM queue WHERE token_number = ? AND status = "waiting"', [tokenNumber]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Queue entry not found' });
    }

    const customerName = rows[0].customer_name;

    await db.query('UPDATE queue SET status = "completed", completed_at = NOW() WHERE token_number = ?', [tokenNumber]);

    // Emit real-time notification to all connected clients
    io.emit('customer-completed', { tokenNumber, customerName });

    res.json({ message: 'Customer service completed successfully' });
  } catch (error) {
    console.error('Call customer error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Complete customer service
router.post('/complete/:tokenNumber', authenticateToken, async (req, res) => {
  try {
    const { tokenNumber } = req.params;

    // Check if admin
    if (req.user.type !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }

    const [rows] = await db.query('SELECT * FROM queue WHERE token_number = ? AND status = "called"', [tokenNumber]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Queue entry not found' });
    }

    const customerName = rows[0].customer_name;

    await db.query('UPDATE queue SET status = "completed" WHERE token_number = ?', [tokenNumber]);

    // Emit real-time notification to all connected clients
    io.emit('customer-completed', { tokenNumber, customerName });

    res.json({ message: 'Customer service completed successfully' });
  } catch (error) {
    console.error('Complete customer error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Add emergency
router.post('/emergency', authenticateToken, async (req, res) => {
  try {
    const { name, service, customerId } = req.body;

    // Check if admin
    if (req.user.type !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }

    let customerName = name;
    let finalCustomerId = null;

    // If customerId is provided, verify the customer exists
    if (customerId && customerId.trim()) {
      const [customers] = await db.query('SELECT id, name FROM customers WHERE id = ?', [customerId.trim()]);
      if (customers.length === 0) {
        return res.status(404).json({ error: 'Customer not found' });
      }
      // Use the customer's registered name if customerId is provided
      customerName = customers[0].name;
      finalCustomerId = customerId.trim();
    }

    // Generate token number
    const [lastToken] = await db.query('SELECT MAX(CAST(REPLACE(token_number, "TKN", "") AS UNSIGNED)) as last FROM queue');
    const tokenNumber = `TKN${String((lastToken[0].last || 0) + 1).padStart(4, '0')}`;

    const queueEntry = {
      id: `queue-${Date.now()}`,
      token_number: tokenNumber,
      customer_id: finalCustomerId,
      customer_name: customerName,
      service,
      joined_at: new Date(),
      status: 'waiting',
      is_emergency: true
    };

    await db.query(
      'INSERT INTO queue (id, token_number, customer_id, customer_name, service, joined_at, status, is_emergency) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [queueEntry.id, queueEntry.token_number, queueEntry.customer_id, queueEntry.customer_name, queueEntry.service, queueEntry.joined_at, queueEntry.status, queueEntry.is_emergency]
    );

    res.status(201).json(queueEntry);
  } catch (error) {
    console.error('Add emergency error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get user queue entry
router.get('/my-entry', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const [rows] = await db.query('SELECT * FROM queue WHERE customer_id = ? AND status = "waiting"', [userId]);
    res.json(rows[0] || null);
  } catch (error) {
    console.error('Get user entry error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get waiting time
router.get('/waiting-time/:tokenNumber', authenticateToken, async (req, res) => {
  try {
    const { tokenNumber } = req.params;
    const [rows] = await db.query('SELECT joined_at FROM queue WHERE token_number = ?', [tokenNumber]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Queue entry not found' });
    }

    const joinedAt = new Date(rows[0].joined_at);
    const now = new Date();
    const waitingTime = Math.floor((now - joinedAt) / (1000 * 60)); // minutes

    res.json({ waitingTime });
  } catch (error) {
    console.error('Get waiting time error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get current position
router.get('/position/:tokenNumber', authenticateToken, async (req, res) => {
  try {
    const { tokenNumber } = req.params;
    const [rows] = await db.query('SELECT joined_at FROM queue WHERE token_number = ?', [tokenNumber]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Queue entry not found' });
    }

    const joinedAt = rows[0].joined_at;
    const [positionRows] = await db.query('SELECT COUNT(*) as position FROM queue WHERE joined_at <= ? AND status = "waiting"', [joinedAt]);

    res.json({ position: positionRows[0].position });
  } catch (error) {
    console.error('Get position error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get my history (for customers)
router.get('/my-history', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;

    // Check if customer (not admin)
    if (req.user.type !== 'customer') {
      return res.status(403).json({ error: 'Customer access required' });
    }

    // Get queue history for the current user
    const [historyRows] = await db.query(
      'SELECT id, token_number, customer_id, customer_name, service, joined_at, completed_at, status, is_emergency FROM queue WHERE customer_id = ? ORDER BY joined_at DESC',
      [userId]
    );

    res.json(historyRows);
  } catch (error) {
    console.error('Get my history error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get customer history by customer ID
router.get('/history/:customerId', authenticateToken, async (req, res) => {
  try {
    const { customerId } = req.params;

    // Check if admin
    if (req.user.type !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }

    // Verify customer exists
    const [customerRows] = await db.query('SELECT id, name FROM customers WHERE id = ?', [customerId]);
    if (customerRows.length === 0) {
      return res.status(404).json({ error: 'Customer not found' });
    }

    // Get queue history for the customer
    const [historyRows] = await db.query(
      'SELECT id, token_number, customer_id, customer_name, service, joined_at, completed_at, status, is_emergency FROM queue WHERE customer_id = ? ORDER BY joined_at DESC',
      [customerId]
    );

    res.json(historyRows);
  } catch (error) {
    console.error('Get customer history error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
