// routes/notes.js
const express = require('express');
const router = express.Router();
const { pool } = require('../config/database');

// GET notes for a product
router.get('/product/:productId', async (req, res) => {
  try {
    const [notes] = await pool.execute(
      'SELECT * FROM notes WHERE product_id = ? ORDER BY created_at DESC',
      [req.params.productId]
    );
    res.json({ success: true, data: notes });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST create note
router.post('/', async (req, res) => {
  try {
    const { product_id, content } = req.body;
    if (!product_id || !content?.trim()) {
      return res.status(400).json({ success: false, error: 'product_id y content son requeridos' });
    }

    const [result] = await pool.execute(
      'INSERT INTO notes (product_id, content) VALUES (?, ?)',
      [product_id, content.trim()]
    );

    const [note] = await pool.execute('SELECT * FROM notes WHERE id = ?', [result.insertId]);
    res.status(201).json({ success: true, data: note[0] });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// PUT update note
router.put('/:id', async (req, res) => {
  try {
    const { content } = req.body;
    if (!content?.trim()) return res.status(400).json({ success: false, error: 'Content es requerido' });

    await pool.execute('UPDATE notes SET content = ? WHERE id = ?', [content.trim(), req.params.id]);
    const [note] = await pool.execute('SELECT * FROM notes WHERE id = ?', [req.params.id]);
    res.json({ success: true, data: note[0] });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// DELETE note
router.delete('/:id', async (req, res) => {
  try {
    await pool.execute('DELETE FROM notes WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Nota eliminada' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
