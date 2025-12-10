const express = require('express');
const db = require('../database');

const router = express.Router();

// Get all services
router.get('/', async (req, res) => {
  try {
    const [services] = await db.query('SELECT name FROM services ORDER BY name');
    const serviceNames = services.map(service => service.name);
    res.json(serviceNames);
  } catch (error) {
    console.error('Get services error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
