import db from '../database/connection.js';

const getOrCreateCart = async (userId) => {
  const [rows] = await db.query('SELECT id FROM carts WHERE user_id = ?', [userId]);
  if (rows.length > 0) return rows[0].id;
  const [result] = await db.query('INSERT INTO carts (user_id) VALUES (?)', [userId]);
  return result.insertId;
};

export const getCart = async (req, res) => {
  try {
    const cartId = await getOrCreateCart(req.user.id);
    const [items] = await db.query(`
      SELECT ci.*, p.name, p.price, p.discount_price,
             (SELECT image_url FROM product_images WHERE product_id = p.id AND is_primary = 1 LIMIT 1) AS image
      FROM cart_items ci
      JOIN products p ON ci.product_id = p.id
      WHERE ci.cart_id = ?
    `, [cartId]);
    res.json({ success: true, data: items });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.', error: err.message });
  }
};

export const addToCart = async (req, res) => {
  try {
    const { product_id, quantity = 1, size, color } = req.body;
    if (!product_id || !size || !color) return res.status(400).json({ success: false, message: 'product_id, size and color are required.' });
    const cartId = await getOrCreateCart(req.user.id);
    const [existing] = await db.query('SELECT id, quantity FROM cart_items WHERE cart_id=? AND product_id=? AND size=? AND color=?', [cartId, product_id, size, color]);
    if (existing.length > 0) {
      await db.query('UPDATE cart_items SET quantity = quantity + ? WHERE id = ?', [quantity, existing[0].id]);
    } else {
      await db.query('INSERT INTO cart_items (cart_id, product_id, quantity, size, color) VALUES (?, ?, ?, ?, ?)', [cartId, product_id, quantity, size, color]);
    }
    res.json({ success: true, message: 'Item added to cart.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.', error: err.message });
  }
};

export const updateCartItem = async (req, res) => {
  try {
    const { quantity } = req.body;
    if (quantity < 1) return res.status(400).json({ success: false, message: 'Quantity must be at least 1.' });
    await db.query('UPDATE cart_items SET quantity = ? WHERE id = ?', [quantity, req.params.itemId]);
    res.json({ success: true, message: 'Cart updated.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.', error: err.message });
  }
};

export const removeFromCart = async (req, res) => {
  try {
    await db.query('DELETE FROM cart_items WHERE id = ?', [req.params.itemId]);
    res.json({ success: true, message: 'Item removed from cart.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.', error: err.message });
  }
};

export const clearCart = async (req, res) => {
  try {
    const cartId = await getOrCreateCart(req.user.id);
    await db.query('DELETE FROM cart_items WHERE cart_id = ?', [cartId]);
    res.json({ success: true, message: 'Cart cleared.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.', error: err.message });
  }
};

export const getWishlist = async (req, res) => {
  try {
    const [wishlist] = await db.query('SELECT id FROM wishlists WHERE user_id = ?', [req.user.id]);
    if (wishlist.length === 0) return res.json({ success: true, data: [] });
    const [items] = await db.query(`
      SELECT wi.id, p.id AS product_id, p.name, p.price, p.discount_price, p.rating,
             (SELECT image_url FROM product_images WHERE product_id = p.id AND is_primary = 1 LIMIT 1) AS image
      FROM wishlist_items wi JOIN products p ON wi.product_id = p.id
      WHERE wi.wishlist_id = ?
    `, [wishlist[0].id]);
    res.json({ success: true, data: items });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.', error: err.message });
  }
};

export const addToWishlist = async (req, res) => {
  try {
    const { product_id } = req.body;
    const [wishlist] = await db.query('SELECT id FROM wishlists WHERE user_id = ?', [req.user.id]);
    let wishlistId = wishlist.length > 0 ? wishlist[0].id : null;
    if (!wishlistId) {
      const [r] = await db.query('INSERT INTO wishlists (user_id) VALUES (?)', [req.user.id]);
      wishlistId = r.insertId;
    }
    await db.query('INSERT IGNORE INTO wishlist_items (wishlist_id, product_id) VALUES (?, ?)', [wishlistId, product_id]);
    res.json({ success: true, message: 'Added to wishlist.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.', error: err.message });
  }
};

export const removeFromWishlist = async (req, res) => {
  try {
    await db.query('DELETE FROM wishlist_items WHERE id = ?', [req.params.itemId]);
    res.json({ success: true, message: 'Removed from wishlist.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.', error: err.message });
  }
};
