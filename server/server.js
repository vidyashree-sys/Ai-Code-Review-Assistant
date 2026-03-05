require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');

// IMPORT protect correctly using destructuring
const { protect } = require('./middleware/authMiddleware');

const app = express();

// Connect to Database
connectDB();

// GLOBAL MIDDLEWARE (Must be before routes)
app.use(cors());
app.use(express.json()); 

// ROUTES
app.use('/api/auth', require('./routes/authRoutes'));

// PROTECTED TEST ROUTE
// Use this to verify your Day 7 task is working!
app.get('/api/test-protected', protect, (req, res) => {
    res.json({
        message: `Access Granted! Welcome ${req.user.username}`,
        userDetails: req.user
    });
});

// Health Check
app.get('/', (req, res) => res.send('API is Running...'));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Server running on Port ${PORT}`));