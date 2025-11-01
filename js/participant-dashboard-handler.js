// Participant Dashboard Handler
import { checkAuthState, getCurrentUserData, logout } from './auth.js';
import { getUserSubmissions } from './quiz-manager.js';
import { getParticipantDashboardStats } from './analytics.js';

checkAuthState(async (user) => {
  if (!user) {
    window.location.href = 'login.html';
    return;
  }
  
  const currentUser = await getCurrentUserData();
  if (currentUser && currentUser.role === 'creator') {
    window.location.href = 'host2.html';
    return;
  }

  loadDashboard();
});

async function loadDashboard() {
  const statsResult = await getParticipantDashboardStats();
  const submissionsResult = await getUserSubmissions();
  
  if (submissionsResult.success) {
    const submissions = submissionsResult.submissions;
    const submissionsContainer = document.querySelector('.submissions');
    
    if (submissionsContainer && submissions.length > 0) {
      submissionsContainer.innerHTML = submissions.map(sub => `
        <div class="card">
          <h3>${sub.quizTitle}</h3>
          <p>Completed: ${new Date(sub.submittedAt?.seconds * 1000).toLocaleDateString()}</p>
          <p class="status">Status: ${sub.status}</p>
          ${sub.score !== null ? `<p class="score">Score: ${sub.score}/${sub.totalQuestions} (${sub.percentage}%)</p>` : ''}
          <button onclick="window.location.href='form take.html?code=${sub.quizCode}'">Retake</button>
        </div>
      `).join('');
    }
  }

  // Setup join quiz button
  setupJoinQuizButton();
}

function setupJoinQuizButton() {
  const header = document.querySelector('header');
  const joinBtn = document.createElement('button');
  joinBtn.textContent = '+ Join Quiz';
  joinBtn.className = 'btn-join';
  joinBtn.style.cssText = 'background:#a29bfe; color:#000; padding:0.5rem 1rem; border-radius:999px; border:none; cursor:pointer; margin-left:auto;';
  joinBtn.onclick = () => window.location.href = 'form take.html';
  header.appendChild(joinBtn);
}
