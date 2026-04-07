const Activity = require('../models/activityModel');
const News = require('../models/newsModel');

exports.getDashboardData = async (req, res) => {
    try {
        const activities = await Activity.find().sort({ timestamp: -1 }).limit(5);
        const news = await News.find().sort({ timestamp: -1 }).limit(5);
        
        // Mock data if empty
        if (activities.length === 0) {
           activities.push({
               title: "Mock Activity",
               subtitle: "Refactoring In Progress",
               icon: "settings",
               color: "#38bdf8",
               type: "post",
               timestamp: new Date()
           });
        }
        
        res.json({ activities, news });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};
