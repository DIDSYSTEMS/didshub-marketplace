import db from '../database/connection.js';

export const getProducts = async (req, res) => {
  try {
    const { brand, category, min_price, max_price, sort = 'created_at', order = 'DESC', page = 1, limit = 20, search } = req.query;
    let whereClause = 'WHERE p.status = "active"';
    const params = [];

    if (brand) { whereClause += ' AND b.slug = ?'; params.push(brand); }
    if (category) { whereClause += ' AND c.slug = ?'; params.push(category); }
    if (min_price) { whereClause += ' AND p.price >= ?'; params.push(min_price); }
    if (max_price) { whereClause += ' AND p.price <= ?'; params.push(max_price); }
    if (search) { whereClause += ' AND p.name LIKE ?'; params.push(`%${search}%`); }

    const validSort = ['price', 'rating', 'created_at', 'name'];
    const sortField = validSort.includes(sort) ? sort : 'created_at';

    const offset = (parseInt(page) - 1) * parseInt(limit);
    const sql = `
      SELECT p.*, b.name AS brand_name, b.slug AS brand_slug, c.name AS category_name, c.slug AS category_slug,
             (SELECT image_url FROM product_images WHERE product_id = p.id AND is_primary = 1 LIMIT 1) AS primary_image
      FROM products p
      JOIN brands b ON p.brand_id = b.id
      JOIN categories c ON p.category_id = c.id
      ${whereClause}
      ORDER BY p.${sortField} ${order === 'ASC' ? 'ASC' : 'DESC'}
      LIMIT ? OFFSET ?
    `;
    params.push(parseInt(limit), offset);

    const [rows] = await db.query(sql, params);
    const [[{ total }]] = await db.query(`SELECT COUNT(*) AS total FROM products p JOIN brands b ON p.brand_id = b.id JOIN categories c ON p.category_id = c.id ${whereClause}`, params.slice(0, -2));

    res.json({ success: true, data: rows, total, page: parseInt(page), limit: parseInt(limit) });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.', error: err.message });
  }
};

export const getProductById = async (req, res) => {
  try {
    const { id } = req.params;
    const [rows] = await db.query(`
      SELECT p.*, b.name AS brand_name, b.slug AS brand_slug, c.name AS category_name
      FROM products p
      JOIN brands b ON p.brand_id = b.id
      JOIN categories c ON p.category_id = c.id
      WHERE p.id = ? AND p.status = "active"
    `, [id]);
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Product not found.' });

    const [images] = await db.query('SELECT * FROM product_images WHERE product_id = ?', [id]);
    const [reviews] = await db.query(`
      SELECT r.*, u.full_name AS reviewer_name FROM reviews r
      JOIN users u ON r.user_id = u.id
      WHERE r.product_id = ? ORDER BY r.created_at DESC LIMIT 10
    `, [id]);

    res.json({ success: true, data: { ...rows[0], images, reviews } });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.', error: err.message });
  }
};

export const getCategories = async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM categories');
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.', error: err.message });
  }
};

export const getBrands = async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM brands');
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.', error: err.message });
  }
};

export const createProduct = async (req, res) => {
  try {
    const { brand_id, category_id, name, description, price, discount_price, stock_quantity, available_sizes, available_colors, images } = req.body;
    const [result] = await db.query(
      'INSERT INTO products (brand_id, category_id, name, description, price, discount_price, stock_quantity, available_sizes, available_colors) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [brand_id, category_id, name, description, price, discount_price || null, stock_quantity, available_sizes, available_colors]
    );
    const productId = result.insertId;
    if (images && images.length > 0) {
      for (let i = 0; i < images.length; i++) {
        await db.query('INSERT INTO product_images (product_id, image_url, is_primary) VALUES (?, ?, ?)', [productId, images[i], i === 0]);
      }
    }
    res.status(201).json({ success: true, message: 'Product created.', data: { id: productId } });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.', error: err.message });
  }
};

export const updateProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, price, discount_price, stock_quantity, available_sizes, available_colors, status } = req.body;
    await db.query(
      'UPDATE products SET name=?, description=?, price=?, discount_price=?, stock_quantity=?, available_sizes=?, available_colors=?, status=? WHERE id=?',
      [name, description, price, discount_price || null, stock_quantity, available_sizes, available_colors, status, id]
    );
    res.json({ success: true, message: 'Product updated.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.', error: err.message });
  }
};

export const deleteProduct = async (req, res) => {
  try {
    await db.query('UPDATE products SET status = "inactive" WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Product removed.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.', error: err.message });
  }
};
