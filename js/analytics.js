// Analytics Module
import { db, auth } from './firebase-config.js';
import { 
  collection, 
  query,
  where,
  getDocs,
  getDoc,
  doc
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

// Get Dashboard Statistics for Host
export async function getHostDashboardStats() {
  try {
    const user = auth.currentUser;
    if (!user) throw new Error("User not authenticated");

    // Get user data
    const userDoc = await getDoc(doc(db, "users", user.uid));
    const userData = userDoc.data();

    // Get all user's quizzes
    const quizzesQuery = query(
      collection(db, "quizzes"),
      where("creatorId", "==", user.uid)
    );
    const quizzesSnapshot = await getDocs(quizzesQuery);
    
    let totalQuizzes = 0;
    let totalQuestions = 0;
    let totalParticipants = 0;
    let activeQuizzes = 0;

    quizzesSnapshot.forEach((doc) => {
      const quiz = doc.data();
      totalQuizzes++;
      totalQuestions += quiz.questions?.length || 0;
      totalParticipants += quiz.participantCount || 0;
      if (quiz.isActive) activeQuizzes++;
    });

    // Get all responses to user's quizzes
    const responsesQuery = query(
      collection(db, "responses"),
      where("quizId", "in", quizzesSnapshot.docs.map(d => d.id).slice(0, 10) || ["dummy"])
    );
    
    let responses = [];
    try {
      const responsesSnapshot = await getDocs(responsesQuery);
      responsesSnapshot.forEach((doc) => {
        responses.push(doc.data());
      });
    } catch (e) {
      // If no responses yet
      responses = [];
    }

    return {
      success: true,
      stats: {
        totalQuizzes,
        totalQuestions,
        totalParticipants,
        activeQuizzes,
        totalResponses: responses.length,
        averageScore: responses.length > 0 
          ? (responses.reduce((acc, r) => acc + (r.score || 0), 0) / responses.length).toFixed(1)
          : 0
      }
    };
  } catch (error) {
    console.error("Error getting dashboard stats:", error);
    return { success: false, error: error.message };
  }
}

// Get Dashboard Statistics for Participant
export async function getParticipantDashboardStats() {
  try {
    const user = auth.currentUser;
    if (!user) throw new Error("User not authenticated");

    // Get user's submissions
    const submissionsQuery = query(
      collection(db, "responses"),
      where("userId", "==", user.uid)
    );
    const submissionsSnapshot = await getDocs(submissionsQuery);
    
    let totalSubmissions = 0;
    let totalScore = 0;
    let quizzesPassed = 0;
    let quizzesFailed = 0;
    let totalPercentage = 0;

    submissionsSnapshot.forEach((doc) => {
      const submission = doc.data();
      totalSubmissions++;
      
      if (submission.score !== null) {
        totalScore += submission.score;
        totalPercentage += parseFloat(submission.percentage || 0);
        
        if (submission.status === 'Passed') quizzesPassed++;
        if (submission.status === 'Failed') quizzesFailed++;
      }
    });

    return {
      success: true,
      stats: {
        totalSubmissions,
        quizzesPassed,
        quizzesFailed,
        averagePercentage: totalSubmissions > 0 
          ? (totalPercentage / totalSubmissions).toFixed(1)
          : 0
      }
    };
  } catch (error) {
    console.error("Error getting participant stats:", error);
    return { success: false, error: error.message };
  }
}

// Get Quiz Analytics
export async function getQuizAnalytics(quizId) {
  try {
    const user = auth.currentUser;
    if (!user) throw new Error("User not authenticated");

    // Get quiz data
    const quizDoc = await getDoc(doc(db, "quizzes", quizId));
    if (!quizDoc.exists()) {
      return { success: false, error: "Quiz not found" };
    }

    const quiz = quizDoc.data();

    // Get all responses for this quiz
    const responsesQuery = query(
      collection(db, "responses"),
      where("quizId", "==", quizId)
    );
    const responsesSnapshot = await getDocs(responsesQuery);
    
    const responses = [];
    let totalScore = 0;
    let passCount = 0;
    let failCount = 0;

    responsesSnapshot.forEach((doc) => {
      const response = doc.data();
      responses.push(response);
      
      if (response.score !== null) {
        totalScore += response.score;
        if (response.status === 'Passed') passCount++;
        if (response.status === 'Failed') failCount++;
      }
    });

    // Calculate question-wise statistics
    const questionStats = quiz.questions.map((question, index) => {
      const correctCount = responses.filter(r => 
        r.responses[index] === question.correctAnswer
      ).length;
      
      return {
        questionIndex: index,
        questionText: question.text,
        correctCount: correctCount,
        totalAttempts: responses.length,
        accuracy: responses.length > 0 
          ? ((correctCount / responses.length) * 100).toFixed(1)
          : 0
      };
    });

    return {
      success: true,
      analytics: {
        quizTitle: quiz.title,
        totalParticipants: responses.length,
        averageScore: responses.length > 0 
          ? (totalScore / responses.length).toFixed(1)
          : 0,
        passCount,
        failCount,
        completionRate: quiz.participantCount > 0
          ? ((responses.length / quiz.participantCount) * 100).toFixed(1)
          : 0,
        questionStats,
        recentResponses: responses.slice(0, 10)
      }
    };
  } catch (error) {
    console.error("Error getting quiz analytics:", error);
    return { success: false, error: error.message };
  }
}

// Get Leaderboard
export async function getLeaderboard(quizId = null) {
  try {
    let q;
    
    if (quizId) {
      // Leaderboard for specific quiz
      q = query(
        collection(db, "responses"),
        where("quizId", "==", quizId)
      );
    } else {
      // Global leaderboard (top performers)
      const user = auth.currentUser;
      if (!user) throw new Error("User not authenticated");
      
      const quizzesQuery = query(
        collection(db, "quizzes"),
        where("creatorId", "==", user.uid)
      );
      const quizzesSnapshot = await getDocs(quizzesQuery);
      const quizIds = quizzesSnapshot.docs.map(d => d.id);
      
      if (quizIds.length === 0) {
        return { success: true, leaderboard: [] };
      }

      q = query(
        collection(db, "responses"),
        where("quizId", "in", quizIds.slice(0, 10))
      );
    }

    const snapshot = await getDocs(q);
    const userScores = {};

    snapshot.forEach((doc) => {
      const response = doc.data();
      const userId = response.userId;
      
      if (!userScores[userId]) {
        userScores[userId] = {
          userName: response.userName,
          userEmail: response.userEmail,
          totalScore: 0,
          quizzesTaken: 0,
          totalPercentage: 0
        };
      }
      
      userScores[userId].totalScore += response.score || 0;
      userScores[userId].quizzesTaken += 1;
      userScores[userId].totalPercentage += parseFloat(response.percentage || 0);
    });

    // Convert to array and sort
    const leaderboard = Object.values(userScores)
      .map(user => ({
        ...user,
        averagePercentage: (user.totalPercentage / user.quizzesTaken).toFixed(1)
      }))
      .sort((a, b) => b.totalScore - a.totalScore)
      .slice(0, 10);

    return { success: true, leaderboard };
  } catch (error) {
    console.error("Error getting leaderboard:", error);
    return { success: false, error: error.message };
  }
}
