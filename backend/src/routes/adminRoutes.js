const express = require('express');
const router = express.Router();
const { protect, adminOnly } = require('../middleware/adminMiddleware');
const { getUsers, createNews, createActivity, createStaffAuthUser, deleteStaffAuthUser, sendStaffCredentialsEmail } = require('../controllers/adminController');

router.post('/create-auth-user', createStaffAuthUser);
router.post('/delete-auth-user', deleteStaffAuthUser);
router.post('/send-credentials', sendStaffCredentialsEmail);

// All admin routes are protected and require 'admin' role
router.use(protect);
router.use(adminOnly);

router.get('/users', getUsers);
router.post('/news', createNews);
router.post('/activities', createActivity);

module.exports = router;
