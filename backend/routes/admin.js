import express from 'express';
import { getDashboardStats, getAllUsers, getAllOrders, updateOrderStatusAdmin, getAllReviews, deleteReview, manageCoupons, createCoupon } from '../controllers/adminController.js';
import { authenticate, isAdmin } from '../middleware/auth.js';

const router = express.Router();

router.use(authenticate, isAdmin);

router.get('/dashboard', getDashboardStats);
router.get('/users', getAllUsers);
router.get('/orders', getAllOrders);
router.put('/orders/:id', updateOrderStatusAdmin);
router.get('/reviews', getAllReviews);
router.delete('/reviews/:id', deleteReview);
router.get('/coupons', manageCoupons);
router.post('/coupons', createCoupon);

export default router;
