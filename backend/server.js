import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

import authRoutes from './routes/auth.js';
import productRoutes from './routes/products.js';
import cartRoutes from './routes/cart.js';
import orderRoutes from './routes/orders.js';
import reviewRoutes from './routes/reviews.js';
import adminRoutes from './routes/admin.js';
import aiRoutes from './routes/ai.js';

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors({ origin: '*', methods: ['GET', 'POST', 'PUT', 'DELETE'], allowedHeaders: ['Content-Type', 'Authorization'] }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve Website (Admin Dashboard) at root
app.use(express.static(path.join(__dirname, '../admin-dashboard')));

// Health Check API
app.get('/api/health', (req, res) => res.json({ success: true, message: '🚀 DIDSHub API is running!', version: '1.0.0' }));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/shop', cartRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/ai', aiRoutes);

// 404 Handler
app.use((req, res) => res.status(404).json({ success: false, message: 'Route not found.' }));

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('Global Error:', err.stack);
  res.status(500).json({ success: false, message: 'Internal server error.', error: err.message });
});

app.listen(PORT, () => {
  console.log(`\n🚀 DIDSHub Server running on http://localhost:${PORT}`);
  console.log(`📦 Database: ${process.env.DB_NAME || 'didshub'} @ ${process.env.DB_HOST || 'localhost'}`);
  console.log(`🤖 Gemini AI: ${process.env.GEMINI_API_KEY ? 'Connected' : 'Simulation Mode'}\n`);
});

export default app;
