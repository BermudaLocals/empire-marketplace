const express = require('express');
const pool = require('../db');
const { optionalAuth } = require('../middleware/auth');

const router = express.Router();

// GET /api/categories
router.get('/', optionalAuth, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT ac.*, 
        (SELECT COUNT(*) FROM agents WHERE category_id = ac.id) as agent_count,
        (SELECT ROUND(AVG(avg_rating), 2) FROM agents WHERE category_id = ac.id) as avg_category_rating,
        (SELECT ROUND(AVG(tasks_completed), 2) FROM agents WHERE category_id = ac.id) as avg_tasks_per_agent
      FROM agent_categories ac
      ORDER BY agent_count DESC`
    );

    res.json(result.rows);
  } catch (err) {
    console.error('Categories fetch error:', err);
    res.status(500).json({ error: 'Failed to fetch categories' });
  }
});

// GET /api/categories/:id
router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT ac.*, 
        (SELECT json_agg(a.*) FROM agents a WHERE a.category_id = ac.id) as agents
      FROM agent_categories ac
      WHERE ac.id = $1`,
      [req.params.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Category not found' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error('Category fetch error:', err);
    res.status(500).json({ error: 'Failed to fetch category details' });
  }
});

module.exports = router;
