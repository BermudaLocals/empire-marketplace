const express = require('express');
const pool = require('../db');
const { authenticate } = require('../middleware/auth');
const { executeTask } = require('../services/taskExecutor');

const router = express.Router();

// POST /api/tasks/create - Hire an agent for a task
router.post('/create', authenticate, async (req, res) => {
  const client = await pool.connect();
  try {
    const { agent_id, title, description, input_data, priority } = req.body;

    if (!agent_id || !title) {
      return res.status(400).json({ error: 'Agent ID and title are required' });
    }

    await client.query('BEGIN');

    // Get agent details
    const agentRes = await client.query('SELECT * FROM agents WHERE id = $1 AND status = $2', [agent_id, 'active']);
    if (agentRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Agent not found or unavailable' });
    }
    const agent = agentRes.rows[0];

    // Priority multiplier
    const priorityMultipliers = { low: 0.8, normal: 1.0, high: 1.5, urgent: 2.0 };
    const mult = priorityMultipliers[priority] || 1.0;
    const cost = parseFloat((agent.price_per_task * mult).toFixed(2));

    // Check user balance
    const userRes = await client.query('SELECT balance, plan FROM users WHERE id = $1 FOR UPDATE', [req.user.id]);
    if (userRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'User not found' });
    }
    const user = userRes.rows[0];

    if (parseFloat(user.balance) < cost) {
      await client.query('ROLLBACK');
      return res.status(402).json({
        error: 'Insufficient balance',
        required: cost,
        current_balance: parseFloat(user.balance),
        top_up_url: '/api/billing/add-funds'
      });
    }

    // Deduct balance
    await client.query('UPDATE users SET balance = balance - $1, tasks_used_this_month = tasks_used_this_month + 1 WHERE id = $2', [cost, req.user.id]);

    // Create task
    const taskRes = await client.query(
      `INSERT INTO tasks (user_id, agent_id, title, description, input_data, priority, cost, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'pending')
       RETURNING *`,
      [req.user.id, agent_id, title, description || '', JSON.stringify(input_data || {}), priority || 'normal', cost]
    );
    const task = taskRes.rows[0];

    // Create transaction
    await client.query(
      `INSERT INTO transactions (user_id, type, amount, description, task_id, status)
       VALUES ($1, 'task_charge', $2, $3, $4, 'completed')`,
      [req.user.id, -cost, `Task: ${title} (${agent.name})`, task.id]
    );

    await client.query('COMMIT');

    // Trigger async execution
    executeTask(task.id);

    res.status(201).json({
      message: 'Task created successfully',
      task: {
        ...task,
        agent_name: agent.name,
        agent_avatar: agent.avatar_url,
        estimated_time: `${agent.response_time_avg} seconds`
      }
    });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Create task error:', err);
    res.status(500).json({ error: 'Failed to create task' });
  } finally {
    client.release();
  }
});

// GET /api/tasks/:id - Task status + result
router.get('/:id', authenticate, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT t.*, a.name as agent_name, a.avatar_url as agent_avatar, a.category as agent_category
       FROM tasks t
       JOIN agents a ON t.agent_id = a.id
       WHERE t.id = $1 AND t.user_id = $2`,
      [req.params.id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Task not found' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error('Get task error:', err);
    res.status(500).json({ error: 'Failed to fetch task' });
  }
});

// GET /api/tasks - User's task history
router.get('/', authenticate, async (req, res) => {
  try {
    const { status, page, limit, sort } = req.query;
    let query = `
      SELECT t.*, a.name as agent_name, a.avatar_url as agent_avatar, a.category as agent_category
      FROM tasks t
      JOIN agents a ON t.agent_id = a.id
      WHERE t.user_id = $1`;
    const params = [req.user.id];
    let idx = 2;

    if (status) {
      query += ` AND t.status = $${idx++}`;
      params.push(status);
    }

    const sortField = sort === 'cost' ? 't.cost' : sort === 'status' ? 't.status' : 't.created_at';
    query += ` ORDER BY ${sortField} DESC`;

    const pageNum = Math.max(1, parseInt(page) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit) || 20));
    query += ` LIMIT $${idx++} OFFSET $${idx++}`;
    params.push(limitNum, (pageNum - 1) * limitNum);

    const result = await pool.query(query, params);

    const countRes = await pool.query(
      'SELECT COUNT(*) FROM tasks WHERE user_id = $1' + (status ? ' AND status = $2' : ''),
      status ? [req.user.id, status] : [req.user.id]
    );
    const total = parseInt(countRes.rows[0].count);

    res.json({
      tasks: result.rows,
      pagination: { page: pageNum, limit: limitNum, total, pages: Math.ceil(total / limitNum) }
    });
  } catch (err) {
    console.error('List tasks error:', err);
    res.status(500).json({ error: 'Failed to fetch tasks' });
  }
});

// POST /api/tasks/:id/cancel
router.post('/:id/cancel', authenticate, async (req, res) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const taskRes = await client.query(
      'SELECT * FROM tasks WHERE id = $1 AND user_id = $2 FOR UPDATE',
      [req.params.id, req.user.id]
    );

    if (taskRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Task not found' });
    }

    const task = taskRes.rows[0];
    if (task.status === 'completed' || task.status === 'cancelled') {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: `Cannot cancel a ${task.status} task` });
    }

    // Cancel task
    await client.query(
      "UPDATE tasks SET status = 'cancelled', completed_at = NOW() WHERE id = $1",
      [task.id]
    );

    // Refund
    await client.query(
      'UPDATE users SET balance = balance + $1 WHERE id = $2',
      [task.cost, req.user.id]
    );

    await client.query(
      `INSERT INTO transactions (user_id, type, amount, description, task_id, status)
       VALUES ($1, 'refund', $2, $3, $4, 'completed')`,
      [req.user.id, task.cost, `Cancelled task refund: ${task.title}`, task.id]
    );

    await client.query('COMMIT');

    res.json({ message: 'Task cancelled and refunded', refunded: parseFloat(task.cost) });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Cancel task error:', err);
    res.status(500).json({ error: 'Failed to cancel task' });
  } finally {
    client.release();
  }
});

module.exports = router;
