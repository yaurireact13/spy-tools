# 🔥 Spy Products Tool

Herramienta profesional para espiar y analizar productos ganadores en redes sociales. Incluye análisis con IA (Claude), ranking automático y recomendaciones.

## 📁 Estructura del Proyecto

```
spy-products-tool/
├── server.js              ← Servidor principal Express
├── package.json           ← Dependencias Node.js
├── .env                   ← Variables de entorno (configurar)
│
├── config/
│   ├── database.js        ← Conexión MySQL
│   └── schema.sql         ← Script de base de datos (ejecutar primero)
│
├── routes/
│   ├── products.js        ← API CRUD de productos
│   ├── notes.js           ← API de notas
│   ├── analytics.js       ← API de estadísticas y exportación
│   └── ai.js              ← API de análisis con IA (Claude)
│
└── public/
    ├── index.html         ← Frontend SPA
    ├── css/
    │   └── styles.css     ← Estilos completos
    ├── js/
    │   └── app.js         ← Lógica del frontend
    └── uploads/           ← Imágenes subidas (se crea automáticamente)
```

## ⚡ Instalación Rápida

### 1. Requisitos
- Node.js 18+
- MySQL 8+ (o MariaDB 10.6+)

### 2. Instalar dependencias
```bash
cd spy-products-tool
npm install
```

### 3. Configurar MySQL
```sql
-- En MySQL Workbench o terminal:
mysql -u root -p < config/schema.sql
```

### 4. Configurar variables de entorno
Edita el archivo `.env`:
```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=TU_PASSWORD_AQUI
DB_NAME=spy_products_db

PORT=3000
SESSION_SECRET=cambia_esto_por_algo_seguro

# Para análisis IA (obtén tu key en console.anthropic.com)
ANTHROPIC_API_KEY=sk-ant-...
```

### 5. Crear carpeta de uploads
```bash
mkdir -p public/uploads
```

### 6. Iniciar servidor
```bash
# Producción:
npm start

# Desarrollo (con auto-reload):
npm run dev
```

### 7. Abrir en el navegador
```
http://localhost:3000
```

## 🎯 Funcionalidades

### Dashboard
- Estadísticas en tiempo real: total, ganadores, probando, malos
- Score IA promedio
- Insight automático con recomendaciones
- Productos recientes

### Productos
- ➕ Crear/editar productos con imagen (URL o upload)
- 🔍 Búsqueda en tiempo real por nombre/copy
- 🏷️ Filtrar por estado: Ganador, Probando, Malo
- 📱 Filtrar por plataforma: TikTok, Facebook, Instagram, etc.
- ⭐ Sistema de favoritos
- 🔗 Abrir anuncio original directamente

### Análisis IA (requiere API Key de Anthropic)
- 🤖 Analizar el copy de cada producto con Claude
- Score del 0 al 100
- Análisis de fortalezas y debilidades del copy
- Recomendaciones accionables
- Análisis de mercado: audiencia, precio, competencia
- Botón "Analizar todos" para análisis masivo

### Estadísticas
- Distribución por plataforma (barras animadas)
- Distribución por tipo de video
- Tasa de ganadores
- Top productos por score IA
- Insights automáticos

### Notas
- Agregar/eliminar observaciones por producto
- Historial con fechas

### Exportación
- Exportar a JSON o CSV

## 🔌 API Endpoints

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | /api/products | Listar productos (con filtros) |
| POST | /api/products | Crear producto |
| GET | /api/products/:id | Obtener producto con notas |
| PUT | /api/products/:id | Actualizar producto |
| DELETE | /api/products/:id | Eliminar producto |
| PATCH | /api/products/:id/favorite | Toggle favorito |
| PATCH | /api/products/:id/status | Cambiar estado |
| GET | /api/notes/product/:id | Notas de un producto |
| POST | /api/notes | Crear nota |
| DELETE | /api/notes/:id | Eliminar nota |
| GET | /api/analytics/dashboard | Estadísticas generales |
| GET | /api/analytics/export | Exportar JSON/CSV |
| POST | /api/ai/analyze/:id | Analizar producto con IA |
| POST | /api/ai/analyze-all | Analizar todos sin análisis |

## 🔑 Obtener API Key de Anthropic

1. Ve a [console.anthropic.com](https://console.anthropic.com)
2. Crea una cuenta o inicia sesión
3. Ve a "API Keys" → "Create Key"
4. Copia la key y pégala en `.env` como `ANTHROPIC_API_KEY`

## 🛠️ Solución de Problemas

**Error de conexión MySQL:**
- Verifica que MySQL esté corriendo: `sudo service mysql start`
- Verifica las credenciales en `.env`

**Puerto en uso:**
- Cambia `PORT=3001` en `.env`

**Error de uploads:**
- Crea la carpeta: `mkdir -p public/uploads && chmod 755 public/uploads`

**IA no funciona:**
- Verifica que tu API key de Anthropic sea válida
- Asegúrate que el producto tenga copy de anuncio
