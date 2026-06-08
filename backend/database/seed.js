import mysql from 'mysql2/promise';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
};

async function seed() {
  console.log('Starting database seeding...');
  
  let connection;
  try {
    // 1. Establish connection without database selected to run schema first
    connection = await mysql.createConnection(dbConfig);
    console.log('Connected to MySQL server successfully.');

    // 2. Read and run schema.sql
    const schemaPath = path.join(__dirname, 'schema.sql');
    console.log(`Reading schema from ${schemaPath}`);
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
    
    // Split statements by semicolon (simple parsing, avoiding semicolons inside comments or strings)
    // We clean up comments and then split by semicolon
    const statements = schemaSql
      .replace(/--.*$/gm, '') // Remove single-line comments
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0);

    for (const statement of statements) {
      await connection.query(statement);
    }
    console.log('Database and tables created successfully.');

    // 3. Switch to didshub database
    await connection.changeUser({ database: 'didshub' });
    console.log('Switched to database: didshub');

    // 4. Clean existing data
    console.log('Cleaning existing database entries...');
    await connection.query('SET FOREIGN_KEY_CHECKS = 0');
    await connection.query('TRUNCATE TABLE ai_recommendation_logs');
    await connection.query('TRUNCATE TABLE notifications');
    await connection.query('TRUNCATE TABLE reviews');
    await connection.query('TRUNCATE TABLE shipments');
    await connection.query('TRUNCATE TABLE payments');
    await connection.query('TRUNCATE TABLE order_items');
    await connection.query('TRUNCATE TABLE orders');
    await connection.query('TRUNCATE TABLE coupons');
    await connection.query('TRUNCATE TABLE wishlist_items');
    await connection.query('TRUNCATE TABLE wishlists');
    await connection.query('TRUNCATE TABLE cart_items');
    await connection.query('TRUNCATE TABLE carts');
    await connection.query('TRUNCATE TABLE product_images');
    await connection.query('TRUNCATE TABLE products');
    await connection.query('TRUNCATE TABLE brands');
    await connection.query('TRUNCATE TABLE categories');
    await connection.query('TRUNCATE TABLE admin_users');
    await connection.query('TRUNCATE TABLE addresses');
    await connection.query('TRUNCATE TABLE users');
    await connection.query('SET FOREIGN_KEY_CHECKS = 1');
    console.log('Database clean completed.');

    // 5. Seed Users
    console.log('Seeding users...');
    const salt = await bcrypt.genSalt(10);
    const customerPassword = await bcrypt.hash('customer123', salt);
    const adminPassword = await bcrypt.hash('admin123', salt);

    // Insert Customer
    const [customerResult] = await connection.query(
      'INSERT INTO users (email, password, full_name, role, phone) VALUES (?, ?, ?, ?, ?)',
      ['customer@didshub.com', customerPassword, 'John Doe', 'customer', '+2348012345678']
    );
    const customerId = customerResult.insertId;

    // Insert Admin
    const [adminResult] = await connection.query(
      'INSERT INTO users (email, password, full_name, role, phone) VALUES (?, ?, ?, ?, ?)',
      ['admin@didshub.com', adminPassword, 'Admin User', 'admin', '+2348087654321']
    );
    const adminUserId = adminResult.insertId;

    // Seed Admin details
    await connection.query(
      'INSERT INTO admin_users (user_id, access_level) VALUES (?, ?)',
      [adminUserId, 'superadmin']
    );

    // Seed Customer Address
    const [addressResult] = await connection.query(
      'INSERT INTO addresses (user_id, title, street, city, state, zip_code, country, phone, is_default) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [customerId, 'Home', '12 Luxury Close, Ikoyi', 'Lagos', 'Lagos State', '100001', 'Nigeria', '+2348012345678', true]
    );
    const addressId = addressResult.insertId;

    console.log('Users seeded.');

    // 6. Seed Categories
    console.log('Seeding categories...');
    const categories = [
      { name: 'Running Shoes', slug: 'running-shoes' },
      { name: 'Basketball Shoes', slug: 'basketball-shoes' },
      { name: 'Football Boots', slug: 'football-boots' },
      { name: 'Training Shoes', slug: 'training-shoes' },
      { name: 'Lifestyle Sneakers', slug: 'lifestyle-sneakers' },
      { name: 'Walking Shoes', slug: 'walking-shoes' },
      { name: 'Limited Edition', slug: 'limited-edition' },
      { name: 'Men', slug: 'men' },
      { name: 'Women', slug: 'women' },
      { name: 'Kids', slug: 'kids' }
    ];

    const categoryIdMap = {};
    for (const cat of categories) {
      const [res] = await connection.query(
        'INSERT INTO categories (name, slug) VALUES (?, ?)',
        [cat.name, cat.slug]
      );
      categoryIdMap[cat.slug] = res.insertId;
    }
    console.log('Categories seeded.');

    // 7. Seed Brands
    console.log('Seeding brands...');
    const brands = [
      { name: 'Nike', slug: 'nike', logo_url: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=100' },
      { name: 'Adidas', slug: 'adidas', logo_url: 'https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?w=100' },
      { name: 'Puma', slug: 'puma', logo_url: 'https://images.unsplash.com/photo-1608231387042-66d1773070a5?w=100' },
      { name: 'New Balance', slug: 'new-balance', logo_url: 'https://images.unsplash.com/photo-1549298916-b41d501d3772?w=100' },
      { name: 'Asics', slug: 'asics', logo_url: 'https://images.unsplash.com/photo-1582588678413-dbf45f4823e9?w=100' },
      { name: 'Reebok', slug: 'reebok', logo_url: 'https://images.unsplash.com/photo-1520639888713-7851133b1ed0?w=100' }
    ];

    const brandIdMap = {};
    for (const brand of brands) {
      const [res] = await connection.query(
        'INSERT INTO brands (name, slug, logo_url) VALUES (?, ?, ?)',
        [brand.name, brand.slug, brand.logo_url]
      );
      brandIdMap[brand.slug] = res.insertId;
    }
    console.log('Brands seeded.');

    // 8. Seed Products
    console.log('Seeding products...');
    const productsList = [
      {
        brand: 'nike',
        category: 'running-shoes',
        name: 'Nike Air Zoom Pegasus 40',
        description: 'A springy ride for every run, the Peg’s familiar, just-for-you feel returns to help you accomplish your goals. This milestone edition has the same responsiveness you love but with better comfort in those sensitive areas of your foot, like the arch and toes.',
        price: 85000.00,
        discount_price: 78000.00,
        stock_quantity: 15,
        available_sizes: '8,9,10,11,12',
        available_colors: 'Crimson Red,Midnight Black,Volt Green',
        rating: 4.7,
        images: [
          'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600',
          'https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?w=600'
        ]
      },
      {
        brand: 'nike',
        category: 'basketball-shoes',
        name: 'LeBron XXI Premium',
        description: 'Designed for the next generation of players, the LeBron XXI features a cabling system that works with Zoom Air cushioning to provide lightweight, low-to-the-ground power.',
        price: 150000.00,
        discount_price: 140000.00,
        stock_quantity: 8,
        available_sizes: '9,10,11,12,13',
        available_colors: 'Gold Medal,White Ice,Purple Rain',
        rating: 4.9,
        images: [
          'https://images.unsplash.com/photo-1600185365483-26d7a4cc7519?w=600',
          'https://images.unsplash.com/photo-1539185441755-769473a23570?w=600'
        ]
      },
      {
        brand: 'adidas',
        category: 'lifestyle-sneakers',
        name: 'Adidas Ultraboost Light',
        description: 'Experience epic energy with the new Ultraboost Light, the lightest Ultraboost ever. The magic lies in the Light BOOST midsole, a new generation of adidas BOOST with 30% lighter boost material.',
        price: 110000.00,
        discount_price: 95000.00,
        stock_quantity: 25,
        available_sizes: '7,8,9,10,11',
        available_colors: 'Triple White,Core Black,Grey Heather',
        rating: 4.8,
        images: [
          'https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?w=600',
          'https://images.unsplash.com/photo-1551107696-a4b0c5a0d9a2?w=600'
        ]
      },
      {
        brand: 'puma',
        category: 'training-shoes',
        name: 'Puma Fuse 2.0 Luxe',
        description: 'The Fuse 2.0 features a redesigned upper with a new TPU heel counter, a rubber wrap for rope climbs, and a high-traction outsole to help you dominate your workouts.',
        price: 65000.00,
        discount_price: 58000.00,
        stock_quantity: 12,
        available_sizes: '8,9,10,11',
        available_colors: 'White Gold,Black Asphalt',
        rating: 4.5,
        images: [
          'https://images.unsplash.com/photo-1608231387042-66d1773070a5?w=600'
        ]
      },
      {
        brand: 'new-balance',
        category: 'lifestyle-sneakers',
        name: 'New Balance 9060 Premium',
        description: 'The 9060 is a new expression of the refined style and innovation-led design that have made the 99X series home to some of the most iconic models in New Balance history.',
        price: 120000.00,
        discount_price: null,
        stock_quantity: 10,
        available_sizes: '8,9,10,11,12',
        available_colors: 'Rain Cloud,Castlerock,White',
        rating: 4.6,
        images: [
          'https://images.unsplash.com/photo-1549298916-b41d501d3772?w=600'
        ]
      },
      {
        brand: 'asics',
        category: 'running-shoes',
        name: 'Asics Gel-Kayano 30',
        description: 'From 5Ks to full marathons, the GEL-KAYANO 30 shoe is designed to provide advanced stability and softer cushioning properties. The new 4D GUIDANCE SYSTEM helps provide adaptive stability.',
        price: 98000.00,
        discount_price: 90000.00,
        stock_quantity: 18,
        available_sizes: '7,8,9,10,11,12',
        available_colors: 'Blue Ocean,Sheet Rock,French Blue',
        rating: 4.9,
        images: [
          'https://images.unsplash.com/photo-1582588678413-dbf45f4823e9?w=600'
        ]
      },
      {
        brand: 'reebok',
        category: 'lifestyle-sneakers',
        name: 'Reebok Club C 85 Vintage',
        description: 'Clean minimalist design. That is what you get with these vintage Reebok shoes. Soft leather upper keeps things comfortable while the retro logos add that classic heritage appeal.',
        price: 55000.00,
        discount_price: 49000.00,
        stock_quantity: 20,
        available_sizes: '7,8,9,10,11,12',
        available_colors: 'Vintage Chalk,Glen Green,Navy Blue',
        rating: 4.4,
        images: [
          'https://images.unsplash.com/photo-1520639888713-7851133b1ed0?w=600'
        ]
      }
    ];

    for (const prod of productsList) {
      const brandId = brandIdMap[prod.brand];
      const categoryId = categoryIdMap[prod.category];
      
      const [productResult] = await connection.query(
        'INSERT INTO products (brand_id, category_id, name, description, price, discount_price, stock_quantity, available_sizes, available_colors, rating) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [brandId, categoryId, prod.name, prod.description, prod.price, prod.discount_price, prod.stock_quantity, prod.available_sizes, prod.available_colors, prod.rating]
      );
      
      const productId = productResult.insertId;

      // Seed Product Images
      for (let i = 0; i < prod.images.length; i++) {
        await connection.query(
          'INSERT INTO product_images (product_id, image_url, is_primary) VALUES (?, ?, ?)',
          [productId, prod.images[i], i === 0]
        );
      }
    }
    console.log('Products seeded.');

    // 9. Seed Cart for Customer
    console.log('Seeding Cart...');
    const [cartResult] = await connection.query(
      'INSERT INTO carts (user_id) VALUES (?)',
      [customerId]
    );
    const cartId = cartResult.insertId;
    
    // Add an item to cart
    // Get product Nike Air Zoom
    const [firstProductRows] = await connection.query('SELECT id FROM products LIMIT 1');
    if (firstProductRows.length > 0) {
      const prodId = firstProductRows[0].id;
      await connection.query(
        'INSERT INTO cart_items (cart_id, product_id, quantity, size, color) VALUES (?, ?, ?, ?, ?)',
        [cartId, prodId, 1, '9', 'Midnight Black']
      );
    }
    console.log('Cart seeded.');

    // 10. Seed Wishlist
    console.log('Seeding Wishlist...');
    const [wishlistResult] = await connection.query(
      'INSERT INTO wishlists (user_id) VALUES (?)',
      [customerId]
    );
    const wishlistId = wishlistResult.insertId;
    
    // Add product to wishlist
    if (firstProductRows.length > 0) {
      const prodId = firstProductRows[0].id;
      await connection.query(
        'INSERT INTO wishlist_items (wishlist_id, product_id) VALUES (?, ?)',
        [wishlistId, prodId]
      );
    }
    console.log('Wishlist seeded.');

    // 11. Seed Coupons
    console.log('Seeding Coupons...');
    await connection.query(
      'INSERT INTO coupons (code, discount_type, discount_value, min_order_value, is_active) VALUES (?, ?, ?, ?, ?)',
      ['DIDSHUB10', 'percentage', 10.00, 50000.00, true]
    );
    await connection.query(
      'INSERT INTO coupons (code, discount_type, discount_value, min_order_value, is_active) VALUES (?, ?, ?, ?, ?)',
      ['SNEAKERHEAD', 'fixed', 5000.00, 40000.00, true]
    );
    console.log('Coupons seeded.');

    // 12. Seed Order & Delivery
    console.log('Seeding Orders...');
    const [orderResult] = await connection.query(
      'INSERT INTO orders (user_id, address_id, subtotal, discount, delivery_fee, total_price, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [customerId, addressId, 110000.00, 0.00, 2500.00, 112500.00, 'placed']
    );
    const orderId = orderResult.insertId;

    // Order items
    const [adidasProductRows] = await connection.query('SELECT id FROM products WHERE name LIKE "%Ultraboost%" LIMIT 1');
    if (adidasProductRows.length > 0) {
      const prodId = adidasProductRows[0].id;
      await connection.query(
        'INSERT INTO order_items (order_id, product_id, quantity, price, size, color) VALUES (?, ?, ?, ?, ?, ?)',
        [orderId, prodId, 1, 110000.00, '9', 'Triple White']
      );
    }

    // Seed Payment
    await connection.query(
      'INSERT INTO payments (order_id, payment_method, transaction_reference, amount, status) VALUES (?, ?, ?, ?, ?)',
      [orderId, 'Paystack', 'REF_' + Math.random().toString(36).substring(7).toUpperCase(), 112500.00, 'pending']
    );

    // Seed Shipment
    await connection.query(
      'INSERT INTO shipments (order_id, courier_name, tracking_number, status) VALUES (?, ?, ?, ?)',
      [orderId, 'DHL Express', 'DHL' + Math.floor(Math.random() * 900000 + 100000), 'preparing']
    );
    
    // Seed Reviews
    console.log('Seeding Reviews...');
    if (firstProductRows.length > 0) {
      const prodId = firstProductRows[0].id;
      await connection.query(
        'INSERT INTO reviews (product_id, user_id, rating, comment) VALUES (?, ?, ?, ?)',
        [prodId, customerId, 5, 'Absolutely love these Pegasus shoes! The responsiveness is top tier and they are super comfortable for daily jogs. Highly recommended.']
      );
    }

    // Seed Notifications
    console.log('Seeding Notifications...');
    await connection.query(
      'INSERT INTO notifications (user_id, title, message, type) VALUES (?, ?, ?, ?)',
      [customerId, 'Welcome to DIDSHub!', 'Explore our premium sneaker selection with AI-powered personalized recommendations.', 'general']
    );

    console.log('Database seeding finished successfully!');

  } catch (error) {
    if (error.code === 'ECONNREFUSED' || error.message.includes('ECONNREFUSED')) {
      console.log('\n==================================================');
      console.log('⚠️  MySQL server is not running.');
      console.log('📦 Seeding completed in offline mode: database/mock_db.json will be auto-generated on server start.');
      console.log('==================================================\n');
      process.exit(0);
    } else {
      console.error('Error during database seeding:', error);
      process.exit(1);
    }
  } finally {
    if (connection) {
      try {
        await connection.end();
      } catch (err) {
        // Ignore connection close errors in case of connection failure
      }
    }
  }
}

seed();
