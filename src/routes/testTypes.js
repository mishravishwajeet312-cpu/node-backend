const express = require('express');
const db = require('../config/database');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// Get all test types
router.get('/', authMiddleware, (req, res) => {
  db.all('SELECT * FROM test_types', [], (err, testTypes) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    res.json(testTypes);
  });
});

module.exports = router;
