import db from '../database/connection.js';

export const addReview = async (req, res) => {
  try {
    const { product_id, rating, comment } = req.body;
    if (!product_id || !rating) return res.status(400).json({ success: false, message: 'product_id and rating are required.' });
    await db.query(
      'INSERT INTO reviews (product_id, user_id, rating, comment) VALUES (?, ?, ?, ?)',
      [product_id, req.user.id, rating, comment || null]
    );
    // Update product rating
    const [[{ avg_rating }]] = await db.query('SELECT AVG(rating) AS avg_rating FROM reviews WHERE product_id = ?', [product_id]);
    await db.query('UPDATE products SET rating = ? WHERE id = ?', [parseFloat(avg_rating).toFixed(2), product_id]);
    res.status(201).json({ success: true, message: 'Review submitted.' });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ success: false, message: 'You already reviewed this product.' });
    res.status(500).json({ success: false, message: 'Server error.', error: err.message });
  }
};

export const getProductReviews = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT r.*, u.full_name AS reviewer_name FROM reviews r
      JOIN users u ON r.user_id = u.id
      WHERE r.product_id = ? ORDER BY r.created_at DESC
    `, [req.params.productId]);
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.', error: err.message });
  }
};

export const getNotifications = async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 20', [req.user.id]);
    await db.query('UPDATE notifications SET is_read = TRUE WHERE user_id = ?', [req.user.id]);
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.', error: err.message });
  }
};
