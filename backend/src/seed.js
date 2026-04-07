const mongoose = require('mongoose');
const User = require('./models/userModel');
const Activity = require('./models/activityModel');
const News = require('./models/newsModel');
const Parking = require('./models/parkingModel');
const Order = require('./models/orderModel');
require('dotenv').config();

const seedData = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/unilink', {
            serverSelectionTimeoutMS: 5000
        });
        console.log("🌱 Seeding started...");

        // Clear existing data
        await User.deleteMany({});
        await Activity.deleteMany({});
        await News.deleteMany({});
        await Parking.deleteMany({});
        await Order.deleteMany({});

        // Create Users
        const student = await User.create({
            email: 'student@unilink.com', password: 'stupassword', name: 'Imansha', role: 'student'
        });
        const admin = await User.create({
            email: 'admin@unilink.com', password: 'admin123', name: 'System Admin', role: 'admin'
        });
        const chef = await User.create({
            email: 'chef@unilink.com', password: 'chefpassword', name: 'Head Chef', role: 'cafeteria_manager'
        });
        const security = await User.create({
            email: 'security@unilink.com', password: 'secpassword', name: 'Guard Room', role: 'security'
        });

        // Create Activities
        await Activity.create([
            { userId: student._id, title: "Parking secured", subtitle: "Zone A - Slot 42", icon: "car", color: "#14b8a6", type: "parking" }
        ]);

        // Create News
        await News.create([
            { title: "Awards Night", subtitle: "NSBM Annual event", imageUrl: "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&q=80&w=800", date: "MAY 01" }
        ]);

        // Create Parking Zones
        await Parking.create([
            { zone: "Zone A", totalSlots: 50, availableSlots: 15, status: "Open" },
            { zone: "Zone B", totalSlots: 30, availableSlots: 2, status: "Full" },
            { zone: "Zone C", totalSlots: 100, availableSlots: 85, status: "Open" }
        ]);

        // Create Sample Orders
        await Order.create([
            { userId: student._id, items: [{ name: "Fried Rice", quantity: 1, price: 12 }], totalAmount: 12, status: "Preparing", type: "Dine-in", orderNumber: "4501" },
            { userId: student._id, items: [{ name: "Burger Combo", quantity: 2, price: 15 }], totalAmount: 30, status: "Pending", type: "Takeaway", orderNumber: "4502" }
        ]);

        console.log("✅ Seeding complete!");
        process.exit();
    } catch (err) {
        console.error("❌ Seeding failed:", err);
        process.exit(1);
    }
};

seedData();
