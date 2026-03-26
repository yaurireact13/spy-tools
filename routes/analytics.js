// routes/analytics.js
const express = require('express');
const router = express.Router();
const { pool } = require('../config/database');

// GET full dashboard analytics
router.get('/dashboard', async (req, res) => {
  try {
    // Status distribution
    const [statusCounts] = await pool.execute(
      `SELECT status, COUNT(*) as count FROM products GROUP BY status`
    );

    // Platform distribution
    const [platformCounts] = await pool.execute(
      `SELECT platform, COUNT(*) as count FROM products GROUP BY platform ORDER BY count DESC`
    );

    // Video type distribution
    const [videoTypeCounts] = await pool.execute(
      `SELECT video_type, COUNT(*) as count FROM products GROUP BY video_type ORDER BY count DESC`
    );

    // Top winners by AI score
    const [topWinners] = await pool.execute(
      `SELECT id, name, platform, status, ai_score, ai_recommendation, image_url, price
       FROM products WHERE status = 'Ganador' OR ai_score >= 70
       ORDER BY ai_score DESC LIMIT 5`
    );

    // Recent products
    const [recent] = await pool.execute(
      `SELECT id, name, platform, status, ai_score, created_at FROM products ORDER BY created_at DESC LIMIT 5`
    );

    // Total counts
    const [totals] = await pool.execute(
      `SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN status = 'Ganador' THEN 1 ELSE 0 END) as winners,
        SUM(CASE WHEN status = 'Probando' THEN 1 ELSE 0 END) as testing,
        SUM(CASE WHEN status = 'Malo' THEN 1 ELSE 0 END) as losers,
        SUM(CASE WHEN is_favorite = 1 THEN 1 ELSE 0 END) as favorites,
        AVG(ai_score) as avg_score,
        MAX(ai_score) as max_score
       FROM products`
    );

    // Winner rate
    const total = totals[0].total || 1;
    const winnerRate = ((totals[0].winners / total) * 100).toFixed(1);

    // Most used video type
    const topVideoType = videoTypeCounts[0] || null;
    const topPlatform = platformCounts[0] || null;

    res.json({
      success: true,
      data: {
        totals: { ...totals[0], winner_rate: winnerRate },
        status_distribution: statusCounts,
        platform_distribution: platformCounts,
        video_type_distribution: videoTypeCounts,
        top_winners: topWinners,
        recent_products: recent,
        insights: {
          top_platform: topPlatform?.platform || 'N/A',
          top_video_type: topVideoType?.video_type || 'N/A',
          winner_rate: `${winnerRate}%`,
          recommendation: generateInsight(totals[0], topPlatform, topVideoType)
        }
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET export data as JSON or CSV
router.get('/export', async (req, res) => {
  try {
    const { format = 'json', status } = req.query;
    let query = 'SELECT p.*, GROUP_CONCAT(n.content SEPARATOR " | ") as all_notes FROM products p LEFT JOIN notes n ON p.id = n.product_id';
    const params = [];

    if (status) { query += ' WHERE p.status = ?'; params.push(status); }
    query += ' GROUP BY p.id ORDER BY p.created_at DESC';

    const [products] = await pool.execute(query, params);

    if (format === 'csv') {
      const fields = ['id', 'name', 'price', 'platform', 'video_type', 'status', 'ai_score', 'ai_recommendation', 'ad_link', 'created_at'];
      let csv = fields.join(',') + '\n';
      products.forEach(p => {
        csv += fields.map(f => `"${(p[f] || '').toString().replace(/"/g, '""')}"`).join(',') + '\n';
      });
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=spy-products-export.csv');
      return res.send(csv);
    }

    res.setHeader('Content-Disposition', 'attachment; filename=spy-products-export.json');
    res.json({ success: true, exported_at: new Date().toISOString(), total: products.length, data: products });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

function generateInsight(totals, topPlatform, topVideoType) {
  const rate = parseFloat((totals.winners / Math.max(totals.total, 1) * 100).toFixed(1));
  if (rate > 30) return `Excelente tasa de ganadores (${rate}%). Sigue con la estrategia actual en ${topPlatform?.platform || 'tus plataformas'}.`;
  if (rate > 15) return `Tasa de ganadores moderada (${rate}%). Optimiza tus copies y enfócate en videos de tipo "${topVideoType?.video_type || 'demostración'}".`;
  return `Tasa de ganadores baja (${rate}%). Revisa tu estrategia de targeting y los productos que estás probando.`;
}

module.exports = router;
