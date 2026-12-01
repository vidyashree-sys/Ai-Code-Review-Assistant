const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');

const {
  generateReview,
  runChallenge,
  getUserHistory,
  getUserProgress,
  deleteReview,
} = require('../controllers/reviewController');

router.post('/analyze', protect, generateReview);
router.post('/run', protect, runChallenge);
router.get('/history', protect, getUserHistory);
router.get('/progress', protect, getUserProgress);
router.delete('/:id', protect, deleteReview);

module.exports = router;