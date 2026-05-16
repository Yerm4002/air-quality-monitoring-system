const express = require('express');
const router = express.Router();
const supabase = require('../db');
const authenticateToken = require('../middleware/auth');
const authorizeRoles = require('../middleware/roles');

// Roles that can create, update, and delete documents/notices
const MANAGE_ROLES = ['admin', 'data_admin'];

// GET /api/documents — list all documents and notices, newest first
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('documents')
      .select('*, users(name, email)')
      .order('created_at', { ascending: false });

    if (error) throw error;
    res.json({ documents: data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

// GET /api/documents/:id — return a single document or notice by ID
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('documents')
      .select('*, users(name, email)')
      .eq('document_id', req.params.id)
      .single();

    if (error || !data) return res.status(404).json({ error: 'Dokument nije pronađen' });
    res.json({ document: data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

// POST /api/documents — create a new document or notice
// Required body: title, content, type ('document' | 'notice')
// Optional body: is_published (bool, default false)
router.post('/', authenticateToken, authorizeRoles(...MANAGE_ROLES), async (req, res) => {
  const { title, content, type, is_published } = req.body;

  if (!title || !content || !type) {
    return res.status(400).json({ error: 'Polja title, content i type su obavezna' });
  }
  if (!['document', 'notice'].includes(type)) {
    return res.status(400).json({ error: "type mora biti 'document' ili 'notice'" });
  }

  try {
    const { data, error } = await supabase
      .from('documents')
      .insert({
        title,
        content,
        type,
        is_published: is_published ?? false,
        created_by: req.user.id
      })
      .select()
      .single();

    if (error) throw error;
    res.status(201).json({ document: data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

// PUT /api/documents/:id — update title, content, type, or published status
router.put('/:id', authenticateToken, authorizeRoles(...MANAGE_ROLES), async (req, res) => {
  const { title, content, type, is_published } = req.body;

  if (type && !['document', 'notice'].includes(type)) {
    return res.status(400).json({ error: "type mora biti 'document' ili 'notice'" });
  }

  try {
    const { data, error } = await supabase
      .from('documents')
      .update({ title, content, type, is_published, updated_at: new Date().toISOString() })
      .eq('document_id', req.params.id)
      .select()
      .single();

    if (error || !data) return res.status(404).json({ error: 'Dokument nije pronađen' });
    res.json({ document: data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

// DELETE /api/documents/:id — permanently delete a document or notice; admin only
router.delete('/:id', authenticateToken, authorizeRoles('admin'), async (req, res) => {
  try {
    const { error } = await supabase
      .from('documents')
      .delete()
      .eq('document_id', req.params.id);

    if (error) throw error;
    res.json({ message: 'Dokument obrisan' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

module.exports = router;
