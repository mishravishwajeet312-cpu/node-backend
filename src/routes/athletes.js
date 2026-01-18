const express = require('express');
const db = require('../config/database');
const { authMiddleware, requireCoach } = require('../middleware/auth');

const router = express.Router();

// Get all athletes
router.get('/', authMiddleware, (req, res) => {
  db.all('SELECT * FROM athletes ORDER BY created_at DESC', [], (err, athletes) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    res.json(athletes);
  });
});

// Get athlete by ID
router.get('/:id', authMiddleware, (req, res) => {
  db.get('SELECT * FROM athletes WHERE id = ?', [req.params.id], (err, athlete) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    if (!athlete) {
      return res.status(404).json({ error: 'Athlete not found' });
    }
    res.json(athlete);
  });
});

// Create athlete (coach only)
router.post('/', authMiddleware, requireCoach, (req, res) => {
  const { name, age, sport } = req.body;

  if (!name) {
    return res.status(400).json({ error: 'Name is required' });
  }

  db.run(
    'INSERT INTO athletes (name, age, sport) VALUES (?, ?, ?)',
    [name, age || null, sport || null],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      res.status(201).json({
        id: this.lastID,
        name,
        age,
        sport,
        message: 'Athlete created successfully'
      });
    }
  );
});

// Update athlete (coach only)
router.put('/:id', authMiddleware, requireCoach, (req, res) => {
  const { name, age, sport } = req.body;

  db.run(
    'UPDATE athletes SET name = ?, age = ?, sport = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
    [name, age, sport, req.params.id],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      if (this.changes === 0) {
        return res.status(404).json({ error: 'Athlete not found' });
      }
      res.json({ message: 'Athlete updated successfully' });
    }
  );
});

// Delete athlete (coach only)
router.delete('/:id', authMiddleware, requireCoach, (req, res) => {
  db.run('DELETE FROM athletes WHERE id = ?', [req.params.id], function(err) {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    if (this.changes === 0) {
      return res.status(404).json({ error: 'Athlete not found' });
    }
    res.json({ message: 'Athlete deleted successfully' });
  });
});

module.exports = router;
