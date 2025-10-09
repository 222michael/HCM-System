import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyDxI9apUAlmtQvi42XJO0BQCbo38K_WFVA",
  authDomain: "hcm-project-c3e25.firebaseapp.com",
  projectId: "hcm-project-c3e25",
  storageBucket: "hcm-project-c3e25.firebasestorage.app",
  messagingSenderId: "1030083009391",
  appId: "1:1030083009391:web:6c9c603133eaadb16f669a"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase Authentication and get a reference to the service
export const auth = getAuth(app);

// Initialize Cloud Firestore and get a reference to the service
export const db = getFirestore(app);

export default app;