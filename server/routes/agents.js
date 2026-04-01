const express = require('express');
const pool = require('../db');
const { authenticate, optionalAuth } = require('../middleware/auth');

const router = express.Router();

// GET /api/agents - List agents with filters
router.get('/', optionalAuth, async (req, res) => {
  try {
    const {
      category, skill, min_price, max_price, min_rating,
      search, sort, order, page, limit, featured
    } = req.query;

    let query = 'SELECT * FROM agents WHERE 1=1';
    const params = [];
    let idx = 1;

    if (category) {
      query += ` AND category = $${idx++}`;
      params.push(category);
    }
    if (skill) {
      query += ` AND skills::text ILIKE $${idx++}`;
      params.push(`%${skill}%`);
    }
    if (min_price) {
      query += ` AND price_per_task >= $${idx++}`;
      params.push(parseFloat(min_price));
    }
    if (max_price) {
      query += ` AND price_per_task <= $${idx++}`;
      params.push(parseFloat(max_price));
    }
    if (min_rating) {
      query += ` AND avg_rating >= $${idx++}`;
      params.push(parseFloat(min_rating));
    }
    if (featured === 'true') {
      query += ' AND featured = true';
    }
    if (search) {
      query += ` AND (name ILIKE $${idx} OR description ILIKE $${idx} OR category ILIKE $${idx})`;
      params.push(`%${search}%`);
      idx++;
    }
    query += ' AND status = $' + idx++;
    params.push('active');

    // Sorting
    const sortFields = { price: 'price_per_task', rating: 'avg_rating', popularity: 'tasks_completed', newest: 'created_at', name: 'name' };
    const sortField = sortFields[sort] || 'tasks_completed';
    const sortOrder = order === 'asc' ? 'ASC' : 'DESC';
    query += ` ORDER BY ${sortField} ${sortOrder}`;

    // Pagination
    const pageNum = Math.max(1, parseInt(page) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit) || 12));
    const offset = (pageNum - 1) * limitNum;
    query += ` LIMIT $${idx++} OFFSET $${idx++}`;
    params.push(limitNum, offset);

    const result = await pool.query(query, params);

    // Get total count for pagination
    let countQuery = 'SELECT COUNT(*) FROM agents WHERE status = $1';
    const countParams = ['active'];
    let cIdx = 2;
    if (category) { countQuery += ` AND category = $${cIdx++}`; countParams.push(category); }
    if (search) { countQuery += ` AND (name ILIKE $${cIdx} OR description ILIKE $${cIdx})`; countParams.push(`%${search}%`); cIdx++; }
    const countResult = await pool.query(countQuery, countParams);
    const total = parseInt(countResult.rows[0].count);

    res.json({
      agents: result.rows,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum)
      }
    });
  } catch (err) {
    console.error('List agents error:', err);
    res.status(500).json({ error: 'Failed to fetch agents' });
  }
});

// GET /api/agents/:id - Agent detail with reviews
router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const agentRes = await pool.query(
      `SELECT a.*, c.name as category_name, c.icon as category_icon
       FROM agents a
       LEFT JOIN agent_categories c ON a.category_id = c.id
       WHERE a.id = $1`,
      [id]
    );

    if (agentRes.rows.length === 0) {
      return res.status(404).json({ error: 'Agent not found' });
    }

    // Get recent reviews
    const reviewsRes = await pool.query(
      `SELECT r.*, u.display_name, u.avatar_url as user_avatar
       FROM reviews r
       JOIN users u ON r.user_id = u.id
       WHERE r.agent_id = $1
       ORDER BY r.created_at DESC
       LIMIT 20`,
      [id]
    );

    // Get rating distribution
    const ratingDist = await pool.query(
      `SELECT rating, COUNT(*) as count
       FROM reviews WHERE agent_id = $1
       GROUP BY rating ORDER BY rating DESC`,
      [id]
    );

    const agent = agentRes.rows[0];
    agent.reviews = reviewsRes.rows;
    agent.rating_distribution = ratingDist.rows;

    res.json(agent);
  } catch (err) {
    console.error('Agent detail error:', err);
    res.status(500).json({ error: 'Failed to fetch agent details' });
  }
});

// POST /api/agents/deploy - Deploy custom agent
router.post('/deploy', authenticate, async (req, res) => {
  try {
    const { name, description, category, skills, price_per_task, model_provider, model_config } = req.body;

    if (!name || !description || !category) {
      return res.status(400).json({ error: 'Name, description, and category are required' });
    }

    // Find category ID
    const catRes = await pool.query('SELECT id FROM agent_categories WHERE name = $1', [category]);
    const category_id = catRes.rows.length > 0 ? catRes.rows[0].id : null;

    const avatarSeed = name.toLowerCase().replace(/\s+/g, '');
    const avatar_url = `https://api.dicebear.com/7.x/bottts/svg?seed=${avatarSeed}&backgroundColor=00FF88`;

    const result = await pool.query(
      `INSERT INTO agents (name, avatar_url, description, category_id, category, skills, price_per_task, model_provider, model_config, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'active')
       RETURNING *`,
      [
        name, avatar_url, description, category_id, category,
        JSON.stringify(skills || []),
        price_per_task || 0.25,
        model_provider || 'openai',
        JSON.stringify(model_config || { model: 'gpt-4-turbo', temperature: 0.3 })
      ]
    );

    // Update category agent count
    if (category_id) {
      await pool.query(
        'UPDATE agent_categories SET agent_count = agent_count + 1 WHERE id = $1',
        [category_id]
      );
    }

    res.status(201).json({
      message: 'Agent deployed successfully',
      agent: result.rows[0]
    });
  } catch (err) {
    console.error('Deploy agent error:', err);
    res.status(500).json({ error: 'Failed to deploy agent' });
  }
});

module.exports = router;
