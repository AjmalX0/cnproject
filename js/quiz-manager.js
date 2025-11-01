// Quiz Management Module
import { db, auth } from './firebase-config.js';
import { 
  collection, 
  addDoc, 
  doc,
  getDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  serverTimestamp,
  increment,
  limit
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { handleFirestoreError } from './database-init.js';

// Generate unique quiz code
function generateQuizCode() {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

// Create Quiz/Survey
export async function createQuiz(quizData) {
  try {
    const user = auth.currentUser;
    if (!user) throw new Error("User not authenticated");

    const quizCode = generateQuizCode();
    
    const quiz = {
      title: quizData.title,
      description: quizData.description,
      type: quizData.type, // 'quiz' or 'survey'
      creatorId: user.uid,
      creatorName: user.displayName,
      quizCode: quizCode,
      questions: quizData.questions,
      createdAt: serverTimestamp(),
      isActive: true,
      participantCount: 0,
      timeLimit: quizData.timeLimit || null,
      settings: {
        showResults: quizData.showResults !== false,
        allowRetake: quizData.allowRetake || false,
        shuffleQuestions: quizData.shuffleQuestions || false
      }
    };

    const docRef = await addDoc(collection(db, "quizzes"), quiz);
    
    // Update user's quiz count
    await updateDoc(doc(db, "users", user.uid), {
      quizzesCreated: increment(1)
    });

    return { 
      success: true, 
      quizId: docRef.id, 
      quizCode: quizCode 
    };
  } catch (error) {
    console.error("Error creating quiz:", error);
    return { success: false, error: error.message };
  }
}

// Get Quiz by Code
export async function getQuizByCode(quizCode) {
  try {
    const q = query(collection(db, "quizzes"), where("quizCode", "==", quizCode));
    const querySnapshot = await getDocs(q);
    
    if (querySnapshot.empty) {
      return { success: false, error: "Quiz not found" };
    }

    const quizDoc = querySnapshot.docs[0];
    return { 
      success: true, 
      quiz: { id: quizDoc.id, ...quizDoc.data() } 
    };
  } catch (error) {
    console.error("Error getting quiz:", error);
    return { success: false, error: error.message };
  }
}

// Get Quiz by ID
export async function getQuizById(quizId) {
  try {
    const docRef = doc(db, "quizzes", quizId);
    const docSnap = await getDoc(docRef);
    
    if (docSnap.exists()) {
      return { success: true, quiz: { id: docSnap.id, ...docSnap.data() } };
    } else {
      return { success: false, error: "Quiz not found" };
    }
  } catch (error) {
    console.error("Error getting quiz:", error);
    return { success: false, error: error.message };
  }
}

// Get User's Created Quizzes
export async function getUserQuizzes() {
  try {
    const user = auth.currentUser;
    if (!user) throw new Error("User not authenticated");

    // Try with orderBy first
    try {
      const q = query(
        collection(db, "quizzes"), 
        where("creatorId", "==", user.uid),
        orderBy("createdAt", "desc")
      );
      
      const querySnapshot = await getDocs(q);
      const quizzes = [];
      
      querySnapshot.forEach((doc) => {
        quizzes.push({ id: doc.id, ...doc.data() });
      });

      return { success: true, quizzes };
    } catch (indexError) {
      // If index doesn't exist yet, use simple query
      if (indexError.code === 'failed-precondition') {
        console.warn("⚠️ Index not created yet. Using simple query...");
        handleFirestoreError(indexError);
        
        const q = query(
          collection(db, "quizzes"), 
          where("creatorId", "==", user.uid)
        );
        
        const querySnapshot = await getDocs(q);
        const quizzes = [];
        
        querySnapshot.forEach((doc) => {
          quizzes.push({ id: doc.id, ...doc.data() });
        });
        
        // Sort client-side
        quizzes.sort((a, b) => {
          const aTime = a.createdAt?.seconds || 0;
          const bTime = b.createdAt?.seconds || 0;
          return bTime - aTime;
        });

        return { success: true, quizzes, warning: "Database index needed for optimal performance" };
      }
      throw indexError;
    }
  } catch (error) {
    console.error("Error getting user quizzes:", error);
    return { success: false, error: error.message };
  }
}

// Submit Quiz Response
export async function submitQuizResponse(quizId, responses, quizCode) {
  try {
    const user = auth.currentUser;
    if (!user) throw new Error("User not authenticated");

    console.log("Submitting quiz response...", { quizId, quizCode, userId: user.uid });

    // Get user data
    const userDocRef = doc(db, "users", user.uid);
    const userDoc = await getDoc(userDocRef);
    
    if (!userDoc.exists()) {
      throw new Error("User profile not found. Please logout and login again.");
    }
    
    const userData = userDoc.data();
    console.log("User data retrieved:", userData.displayName);

    // Get quiz data to calculate score
    const quizDocRef = doc(db, "quizzes", quizId);
    const quizDoc = await getDoc(quizDocRef);
    
    if (!quizDoc.exists()) {
      throw new Error("Quiz not found");
    }
    
    const quizData = quizDoc.data();
    console.log("Quiz data retrieved:", quizData.title);

    // Calculate score
    let score = null;
    let percentage = null;
    let status = "Completed";

    if (quizData.type === 'quiz') {
      score = 0;
      quizData.questions.forEach((question, index) => {
        if (responses[index] === question.correctAnswer) {
          score++;
        }
      });
      
      percentage = ((score / quizData.questions.length) * 100).toFixed(1);
      status = percentage >= 50 ? "Passed" : "Failed";
      console.log("Score calculated:", score, "/", quizData.questions.length);
    }

    // Create response document
    const responseData = {
      quizId: quizId,
      quizCode: quizCode,
      quizTitle: quizData.title,
      userId: user.uid,
      userName: userData.displayName || user.email,
      userEmail: user.email,
      responses: responses,
      score: score,
      totalQuestions: quizData.questions.length,
      percentage: percentage,
      status: status,
      submittedAt: serverTimestamp()
    };

    console.log("Creating response document...");
    await addDoc(collection(db, "responses"), responseData);
    
    // Update quiz participant count
    await updateDoc(doc(db, "quizzes", quizId), {
      participantCount: increment(1)
    });

    // Update user's quiz taken count
    await updateDoc(doc(db, "users", user.uid), {
      quizzesTaken: increment(1)
    });

    return { 
      success: true, 
      score: score,
      percentage: responseData.percentage,
      status: responseData.status
    };
  } catch (error) {
    console.error("Error submitting response:", error);
    return { success: false, error: error.message };
  }
}

// Get User's Quiz Submissions
export async function getUserSubmissions() {
  try {
    const user = auth.currentUser;
    if (!user) throw new Error("User not authenticated");

    // Try with orderBy first
    try {
      const q = query(
        collection(db, "responses"), 
        where("userId", "==", user.uid),
        orderBy("submittedAt", "desc")
      );
      
      const querySnapshot = await getDocs(q);
      const submissions = [];
      
      querySnapshot.forEach((doc) => {
        submissions.push({ id: doc.id, ...doc.data() });
      });

      return { success: true, submissions };
    } catch (indexError) {
      // Fallback if index doesn't exist
      if (indexError.code === 'failed-precondition') {
        console.warn("⚠️ Index not created yet. Using simple query...");
        handleFirestoreError(indexError);
        
        const q = query(
          collection(db, "responses"), 
          where("userId", "==", user.uid)
        );
        
        const querySnapshot = await getDocs(q);
        const submissions = [];
        
        querySnapshot.forEach((doc) => {
          submissions.push({ id: doc.id, ...doc.data() });
        });
        
        // Sort client-side
        submissions.sort((a, b) => {
          const aTime = a.submittedAt?.seconds || 0;
          const bTime = b.submittedAt?.seconds || 0;
          return bTime - aTime;
        });

        return { success: true, submissions, warning: "Database index needed" };
      }
      throw indexError;
    }
  } catch (error) {
    console.error("Error getting user submissions:", error);
    return { success: false, error: error.message };
  }
}

// Get Quiz Responses (for creators)
export async function getQuizResponses(quizId) {
  try {
    const user = auth.currentUser;
    if (!user) throw new Error("User not authenticated");

    // Try with orderBy first
    try {
      const q = query(
        collection(db, "responses"), 
        where("quizId", "==", quizId),
        orderBy("submittedAt", "desc")
      );
      
      const querySnapshot = await getDocs(q);
      const responses = [];
      
      querySnapshot.forEach((doc) => {
        responses.push({ id: doc.id, ...doc.data() });
      });

      return { success: true, responses };
    } catch (indexError) {
      // Fallback if index doesn't exist
      if (indexError.code === 'failed-precondition') {
        console.warn("⚠️ Index not created yet. Using simple query...");
        
        const q = query(
          collection(db, "responses"), 
          where("quizId", "==", quizId)
        );
        
        const querySnapshot = await getDocs(q);
        const responses = [];
        
        querySnapshot.forEach((doc) => {
          responses.push({ id: doc.id, ...doc.data() });
        });
        
        // Sort client-side
        responses.sort((a, b) => {
          const aTime = a.submittedAt?.seconds || 0;
          const bTime = b.submittedAt?.seconds || 0;
          return bTime - aTime;
        });

        return { success: true, responses };
      }
      throw indexError;
    }
  } catch (error) {
    console.error("Error getting quiz responses:", error);
    return { success: false, error: error.message };
  }
}

// Delete Quiz
export async function deleteQuiz(quizId) {
  try {
    const user = auth.currentUser;
    if (!user) throw new Error("User not authenticated");

    await deleteDoc(doc(db, "quizzes", quizId));
    
    return { success: true };
  } catch (error) {
    console.error("Error deleting quiz:", error);
    return { success: false, error: error.message };
  }
}

// Update Quiz Status
export async function updateQuizStatus(quizId, isActive) {
  try {
    await updateDoc(doc(db, "quizzes", quizId), {
      isActive: isActive
    });
    
    return { success: true };
  } catch (error) {
    console.error("Error updating quiz status:", error);
    return { success: false, error: error.message };
  }
}
