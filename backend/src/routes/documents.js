const express = require('express');
const router  = express.Router();
const supabase = require('../db');
const authenticateToken = require('../middleware/auth');
const authorizeRoles    = require('../middleware/roles');

const MANAGE_ROLES      = ['admin', 'data_admin'];
const VALID_CATEGORIES  = ['izvjestaji', 'planovi', 'studije', 'kalibracija', 'metodologija', 'propisi', 'ostalo'];

// GET /api/documents — list all documents, newest first (auth required for unpublished)
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('documents')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Supabase error:', error);
      return res.status(500).json({ error: error.message });
    }
    res.json({ documents: data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/documents/:id
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('documents')
      .select('*')
      .eq('document_id', req.params.id)
      .single();

    if (error || !data) return res.status(404).json({ error: 'Dokument nije pronađen' });
    res.json({ document: data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

// POST /api/documents — receive file as base64 JSON, upload to Supabase Storage
// Body: { title, category, is_published, file_base64, file_name }
router.post('/', authenticateToken, authorizeRoles(...MANAGE_ROLES), async (req, res) => {
  const { title, category = 'ostalo', is_published, file_base64, file_name } = req.body;

  if (!title)       return res.status(400).json({ error: 'Naslov je obavezan' });
  if (!file_base64) return res.status(400).json({ error: 'Fajl je obavezan' });
  if (!VALID_CATEGORIES.includes(category)) return res.status(400).json({ error: 'Neispravna kategorija' });

  try {
    const buffer   = Buffer.from(file_base64, 'base64');
    const fileSize = (buffer.length / 1024).toFixed(0) + ' KB';
    const safeName = (file_name ?? 'dokument.pdf').replace(/\s+/g, '_');
    const filePath = `public/${Date.now()}_${safeName}`;

    // Upload directly via Supabase Storage REST API (bypasses JS client bucket lookup)
    const storageUrl = `${process.env.SUPABASE_URL}/storage/v1/object/Documents/${filePath}`;
    const uploadRes = await fetch(storageUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`,
        'Content-Type': 'application/pdf',
        'x-upsert': 'false',
      },
      body: buffer,
    });

    if (!uploadRes.ok) {
      const errBody = await uploadRes.text();
      throw new Error(`Storage upload failed (${uploadRes.status}): ${errBody}`);
    }

    const publicUrl = `${process.env.SUPABASE_URL}/storage/v1/object/public/Documents/${filePath}`;

    const { data, error } = await supabase
      .from('documents')
      .insert({
        title,
        category,
        content:      title,
        file_url:     publicUrl,
        file_name:    file_name ?? safeName,
        file_size:    fileSize,
        type:         'document',
        is_published: is_published === true || is_published === 'true',
        created_by:   req.user.id,
      })
      .select()
      .single();

    if (error) throw new Error(error.message);
    res.status(201).json({ document: data });
  } catch (err) {
    console.error('POST /api/documents error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/documents/:id — update metadata (no file replacement)
router.put('/:id', authenticateToken, authorizeRoles(...MANAGE_ROLES), async (req, res) => {
  const { title, category, is_published } = req.body;

  if (category && !VALID_CATEGORIES.includes(category)) {
    return res.status(400).json({ error: 'Neispravna kategorija' });
  }

  try {
    const { data, error } = await supabase
      .from('documents')
      .update({ title, category, is_published, updated_at: new Date().toISOString() })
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

// DELETE /api/documents/:id — delete record and file from storage
router.delete('/:id', authenticateToken, authorizeRoles('admin'), async (req, res) => {
  try {
    const { data: doc } = await supabase
      .from('documents')
      .select('file_url')
      .eq('document_id', req.params.id)
      .single();

    if (doc?.file_url) {
      const path = doc.file_url.split('/storage/v1/object/public/Documents/')[1];
      if (path) await supabase.storage.from('Documents').remove([path]);
    }

    const { error } = await supabase.from('documents').delete().eq('document_id', req.params.id);
    if (error) throw error;
    res.json({ message: 'Dokument obrisan' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Greška na serveru' });
  }
});

module.exports = router;
