import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import dotenv from 'dotenv';
import express from 'express';
import multer from 'multer';
import mysql from 'mysql2/promise';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const UPLOADS_ROOT = path.join(__dirname, 'uploads');
const PRODUCTS_UPLOAD_DIR = path.join(UPLOADS_ROOT, 'products');

fs.mkdirSync(PRODUCTS_UPLOAD_DIR, { recursive: true });

const API_PORT = Number(process.env.API_PORT || 4100);
const AUTH_SECRET = process.env.AUTH_SECRET || 'jhorgeli-xampp-local-secret-2026';

const pool = mysql.createPool({
  host: process.env.MYSQL_HOST || '127.0.0.1',
  port: Number(process.env.MYSQL_PORT || 3306),
  user: process.env.MYSQL_USER || 'root',
  password: process.env.MYSQL_PASSWORD ?? '',
  database: process.env.MYSQL_DATABASE || 'jhorgeli_db',
  waitForConnections: true,
  connectionLimit: 10,
  decimalNumbers: true,
});

const app = express();
app.use(cors());
app.use(express.json({ limit: '2mb' }));
app.use('/uploads', express.static(UPLOADS_ROOT));

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, PRODUCTS_UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase() || '.webp';
    cb(null, `${crypto.randomUUID()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype && file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Solo se permiten archivos de imagen.'));
    }
  },
});

function signToken(user) {
  const payload = {
    id: user.id,
    email: user.email,
    full_name: user.full_name,
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', AUTH_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token) {
  if (!token || !token.includes('.')) return null;
  const [encoded, sig] = token.split('.');
  const expected = crypto.createHmac('sha256', AUTH_SECRET).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (!payload.exp || Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
  const user = verifyToken(token);
  if (!user) {
    return res.status(401).json({ error: 'Sesión inválida o expirada. Inicia sesión nuevamente.' });
  }
  req.user = user;
  next();
}

function slugify(text) {
  return String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

function mapProductRow(row, includeCost = false) {
  const mapped = {
    id: row.id,
    name: row.name,
    description: row.description || '',
    category_id: row.category_id,
    image_url: row.image_url,
    image_path: row.image_path,
    retail_price: Number(row.retail_price || 0),
    wholesale_price:
      row.wholesale_price !== null && row.wholesale_price !== undefined
        ? Number(row.wholesale_price)
        : null,
    stock: Number(row.stock || 0),
    sold_count: Number(row.sold_count || 0),
    status: row.status,
    created_at: row.created_at,
    updated_at: row.updated_at,
    categories: row.cat_id
      ? { id: row.cat_id, name: row.cat_name, slug: row.cat_slug }
      : null,
  };

  if (includeCost) {
    mapped.cost_price =
      row.cost_price !== null && row.cost_price !== undefined
        ? Number(row.cost_price)
        : null;
  }
  return mapped;
}

function removeLocalImage(imagePath) {
  if (!imagePath) return;
  const safePath = path.normalize(imagePath).replace(/^(\.\.[/\\])+/, '');
  const fullPath = path.join(UPLOADS_ROOT, safePath);
  if (fullPath.startsWith(UPLOADS_ROOT) && fs.existsSync(fullPath)) {
    fs.unlinkSync(fullPath);
  }
}

function formatDbError(err) {
  if (err?.code === 'ECONNREFUSED') {
    return 'No se pudo conectar a MySQL. Verifica que MySQL esté iniciado en XAMPP Control Panel.';
  }
  if (err?.code === 'ER_BAD_DB_ERROR') {
    return 'La base de datos jhorgeli_db no existe. Ejecuta npm run db:init.';
  }
  if (err?.code === 'ER_NO_SUCH_TABLE') {
    return 'Faltan tablas en jhorgeli_db. Ejecuta "npm run db:init" para actualizarla.';
  }
  if (err?.code === 'ER_DUP_ENTRY') {
    return 'Ya existe un registro con ese nombre.';
  }
  return err?.message || 'Error interno en el servidor local.';
}

// ============================================================================
// SALUD Y AUTENTICACIÓN
// ============================================================================

app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ ok: true, database: 'mysql', status: 'connected' });
  } catch (err) {
    res.status(500).json({ ok: false, error: formatDbError(err) });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    const [rows] = await pool.query(
      'SELECT id, email, password, full_name FROM usuarios_admin WHERE LOWER(email) = ? LIMIT 1',
      [email]
    );

    const user = rows[0];
    if (!user || user.password !== password) {
      return res.status(401).json({ error: 'Correo o contraseña incorrectos.' });
    }

    const token = signToken(user);
    res.json({
      token,
      user: { id: user.id, email: user.email, full_name: user.full_name },
    });
  } catch (err) {
    res.status(500).json({ error: formatDbError(err) });
  }
});

app.get('/api/auth/session', requireAuth, (req, res) => {
  res.json({
    user: { id: req.user.id, email: req.user.email, full_name: req.user.full_name },
  });
});

// ============================================================================
// CATEGORÍAS (tabla: categorias)
// ============================================================================

app.get('/api/categories', async (_req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, name, slug, sort_order, created_at FROM categorias ORDER BY sort_order ASC, name ASC'
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: formatDbError(err) });
  }
});

app.post('/api/categories', requireAuth, async (req, res) => {
  try {
    const cleanName = String(req.body?.name || '').trim();
    if (!cleanName) {
      return res.status(400).json({ error: 'El nombre de la categoría es obligatorio.' });
    }
    const id = crypto.randomUUID();
    const slug = slugify(cleanName);
    const sortOrder = Number(req.body?.sort_order || 0);

    await pool.query(
      'INSERT INTO categorias (id, name, slug, sort_order) VALUES (?, ?, ?, ?)',
      [id, cleanName, slug, sortOrder]
    );

    const [rows] = await pool.query('SELECT * FROM categorias WHERE id = ?', [id]);
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(400).json({ error: formatDbError(err) });
  }
});

app.put('/api/categories/:id', requireAuth, async (req, res) => {
  try {
    const cleanName = String(req.body?.name || '').trim();
    if (!cleanName) {
      return res.status(400).json({ error: 'El nombre de la categoría es obligatorio.' });
    }
    const slug = slugify(cleanName);

    await pool.query('UPDATE categorias SET name = ?, slug = ? WHERE id = ?', [
      cleanName,
      slug,
      req.params.id,
    ]);

    const [rows] = await pool.query('SELECT * FROM categorias WHERE id = ?', [req.params.id]);
    if (!rows[0]) return res.status(404).json({ error: 'Categoría no encontrada.' });
    res.json(rows[0]);
  } catch (err) {
    res.status(400).json({ error: formatDbError(err) });
  }
});

app.delete('/api/categories/:id', requireAuth, async (req, res) => {
  try {
    await pool.query('DELETE FROM categorias WHERE id = ?', [req.params.id]);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: formatDbError(err) });
  }
});

// ============================================================================
// PRODUCTOS (tabla: productos)
// ============================================================================

const PRODUCT_BASE_QUERY = `
  SELECT
    p.*,
    c.id AS cat_id,
    c.name AS cat_name,
    c.slug AS cat_slug
  FROM productos p
  LEFT JOIN categorias c ON p.category_id = c.id
`;

app.get('/api/products', async (_req, res) => {
  try {
    const [rows] = await pool.query(`${PRODUCT_BASE_QUERY} ORDER BY p.created_at DESC`);
    res.json(rows.map((row) => mapProductRow(row, false)));
  } catch (err) {
    res.status(500).json({ error: formatDbError(err) });
  }
});

app.get('/api/admin/products', requireAuth, async (_req, res) => {
  try {
    const [rows] = await pool.query(`${PRODUCT_BASE_QUERY} ORDER BY p.created_at DESC`);
    res.json(rows.map((row) => mapProductRow(row, true)));
  } catch (err) {
    res.status(500).json({ error: formatDbError(err) });
  }
});

app.post('/api/products', requireAuth, async (req, res) => {
  try {
    const id = crypto.randomUUID();
    const {
      name,
      description = '',
      category_id = null,
      image_url = null,
      image_path = null,
      cost_price = 0,
      retail_price = 0,
      wholesale_price = null,
      stock = 0,
      sold_count = 0,
      status = 'Disponible',
    } = req.body || {};

    if (!String(name || '').trim()) {
      return res.status(400).json({ error: 'El nombre del producto es obligatorio.' });
    }

    const parsedStock = Math.max(0, Number(stock || 0));
    const finalStatus = parsedStock === 0 ? 'Vendido' : status;

    const parsedCost =
      cost_price !== null && cost_price !== undefined && cost_price !== ''
        ? Number(cost_price)
        : null;

    await pool.query(
      `INSERT INTO productos (
        id, name, description, category_id, image_url, image_path,
        cost_price, retail_price, wholesale_price, stock, sold_count, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        String(name).trim(),
        String(description || '').trim(),
        category_id || null,
        image_url || null,
        image_path || null,
        parsedCost,
        Number(retail_price || 0),
        wholesale_price !== null && wholesale_price !== '' ? Number(wholesale_price) : null,
        parsedStock,
        Math.max(0, Number(sold_count || 0)),
        finalStatus,
      ]
    );

    const [rows] = await pool.query(`${PRODUCT_BASE_QUERY} WHERE p.id = ?`, [id]);
    res.status(201).json(mapProductRow(rows[0], true));
  } catch (err) {
    res.status(400).json({ error: formatDbError(err) });
  }
});

app.put('/api/products/:id', requireAuth, async (req, res) => {
  try {
    const [existingRows] = await pool.query('SELECT * FROM productos WHERE id = ?', [
      req.params.id,
    ]);
    const existing = existingRows[0];
    if (!existing) {
      return res.status(404).json({ error: 'Producto no encontrado.' });
    }

    const {
      name = existing.name,
      description = existing.description,
      category_id = existing.category_id,
      image_url = existing.image_url,
      image_path = existing.image_path,
      cost_price = existing.cost_price,
      retail_price = existing.retail_price,
      wholesale_price = existing.wholesale_price,
      stock = existing.stock,
      sold_count = existing.sold_count,
      status = existing.status,
    } = req.body || {};

    const parsedStock = Math.max(0, Number(stock ?? existing.stock));
    const finalStatus = parsedStock === 0 ? 'Vendido' : status;

    const parsedCost =
      cost_price !== null && cost_price !== undefined && cost_price !== ''
        ? Number(cost_price)
        : null;

    await pool.query(
      `UPDATE productos SET
        name = ?, description = ?, category_id = ?, image_url = ?, image_path = ?,
        cost_price = ?, retail_price = ?, wholesale_price = ?, stock = ?, sold_count = ?, status = ?
      WHERE id = ?`,
      [
        String(name).trim(),
        String(description || '').trim(),
        category_id || null,
        image_url || null,
        image_path || null,
        parsedCost,
        Number(retail_price || 0),
        wholesale_price !== null && wholesale_price !== '' ? Number(wholesale_price) : null,
        parsedStock,
        Math.max(0, Number(sold_count || 0)),
        finalStatus,
        req.params.id,
      ]
    );

    if (existing.image_path && image_path && existing.image_path !== image_path) {
      removeLocalImage(existing.image_path);
    }

    const [rows] = await pool.query(`${PRODUCT_BASE_QUERY} WHERE p.id = ?`, [req.params.id]);
    res.json(mapProductRow(rows[0], true));
  } catch (err) {
    res.status(400).json({ error: formatDbError(err) });
  }
});

app.patch('/api/products/:id/status', requireAuth, async (req, res) => {
  try {
    const status = req.body?.status;
    if (!['Disponible', 'Reservado', 'Vendido'].includes(status)) {
      return res.status(400).json({ error: 'Estado inválido.' });
    }

    await pool.query('UPDATE productos SET status = ? WHERE id = ?', [status, req.params.id]);
    const [rows] = await pool.query(`${PRODUCT_BASE_QUERY} WHERE p.id = ?`, [req.params.id]);
    if (!rows[0]) return res.status(404).json({ error: 'Producto no encontrado.' });
    res.json(mapProductRow(rows[0], true));
  } catch (err) {
    res.status(400).json({ error: formatDbError(err) });
  }
});

app.post('/api/products/:id/sale', requireAuth, async (req, res) => {
  try {
    const [existingRows] = await pool.query('SELECT * FROM productos WHERE id = ?', [
      req.params.id,
    ]);
    const existing = existingRows[0];
    if (!existing) {
      return res.status(404).json({ error: 'Producto no encontrado.' });
    }

    const qty = Math.max(1, Number(req.body?.quantity || 1));
    const currentStock = Number(existing.stock || 0);
    if (currentStock < qty) {
      return res.status(400).json({ error: 'Stock insuficiente para registrar esa venta.' });
    }

    const nextStock = Math.max(0, currentStock - qty);
    const nextSold = Number(existing.sold_count || 0) + qty;
    const markAsSold = Boolean(req.body?.markAsSold);
    const nextStatus = nextStock === 0 || markAsSold ? 'Vendido' : existing.status;

    await pool.query(
      'UPDATE productos SET stock = ?, sold_count = ?, status = ? WHERE id = ?',
      [nextStock, nextSold, nextStatus, req.params.id]
    );

    const listPrice = Number(existing.retail_price || 0) * qty;
    const salePrice =
      req.body?.sale_price !== undefined ? Number(req.body.sale_price) : listPrice;
    const discountAmount = Math.max(0, listPrice - salePrice);
    const totalCost =
      existing.cost_price !== null && existing.cost_price !== undefined
        ? Number(existing.cost_price) * qty
        : null;
    const netProfit = totalCost !== null ? salePrice - totalCost : null;
    const customerName = String(req.body?.customer_name || 'Venta directa').trim() || 'Venta directa';
    const notes = String(req.body?.notes || 'Venta registrada desde panel de control').trim();

    const saleId = crypto.randomUUID();
    await pool.query(
      `INSERT INTO historial_ventas (
        id, product_id, reservation_id, product_name, customer_name, quantity,
        cost_price, list_price, sale_price, discount_amount, deposit_amount,
        net_profit, included_in_dashboard, notes
      ) VALUES (?, ?, NULL, ?, ?, ?, ?, ?, ?, ?, 0, ?, 1, ?)`,
      [
        saleId,
        existing.id,
        existing.name,
        customerName,
        qty,
        totalCost,
        listPrice,
        salePrice,
        discountAmount,
        netProfit,
        notes,
      ]
    );

    const [rows] = await pool.query(`${PRODUCT_BASE_QUERY} WHERE p.id = ?`, [req.params.id]);
    const [saleRows] = await pool.query('SELECT * FROM historial_ventas WHERE id = ?', [saleId]);
    res.json({
      product: mapProductRow(rows[0], true),
      sale: saleRows[0],
    });
  } catch (err) {
    res.status(400).json({ error: formatDbError(err) });
  }
});

app.delete('/api/products/:id', requireAuth, async (req, res) => {
  try {
    const [existingRows] = await pool.query('SELECT image_path FROM productos WHERE id = ?', [
      req.params.id,
    ]);
    const existing = existingRows[0];

    await pool.query('DELETE FROM productos WHERE id = ?', [req.params.id]);
    if (existing?.image_path) {
      removeLocalImage(existing.image_path);
    }

    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: formatDbError(err) });
  }
});

// ============================================================================
// RESERVAS & ANTICIPOS (tabla: reservas, sin límite de días)
// ============================================================================

app.get('/api/admin/reservations', requireAuth, async (_req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM reservas ORDER BY created_at DESC');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: formatDbError(err) });
  }
});

app.post('/api/admin/reservations', requireAuth, async (req, res) => {
  try {
    const {
      product_id = null,
      product_name = '',
      customer_name = '',
      customer_phone = '',
      quantity = 1,
      agreed_price = 0,
      deposit_amount = 0,
      notes = '',
    } = req.body || {};

    if (!String(customer_name || '').trim()) {
      return res.status(400).json({ error: 'El nombre del cliente es obligatorio.' });
    }

    let resolvedName = String(product_name || '').trim();
    if (product_id) {
      const [prodRows] = await pool.query('SELECT id, name FROM productos WHERE id = ?', [
        product_id,
      ]);
      if (prodRows[0]) {
        resolvedName = prodRows[0].name;
        await pool.query("UPDATE productos SET status = 'Reservado' WHERE id = ?", [product_id]);
      }
    }

    if (!resolvedName) {
      return res.status(400).json({ error: 'Selecciona o indica el producto apartado.' });
    }

    const id = crypto.randomUUID();
    await pool.query(
      `INSERT INTO reservas (
        id, product_id, product_name, customer_name, customer_phone,
        quantity, agreed_price, deposit_amount, status, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Activa', ?)`,
      [
        id,
        product_id || null,
        resolvedName,
        String(customer_name).trim(),
        String(customer_phone || '').trim(),
        Math.max(1, Number(quantity || 1)),
        Math.max(0, Number(agreed_price || 0)),
        Math.max(0, Number(deposit_amount || 0)),
        String(notes || '').trim(),
      ]
    );

    const [rows] = await pool.query('SELECT * FROM reservas WHERE id = ?', [id]);
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(400).json({ error: formatDbError(err) });
  }
});

app.post('/api/admin/reservations/:id/complete', requireAuth, async (req, res) => {
  try {
    const [resRows] = await pool.query('SELECT * FROM reservas WHERE id = ?', [
      req.params.id,
    ]);
    const reservation = resRows[0];
    if (!reservation) {
      return res.status(404).json({ error: 'Reserva no encontrada.' });
    }

    const finalSalePrice =
      req.body?.final_sale_price !== undefined
        ? Math.max(0, Number(req.body.final_sale_price))
        : Number(reservation.agreed_price || 0);
    const notes = String(req.body?.notes || reservation.notes || 'Venta cerrada desde reserva').trim();

    let costPriceTotal = 0;
    if (reservation.product_id) {
      const [prodRows] = await pool.query('SELECT * FROM productos WHERE id = ?', [
        reservation.product_id,
      ]);
      const prod = prodRows[0];
      if (prod) {
        const qty = Math.max(1, Number(reservation.quantity || 1));
        costPriceTotal = Number(prod.cost_price || 0) * qty;
        const nextStock = Math.max(0, Number(prod.stock || 0) - qty);
        const nextSold = Number(prod.sold_count || 0) + qty;
        const nextStatus = nextStock === 0 ? 'Vendido' : 'Disponible';
        await pool.query(
          'UPDATE productos SET stock = ?, sold_count = ?, status = ? WHERE id = ?',
          [nextStock, nextSold, nextStatus, prod.id]
        );
      }
    }

    await pool.query("UPDATE reservas SET status = 'Completada' WHERE id = ?", [
      reservation.id,
    ]);

    const discountAmount = Math.max(0, Number(reservation.agreed_price || 0) - finalSalePrice);
    const netProfit = finalSalePrice - costPriceTotal;
    const saleId = crypto.randomUUID();

    await pool.query(
      `INSERT INTO historial_ventas (
        id, product_id, reservation_id, product_name, customer_name, quantity,
        cost_price, list_price, sale_price, discount_amount, deposit_amount,
        net_profit, included_in_dashboard, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
      [
        saleId,
        reservation.product_id,
        reservation.id,
        reservation.product_name,
        reservation.customer_name,
        Math.max(1, Number(reservation.quantity || 1)),
        costPriceTotal,
        Number(reservation.agreed_price || 0),
        finalSalePrice,
        discountAmount,
        Number(reservation.deposit_amount || 0),
        netProfit,
        notes,
      ]
    );

    const [updatedRes] = await pool.query('SELECT * FROM reservas WHERE id = ?', [
      reservation.id,
    ]);
    const [createdSale] = await pool.query('SELECT * FROM historial_ventas WHERE id = ?', [
      saleId,
    ]);
    res.json({ reservation: updatedRes[0], sale: createdSale[0] });
  } catch (err) {
    res.status(400).json({ error: formatDbError(err) });
  }
});

app.post('/api/admin/reservations/:id/cancel', requireAuth, async (req, res) => {
  try {
    const [resRows] = await pool.query('SELECT * FROM reservas WHERE id = ?', [
      req.params.id,
    ]);
    const reservation = resRows[0];
    if (!reservation) {
      return res.status(404).json({ error: 'Reserva no encontrada.' });
    }

    await pool.query("UPDATE reservas SET status = 'Cancelada' WHERE id = ?", [
      reservation.id,
    ]);

    if (reservation.product_id) {
      await pool.query(
        "UPDATE productos SET status = 'Disponible' WHERE id = ? AND status = 'Reservado' AND stock > 0",
        [reservation.product_id]
      );
    }

    const [updated] = await pool.query('SELECT * FROM reservas WHERE id = ?', [
      reservation.id,
    ]);
    res.json(updated[0]);
  } catch (err) {
    res.status(400).json({ error: formatDbError(err) });
  }
});

app.delete('/api/admin/reservations/:id', requireAuth, async (req, res) => {
  try {
    await pool.query('DELETE FROM reservas WHERE id = ?', [req.params.id]);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: formatDbError(err) });
  }
});

// ============================================================================
// HISTORIAL DE VENTAS & CONTABILIDAD (tabla: historial_ventas)
// ============================================================================

app.get('/api/admin/sales', requireAuth, async (_req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM historial_ventas ORDER BY sold_at DESC'
    );
    res.json(
      rows.map((r) => ({
        ...r,
        included_in_dashboard: Boolean(r.included_in_dashboard),
      }))
    );
  } catch (err) {
    res.status(500).json({ error: formatDbError(err) });
  }
});

app.post('/api/admin/sales', requireAuth, async (req, res) => {
  try {
    const {
      product_id = null,
      product_name = '',
      customer_name = 'Venta directa',
      quantity = 1,
      cost_price = 0,
      list_price = 0,
      sale_price = 0,
      notes = 'Venta registrada desde panel de control',
    } = req.body || {};

    const qty = Math.max(1, Number(quantity || 1));
    let resolvedName = String(product_name || '').trim();
    let totalCost = Number(cost_price || 0);
    let resolvedListPrice = Number(list_price || sale_price || 0);

    if (product_id) {
      const [prodRows] = await pool.query('SELECT * FROM productos WHERE id = ?', [product_id]);
      const prod = prodRows[0];
      if (prod) {
        resolvedName = prod.name;
        totalCost = Number(prod.cost_price || 0) * qty;
        resolvedListPrice = Number(prod.retail_price || 0) * qty;
        const nextStock = Math.max(0, Number(prod.stock || 0) - qty);
        const nextSold = Number(prod.sold_count || 0) + qty;
        const nextStatus = nextStock === 0 ? 'Vendido' : prod.status;
        await pool.query(
          'UPDATE productos SET stock = ?, sold_count = ?, status = ? WHERE id = ?',
          [nextStock, nextSold, nextStatus, prod.id]
        );
      }
    }

    if (!resolvedName) {
      return res.status(400).json({ error: 'El nombre del producto vendido es obligatorio.' });
    }

    const finalSalePrice = Math.max(0, Number(sale_price || 0));
    const discountAmount = Math.max(0, resolvedListPrice - finalSalePrice);
    const netProfit = finalSalePrice - totalCost;
    const id = crypto.randomUUID();

    await pool.query(
      `INSERT INTO historial_ventas (
        id, product_id, reservation_id, product_name, customer_name, quantity,
        cost_price, list_price, sale_price, discount_amount, deposit_amount,
        net_profit, included_in_dashboard, notes
      ) VALUES (?, ?, NULL, ?, ?, ?, ?, ?, ?, ?, 0, ?, 1, ?)`,
      [
        id,
        product_id || null,
        resolvedName,
        String(customer_name || 'Venta directa').trim() || 'Venta directa',
        qty,
        totalCost,
        resolvedListPrice,
        finalSalePrice,
        discountAmount,
        netProfit,
        String(notes || '').trim(),
      ]
    );

    const [rows] = await pool.query('SELECT * FROM historial_ventas WHERE id = ?', [id]);
    res.status(201).json({
      ...rows[0],
      included_in_dashboard: Boolean(rows[0].included_in_dashboard),
    });
  } catch (err) {
    res.status(400).json({ error: formatDbError(err) });
  }
});

app.patch('/api/admin/sales/:id/toggle-dashboard', requireAuth, async (req, res) => {
  try {
    const included = req.body?.included_in_dashboard ? 1 : 0;
    await pool.query(
      'UPDATE historial_ventas SET included_in_dashboard = ? WHERE id = ?',
      [included, req.params.id]
    );
    const [rows] = await pool.query('SELECT * FROM historial_ventas WHERE id = ?', [
      req.params.id,
    ]);
    if (!rows[0]) return res.status(404).json({ error: 'Registro de venta no encontrado.' });
    res.json({
      ...rows[0],
      included_in_dashboard: Boolean(rows[0].included_in_dashboard),
    });
  } catch (err) {
    res.status(400).json({ error: formatDbError(err) });
  }
});

app.delete('/api/admin/sales/:id', requireAuth, async (req, res) => {
  try {
    await pool.query('DELETE FROM historial_ventas WHERE id = ?', [req.params.id]);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: formatDbError(err) });
  }
});

// ============================================================================
// SUBIDA Y ELIMINACIÓN DE IMÁGENES LOCALES
// ============================================================================

app.post('/api/upload', requireAuth, upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No se recibió ningún archivo de imagen.' });
  }
  const imagePath = `products/${req.file.filename}`;
  const imageUrl = `/uploads/${imagePath}`;
  res.status(201).json({ imageUrl, imagePath });
});

app.delete('/api/upload', requireAuth, (req, res) => {
  try {
    const imagePath = req.body?.imagePath;
    if (imagePath) {
      removeLocalImage(imagePath);
    }
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err?.message || 'Error al eliminar imagen.' });
  }
});

app.listen(API_PORT, '0.0.0.0', () => {
  console.log(`✅ JHORGELI API (MySQL/XAMPP) lista en http://localhost:${API_PORT}`);
});
