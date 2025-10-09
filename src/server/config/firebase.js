const admin = require('firebase-admin');
require('dotenv').config();

// Firebase Admin SDK configuration
const path = require('path');
// config file is at src/server/config -> go up three levels to reach project root
const serviceAccountPath = path.resolve(__dirname, '..', '..', '..', 'hcm-project-c3e25-firebase-adminsdk-fbsvc-e42ed5df6a.json');
const serviceAccount = require(serviceAccountPath);

// Initialize Firebase Admin
if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
    projectId: process.env.FIREBASE_PROJECT_ID
  });
}

const db = admin.firestore();
const auth = admin.auth();

module.exports = { admin, db, auth };