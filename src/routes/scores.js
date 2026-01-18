const express = require('express');
const db = require('../config/database');
const { authMiddleware, requireCoach } = require('../middleware/auth');

const router = express.Router();

// Normalize score based on test type
const normalizeScore = (value, testType, allScores) => {
  if (!allScores || allScores.length === 0) return 50;

  const values = allScores.map(s => s.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  
  if (min === max) return 100;

  // If lower is better (e.g., sprint time), invert the score
  if (testType.lower_is_better) {
    return ((max - value) / (max - min)) * 100;
  } else {
    return ((value - min) / (max - min)) * 100;
  }
};

// Get all scores for an athlete
router.get('/athlete/:athleteId', authMiddleware, (req, res) => {
  const query = `
    SELECT s.*, t.name as test_name, t.unit, t.lower_is_better
    FROM scores s
    JOIN test_types t ON s.test_type_id = t.id
    WHERE s.athlete_id = ?
    ORDER BY s.recorded_at DESC
  `;

  db.all(query, [req.params.athleteId], (err, scores) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    res.json(scores);
  });
});

// Add score (coach only)
router.post('/', authMiddleware, requireCoach, (req, res) => {
  const { athlete_id, test_type_id, value } = req.body;

  if (!athlete_id || !test_type_id || value === undefined) {
    return res.status(400).json({ error: 'athlete_id, test_type_id, and value are required' });
  }

  // Get test type info
  db.get('SELECT * FROM test_types WHERE id = ?', [test_type_id], (err, testType) => {
    if (err || !testType) {
      return res.status(400).json({ error: 'Invalid test type' });
    }

    // Get all scores for this test type to normalize
    db.all(
      'SELECT value FROM scores WHERE test_type_id = ?',
      [test_type_id],
      (err, allScores) => {
        if (err) {
          return res.status(500).json({ error: 'Database error' });
        }

        // Calculate normalized score
        const normalized = normalizeScore(value, testType, [...allScores, { value }]);

        // Insert new score
        db.run(
          'INSERT INTO scores (athlete_id, test_type_id, value, normalized_score) VALUES (?, ?, ?, ?)',
          [athlete_id, test_type_id, value, normalized],
          function(err) {
            if (err) {
              return res.status(500).json({ error: 'Database error' });
            }

            // Update normalized scores for all existing scores of this test type
            db.all(
              'SELECT id, value FROM scores WHERE test_type_id = ?',
              [test_type_id],
              (err, scores) => {
                if (err) {
                  return res.status(201).json({
                    id: this.lastID,
                    message: 'Score added successfully'
                  });
                }

                const updateStmt = db.prepare('UPDATE scores SET normalized_score = ? WHERE id = ?');
                scores.forEach(score => {
                  const norm = normalizeScore(score.value, testType, scores);
                  updateStmt.run(norm, score.id);
                });
                updateStmt.finalize();

                res.status(201).json({
                  id: this.lastID,
                  normalized_score: normalized,
                  message: 'Score added successfully'
                });
              }
            );
          }
        );
      }
    );
  });
});

// Delete score (coach only)
router.delete('/:id', authMiddleware, requireCoach, (req, res) => {
  db.run('DELETE FROM scores WHERE id = ?', [req.params.id], function(err) {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    if (this.changes === 0) {
      return res.status(404).json({ error: 'Score not found' });
    }
    res.json({ message: 'Score deleted successfully' });
  });
});

module.exports = router;
