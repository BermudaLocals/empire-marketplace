const express = require('express');
const pool = require('../db');
const { authenticate } = require('../middleware/auth');

// Simulate Stripe integration for demo purposes
const stripeSimulator = {
  async createCheckoutSession(amount) {
    // Generate a demo payment session
    return {
      id: 'cs_test_' + Math.random().toString(36).substring(2, 15),
      url: 'https://checkout.stripe.com/pay/test_session',
      amount: amount
    };
  }
};

const router = express.Router();

// POST /api/billing/add-funds
router.post('/add-funds', authenticate, async (req, res) => {
  const client = await pool.connect();
  try {
    const { amount } = req.body;

    // Validate amount
    if (!amount || amount <= 0 || amount > 1000) {
      return res.status(400).json({ error: 'Invalid amount. Must be between $1 and $1000' });
    }

    await client.query('BEGIN');

    // Create Stripe checkout session
    const session = await stripeSimulator.createCheckoutSession(amount);

    // Commit transaction before adding balance to prevent blocking
    await client.query('COMMIT');

    res.status(201).json({
      message: 'Checkout session created',
      session: {
        id: session.id,
        url: session.url,
        amount: session.amount
      }
    });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Add funds error:', err);
    res.status(500).json({ error: 'Failed to create checkout session' });
  } finally {
    client.release();
  }
});

// GET /api/billing/history
router.get('/history', authenticate, async (req, res) => {
  try {
    const { page, limit, type } = req.query;

    let query = `
      SELECT * FROM transactions 
      WHERE user_id = $1
    `;
    const params = [req.user.id];
    let idx = 2;

    if (type) {
      query += ` AND type = $${idx++}`;
      params.push(type);
    }

    query += ' ORDER BY created_at DESC';

    const pageNum = Math.max(1, parseInt(page) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit) || 20));
    query += ` LIMIT $${idx++} OFFSET $${idx++}`;
    params.push(limitNum, (pageNum - 1) * limitNum);

    const result = await pool.query(query, params);

    const countRes = await pool.query(
      'SELECT COUNT(*) FROM transactions WHERE user_id = $1' + (type ? ' AND type = $2' : ''),
      type ? [req.user.id, type] : [req.user.id]
    );
    const total = parseInt(countRes.rows[0].count);

    res.json({
      transactions: result.rows,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum)
      }
    });
  } catch (err) {
    console.error('Billing history error:', err);
    res.status(500).json({ error: 'Failed to fetch transaction history' });
  }
});

module.exports = router;
