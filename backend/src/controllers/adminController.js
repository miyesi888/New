const User = require('../models/userModel');
const Activity = require('../models/activityModel');
const News = require('../models/newsModel');
const nodemailer = require('nodemailer');
const admin = require('firebase-admin');

const getTransporter = () => {
    const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
    if (!SMTP_HOST || !SMTP_PORT || !SMTP_USER || !SMTP_PASS) {
        return null;
    }

    return nodemailer.createTransport({
        host: SMTP_HOST,
        port: Number(SMTP_PORT),
        secure: Number(SMTP_PORT) === 465,
        auth: {
            user: SMTP_USER,
            pass: SMTP_PASS,
        },
    });
};

const getFirebaseAdmin = () => {
    if (admin.apps.length) {
        return admin;
    }

    const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
    if (!serviceAccountJson) {
        throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON is not configured on backend');
    }

    const serviceAccount = JSON.parse(serviceAccountJson);
    admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
    });

    return admin;
};

const requireAdminPortalKey = (req, res) => {
    const requiredKey = process.env.ADMIN_PORTAL_KEY;
    const providedKey = req.headers['x-admin-key'];

    if (requiredKey && providedKey !== requiredKey) {
        res.status(401).json({ message: 'Invalid admin key' });
        return false;
    }

    return true;
};

// @desc    Get all users
// @route   GET /api/v1/admin/users
// @access  PrivateAdmin
const getUsers = async (req, res) => {
    try {
        const users = await User.find({}).select('-password');
        res.json(users);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching users' });
    }
};

// @desc    Post news
// @route   POST /api/v1/admin/news
// @access  PrivateAdmin
const createNews = async (req, res) => {
    const { title, subtitle, imageUrl, date } = req.body;
    try {
        const news = await News.create({ title, subtitle, imageUrl, date });
        res.status(201).json(news);
    } catch (error) {
        res.status(400).json({ message: 'Invalid news data' });
    }
};

// @desc    Push general activity
// @route   POST /api/v1/admin/activities
// @access  PrivateAdmin
const createActivity = async (req, res) => {
    const { userId, title, subtitle, icon, color, type } = req.body;
    try {
        const activity = await Activity.create({ userId, title, subtitle, icon, color, type });
        res.status(201).json(activity);
    } catch (error) {
        res.status(400).json({ message: 'Invalid activity data' });
    }
};

// @desc    Create Firebase Auth user for staff
// @route   POST /api/v1/admin/create-auth-user
// @access  Public (optionally protected by ADMIN_PORTAL_KEY)
const createStaffAuthUser = async (req, res) => {
    try {
        if (!requireAdminPortalKey(req, res)) {
            return;
        }

        const { email, password, displayName } = req.body;

        if (!email || !password) {
            return res.status(400).json({ message: 'Email and password are required' });
        }

        const firebaseApiKey = process.env.FIREBASE_WEB_API_KEY;
        if (!firebaseApiKey) {
            return res.status(500).json({ message: 'FIREBASE_WEB_API_KEY is not configured on backend' });
        }

        const response = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${firebaseApiKey}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                email,
                password,
                returnSecureToken: true,
            }),
        });

        const data = await response.json();

        if (!response.ok) {
            const firebaseError = data?.error?.message || 'Unknown Firebase error';
            if (firebaseError === 'EMAIL_EXISTS') {
                return res.status(200).json({
                    message: 'Firebase Auth user already exists for this email',
                    existing: true,
                });
            }
            return res.status(400).json({ message: `Firebase Auth create failed: ${firebaseError}` });
        }

        // Best-effort profile update for display name.
        if (displayName && data.idToken) {
            await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:update?key=${firebaseApiKey}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    idToken: data.idToken,
                    displayName,
                    returnSecureToken: false,
                }),
            });
        }

        return res.status(201).json({
            message: 'Firebase Auth user created successfully',
            uid: data.localId,
            email: data.email,
        });
    } catch (error) {
        console.error('Create Firebase Auth user error:', error.message);
        return res.status(500).json({ message: 'Failed to create Firebase Auth user' });
    }
};

// @desc    Delete Firebase Auth user for staff
// @route   POST /api/v1/admin/delete-auth-user
// @access  Public (optionally protected by ADMIN_PORTAL_KEY)
const deleteStaffAuthUser = async (req, res) => {
    try {
        if (!requireAdminPortalKey(req, res)) {
            return;
        }

        const { uid, email } = req.body;
        if (!uid && !email) {
            return res.status(400).json({ message: 'uid or email is required' });
        }

        const firebaseAdmin = getFirebaseAdmin();
        let userRecord;

        if (uid) {
            userRecord = await firebaseAdmin.auth().getUser(uid);
        } else {
            userRecord = await firebaseAdmin.auth().getUserByEmail(String(email).trim().toLowerCase());
        }

        await firebaseAdmin.auth().deleteUser(userRecord.uid);

        return res.json({ message: 'Firebase Auth user deleted successfully', uid: userRecord.uid });
    } catch (error) {
        if (error.code === 'auth/user-not-found') {
            return res.status(404).json({ message: 'Firebase Auth user not found' });
        }

        if (error.message === 'FIREBASE_SERVICE_ACCOUNT_JSON is not configured on backend') {
            return res.status(500).json({ message: error.message });
        }

        console.error('Delete Firebase Auth user error:', error.message);
        return res.status(500).json({ message: 'Failed to delete Firebase Auth user' });
    }
};

// @desc    Send staff credentials email
// @route   POST /api/v1/admin/send-credentials
// @access  Public (optionally protected by ADMIN_PORTAL_KEY)
const sendStaffCredentialsEmail = async (req, res) => {
    try {
        if (!requireAdminPortalKey(req, res)) {
            return;
        }

        const { toEmail, staffName, role, password } = req.body;

        if (!toEmail || !staffName || !role || !password) {
            return res.status(400).json({ message: 'Missing required fields' });
        }

        const transporter = getTransporter();
        if (!transporter) {
            return res.status(500).json({ message: 'SMTP is not configured. Set SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS.' });
        }

        const fromEmail = process.env.SMTP_FROM || process.env.SMTP_USER;
        const subject = 'UniLink Staff Account Credentials';
        const text = `Hello ${staffName},\n\nYour UniLink staff account is ready.\n\nLogin Email: ${toEmail}\nRole: ${role}\nTemporary Password: ${password}\n\nPlease login and change your password immediately.\n\nUniLink Admin Team`;
        const html = `
          <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #111827;">
            <h2 style="margin-bottom: 12px;">UniLink Staff Account Ready</h2>
            <p>Hello <strong>${staffName}</strong>,</p>
            <p>Your UniLink staff account is ready.</p>
            <div style="padding: 12px; border: 1px solid #e5e7eb; border-radius: 8px; background: #f9fafb;">
              <p style="margin: 4px 0;"><strong>Login Email:</strong> ${toEmail}</p>
              <p style="margin: 4px 0;"><strong>Role:</strong> ${role}</p>
              <p style="margin: 4px 0;"><strong>Temporary Password:</strong> ${password}</p>
            </div>
            <p style="margin-top: 14px;">Please login and change your password immediately.</p>
            <p>UniLink Admin Team</p>
          </div>
        `;

        await transporter.sendMail({
            from: fromEmail,
            to: toEmail,
            subject,
            text,
            html,
        });

        return res.json({ message: 'Credential email sent successfully' });
    } catch (error) {
        console.error('Credential email error:', error.message);
        return res.status(500).json({ message: 'Failed to send credential email' });
    }
};

module.exports = { getUsers, createNews, createActivity, createStaffAuthUser, deleteStaffAuthUser, sendStaffCredentialsEmail };
