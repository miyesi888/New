const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const app = express();
const PORT = process.env.PORT || 5000;
const useMongo = String(process.env.USE_MONGO || 'true').toLowerCase() === 'true';

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Sample Route
app.get('/', (req, res) => {
    res.json({ message: "UniLink REST API is active! 🚀" });
});

// Auth Routes
const authRoutes = require('./routes/authRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const adminRoutes = require('./routes/adminRoutes');
const parkingRoutes = require('./routes/parkingRoutes');
const cafeteriaRoutes = require('./routes/cafeteriaRoutes');

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/dashboard', dashboardRoutes);
app.use('/api/v1/admin', adminRoutes);
app.use('/api/v1/parking', parkingRoutes);
app.use('/api/v1/cafeteria', cafeteriaRoutes);

// Database Connection (optional)
if (useMongo) {
    mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/unilink', {
        serverSelectionTimeoutMS: 5000
    })
        .then(() => console.log("✅ MongoDB Connected Successfully"))
        .catch(err => {
            console.error("❌ MongoDB Connection Error:", err.message);
            console.error("💡 TIP: Ensure MongoDB is installed and running on localhost:27017");
        });
} else {
    console.log('ℹ️ MongoDB disabled (USE_MONGO=false). Running in Firebase-first mode.');
}

app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
});
