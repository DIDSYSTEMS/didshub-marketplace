import express from 'express';
import { addReview, getProductReviews, getNotifications } from '../controllers/reviewController.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

router.post('/', authenticate, addReview);
router.get('/product/:productId', getProductReviews);
router.get('/notifications', authenticate, getNotifications);

export default router;
