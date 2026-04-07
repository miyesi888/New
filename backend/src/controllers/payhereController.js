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

const pickFirstString = (...values) => {
    for (const value of values) {
        if (typeof value === 'string' && value.trim()) {
            return value.trim();
        }
    }

    return null;
};

const normalizeStatus = (value) => {
    if (!value) return 'received';
    return String(value).trim().toLowerCase();
};

const isSuccessfulStatus = (status) => {
    if (!status) return false;
    return ['2', 'success', 'completed', 'charged', 'captured'].includes(status);
};

const extractCardLast4 = (payload) => {
    const cardNo = pickFirstString(
        payload.card_no,
        payload.card_number,
        payload.masked_card,
        payload.maskedCard,
        payload.last4,
        payload.card_last4,
    );
    if (!cardNo) return null;

    const digits = String(cardNo).replace(/\D/g, '');
    if (!digits) return null;
    return digits.length > 4 ? digits.slice(-4) : digits;
};

// @desc    Receive PayHere payment notification
// @route   POST /api/v1/cafeteria/payhere/notify
// @access  Public
const handlePayHereNotification = async (req, res) => {
    try {
        const firebaseAdmin = getFirebaseAdmin();
        const firestore = firebaseAdmin.firestore();
        const payload = req.body || {};

        const configuredMerchantId = (process.env.PAYHERE_MERCHANT_ID || '').trim();
        const incomingMerchantId = pickFirstString(payload.merchant_id, payload.merchantId);
        if (configuredMerchantId && incomingMerchantId && configuredMerchantId !== incomingMerchantId) {
            return res.status(400).json({ message: 'Invalid merchant id' });
        }

        const paymentId = pickFirstString(payload.payment_id, payload.paymentId, payload.merchant_payment_id);
        const orderId = pickFirstString(payload.order_id, payload.orderId, payload.merchant_order_id, payload.custom_2);
        const customerToken = pickFirstString(
            payload.customer_token,
            payload.customerToken,
            payload.token,
            payload.rec_token,
            payload.recToken,
            payload.customer_token_id,
        );
        const email = pickFirstString(payload.email, payload.customer_email)?.toLowerCase();
        const status = normalizeStatus(pickFirstString(payload.status, payload.payment_status, payload.payhere_status));
        const cardLast4 = extractCardLast4(payload);
        const userId = pickFirstString(payload.custom_1, payload.user_id, payload.userId, payload.customer_id);

        const notificationId = paymentId || `${Date.now()}`;

        await firestore.collection('payhere_notifications').doc(notificationId).set({
            paymentId,
            orderId,
            customerToken,
            email,
            status,
            cardLast4,
            userId,
            payload,
            receivedAt: firebaseAdmin.firestore.FieldValue.serverTimestamp(),
        }, { merge: true });

        const hasToken = Boolean(customerToken && String(customerToken).trim());
        const shouldEnableSavedCard = hasToken || isSuccessfulStatus(status);
        const tokenState = shouldEnableSavedCard ? 'saved' : status;
        const userPatch = {
            payhereTokenStatus: tokenState,
            payhereSavedCardEnabled: shouldEnableSavedCard,
            payhereTokenUpdatedAt: firebaseAdmin.firestore.FieldValue.serverTimestamp(),
            updatedAt: firebaseAdmin.firestore.FieldValue.serverTimestamp(),
        };

        if (hasToken) {
            userPatch.payhereCustomerToken = customerToken;
            if (cardLast4) {
                userPatch.savedCardLast4 = cardLast4;
            }
        }

        if (userId) {
            await firestore.collection('users').doc(userId).set(userPatch, { merge: true });
        } else if (email) {
            const userQuery = await firestore.collection('users').where('email', '==', email).limit(1).get();
            if (!userQuery.empty) {
                await userQuery.docs[0].ref.set(userPatch, { merge: true });
            }
        }

        if (customerToken && orderId) {
            const orderQuery = await firestore.collection('cafeteria_orders')
                .where('orderId', '==', orderId)
                .limit(1)
                .get();

            if (!orderQuery.empty) {
                await orderQuery.docs[0].ref.set({
                    payhereCustomerToken: customerToken,
                    payhereTokenStatus: tokenState,
                    payhereTokenUpdatedAt: firebaseAdmin.firestore.FieldValue.serverTimestamp(),
                }, { merge: true });
            }
        }

        return res.status(200).json({ received: true });
    } catch (error) {
        console.error('PayHere notification error:', error.message);

        if (error.message === 'FIREBASE_SERVICE_ACCOUNT_JSON is not configured on backend') {
            return res.status(500).json({ message: error.message });
        }

        return res.status(500).json({ message: 'Failed to process PayHere notification' });
    }
};

module.exports = {
    handlePayHereNotification,
};