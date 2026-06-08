import db from '../database/connection.js';

export const getDashboardStats = async (req, res) => {
  try {
    const [[{ total_users }]] = await db.query('SELECT COUNT(*) AS total_users FROM users WHERE role = "customer"');
    const [[{ total_products }]] = await db.query('SELECT COUNT(*) AS total_products FROM products WHERE status = "active"');
    const [[{ total_orders }]] = await db.query('SELECT COUNT(*) AS total_orders FROM orders');
    const [[{ total_revenue }]] = await db.query('SELECT COALESCE(SUM(total_price), 0) AS total_revenue FROM orders WHERE status != "cancelled"');
    const [[{ pending_orders }]] = await db.query('SELECT COUNT(*) AS pending_orders FROM orders WHERE status = "placed"');
    const [[{ delivered_orders }]] = await db.query('SELECT COUNT(*) AS delivered_orders FROM orders WHERE status = "delivered"');
    const [low_stock] = await db.query('SELECT id, name, stock_quantity FROM products WHERE stock_quantity <= 5 AND status = "active"');

    // Sales by brand
    const [salesByBrand] = await db.query(`
      SELECT b.name AS brand, COUNT(oi.id) AS sales
      FROM order_items oi JOIN products p ON oi.product_id = p.id JOIN brands b ON p.brand_id = b.id
      GROUP BY b.name ORDER BY sales DESC
    `);

    // Recent orders
    const [recent_orders] = await db.query(`
      SELECT o.id, u.full_name, u.email, o.total_price, o.status, o.created_at
      FROM orders o JOIN users u ON o.user_id = u.id ORDER BY o.created_at DESC LIMIT 10
    `);

    res.json({
      success: true,
      data: { total_users, total_products, total_orders, total_revenue, pending_orders, delivered_orders, low_stock, salesByBrand, recent_orders }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.', error: err.message });
  }
};

export const getAllUsers = async (req, res) => {
  try {
    const [rows] = await db.query('SELECT id, full_name, email, phone, role, created_at FROM users ORDER BY created_at DESC');
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.', error: err.message });
  }
};

export const getAllOrders = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT o.*, u.full_name, u.email, s.courier_name, s.tracking_number, s.status AS shipment_status
      FROM orders o JOIN users u ON o.user_id = u.id
      LEFT JOIN shipments s ON o.id = s.order_id
      ORDER BY o.created_at DESC
    `);
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.', error: err.message });
  }
};

export const updateOrderStatusAdmin = async (req, res) => {
  try {
    const { status, tracking_number, courier_name } = req.body;
    await db.query('UPDATE orders SET status = ? WHERE id = ?', [status, req.params.id]);
    if (tracking_number || courier_name) {
      await db.query('UPDATE shipments SET tracking_number = ?, courier_name = ?, status = ? WHERE order_id = ?',
        [tracking_number, courier_name, 'dispatched', req.params.id]);
    }
    const [[{ user_id }]] = await db.query('SELECT user_id FROM orders WHERE id = ?', [req.params.id]);
    await db.query('INSERT INTO notifications (user_id, title, message, type) VALUES (?, ?, ?, ?)',
      [user_id, 'Order Update 📦', `Your order #${req.params.id} status: ${status}.`, 'order']);
    res.json({ success: true, message: 'Order updated.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.', error: err.message });
  }
};

export const getAllReviews = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT r.*, u.full_name, p.name AS product_name FROM reviews r
      JOIN users u ON r.user_id = u.id JOIN products p ON r.product_id = p.id
      ORDER BY r.created_at DESC
    `);
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.', error: err.message });
  }
};

export const deleteReview = async (req, res) => {
  try {
    await db.query('DELETE FROM reviews WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Review deleted.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.', error: err.message });
  }
};

export const manageCoupons = async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM coupons ORDER BY created_at DESC');
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.', error: err.message });
  }
};

export const createCoupon = async (req, res) => {
  try {
    const { code, discount_type, discount_value, min_order_value, end_date } = req.body;
    await db.query('INSERT INTO coupons (code, discount_type, discount_value, min_order_value, end_date) VALUES (?, ?, ?, ?, ?)',
      [code, discount_type, discount_value, min_order_value || 0, end_date || null]);
    res.status(201).json({ success: true, message: 'Coupon created.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.', error: err.message });
  }
};
