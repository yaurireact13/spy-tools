-- ============================================
-- SPY PRODUCTS TOOL - Database Schema
-- Run this file to set up your MySQL database
-- ============================================

CREATE DATABASE IF NOT EXISTS spy_products_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE spy_products_db;

-- Products table
CREATE TABLE IF NOT EXISTS products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  price DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  platform ENUM('TikTok', 'Facebook', 'Instagram', 'YouTube', 'Pinterest', 'Twitter', 'Otro') NOT NULL DEFAULT 'TikTok',
  ad_link TEXT,
  video_type ENUM('problema-solucion', 'historia', 'demostracion', 'testimonial', 'ugc', 'otro') NOT NULL DEFAULT 'demostracion',
  ad_copy TEXT,
  image_url TEXT,
  image_path VARCHAR(500),
  status ENUM('Ganador', 'Probando', 'Malo') NOT NULL DEFAULT 'Probando',
  is_favorite TINYINT(1) DEFAULT 0,
  ai_score INT DEFAULT NULL COMMENT 'Score 0-100 from AI analysis',
  ai_analysis TEXT COMMENT 'Full AI analysis JSON',
  ai_recommendation TEXT COMMENT 'Short AI recommendation text',
  views_count INT DEFAULT 0,
  engagement_rate DECIMAL(5,2) DEFAULT 0.00,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Notes table
CREATE TABLE IF NOT EXISTS notes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  product_id INT NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Tags table (optional categorization)
CREATE TABLE IF NOT EXISTS tags (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  color VARCHAR(7) DEFAULT '#FF6B35',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Product-Tags pivot
CREATE TABLE IF NOT EXISTS product_tags (
  product_id INT NOT NULL,
  tag_id INT NOT NULL,
  PRIMARY KEY (product_id, tag_id),
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  FOREIGN KEY (tag_id) REFERENCES tags(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================
-- Sample data for testing
-- ============================================
INSERT INTO products (name, price, platform, ad_link, video_type, ad_copy, status, ai_score, ai_recommendation) VALUES
('Masajeador Cuello Cervical Pro', 49.99, 'TikTok', 'https://tiktok.com/example1', 'problema-solucion', '¿Sufres de dolor de cuello? Este masajeador caliente eliminará tu dolor en minutos. Miles de clientes satisfechos. ¡Envío gratis hoy!', 'Ganador', 88, 'Alto potencial: copy emocional + solución clara'),
('Organizador Cables Magnético', 12.99, 'Facebook', 'https://facebook.com/example2', 'demostracion', 'Ordena todos tus cables en segundos. Compatible con todos los dispositivos. Pack x10 unidades.', 'Probando', 62, 'Potencial medio: producto útil pero copy genérico'),
('Cargador Solar Portátil 20000mAh', 34.99, 'Instagram', 'https://instagram.com/example3', 'historia', 'Me quedé sin batería en el desierto... hasta que encontré esto. El cargador que salvó mi viaje.', 'Probando', 71, 'Buen storytelling, optimizar precio'),
('Plancha Cerámica Profesional', 89.99, 'TikTok', NULL, 'testimonial', 'La plancha que usan los peluqueros profesionales. ¡Ahora en tu casa!', 'Malo', 35, 'Bajo potencial: mercado saturado');

INSERT INTO notes (product_id, content) VALUES
(1, 'Testeando con $20/día en TikTok Ads. ROAS 3.2x en primeras 48hs.'),
(1, 'Cambiar la imagen principal. La variante azul convierte mejor.'),
(2, 'Probar con video de unboxing en lugar de demo estática.');

INSERT INTO tags (name, color) VALUES
('Alta demanda', '#00FF88'),
('Temporada', '#FF6B35'),
('Competencia alta', '#FF3366'),
('Viral', '#FFD700');
