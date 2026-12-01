const express = require('express');
const router = express.Router();
const { signup, login, getProfile, getProfilePhoto, updateProfile } = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');

// Ensure this says 'signup' to match the frontend call
router.post('/signup', signup); 
router.post('/login', login);
router.get('/profile', protect, getProfile);
router.get('/profile/photo', protect, getProfilePhoto);
router.patch('/profile', protect, updateProfile);

module.exports = router;