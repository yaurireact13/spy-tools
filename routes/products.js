// routes/products.js
const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const { pool } = require('../config/database');

// Multer config for image uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'public/uploads/'),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `product_${uuidv4()}${ext}`);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = /jpeg|jpg|png|gif|webp/;
    const ext = allowed.test(path.extname(file.originalname).toLowerCase());
    const mime = allowed.test(file.mimetype);
    if (ext && mime) cb(null, true);
    else cb(new Error('Solo se permiten imágenes (jpg, png, gif, webp)'));
  }
});

// GET all products with filters
router.get('/', async (req, res) => {
  try {
    const { status, search, platform, sort = 'created_at', order = 'DESC', favorites } = req.query;
    let query = 'SELECT * FROM products WHERE 1=1';
    const params = [];

    if (status) { query += ' AND status = ?'; params.push(status); }
    if (platform) { query += ' AND platform = ?'; params.push(platform); }
    if (favorites === '1') { query += ' AND is_favorite = 1'; }
    if (search) {
      query += ' AND (name LIKE ? OR ad_copy LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }

    const validSorts = ['created_at', 'name', 'price', 'ai_score', 'status'];
    const validOrders = ['ASC', 'DESC'];
    const safeSort = validSorts.includes(sort) ? sort : 'created_at';
    const safeOrder = validOrders.includes(order.toUpperCase()) ? order.toUpperCase() : 'DESC';
    query += ` ORDER BY ${safeSort} ${safeOrder}`;

    const [rows] = await pool.execute(query, params);
    res.json({ success: true, data: rows, total: rows.length });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET single product with notes
router.get('/:id', async (req, res) => {
  try {
    const [products] = await pool.execute('SELECT * FROM products WHERE id = ?', [req.params.id]);
    if (!products.length) return res.status(404).json({ success: false, error: 'Producto no encontrado' });

    const [notes] = await pool.execute(
      'SELECT * FROM notes WHERE product_id = ? ORDER BY created_at DESC',
      [req.params.id]
    );

    res.json({ success: true, data: { ...products[0], notes } });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST create product
router.post('/', upload.single('image'), async (req, res) => {
  try {
    const { name, price, platform, ad_link, video_type, ad_copy, image_url, status } = req.body;
    if (!name || !platform) return res.status(400).json({ success: false, error: 'Nombre y plataforma son requeridos' });

    const imagePath = req.file ? `/uploads/${req.file.filename}` : null;
    const finalImageUrl = imagePath || image_url || null;

    const [result] = await pool.execute(
      `INSERT INTO products (name, price, platform, ad_link, video_type, ad_copy, image_url, image_path, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [name, price || 0, platform, ad_link || null, video_type || 'demostracion', ad_copy || null, finalImageUrl, imagePath, status || 'Probando']
    );

    const [newProduct] = await pool.execute('SELECT * FROM products WHERE id = ?', [result.insertId]);
    res.status(201).json({ success: true, data: newProduct[0], message: 'Producto creado exitosamente' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// PUT update product
router.put('/:id', upload.single('image'), async (req, res) => {
  try {
    const { name, price, platform, ad_link, video_type, ad_copy, image_url, status } = req.body;
    const [existing] = await pool.execute('SELECT * FROM products WHERE id = ?', [req.params.id]);
    if (!existing.length) return res.status(404).json({ success: false, error: 'Producto no encontrado' });

    const imagePath = req.file ? `/uploads/${req.file.filename}` : existing[0].image_path;
    const finalImageUrl = req.file ? imagePath : (image_url || existing[0].image_url);

    await pool.execute(
      `UPDATE products SET name=?, price=?, platform=?, ad_link=?, video_type=?, ad_copy=?, image_url=?, image_path=?, status=? WHERE id=?`,
      [name || existing[0].name, price ?? existing[0].price, platform || existing[0].platform,
       ad_link ?? existing[0].ad_link, video_type || existing[0].video_type,
       ad_copy ?? existing[0].ad_copy, finalImageUrl, imagePath, status || existing[0].status, req.params.id]
    );

    const [updated] = await pool.execute('SELECT * FROM products WHERE id = ?', [req.params.id]);
    res.json({ success: true, data: updated[0], message: 'Producto actualizado' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// PATCH toggle favorite
router.patch('/:id/favorite', async (req, res) => {
  try {
    const [product] = await pool.execute('SELECT is_favorite FROM products WHERE id = ?', [req.params.id]);
    if (!product.length) return res.status(404).json({ success: false, error: 'Producto no encontrado' });

    const newVal = product[0].is_favorite ? 0 : 1;
    await pool.execute('UPDATE products SET is_favorite = ? WHERE id = ?', [newVal, req.params.id]);
    res.json({ success: true, is_favorite: newVal });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// PATCH update status
router.patch('/:id/status', async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ['Ganador', 'Probando', 'Malo'];
    if (!validStatuses.includes(status)) return res.status(400).json({ success: false, error: 'Estado inválido' });

    await pool.execute('UPDATE products SET status = ? WHERE id = ?', [status, req.params.id]);
    res.json({ success: true, message: `Estado actualizado a ${status}` });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// PATCH save AI analysis
router.patch('/:id/ai-analysis', async (req, res) => {
  try {
    const { ai_score, ai_analysis, ai_recommendation } = req.body;
    await pool.execute(
      'UPDATE products SET ai_score=?, ai_analysis=?, ai_recommendation=? WHERE id=?',
      [ai_score, JSON.stringify(ai_analysis), ai_recommendation, req.params.id]
    );
    res.json({ success: true, message: 'Análisis IA guardado' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// DELETE product
router.delete('/:id', async (req, res) => {
  try {
    const [existing] = await pool.execute('SELECT id FROM products WHERE id = ?', [req.params.id]);
    if (!existing.length) return res.status(404).json({ success: false, error: 'Producto no encontrado' });

    await pool.execute('DELETE FROM products WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Producto eliminado' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
