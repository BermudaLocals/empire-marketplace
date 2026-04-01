const express = require('express');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const pool = require('../db');
const { generateToken } = require('../middleware/auth');

const router = express.Router();

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { email, password, display_name } = req.body;
    if (!email || !password || !display_name) {
      return res.status(400).json({ error: 'Email, password, and display name are required' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    // Check if email already exists
    const existing = await pool.query('SELECT id FROM users WHERE email = $1', [email.toLowerCase()]);
    if (existing.rows.length > 0) {
      return res.status(409).json({ error: 'Email already registered' });
    }

    const password_hash = await bcrypt.hash(password, 12);
    const api_key = 'mam_' + uuidv4().replace(/-/g, '');

    const result = await pool.query(
      `INSERT INTO users (email, password_hash, display_name, api_key, balance)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, email, display_name, balance, plan, api_key, created_at`,
      [email.toLowerCase(), password_hash, display_name, api_key, 5.00]
    );

    const user = result.rows[0];
    const token = generateToken(user);

    // Create welcome bonus transaction
    await pool.query(
      `INSERT INTO transactions (user_id, type, amount, description, status)
       VALUES ($1, 'bonus', 5.00, 'Welcome bonus - free credits to try AI agents!', 'completed')`,
      [user.id]
    );

    res.status(201).json({
      message: 'Account created successfully',
      token,
      user: {
        id: user.id,
        email: user.email,
        display_name: user.display_name,
        balance: user.balance,
        plan: user.plan,
        api_key: user.api_key,
        created_at: user.created_at
      }
    });
  } catch (err) {
    console.error('Registration error:', err);
    res.status(500).json({ error: 'Registration failed' });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const result = await pool.query(
      'SELECT id, email, password_hash, display_name, balance, plan, api_key, created_at FROM users WHERE email = $1',
      [email.toLowerCase()]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const user = result.rows[0];
    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const token = generateToken(user);

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        email: user.email,
        display_name: user.display_name,
        balance: user.balance,
        plan: user.plan,
        api_key: user.api_key,
        created_at: user.created_at
      }
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Login failed' });
  }
});

module.exports = router;
