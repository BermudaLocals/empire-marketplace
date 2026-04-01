const express = require('express');
const pool = require('../db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// POST /api/reviews/create
router.post('/create', authenticate, async (req, res) => {
  const client = await pool.connect();
  try {
    const { task_id, agent_id, rating, comment } = req.body;

    if (!agent_id || !rating || rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'Agent ID and rating (1-5) are required' });
    }

    // If task_id provided, verify it belongs to user and is completed
    if (task_id) {
      const taskCheck = await client.query(
        "SELECT id FROM tasks WHERE id = $1 AND user_id = $2 AND status = 'completed'",
        [task_id, req.user.id]
      );
      if (taskCheck.rows.length === 0) {
        return res.status(400).json({ error: 'Task not found or not completed' });
      }

      // Check for duplicate review
      const dupCheck = await client.query(
        'SELECT id FROM reviews WHERE task_id = $1 AND user_id = $2',
        [task_id, req.user.id]
      );
      if (dupCheck.rows.length > 0) {
        return res.status(409).json({ error: 'You already reviewed this task' });
      }
    }

    await client.query('BEGIN');

    const result = await client.query(
      `INSERT INTO reviews (task_id, user_id, agent_id, rating, comment)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [task_id || null, req.user.id, agent_id, rating, comment || null]
    );

    // Update agent's average rating
    await client.query(`
      UPDATE agents SET
        avg_rating = (SELECT ROUND(AVG(rating)::numeric, 2) FROM reviews WHERE agent_id = $1),
        total_ratings = (SELECT COUNT(*) FROM reviews WHERE agent_id = $1)
      WHERE id = $1
    `, [agent_id]);

    await client.query('COMMIT');

    res.status(201).json({
      message: 'Review submitted successfully',
      review: result.rows[0]
    });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Create review error:', err);
    res.status(500).json({ error: 'Failed to create review' });
  } finally {
    client.release();
  }
});

module.exports = router;
