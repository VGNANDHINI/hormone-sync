import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getDatabase } from "firebase/database";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyCDlEgU1mKDZ_1Ar0m_ovp3UzLD5meqEBs",
  authDomain: "studio-1968052123-4cbbe.firebaseapp.com",
  databaseURL: "https://studio-1968052123-4cbbe-default-rtdb.firebaseio.com",
  projectId: "studio-1968052123-4cbbe",
  storageBucket: "studio-1968052123-4cbbe.firebasestorage.app",
  messagingSenderId: "777402517215",
  appId: "1:777402517215:web:ee0ca2515f3839aa628b6a"
};

let db = null;
export let rtdb = null;
export let auth = null;
export let isFirebaseConnected = false;

try {
  const app = initializeApp(firebaseConfig);
  db = getFirestore(app);
  rtdb = getDatabase(app);
  auth = getAuth(app);
  isFirebaseConnected = true;
  console.log("✅ Firebase connected successfully with user's config.");
} catch (e) {
  console.error("Firebase init failed:", e);
}

export { db };
