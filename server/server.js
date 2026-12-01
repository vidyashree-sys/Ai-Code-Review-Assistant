const path = require('path');
const dotenv = require('dotenv');
dotenv.config({ path: path.join(__dirname, '.env.local') });
dotenv.config({ path: path.join(__dirname, '.env') });
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const reviewRoutes = require('./routes/reviewRoutes');

const app = express();

// 1. DATABASE CONNECTION
connectDB();

// 2. MIDDLEWARE 
// Important: CORS must be configured before your routes
app.use(cors({
    origin: true, // Allows your frontend to connect from any local port
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']
}));

// Body Parsers (Increased limit to handle larger code snippets)
app.use(express.json({ limit: '10mb' })); 
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// 3. ROUTES
// Auth Routes
app.use('/api/auth', require('./routes/authRoutes'));

// Review & Analysis Routes (This handles the /analyze and history calls)
app.use('/api/review', reviewRoutes);

// 4. HEALTH CHECK / ROOT ROUTE
app.get('/', (req, res) => {
    res.status(200).send('🚀 AI Judge API is Running Successfully...');
});

// 5. SERVER INITIALIZATION
const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () => {
    console.log(`
    ============================================
    🚀 Server running on http://localhost:${PORT}
    📡 API Base URL: http://localhost:${PORT}/api
    📅 Date: ${new Date().toLocaleString()}
    ============================================
    `);
});

// Handle unhandled promise rejections (Optional but good for stability)
process.on('unhandledRejection', (err) => {
    console.log(`Error: ${err.message}`);
    // Close server & exit process
    // server.close(() => process.exit(1));
});