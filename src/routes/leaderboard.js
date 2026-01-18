const express = require('express');
const db = require('../config/database');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// Calculate badge based on total score
const calculateBadge = (totalScore, rank) => {
  if (rank === 1) return { name: 'Gold Champion', icon: '🥇' };
  if (rank === 2) return { name: 'Silver Star', icon: '🥈' };
  if (rank === 3) return { name: 'Bronze Winner', icon: '🥉' };
  if (totalScore >= 80) return { name: 'Elite Athlete', icon: '⭐' };
  if (totalScore >= 60) return { name: 'Advanced Performer', icon: '🔥' };
  if (totalScore >= 40) return { name: 'Rising Star', icon: '🌟' };
  return { name: 'Developing Athlete', icon: '💪' };
};

// Get leaderboard
router.get('/', authMiddleware, (req, res) => {
  const query = `
    SELECT 
      a.id,
      a.name,
      a.age,
      a.sport,
      COUNT(DISTINCT s.test_type_id) as tests_completed,
      ROUND(AVG(s.normalized_score), 2) as total_score
    FROM athletes a
    LEFT JOIN scores s ON a.id = s.athlete_id
    GROUP BY a.id
    ORDER BY total_score DESC, tests_completed DESC
  `;

  db.all(query, [], (err, athletes) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }

    // Add rank and badge to each athlete
    const leaderboard = athletes.map((athlete, index) => {
      const rank = index + 1;
      const totalScore = athlete.total_score || 0;
      const badge = calculateBadge(totalScore, rank);

      return {
        ...athlete,
        rank,
        badge,
        total_score: totalScore
      };
    });

    res.json(leaderboard);
  });
});

// Get detailed athlete stats
router.get('/athlete/:id', authMiddleware, (req, res) => {
  const athleteQuery = 'SELECT * FROM athletes WHERE id = ?';
  const scoresQuery = `
    SELECT 
      s.*,
      t.name as test_name,
      t.unit,
      t.lower_is_better
    FROM scores s
    JOIN test_types t ON s.test_type_id = t.id
    WHERE s.athlete_id = ?
    ORDER BY s.recorded_at DESC
  `;

  db.get(athleteQuery, [req.params.id], (err, athlete) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    if (!athlete) {
      return res.status(404).json({ error: 'Athlete not found' });
    }

    db.all(scoresQuery, [req.params.id], (err, scores) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }

      const totalScore = scores.length > 0
        ? scores.reduce((sum, s) => sum + s.normalized_score, 0) / scores.length
        : 0;

      // Get rank
      const rankQuery = `
        SELECT COUNT(*) + 1 as rank
        FROM (
          SELECT 
            a.id,
            AVG(s.normalized_score) as avg_score
          FROM athletes a
          LEFT JOIN scores s ON a.id = s.athlete_id
          GROUP BY a.id
          HAVING avg_score > ?
        )
      `;

      db.get(rankQuery, [totalScore], (err, rankResult) => {
        const rank = rankResult ? rankResult.rank : 1;
        const badge = calculateBadge(totalScore, rank);

        res.json({
          athlete,
          scores,
          stats: {
            total_score: Math.round(totalScore * 100) / 100,
            tests_completed: scores.length,
            rank,
            badge
          }
        });
      });
    });
  });
});

module.exports = router;
