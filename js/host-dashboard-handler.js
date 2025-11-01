// Host Dashboard Handler
import { checkAuthState, getCurrentUserData, logout } from './auth.js';
import { getUserQuizzes, getQuizResponses, deleteQuiz, updateQuizStatus } from './quiz-manager.js';
import { getHostDashboardStats, getLeaderboard, getQuizAnalytics } from './analytics.js';
import { db } from './firebase-config.js';
import { collection, getDocs, query, where } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

let currentUser = null;
let currentView = 'dashboard';

// Protect page
checkAuthState(async (user) => {
  if (!user) {
    window.location.href = 'login.html';
    return;
  }

  currentUser = await getCurrentUserData();
  if (!currentUser || currentUser.role !== 'creator') {
    window.location.href = 'participants1.html';
    return;
  }

  loadDashboard();
});

async function loadDashboard() {
  // Update welcome message
  const welcomeMsg = document.querySelector('.top-bar h1');
  if (welcomeMsg) {
    welcomeMsg.textContent = `Welcome back, ${currentUser.displayName}!`;
  }

  // Load statistics
  await loadStats();
  
  // Load recent quizzes
  await loadRecentQuizzes();

  // Load leaderboard
  await loadLeaderboard();

  // Setup event listeners
  setupEventListeners();
}

async function loadStats() {
  const statsResult = await getHostDashboardStats();
  
  if (statsResult.success) {
    const stats = statsResult.stats;
    
    // Update stats cards
    const statsGrid = document.querySelector('.stats-grid');
    if (statsGrid) {
      statsGrid.innerHTML = `
        <div class="card">
          <h3>Total Quizzes</h3>
          <div class="metric">${stats.totalQuizzes}</div>
        </div>
        <div class="card">
          <h3>Total Questions</h3>
          <div class="metric">${stats.totalQuestions}</div>
        </div>
        <div class="card">
          <h3>Total Participants</h3>
          <div class="metric">${stats.totalParticipants}</div>
        </div>
        <div class="card">
          <h3>Active Quizzes</h3>
          <div class="metric">${stats.activeQuizzes}</div>
        </div>
      `;
    }
  }
}

async function loadRecentQuizzes() {
  const quizzesResult = await getUserQuizzes();
  
  if (quizzesResult.success) {
    const quizzes = quizzesResult.quizzes.slice(0, 5);
    
    const activityPanel = document.querySelector('.activity-panel');
    if (activityPanel) {
      activityPanel.innerHTML = '<h2 style="font-size:1.25rem; margin-bottom:1rem; color:var(--accent);">Recent Quizzes</h2>';
      
      quizzes.forEach(quiz => {
        const card = document.createElement('div');
        card.className = 'activity-card';
        card.innerHTML = `
          <h4>${quiz.title}</h4>
          <p>${quiz.description || 'No description'}</p>
          <p>Type: ${quiz.type} | Code: <strong>${quiz.quizCode}</strong> | Participants: ${quiz.participantCount || 0}</p>
          <p>Status: ${quiz.isActive ? '🟢 Active' : '🔴 Inactive'}</p>
          <div class="activity-actions">
            <button onclick="viewQuizResponses('${quiz.id}')">View Responses</button>
            <button onclick="toggleQuizStatus('${quiz.id}', ${!quiz.isActive})">${quiz.isActive ? 'Deactivate' : 'Activate'}</button>
            <button onclick="copyQuizCode('${quiz.quizCode}')">Copy Code</button>
            <button onclick="deleteQuizConfirm('${quiz.id}')" style="background: #e74c3c;">Delete</button>
          </div>
        `;
        activityPanel.appendChild(card);
      });
    }
  }
}

async function loadLeaderboard() {
  const leaderboardResult = await getLeaderboard();
  
  if (leaderboardResult.success && leaderboardResult.leaderboard.length > 0) {
    const activityPanel = document.querySelector('.activity-panel');
    
    const leaderboardSection = document.createElement('div');
    leaderboardSection.innerHTML = `
      <h2 style="font-size:1.25rem; margin:2rem 0 1rem 0; color:var(--accent);">Top Performers</h2>
      <div class="activity-card">
        <table style="width:100%; text-align:left;">
          <thead>
            <tr>
              <th>Rank</th>
              <th>Name</th>
              <th>Quizzes Taken</th>
              <th>Avg Score</th>
            </tr>
          </thead>
          <tbody>
            ${leaderboardResult.leaderboard.map((user, index) => `
              <tr>
                <td>${index + 1}</td>
                <td>${user.userName}</td>
                <td>${user.quizzesTaken}</td>
                <td>${user.averagePercentage}%</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
    
    activityPanel.appendChild(leaderboardSection);
  }
}

function setupEventListeners() {
  // Create New button
  const createBtn = document.querySelector('.btn-create');
  if (createBtn) {
    createBtn.addEventListener('click', () => {
      window.location.href = 'create form.html';
    });
  }

  // Navigation links
  document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', async (e) => {
      e.preventDefault();
      const text = link.textContent.trim();
      
      // Remove active class from all
      document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
      link.classList.add('active');
      
      if (text.includes('Dashboard')) {
        currentView = 'dashboard';
        await loadDashboard();
      } else if (text.includes('My Quizzes')) {
        currentView = 'quizzes';
        await loadMyQuizzesView();
      } else if (text.includes('Participants')) {
        currentView = 'participants';
        await loadParticipantsView();
      } else if (text.includes('Analytics')) {
        currentView = 'analytics';
        await loadAnalyticsView();
      } else if (text.includes('Settings')) {
        if (confirm('Do you want to logout?')) {
          await logout();
          window.location.href = 'index 2.html';
        }
      }
    });
  });
}

// Global functions for quiz actions
window.viewQuizResponses = async function(quizId) {
  const result = await getQuizResponses(quizId);
  if (result.success) {
    alert(`Total Responses: ${result.responses.length}\n\nView detailed analytics in the Analytics section.`);
  }
};

window.toggleQuizStatus = async function(quizId, newStatus) {
  const result = await updateQuizStatus(quizId, newStatus);
  if (result.success) {
    alert(`Quiz ${newStatus ? 'activated' : 'deactivated'} successfully!`);
    loadRecentQuizzes();
  }
};

window.copyQuizCode = function(code) {
  navigator.clipboard.writeText(code);
  alert(`Quiz code "${code}" copied to clipboard!`);
};

window.deleteQuizConfirm = async function(quizId) {
  if (confirm('Are you sure you want to delete this quiz? This action cannot be undone.')) {
    const result = await deleteQuiz(quizId);
    if (result.success) {
      alert('Quiz deleted successfully!');
      if (currentView === 'quizzes') {
        loadMyQuizzesView();
      } else {
        loadRecentQuizzes();
        loadStats();
      }
    }
  }
};

// Load My Quizzes View
async function loadMyQuizzesView() {
  const main = document.querySelector('.main');
  main.innerHTML = '<div class="text-center">Loading quizzes...</div>';
  
  const quizzesResult = await getUserQuizzes();
  
  if (quizzesResult.success) {
    const quizzes = quizzesResult.quizzes;
    
    main.innerHTML = `
      <div class="top-bar">
        <h1>My Quizzes (${quizzes.length})</h1>
        <button class="btn-create" onclick="window.location.href='create form.html'">Create New Quiz</button>
      </div>
      <section class="activity-panel" id="quizzesPanel"></section>
    `;
    
    const panel = document.getElementById('quizzesPanel');
    
    if (quizzes.length === 0) {
      panel.innerHTML = '<div class="card"><p>No quizzes yet. Create your first quiz!</p></div>';
      return;
    }
    
    quizzes.forEach(quiz => {
      const card = document.createElement('div');
      card.className = 'activity-card';
      card.innerHTML = `
        <h4>${quiz.title}</h4>
        <p>${quiz.description || 'No description'}</p>
        <p>Type: ${quiz.type} | Code: <strong>${quiz.quizCode}</strong> | Participants: ${quiz.participantCount || 0}</p>
        <p>Questions: ${quiz.questions?.length || 0} | Status: ${quiz.isActive ? '🟢 Active' : '🔴 Inactive'}</p>
        <p class="text-gray-400 text-sm">Created: ${quiz.createdAt?.toDate ? quiz.createdAt.toDate().toLocaleString() : 'N/A'}</p>
        <div class="activity-actions">
          <button onclick="viewQuizResponses('${quiz.id}')" style="background: #3498db;">View Responses</button>
          <button onclick="viewQuizAnalytics('${quiz.id}')">Analytics</button>
          <button onclick="toggleQuizStatus('${quiz.id}', ${!quiz.isActive})">${quiz.isActive ? 'Deactivate' : 'Activate'}</button>
          <button onclick="copyQuizCode('${quiz.quizCode}')">Copy Code</button>
          <button onclick="deleteQuizConfirm('${quiz.id}')">Delete</button>
        </div>
      `;
      panel.appendChild(card);
    });
  } else {
    main.innerHTML = '<div class="card"><p>Error loading quizzes: ' + quizzesResult.error + '</p></div>';
  }
}

// Load Participants View
async function loadParticipantsView() {
  const main = document.querySelector('.main');
  main.innerHTML = '<div class="text-center">Loading participants...</div>';
  
  try {
    // Get all responses across all creator's quizzes
    const quizzesResult = await getUserQuizzes();
    if (!quizzesResult.success) {
      throw new Error('Failed to load quizzes');
    }
    
    // Collect all unique participants
    const participantsMap = new Map();
    
    for (const quiz of quizzesResult.quizzes) {
      const responsesResult = await getQuizResponses(quiz.id);
      if (responsesResult.success) {
        responsesResult.responses.forEach(response => {
          const userId = response.userId;
          if (!participantsMap.has(userId)) {
            participantsMap.set(userId, {
              userId: userId,
              userName: response.userName,
              userEmail: response.userEmail,
              quizzesTaken: 0,
              totalScore: 0,
              totalQuestions: 0
            });
          }
          const participant = participantsMap.get(userId);
          participant.quizzesTaken++;
          if (response.score !== null) {
            participant.totalScore += response.score;
            participant.totalQuestions += response.totalQuestions;
          }
        });
      }
    }
    
    const participants = Array.from(participantsMap.values());
    
    main.innerHTML = `
      <div class="top-bar">
        <h1>All Participants (${participants.length})</h1>
      </div>
      <section class="activity-panel">
        <div class="activity-card">
          <table style="width:100%; text-align:left;">
            <thead>
              <tr style="border-bottom: 1px solid rgba(255,255,255,0.1);">
                <th style="padding:0.5rem;">Name</th>
                <th style="padding:0.5rem;">Email</th>
                <th style="padding:0.5rem;">Quizzes Taken</th>
                <th style="padding:0.5rem;">Total Score</th>
                <th style="padding:0.5rem;">Avg %</th>
              </tr>
            </thead>
            <tbody>
              ${participants.map(p => {
                const avgPercentage = p.totalQuestions > 0 
                  ? ((p.totalScore / p.totalQuestions) * 100).toFixed(1)
                  : 'N/A';
                return `
                  <tr style="border-bottom: 1px solid rgba(255,255,255,0.05);">
                    <td style="padding:0.5rem;">${p.userName}</td>
                    <td style="padding:0.5rem; color:#999;">${p.userEmail}</td>
                    <td style="padding:0.5rem;">${p.quizzesTaken}</td>
                    <td style="padding:0.5rem;">${p.totalScore} / ${p.totalQuestions}</td>
                    <td style="padding:0.5rem; color:${avgPercentage >= 50 ? '#2ecc71' : '#e74c3c'};">${avgPercentage}%</td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </section>
    `;
    
    if (participants.length === 0) {
      main.querySelector('.activity-panel').innerHTML = '<div class="card"><p>No participants yet. Share your quiz codes to get started!</p></div>';
    }
  } catch (error) {
    console.error('Error loading participants:', error);
    main.innerHTML = '<div class="card"><p>Error loading participants: ' + error.message + '</p></div>';
  }
}

// Load Analytics View  
async function loadAnalyticsView() {
  const main = document.querySelector('.main');
  main.innerHTML = '<div class="text-center">Loading analytics...</div>';
  
  const quizzesResult = await getUserQuizzes();
  if (!quizzesResult.success) {
    main.innerHTML = '<div class="card"><p>Error loading analytics</p></div>';
    return;
  }
  
  const quizzes = quizzesResult.quizzes;
  
  main.innerHTML = `
    <div class="top-bar">
      <h1>Quiz Analytics</h1>
    </div>
    <section class="activity-panel" id="analyticsPanel"></section>
  `;
  
  const panel = document.getElementById('analyticsPanel');
  
  if (quizzes.length === 0) {
    panel.innerHTML = '<div class="card"><p>No quizzes to analyze yet.</p></div>';
    return;
  }
  
  for (const quiz of quizzes) {
    const analyticsResult = await getQuizAnalytics(quiz.id);
    if (analyticsResult.success) {
      const analytics = analyticsResult.analytics;
      
      const card = document.createElement('div');
      card.className = 'activity-card';
      card.innerHTML = `
        <h4>${quiz.title} <span style="color:#999; font-size:0.9rem;">(${quiz.quizCode})</span></h4>
        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(150px, 1fr)); gap:1rem; margin:1rem 0;">
          <div>
            <div style="color:#999; font-size:0.8rem;">Responses</div>
            <div style="font-size:1.5rem; font-weight:bold; color:var(--accent);">${analytics.totalResponses}</div>
          </div>
          <div>
            <div style="color:#999; font-size:0.8rem;">Avg Score</div>
            <div style="font-size:1.5rem; font-weight:bold; color:var(--accent);">${analytics.averageScore}%</div>
          </div>
          <div>
            <div style="color:#999; font-size:0.8rem;">Pass Rate</div>
            <div style="font-size:1.5rem; font-weight:bold; color:${analytics.passRate >= 50 ? '#2ecc71' : '#e74c3c'};">${analytics.passRate}%</div>
          </div>
          <div>
            <div style="color:#999; font-size:0.8rem;">Completion</div>
            <div style="font-size:1.5rem; font-weight:bold; color:var(--accent);">${analytics.completionRate}%</div>
          </div>
        </div>
        ${analytics.questionStats && analytics.questionStats.length > 0 ? `
          <div style="margin-top:1rem;">
            <h5 style="margin-bottom:0.5rem; color:var(--accent);">Question Performance:</h5>
            ${analytics.questionStats.map((stat, idx) => `
              <div style="margin-bottom:0.5rem; padding:0.5rem; background:rgba(0,0,0,0.2); border-radius:4px;">
                <div style="font-size:0.9rem; margin-bottom:0.25rem;">Q${idx + 1}: ${stat.questionText}</div>
                <div style="display:flex; align-items:center; gap:1rem;">
                  <div style="color:#999; font-size:0.8rem;">Correct: ${stat.correctCount} / ${stat.totalAttempts}</div>
                  <div style="font-weight:bold; color:${stat.accuracy >= 50 ? '#2ecc71' : '#e74c3c'};">${stat.accuracy}%</div>
                  <div style="flex:1; height:8px; background:rgba(255,255,255,0.1); border-radius:4px; overflow:hidden;">
                    <div style="height:100%; background:${stat.accuracy >= 50 ? '#2ecc71' : '#e74c3c'}; width:${stat.accuracy}%;"></div>
                  </div>
                </div>
              </div>
            `).join('')}
          </div>
        ` : ''}
      `;
      panel.appendChild(card);
    }
  }
}

// View quiz analytics (popup version)
window.viewQuizAnalytics = async function(quizId) {
  const analyticsResult = await getQuizAnalytics(quizId);
  if (analyticsResult.success) {
    const analytics = analyticsResult.analytics;
    alert(`Quiz Analytics:\n\nTotal Responses: ${analytics.totalResponses}\nAverage Score: ${analytics.averageScore}%\nPass Rate: ${analytics.passRate}%\nCompletion Rate: ${analytics.completionRate}%\n\nSwitch to Analytics view for detailed breakdown.`);
  }
};
