const admin = require('firebase-admin');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const getFirebaseAdmin = () => {
    if (admin.apps.length) return admin;
    const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
    if (!serviceAccountJson) throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON is not configured');
    const serviceAccount = JSON.parse(serviceAccountJson);
    admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
    });
    return admin;
};

const seedRooms = async () => {
    const db = getFirebaseAdmin().firestore();
    const rooms = [
        { id: 'R1', facultyId: 'F1', facultyName: 'Library', name: 'Quiet Zone A', capacity: 4 },
        { id: 'R2', facultyId: 'F1', facultyName: 'Library', name: 'Group Study B', capacity: 8 },
        { id: 'R3', facultyId: 'F2', facultyName: 'Business', name: 'Discussion Room 1', capacity: 6 },
        { id: 'R4', facultyId: 'F3', facultyName: 'Computing', name: 'Lab 1 Access', capacity: 15 },
        { id: 'R5', facultyId: 'F4', facultyName: 'Engineering', name: 'Drawing Hall Area', capacity: 20 },
    ];

    console.log('Seeding rooms...');
    for (const room of rooms) {
        await db.collection('study_rooms').doc(room.id).set({
            ...room,
            createdAt: admin.firestore.FieldValue.serverTimestamp()
        });
        console.log(`Added Room: ${room.name}`);
    }
    console.log('Seeding complete!');
    process.exit(0);
};

seedRooms().catch(err => {
    console.error('Error seeding:', err);
    process.exit(1);
});
