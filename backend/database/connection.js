import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let pool = null;
let isAlaSqlFallback = false;
let alasqlInstance = null;
let initPromise = null;

const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'didshub',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  charset: 'utf8mb4',
};

async function checkAndInitDb() {
  if (initPromise) return initPromise;
  
  initPromise = (async () => {
    try {
      // Try to connect to MySQL
      const tempConnection = await mysql.createConnection({
        host: dbConfig.host,
        user: dbConfig.user,
        password: dbConfig.password,
      });
      await tempConnection.end();
      
      // If successful, initialize regular connection pool
      pool = mysql.createPool(dbConfig);
      console.log(`\n🚀 Connected to MySQL successfully at ${dbConfig.host}`);
    } catch (err) {
      isAlaSqlFallback = true;
      await initAlaSql();
    }
  })();
  
  return initPromise;
}

async function initAlaSql() {
  const alasqlModule = await import('alasql');
  alasqlInstance = alasqlModule.default;
  
  console.log('\n==================================================');
  console.log('⚠️  MySQL connection refused. Starting AlaSQL Fallback.');
  console.log('📦 Zero-Install Database Active (In-Memory with file persistence)');
  console.log('==================================================\n');
  
  // 1. Run schema
  const schemaPath = path.join(__dirname, 'schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');
  const cleanSql = cleanSqlForAlaSql(schemaSql);
  
  const statements = cleanSql
    .split(';')
    .map(stmt => stmt.trim())
    .filter(stmt => stmt.length > 0);
    
  for (const statement of statements) {
    try {
      alasqlInstance(statement);
    } catch (e) {
      if (!statement.toUpperCase().startsWith('CREATE DATABASE') && !statement.toUpperCase().startsWith('USE ')) {
        console.error('AlaSQL Schema Statement Error:', statement, e.message);
      }
    }
  }
  
  // 2. Load data from local file or run seeding
  const mockDbPath = path.join(__dirname, 'mock_db.json');
  if (fs.existsSync(mockDbPath)) {
    console.log(`Loading database state from ${mockDbPath}...`);
    try {
      const data = JSON.parse(fs.readFileSync(mockDbPath, 'utf8'));
      for (const tableName in data) {
        if (alasqlInstance.tables[tableName]) {
          alasqlInstance.tables[tableName].data = data[tableName];
        }
      }
      console.log('Database state loaded successfully.');
    } catch (err) {
      console.error('Error loading mock database state, re-seeding...', err);
      await seedAlaSql();
    }
  } else {
    console.log('No mock database state found. Seeding initial data...');
    await seedAlaSql();
  }
}

function cleanSqlForAlaSql(sql) {
  let clean = sql.replace(/--.*$/gm, '');
  const lines = clean.split('\n');
  const filteredLines = lines.filter(line => {
    const trimmed = line.trim().toUpperCase();
    if (trimmed.startsWith('INDEX ')) return false;
    if (trimmed.startsWith('FOREIGN KEY ')) return false;
    if (trimmed.startsWith('UNIQUE KEY ')) return false;
    if (trimmed.startsWith('KEY ')) return false;
    return true;
  });
  
  clean = filteredLines.join('\n');
  clean = clean.replace(/,\s*\)/g, '\n)');
  clean = clean.replace(/\)\s*ENGINE\s*=\s*\w+\s*(DEFAULT\s+CHARSET\s*=\s*\w+)?;/gi, ');');
  clean = clean.replace(/AUTO_INCREMENT/gi, 'IDENTITY');
  clean = clean.replace(/ENUM\([^)]+\)/gi, 'VARCHAR(255)');
  clean = clean.replace(/ON UPDATE CURRENT_TIMESTAMP/gi, '');
  clean = clean.replace(/CHECK\s*\([^)]+\)/gi, '');
  return clean;
}

function saveAlaSqlState() {
  if (!alasqlInstance) return;
  const data = {};
  for (const tableName in alasqlInstance.tables) {
    data[tableName] = alasqlInstance.tables[tableName].data;
  }
  const mockDbPath = path.join(__dirname, 'mock_db.json');
  fs.writeFileSync(mockDbPath, JSON.stringify(data, null, 2), 'utf8');
}

async function seedAlaSql() {
  try {
    const salt = await bcrypt.genSalt(10);
    const customerPassword = await bcrypt.hash('customer123', salt);
    const adminPassword = await bcrypt.hash('admin123', salt);

    // 1. Seed Users
    alasqlInstance('INSERT INTO users (id, email, password, full_name, role, phone) VALUES (?, ?, ?, ?, ?, ?)', 
      [1, 'customer@didshub.com', customerPassword, 'John Doe', 'customer', '+2348012345678']);
    alasqlInstance('INSERT INTO users (id, email, password, full_name, role, phone) VALUES (?, ?, ?, ?, ?, ?)', 
      [2, 'admin@didshub.com', adminPassword, 'Admin User', 'admin', '+2348087654321']);

    // 2. Admin Users
    alasqlInstance('INSERT INTO admin_users (id, user_id, access_level) VALUES (?, ?, ?)', 
      [1, 2, 'superadmin']);

    // 3. Addresses
    alasqlInstance('INSERT INTO addresses (id, user_id, title, street, city, state, zip_code, country, phone, is_default) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', 
      [1, 1, 'Home', '12 Luxury Close, Ikoyi', 'Lagos', 'Lagos State', '100001', 'Nigeria', '+2348012345678', true]);

    // 4. Categories
    const categories = [
      { id: 1, name: 'Running Shoes', slug: 'running-shoes' },
      { id: 2, name: 'Basketball Shoes', slug: 'basketball-shoes' },
      { id: 3, name: 'Football Boots', slug: 'football-boots' },
      { id: 4, name: 'Training Shoes', slug: 'training-shoes' },
      { id: 5, name: 'Lifestyle Sneakers', slug: 'lifestyle-sneakers' },
      { id: 6, name: 'Walking Shoes', slug: 'walking-shoes' },
      { id: 7, name: 'Limited Edition', slug: 'limited-edition' },
      { id: 8, name: 'Men', slug: 'men' },
      { id: 9, name: 'Women', slug: 'women' },
      { id: 10, name: 'Kids', slug: 'kids' }
    ];
    for (const cat of categories) {
      alasqlInstance('INSERT INTO categories (id, name, slug) VALUES (?, ?, ?)', [cat.id, cat.name, cat.slug]);
    }

    // 5. Brands
    const brands = [
      { id: 1, name: 'Nike', slug: 'nike', logo_url: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=100' },
      { id: 2, name: 'Adidas', slug: 'adidas', logo_url: 'https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?w=100' },
      { id: 3, name: 'Puma', slug: 'puma', logo_url: 'https://images.unsplash.com/photo-1608231387042-66d1773070a5?w=100' },
      { id: 4, name: 'New Balance', slug: 'new-balance', logo_url: 'https://images.unsplash.com/photo-1549298916-b41d501d3772?w=100' },
      { id: 5, name: 'Asics', slug: 'asics', logo_url: 'https://images.unsplash.com/photo-1582588678413-dbf45f4823e9?w=100' },
      { id: 6, name: 'Reebok', slug: 'reebok', logo_url: 'https://images.unsplash.com/photo-1520639888713-7851133b1ed0?w=100' }
    ];
    for (const b of brands) {
      alasqlInstance('INSERT INTO brands (id, name, slug, logo_url) VALUES (?, ?, ?, ?)', [b.id, b.name, b.slug, b.logo_url]);
    }

    // 6. Products & Product Images
    const productsList = [
      {
        id: 1, brand_id: 1, category_id: 1,
        name: 'Nike Air Zoom Pegasus 40',
        description: 'A springy ride for every run, the Peg’s familiar, just-for-you feel returns to help you accomplish your goals. This milestone edition has the same responsiveness you love but with better comfort in those sensitive areas of your foot, like the arch and toes.',
        price: 85000.00, discount_price: 78000.00, stock_quantity: 15, available_sizes: '8,9,10,11,12', available_colors: 'Crimson Red,Midnight Black,Volt Green', rating: 4.7,
        images: [
          'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600',
          'https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?w=600'
        ]
      },
      {
        id: 2, brand_id: 1, category_id: 2,
        name: 'LeBron XXI Premium',
        description: 'Designed for the next generation of players, the LeBron XXI features a cabling system that works with Zoom Air cushioning to provide lightweight, low-to-the-ground power.',
        price: 150000.00, discount_price: 140000.00, stock_quantity: 8, available_sizes: '9,10,11,12,13', available_colors: 'Gold Medal,White Ice,Purple Rain', rating: 4.9,
        images: [
          'https://images.unsplash.com/photo-1600185365483-26d7a4cc7519?w=600',
          'https://images.unsplash.com/photo-1539185441755-769473a23570?w=600'
        ]
      },
      {
        id: 3, brand_id: 2, category_id: 5,
        name: 'Adidas Ultraboost Light',
        description: 'Experience epic energy with the new Ultraboost Light, the lightest Ultraboost ever. The magic lies in the Light BOOST midsole, a new generation of adidas BOOST with 30% lighter boost material.',
        price: 110000.00, discount_price: 95000.00, stock_quantity: 25, available_sizes: '7,8,9,10,11', available_colors: 'Triple White,Core Black,Grey Heather', rating: 4.8,
        images: [
          'https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?w=600',
          'https://images.unsplash.com/photo-1551107696-a4b0c5a0d9a2?w=600'
        ]
      },
      {
        id: 4, brand_id: 3, category_id: 4,
        name: 'Puma Fuse 2.0 Luxe',
        description: 'The Fuse 2.0 features a redesigned upper with a new TPU heel counter, a rubber wrap for rope climbs, and a high-traction outsole to help you dominate your workouts.',
        price: 65000.00, discount_price: 58000.00, stock_quantity: 12, available_sizes: '8,9,10,11', available_colors: 'White Gold,Black Asphalt', rating: 4.5,
        images: [
          'https://images.unsplash.com/photo-1608231387042-66d1773070a5?w=600'
        ]
      },
      {
        id: 5, brand_id: 4, category_id: 5,
        name: 'New Balance 9060 Premium',
        description: 'The 9060 is a new expression of the refined style and innovation-led design that have made the 99X series home to some of the most iconic models in New Balance history.',
        price: 120000.00, discount_price: null, stock_quantity: 10, available_sizes: '8,9,10,11,12', available_colors: 'Rain Cloud,Castlerock,White', rating: 4.6,
        images: [
          'https://images.unsplash.com/photo-1549298916-b41d501d3772?w=600'
        ]
      },
      {
        id: 6, brand_id: 5, category_id: 1,
        name: 'Asics Gel-Kayano 30',
        description: 'From 5Ks to full marathons, the GEL-KAYANO 30 shoe is designed to provide advanced stability and softer cushioning properties. The new 4D GUIDANCE SYSTEM helps provide adaptive stability.',
        price: 98000.00, discount_price: 90000.00, stock_quantity: 18, available_sizes: '7,8,9,10,11,12', available_colors: 'Blue Ocean,Sheet Rock,French Blue', rating: 4.9,
        images: [
          'https://images.unsplash.com/photo-1582588678413-dbf45f4823e9?w=600'
        ]
      },
      {
        id: 7, brand_id: 6, category_id: 5,
        name: 'Reebok Club C 85 Vintage',
        description: 'Clean minimalist design. That is what you get with these vintage Reebok shoes. Soft leather upper keeps things comfortable while the retro logos add that classic heritage appeal.',
        price: 55000.00, discount_price: 49000.00, stock_quantity: 20, available_sizes: '7,8,9,10,11,12', available_colors: 'Vintage Chalk,Glen Green,Navy Blue', rating: 4.4,
        images: [
          'https://images.unsplash.com/photo-1520639888713-7851133b1ed0?w=600'
        ]
      }
    ];

    let imgId = 1;
    for (const p of productsList) {
      alasqlInstance('INSERT INTO products (id, brand_id, category_id, name, description, price, discount_price, stock_quantity, available_sizes, available_colors, rating) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', 
        [p.id, p.brand_id, p.category_id, p.name, p.description, p.price, p.discount_price, p.stock_quantity, p.available_sizes, p.available_colors, p.rating]);
        
      for (let i = 0; i < p.images.length; i++) {
        alasqlInstance('INSERT INTO product_images (id, product_id, image_url, is_primary) VALUES (?, ?, ?, ?)', 
          [imgId++, p.id, p.images[i], i === 0]);
      }
    }

    // 7. Carts & Cart Items
    alasqlInstance('INSERT INTO carts (id, user_id) VALUES (?, ?)', [1, 1]);
    alasqlInstance('INSERT INTO cart_items (id, cart_id, product_id, quantity, size, color) VALUES (?, ?, ?, ?, ?, ?)', 
      [1, 1, 1, 1, '9', 'Midnight Black']);

    // 8. Wishlists & Wishlist Items
    alasqlInstance('INSERT INTO wishlists (id, user_id) VALUES (?, ?)', [1, 1]);
    alasqlInstance('INSERT INTO wishlist_items (id, wishlist_id, product_id) VALUES (?, ?, ?)', 
      [1, 1, 1]);

    // 9. Coupons
    alasqlInstance('INSERT INTO coupons (id, code, discount_type, discount_value, min_order_value, is_active) VALUES (?, ?, ?, ?, ?, ?)', 
      [1, 'DIDSHUB10', 'percentage', 10.00, 50000.00, true]);
    alasqlInstance('INSERT INTO coupons (id, code, discount_type, discount_value, min_order_value, is_active) VALUES (?, ?, ?, ?, ?, ?)', 
      [2, 'SNEAKERHEAD', 'fixed', 5000.00, 40000.00, true]);

    // 10. Orders & Order Items
    alasqlInstance('INSERT INTO orders (id, user_id, address_id, subtotal, discount, delivery_fee, total_price, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', 
      [1, 1, 1, 110000.00, 0.00, 2500.00, 112500.00, 'placed']);
    alasqlInstance('INSERT INTO order_items (id, order_id, product_id, quantity, price, size, color) VALUES (?, ?, ?, ?, ?, ?, ?)', 
      [1, 1, 3, 1, 110000.00, '9', 'Triple White']);

    // 11. Payments
    alasqlInstance('INSERT INTO payments (id, order_id, payment_method, transaction_reference, amount, status) VALUES (?, ?, ?, ?, ?, ?)', 
      [1, 1, 'Paystack', 'REF_INITIAL_MOCK_PAYMENT_99', 112500.00, 'pending']);

    // 12. Shipments
    alasqlInstance('INSERT INTO shipments (id, order_id, courier_name, tracking_number, status) VALUES (?, ?, ?, ?, ?)', 
      [1, 1, 'DHL Express', 'DHL482910', 'preparing']);

    // 13. Reviews
    alasqlInstance('INSERT INTO reviews (id, product_id, user_id, rating, comment) VALUES (?, ?, ?, ?, ?)', 
      [1, 1, 1, 5, 'Absolutely love these Pegasus shoes! The responsiveness is top tier and they are super comfortable for daily jogs. Highly recommended.']);

    // 14. Notifications
    alasqlInstance('INSERT INTO notifications (id, user_id, title, message, type) VALUES (?, ?, ?, ?, ?)', 
      [1, 1, 'Welcome to DIDSHub!', 'Explore our premium sneaker selection with AI-powered personalized recommendations.', 'general']);

    saveAlaSqlState();
    console.log('AlaSQL pre-seeding completed and mock_db.json written.');
  } catch (err) {
    console.error('Failed to pre-seed AlaSQL database:', err);
  }
}

const alasqlPool = {
  query: async (sql, params) => {
    await checkAndInitDb();
    let cleanSql = sql.replace(/\bAS\s+total\b/gi, 'AS "total"');
    const queryParams = params ? [...params] : [];
    
    // Intercept LIMIT and OFFSET placeholders for AlaSQL
    const limitOffsetRegex = /LIMIT\s+(\?)\s*(?:OFFSET\s+(\?))?/i;
    const match = cleanSql.match(limitOffsetRegex);
    if (match) {
      if (match[2]) { // LIMIT ? OFFSET ?
        const offsetVal = queryParams.pop();
        const limitVal = queryParams.pop();
        cleanSql = cleanSql.replace(/LIMIT\s+\?\s*OFFSET\s+\?/i, `LIMIT ${limitVal} OFFSET ${offsetVal}`);
      } else if (match[1]) { // LIMIT ?
        const limitVal = queryParams.pop();
        cleanSql = cleanSql.replace(/LIMIT\s+\?/i, `LIMIT ${limitVal}`);
      }
    }
    
    try {
      const isInsert = cleanSql.trim().toUpperCase().startsWith('INSERT ');
      const isUpdate = cleanSql.trim().toUpperCase().startsWith('UPDATE ');
      const isDelete = cleanSql.trim().toUpperCase().startsWith('DELETE ');
      
      const rows = alasqlInstance(cleanSql, queryParams);
      
      if (isInsert) {
        const insertMatch = cleanSql.match(/INSERT\s+INTO\s+([a-zA-Z0-9_]+)/i);
        let insertId = 0;
        if (insertMatch) {
          const tableName = insertMatch[1];
          const maxIdRows = alasqlInstance(`SELECT MAX(id) AS maxId FROM ${tableName}`);
          insertId = (maxIdRows && maxIdRows[0] && maxIdRows[0].maxId) || 0;
        }
        saveAlaSqlState();
        return [{ insertId }, []];
      }
      
      if (isUpdate || isDelete) {
        saveAlaSqlState();
        return [{ affectedRows: rows }, []];
      }
      
      return [rows, []];
    } catch (err) {
      console.error('AlaSQL Query Exception on SQL:', cleanSql, 'Params:', queryParams, err);
      throw err;
    }
  },
  
  execute: async (sql, params) => {
    return alasqlPool.query(sql, params);
  },
  
  getConnection: async () => {
    return {
      query: alasqlPool.query,
      execute: alasqlPool.execute,
      release: () => {},
    };
  }
};

const poolWrapper = {
  query: async (sql, params) => {
    await checkAndInitDb();
    if (isAlaSqlFallback) {
      return alasqlPool.query(sql, params);
    } else {
      return pool.query(sql, params);
    }
  },
  execute: async (sql, params) => {
    await checkAndInitDb();
    if (isAlaSqlFallback) {
      return alasqlPool.execute(sql, params);
    } else {
      return pool.execute(sql, params);
    }
  },
  getConnection: async () => {
    await checkAndInitDb();
    if (isAlaSqlFallback) {
      return alasqlPool.getConnection();
    } else {
      return pool.getConnection();
    }
  }
};

export default poolWrapper;
