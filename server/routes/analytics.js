const express = require('express');
const pool = require('../db');
const { authenticate, optionalAuth } = require('../middleware/auth');

const router = express.Router();

// GET /api/analytics/dashboard (User Personal Dashboard)
router.get('/dashboard', authenticate, async (req, res) => {
  try {
    // Task statistics
    const tasksRes = await pool.query(
      `SELECT 
        status, 
        COUNT(*) as count, 
        ROUND(SUM(cost), 2) as total_spend
      FROM tasks
      WHERE user_id = $1
      GROUP BY status`,
      [req.user.id]
    );

    // Monthly spending trend
    const monthlySpendRes = await pool.query(
      `SELECT 
        DATE_TRUNC('month', created_at) as month, 
        ROUND(SUM(amount), 2) as total_spend
      FROM transactions
      WHERE user_id = $1 AND type = 'task_charge'
      GROUP BY month
      ORDER BY month DESC
      LIMIT 6`,
      [req.user.id]
    );

    // Top agents used
    const topAgentsRes = await pool.query(
      `SELECT 
        a.name, 
        a.avatar_url, 
        a.category,
        COUNT(*) as tasks_count, 
        ROUND(AVG(t.cost), 2) as avg_task_cost
      FROM tasks t
      JOIN agents a ON t.agent_id = a.id
      WHERE t.user_id = $1
      GROUP BY a.id, a.name, a.avatar_url, a.category
      ORDER BY tasks_count DESC
      LIMIT 5`,
      [req.user.id]
    );

    res.json({
      tasks_summary: tasksRes.rows.reduce((acc, row) => {
        acc[row.status] = { count: row.count, total_spend: row.total_spend };
        return acc;
      }, {}),
      monthly_spend: monthlySpendRes.rows,
      top_agents: topAgentsRes.rows
    });
  } catch (err) {
    console.error('User dashboard error:', err);
    res.status(500).json({ error: 'Failed to fetch dashboard data' });
  }
});

// GET /api/marketplace/stats (Platform-wide Stats)
router.get('/marketplace', optionalAuth, async (req, res) => {
  try {
    // Platform overview
    const overviewRes = await pool.query(`
      SELECT 
        (SELECT COUNT(*) FROM users) as total_users,
        (SELECT COUNT(*) FROM agents) as total_agents,
        (SELECT COUNT(*) FROM tasks) as total_tasks,
        (SELECT ROUND(SUM(cost), 2) FROM tasks) as total_revenue,
        (SELECT ROUND(AVG(avg_rating), 2) FROM agents) as avg_agent_rating
    `);

    // Top categories
    const topCategoriesRes = await pool.query(`
      SELECT 
        ac.name as category_name,
        ac.icon,
        COUNT(a.id) as agent_count,
        ROUND(AVG(a.avg_rating), 2) as category_rating,
        ROUND(SUM(t.cost), 2) as total_category_revenue
      FROM agent_categories ac
      LEFT JOIN agents a ON a.category_id = ac.id
      LEFT JOIN tasks t ON t.agent_id = a.id
      GROUP BY ac.id, ac.name, ac.icon
      ORDER BY total_category_revenue DESC
      LIMIT 10
    `);

    // Daily task volume
    const dailyTasksRes = await pool.query(`
      SELECT 
        DATE_TRUNC('day', created_at) as day,
        COUNT(*) as tasks_count,
        ROUND(SUM(cost), 2) as daily_revenue
      FROM tasks
      WHERE created_at >= NOW() - INTERVAL '30 days'
      GROUP BY day
      ORDER BY day
    `);

    res.json({
      overview: overviewRes.rows[0],
      top_categories: topCategoriesRes.rows,
      daily_tasks: dailyTasksRes.rows
    });
  } catch (err) {
    console.error('Marketplace stats error:', err);
    res.status(500).json({ error: 'Failed to fetch marketplace stats' });
  }
});

module.exports = router;
