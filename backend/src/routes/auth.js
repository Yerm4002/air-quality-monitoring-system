const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const supabase = require('../db');
const authenticateToken = require('../middleware/auth');
const authorizeRoles = require('../middleware/roles');
require('dotenv').config();

// Allowed roles in the system
const VALID_ROLES = ['admin', 'data_admin', 'station_manager', 'verifier', 'authority'];

// POST /api/auth/register — creates a new user with default role 'station_manager'
router.post('/register', async (req, res) => {
  console.log('REGISTER HIT', req.body);
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Sva polja su obavezna' });
  }

  try {
    // Check if email is already taken
    const { data: existing } = await supabase
      .from('users')
      .select('id')
      .eq('email', email)
      .single();

    if (existing) {
      return res.status(409).json({ error: 'Email već postoji' });
    }

    // Hash password before storing
    const password_hash = await bcrypt.hash(password, 10);

    const { data, error } = await supabase
      .from('users')
      .insert({ name, email, password_hash, role: 'station_manager' })
      .select('id, name, email, role')
      .single();

    if (error) throw error;

    res.status(201).json({ user: data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

// POST /api/auth/login — verifies credentials and returns a signed JWT (8h expiry)
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  try {
    const { data: user, error } = await supabase
      .from('users')
      .select('*')
      .eq('email', email)
      .single();

    if (error || !user) {
      return res.status(401).json({ error: 'Pogrešan email ili lozinka' });
    }

    // Compare submitted password against stored hash
    const validPassword = await bcrypt.compare(password, user.password_hash);

    if (!validPassword) {
      return res.status(401).json({ error: 'Pogrešan email ili lozinka' });
    }

    // Sign JWT with user id, email and role embedded in the payload
    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '8h' }
    );

    res.json({
      token,
      user: { id: user.id, name: user.name, email: user.email, role: user.role }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

// GET /api/auth/me — returns the currently authenticated user's profile
router.get('/me', authenticateToken, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('users')
      .select('id, name, email, role')
      .eq('id', req.user.id)
      .single();

    if (error || !data) {
      return res.status(404).json({ error: 'Korisnik nije pronađen' });
    }

    res.json({ user: data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

// GET /api/auth/users — returns all users; admin only
router.get('/users', authenticateToken, authorizeRoles('admin'), async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('users')
      .select('id, name, email, role, created_at')
      .order('created_at', { ascending: false });

    if (error) throw error;
    res.json({ users: data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

// PUT /api/auth/users/:id/role — admin only; updates a user's role
router.put('/users/:id/role', authenticateToken, authorizeRoles('admin'), async (req, res) => {
  const { role } = req.body;

  if (!VALID_ROLES.includes(role)) {
    return res.status(400).json({ error: 'Nevažeća uloga' });
  }

  try {
    const { data, error } = await supabase
      .from('users')
      .update({ role })
      .eq('id', req.params.id)
      .select('id, name, email, role')
      .single();

    if (error || !data) {
      return res.status(404).json({ error: 'Korisnik nije pronađen' });
    }

    res.json({ user: data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

// POST /api/auth/setup-admin — one-time bootstrap endpoint
// Promotes an existing user to admin; only works when no admin exists in the database
router.post('/setup-admin', async (req, res) => {
  const { email } = req.body;

  try {
    const { data: admins } = await supabase
      .from('users')
      .select('id')
      .eq('role', 'admin');

    if (admins && admins.length > 0) {
      return res.status(403).json({ error: 'Admin već postoji' });
    }

    const { data, error } = await supabase
      .from('users')
      .update({ role: 'admin' })
      .eq('email', email)
      .select('id, name, email, role')
      .single();

    if (error || !data) return res.status(404).json({ error: 'Korisnik nije pronađen' });

    res.json({ message: 'Admin kreiran', user: data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

module.exports = router;
