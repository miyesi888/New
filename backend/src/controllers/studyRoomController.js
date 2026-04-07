const admin = require('firebase-admin');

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

// @desc    Get all study room bookings
// @route   GET /api/v1/study-rooms
// @access  Private/Admin
// @desc    Get all study room assets
// @route   GET /api/v1/study-rooms/rooms
// @access  Public/Private
const getAllRooms = async (req, res) => {
    try {
        const firebaseAdmin = getFirebaseAdmin();
        const db = firebaseAdmin.firestore();
        
        const snapshot = await db.collection('study_rooms').get();
        const rooms = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));

        res.json(rooms);
    } catch (error) {
        console.error('Error fetching study rooms:', error.message);
        res.status(500).json({ message: 'Failed to fetch rooms' });
    }
};

// @desc    Create a new study room asset
// @route   POST /api/v1/study-rooms/rooms
// @access  Private/Admin
const createRoom = async (req, res) => {
    const { name, capacity, facultyId, facultyName } = req.body;

    if (!name || !capacity || !facultyId) {
        return res.status(400).json({ message: 'Missing required room details' });
    }

    try {
        const firebaseAdmin = getFirebaseAdmin();
        const db = firebaseAdmin.firestore();
        
        const newRoom = {
            name,
            capacity: parseInt(capacity),
            facultyId,
            facultyName: facultyName || 'General',
            createdAt: admin.firestore.FieldValue.serverTimestamp()
        };

        const docRef = await db.collection('study_rooms').add(newRoom);
        res.status(201).json({ id: docRef.id, ...newRoom });
    } catch (error) {
        console.error('Error creating study room:', error.message);
        res.status(500).json({ message: 'Failed to create room' });
    }
};

// @desc    Delete a study room asset
// @route   DELETE /api/v1/study-rooms/rooms/:id
// @access  Private/Admin
const deleteRoomAsset = async (req, res) => {
    const { id } = req.params;

    try {
        const firebaseAdmin = getFirebaseAdmin();
        const db = firebaseAdmin.firestore();
        
        await db.collection('study_rooms').doc(id).delete();
        res.json({ message: 'Room deleted successfully', id });
    } catch (error) {
        console.error('Error deleting study room:', error.message);
        res.status(500).json({ message: 'Failed to delete room' });
    }
};

const getAllBookings = async (req, res) => {
    try {
        const firebaseAdmin = getFirebaseAdmin();
        const db = firebaseAdmin.firestore();
        
        const snapshot = await db.collection('space_bookings').orderBy('timestamp', 'desc').get();
        const bookings = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
            timestamp: doc.data().timestamp ? doc.data().timestamp.toDate() : null
        }));

        res.json(bookings);
    } catch (error) {
        console.error('Error fetching study room bookings:', error.message);
        res.status(500).json({ message: 'Failed to fetch bookings' });
    }
};

// @desc    Update study room booking status
// @route   PATCH /api/v1/study-rooms/:id
// @access  Private/Admin
const updateBookingStatus = async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;

    if (!['pending', 'confirmed', 'rejected'].includes(status)) {
        return res.status(400).json({ message: 'Invalid status' });
    }

    try {
        const firebaseAdmin = getFirebaseAdmin();
        const db = firebaseAdmin.firestore();
        
        await db.collection('space_bookings').doc(id).update({
            status,
            updatedAt: admin.firestore.FieldValue.serverTimestamp()
        });

        res.json({ message: `Booking status updated to ${status}`, id });
    } catch (error) {
        console.error('Error updating booking status:', error.message);
        res.status(500).json({ message: 'Failed to update booking status' });
    }
};

// @desc    Delete a study room booking
// @route   DELETE /api/v1/study-rooms/:id
// @access  Private/Admin
const deleteBooking = async (req, res) => {
    const { id } = req.params;

    try {
        const firebaseAdmin = getFirebaseAdmin();
        const db = firebaseAdmin.firestore();
        
        await db.collection('space_bookings').doc(id).delete();

        res.json({ message: 'Booking deleted successfully', id });
    } catch (error) {
        console.error('Error deleting booking:', error.message);
        res.status(500).json({ message: 'Failed to delete booking' });
    }
};

module.exports = {
    getAllBookings,
    updateBookingStatus,
    deleteBooking,
    getAllRooms,
    createRoom,
    deleteRoomAsset
};
