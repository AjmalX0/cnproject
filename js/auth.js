// Authentication Module
import { auth, db } from './firebase-config.js';
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updateProfile
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { 
  doc, 
  setDoc, 
  getDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { initializeDatabase } from './database-init.js';

// Sign Up Function
export async function signUp(email, password, fullName, role) {
  try {
    // Initialize database on first signup
    await initializeDatabase();
    
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;

    // Update user profile
    await updateProfile(user, {
      displayName: fullName
    });

    // Store user data in Firestore
    await setDoc(doc(db, "users", user.uid), {
      uid: user.uid,
      email: email,
      displayName: fullName,
      role: role, // 'creator' or 'participant'
      createdAt: serverTimestamp(),
      quizzesCreated: 0,
      quizzesTaken: 0
    });

    console.log("✅ User created successfully:", fullName);
    return { success: true, user };
  } catch (error) {
    console.error("❌ Sign up error:", error);
    
    // Handle specific errors
    let errorMessage = error.message;
    if (error.code === 'auth/email-already-in-use') {
      errorMessage = 'This email is already registered. Please login instead.';
    } else if (error.code === 'auth/weak-password') {
      errorMessage = 'Password should be at least 6 characters.';
    } else if (error.code === 'auth/invalid-email') {
      errorMessage = 'Invalid email address.';
    }
    
    return { success: false, error: errorMessage };
  }
}

// Sign In Function
export async function signIn(email, password) {
  try {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    return { success: true, user: userCredential.user };
  } catch (error) {
    console.error("Sign in error:", error);
    return { success: false, error: error.message };
  }
}

// Sign Out Function
export async function logout() {
  try {
    await signOut(auth);
    return { success: true };
  } catch (error) {
    console.error("Logout error:", error);
    return { success: false, error: error.message };
  }
}

// Get Current User Data
export async function getCurrentUserData() {
  const user = auth.currentUser;
  if (!user) return null;

  try {
    const docRef = doc(db, "users", user.uid);
    const docSnap = await getDoc(docRef);
    
    if (docSnap.exists()) {
      return { ...docSnap.data(), uid: user.uid };
    }
    return null;
  } catch (error) {
    console.error("Error getting user data:", error);
    return null;
  }
}

// Check Auth State
export function checkAuthState(callback) {
  onAuthStateChanged(auth, (user) => {
    callback(user);
  });
}

// Redirect based on user role
export async function redirectBasedOnRole() {
  const userData = await getCurrentUserData();
  if (userData) {
    if (userData.role === 'creator') {
      window.location.href = 'host2.html';
    } else {
      window.location.href = 'participants1.html';
    }
  }
}
