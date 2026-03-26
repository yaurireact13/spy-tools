// routes/ai.js
const express = require('express');
const router = express.Router();
const { pool } = require('../config/database');
require('dotenv').config();

// POST analyze product copy with Claude AI
router.post('/analyze/:productId', async (req, res) => {
  try {
    const [products] = await pool.execute('SELECT * FROM products WHERE id = ?', [req.params.productId]);
    if (!products.length) return res.status(404).json({ success: false, error: 'Producto no encontrado' });

    const product = products[0];
    if (!product.ad_copy) {
      return res.status(400).json({ success: false, error: 'El producto no tiene copy de anuncio para analizar' });
    }

    const prompt = buildAnalysisPrompt(product);

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1000,
        messages: [{ role: 'user', content: prompt }]
      })
    });

    if (!response.ok) {
      const err = await response.json();
      throw new Error(err.error?.message || 'Error en API de Claude');
    }

    const data = await response.json();
    const rawText = data.content[0]?.text || '';

    let analysis;
    try {
      const clean = rawText.replace(/```json|```/g, '').trim();
      analysis = JSON.parse(clean);
    } catch {
      return res.status(500).json({ success: false, error: 'Error parseando respuesta de IA', raw: rawText });
    }

    // Save to DB
    await pool.execute(
      'UPDATE products SET ai_score=?, ai_analysis=?, ai_recommendation=? WHERE id=?',
      [analysis.score, JSON.stringify(analysis), analysis.short_recommendation, req.params.productId]
    );

    res.json({ success: true, data: analysis });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST bulk analyze all products without analysis
router.post('/analyze-all', async (req, res) => {
  try {
    const [products] = await pool.execute(
      'SELECT * FROM products WHERE ai_score IS NULL AND ad_copy IS NOT NULL LIMIT 10'
    );

    if (!products.length) {
      return res.json({ success: true, message: 'No hay productos pendientes de análisis', analyzed: 0 });
    }

    const results = [];
    for (const product of products) {
      try {
        const prompt = buildAnalysisPrompt(product);
        const response = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': process.env.ANTHROPIC_API_KEY,
            'anthropic-version': '2023-06-01'
          },
          body: JSON.stringify({
            model: 'claude-sonnet-4-20250514',
            max_tokens: 1000,
            messages: [{ role: 'user', content: prompt }]
          })
        });

        if (response.ok) {
          const data = await response.json();
          const rawText = data.content[0]?.text || '';
          const clean = rawText.replace(/```json|```/g, '').trim();
          const analysis = JSON.parse(clean);

          await pool.execute(
            'UPDATE products SET ai_score=?, ai_analysis=?, ai_recommendation=? WHERE id=?',
            [analysis.score, JSON.stringify(analysis), analysis.short_recommendation, product.id]
          );
          results.push({ id: product.id, name: product.name, score: analysis.score, status: 'ok' });
        }
      } catch (e) {
        results.push({ id: product.id, name: product.name, status: 'error', error: e.message });
      }
    }

    res.json({ success: true, analyzed: results.length, results });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

function buildAnalysisPrompt(product) {
  return `Eres un experto en marketing de ecommerce y publicidad en redes sociales. Analiza el siguiente producto y su copy publicitario.

DATOS DEL PRODUCTO:
- Nombre: ${product.name}
- Precio: $${product.price}
- Plataforma: ${product.platform}
- Tipo de video: ${product.video_type}
- Copy del anuncio: "${product.ad_copy}"

Analiza y devuelve ÚNICAMENTE un objeto JSON válido (sin markdown, sin texto extra) con esta estructura exacta:

{
  "score": <número del 0 al 100 indicando el potencial de éxito>,
  "short_recommendation": "<frase corta de máximo 10 palabras con el veredicto>",
  "verdict": "<Ganador|Potencial|Neutro|Débil>",
  "copy_analysis": {
    "strengths": ["<fortaleza 1>", "<fortaleza 2>"],
    "weaknesses": ["<debilidad 1>", "<debilidad 2>"],
    "emotional_triggers": ["<trigger emocional identificado>"],
    "cta_quality": "<Excelente|Bueno|Regular|Malo>",
    "urgency_level": "<Alto|Medio|Bajo>"
  },
  "market_analysis": {
    "competition_level": "<Alta|Media|Baja>",
    "target_audience": "<descripción del público objetivo>",
    "price_positioning": "<Económico|Valor|Premium>"
  },
  "recommendations": [
    "<recomendación accionable 1>",
    "<recomendación accionable 2>",
    "<recomendación accionable 3>"
  ],
  "suggested_status": "<Ganador|Probando|Malo>"
}`;
}

module.exports = router;
