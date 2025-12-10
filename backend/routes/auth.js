const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('../database');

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

// Admin credentials - CHANGE THESE VALUES TO UPDATE ADMIN LOGIN
const ADMIN_EMAIL = 'shubhamjadhav9927@gmail.com';
const ADMIN_PASSWORD = 'Shubham@9927';

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password, isAdmin } = req.body;

    if (isAdmin) {
      if (email === ADMIN_EMAIL && password === ADMIN_PASSWORD) {
        const token = jwt.sign(
          { id: 'admin-1', email: ADMIN_EMAIL, type: 'admin' },
          process.env.JWT_SECRET,
          { expiresIn: '24h' }
        );
        return res.json({
          token,
          user: { id: 'admin-1', name: 'Admin', email: ADMIN_EMAIL, type: 'admin' }
        });
      }
      return res.status(401).json({ error: 'Invalid admin credentials' });
    }

    // Customer login
    const [rows] = await db.query('SELECT * FROM customers WHERE email = ?', [email]);
    if (rows.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const customer = rows[0];
    const isValidPassword = await bcrypt.compare(password, customer.password_hash);

    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign(
      { id: customer.id, email: customer.email, type: 'customer' },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      token,
      user: {
        id: customer.id,
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
        address: customer.address,
        type: 'customer'
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Register
router.post('/register', async (req, res) => {
  try {
    const { name, email, phone, address, password } = req.body;

    // Check if email already exists
    const [existing] = await db.query('SELECT id FROM customers WHERE email = ?', [email]);
    if (existing.length > 0) {
      return res.status(400).json({ error: 'Email already registered' });
    }

    // Hash password
    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    // Create customer
    const customerId = `cust-${Date.now()}`;
    await db.query(
      'INSERT INTO customers (id, name, email, phone, address, password_hash) VALUES (?, ?, ?, ?, ?, ?)',
      [customerId, name, email, phone, address, passwordHash]
    );

    const token = jwt.sign(
      { id: customerId, email, type: 'customer' },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.status(201).json({
      token,
      user: { id: customerId, name, email, phone, address, type: 'customer' }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Logout (client-side token removal)
router.post('/logout', (req, res) => {
  res.json({ message: 'Logged out successfully' });
});

// Get current user info
router.get('/me', authenticateToken, async (req, res) => {
  try {
    const user = req.user;

    if (user.type === 'admin') {
      return res.json({
        user: { id: user.id, name: 'Admin', email: user.email, type: 'admin' }
      });
    }

    // For customers, fetch additional details from database
    const [rows] = await db.query('SELECT id, name, email, phone, address FROM customers WHERE id = ?', [user.id]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const customer = rows[0];
    res.json({
      user: {
        id: customer.id,
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
        address: customer.address,
        type: 'customer'
      }
    });
  } catch (error) {
    console.error('Get me error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
