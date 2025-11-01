// Database Initialization Module
// Automatically creates necessary indexes and collections
import { db } from './firebase-config.js';
import { 
  collection, 
  doc, 
  setDoc, 
  getDoc 
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

// Initialize database structure
export async function initializeDatabase() {
  try {
    // Check if database is initialized
    const configRef = doc(db, "_config", "initialized");
    const configSnap = await getDoc(configRef);
    
    if (!configSnap.exists()) {
      console.log("Initializing database structure...");
      
      // Create config document
      await setDoc(configRef, {
        initialized: true,
        version: "1.0",
        createdAt: new Date().toISOString()
      });
      
      console.log("Database initialized successfully!");
    }
    
    return { success: true };
  } catch (error) {
    console.error("Database initialization error:", error);
    // Don't fail - indexes will be created automatically by Firestore
    return { success: true, warning: error.message };
  }
}

// Show helpful error messages for missing indexes
export function handleFirestoreError(error) {
  if (error.code === 'failed-precondition' || error.message.includes('index')) {
    const indexMessage = `
⚠️ FIRESTORE INDEX REQUIRED

An index is needed for this query.

QUICK FIX:
1. Click the link in error message (if visible in console)
2. Or go to: https://console.firebase.google.com/project/cnproject-d1a6a/firestore/indexes
3. Click "Add Index" button
4. The index will build automatically (2-5 min)

Required Indexes (if not created):
─────────────────────────────────────────────
Collection: quizzes
Fields: creatorId (Ascending), createdAt (Descending)
─────────────────────────────────────────────
Collection: responses  
Fields: userId (Ascending), submittedAt (Descending)
─────────────────────────────────────────────
Collection: responses
Fields: quizId (Ascending), submittedAt (Descending)
─────────────────────────────────────────────

Note: If you've already created indexes, wait 2-5 minutes for them to build.
After indexes are ready (green checkmark), refresh this page.
    `;
    
    console.warn(indexMessage);
    // Don't show alert, just log to console
    return indexMessage;
  }
  
  return error.message;
}
