import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore, initializeFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: 'AIzaSyC5vkyaF73lJRLLDnrolzDpFHhAWaILGEA',
  authDomain: 'unilink-97ccb.firebaseapp.com',
  projectId: 'unilink-97ccb',
  storageBucket: 'unilink-97ccb.firebasestorage.app',
  messagingSenderId: '382670272012',
  appId: '1:382670272012:web:4be228364135c737f32029'
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = initializeFirestore(app, {
  experimentalForceLongPolling: true,
});
