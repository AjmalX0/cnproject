// Firebase Configuration and Initialization
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-analytics.js";

// Your Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyCR5TM7vd7VebMmum1DJTkcG2Xl9izOJic",
  authDomain: "cnproject-d1a6a.firebaseapp.com",
  projectId: "cnproject-d1a6a",
  storageBucket: "cnproject-d1a6a.firebasestorage.app",
  messagingSenderId: "615575522537",
  appId: "1:615575522537:web:c391ecdd8c3477ce1fb478",
  measurementId: "G-QP812VYB4V"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const analytics = getAnalytics(app);

export { app, auth, db, analytics };
