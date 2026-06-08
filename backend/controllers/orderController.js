import db from '../database/connection.js';

export const placeOrder = async (req, res) => {
  try {
    const { address_id, coupon_code, payment_method } = req.body;
    // Get cart items
    const [cart] = await db.query('SELECT id FROM carts WHERE user_id = ?', [req.user.id]);
    if (!cart.length) return res.status(400).json({ success: false, message: 'Cart is empty.' });
    const cartId = cart[0].id;
    const [items] = await db.query(
      'SELECT ci.*, p.price, p.discount_price, p.stock_quantity FROM cart_items ci JOIN products p ON ci.product_id = p.id WHERE ci.cart_id = ?',
      [cartId]
    );
    if (!items.length) return res.status(400).json({ success: false, message: 'Your cart is empty.' });

    let subtotal = 0;
    for (const item of items) {
      const effectivePrice = item.discount_price || item.price;
      subtotal += effectivePrice * item.quantity;
    }

    let discount = 0;
    if (coupon_code) {
      const [coupons] = await db.query('SELECT * FROM coupons WHERE code = ? AND is_active = 1', [coupon_code]);
      if (coupons.length > 0) {
        const coupon = coupons[0];
        if (subtotal >= coupon.min_order_value) {
          discount = coupon.discount_type === 'percentage' ? (subtotal * coupon.discount_value / 100) : coupon.discount_value;
        }
      }
    }

    const deliveryFee = 2500;
    const totalPrice = subtotal - discount + deliveryFee;

    const [orderResult] = await db.query(
      'INSERT INTO orders (user_id, address_id, subtotal, discount, delivery_fee, total_price, coupon_code) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [req.user.id, address_id, subtotal, discount, deliveryFee, totalPrice, coupon_code || null]
    );
    const orderId = orderResult.insertId;

    for (const item of items) {
      const price = item.discount_price || item.price;
      await db.query('INSERT INTO order_items (order_id, product_id, quantity, price, size, color) VALUES (?, ?, ?, ?, ?, ?)',
        [orderId, item.product_id, item.quantity, price, item.size, item.color]);
      await db.query('UPDATE products SET stock_quantity = stock_quantity - ? WHERE id = ?', [item.quantity, item.product_id]);
    }

    // Create payment record
    await db.query('INSERT INTO payments (order_id, payment_method, amount) VALUES (?, ?, ?)', [orderId, payment_method || 'Paystack', totalPrice]);
    // Create shipment record
    await db.query('INSERT INTO shipments (order_id, courier_name) VALUES (?, ?)', [orderId, 'DHL Express']);
    // Clear cart
    await db.query('DELETE FROM cart_items WHERE cart_id = ?', [cartId]);

    // Notify user
    await db.query('INSERT INTO notifications (user_id, title, message, type) VALUES (?, ?, ?, ?)',
      [req.user.id, 'Order Placed! 🎉', `Your order #${orderId} has been placed successfully. Total: ₦${totalPrice.toLocaleString()}`, 'order']);

    res.status(201).json({ success: true, message: 'Order placed successfully!', data: { order_id: orderId, total_price: totalPrice } });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.', error: err.message });
  }
};

export const getOrders = async (req, res) => {
  try {
    const [orders] = await db.query(`
      SELECT o.*, a.city, a.state FROM orders o
      LEFT JOIN addresses a ON o.address_id = a.id
      WHERE o.user_id = ? ORDER BY o.created_at DESC
    `, [req.user.id]);

    for (const order of orders) {
      const [items] = await db.query(`
        SELECT oi.*, p.name,
               (SELECT image_url FROM product_images WHERE product_id = p.id AND is_primary = 1 LIMIT 1) AS image
        FROM order_items oi JOIN products p ON oi.product_id = p.id WHERE oi.order_id = ?
      `, [order.id]);
      order.items = items;
    }
    res.json({ success: true, data: orders });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.', error: err.message });
  }
};

export const getOrderById = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT o.*, a.street, a.city, a.state, a.zip_code, a.country, a.phone AS delivery_phone,
             p.status AS payment_status, p.transaction_reference, p.payment_method,
             s.courier_name, s.tracking_number, s.status AS shipment_status, s.estimated_delivery
      FROM orders o
      LEFT JOIN addresses a ON o.address_id = a.id
      LEFT JOIN payments p ON o.id = p.order_id
      LEFT JOIN shipments s ON o.id = s.order_id
      WHERE o.id = ? AND o.user_id = ?
    `, [req.params.id, req.user.id]);
    if (!rows.length) return res.status(404).json({ success: false, message: 'Order not found.' });

    const [items] = await db.query(`
      SELECT oi.*, p.name, (SELECT image_url FROM product_images WHERE product_id = p.id AND is_primary = 1 LIMIT 1) AS image
      FROM order_items oi JOIN products p ON oi.product_id = p.id WHERE oi.order_id = ?
    `, [req.params.id]);

    res.json({ success: true, data: { ...rows[0], items } });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.', error: err.message });
  }
};

export const updateOrderStatus = async (req, res) => {
  try {
    const { status } = req.body;
    await db.query('UPDATE orders SET status = ? WHERE id = ?', [status, req.params.id]);
    res.json({ success: true, message: 'Order status updated.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.', error: err.message });
  }
};
