// Take Quiz Page Handler
import { getQuizByCode, submitQuizResponse } from './quiz-manager.js';
import { checkAuthState } from './auth.js';

let currentQuiz = null;
let startTime = null;

// Protect page
checkAuthState((user) => {
  if (!user) {
    window.location.href = 'login.html';
  }
});

document.addEventListener('DOMContentLoaded', () => {
  // Check if quiz code is in URL
  const urlParams = new URLSearchParams(window.location.search);
  const quizCode = urlParams.get('code');

  if (quizCode) {
    loadQuiz(quizCode);
  } else {
    // Show quiz code input
    showQuizCodeInput();
  }
});

function showQuizCodeInput() {
  const main = document.querySelector('main');
  main.innerHTML = `
    <div class="max-w-md mx-auto bg-gray-800 p-8 mt-20 rounded shadow">
      <h2 class="text-2xl font-semibold mb-4 text-center">Enter Quiz Code</h2>
      <input type="text" id="quizCodeInput" placeholder="Enter 6-digit code" 
        class="w-full p-3 border rounded bg-gray-700 text-white text-center text-lg uppercase" 
        maxlength="6" />
      <button id="joinQuizBtn" class="w-full bg-indigo-600 text-white py-3 mt-4 rounded hover:bg-indigo-700">
        Join Quiz
      </button>
    </div>
  `;

  document.getElementById('joinQuizBtn').addEventListener('click', () => {
    const code = document.getElementById('quizCodeInput').value.toUpperCase();
    if (code.length === 6) {
      loadQuiz(code);
    } else {
      alert('Please enter a valid 6-digit code');
    }
  });
}

async function loadQuiz(quizCode) {
  const main = document.querySelector('main');
  main.innerHTML = '<div class="text-center mt-20">Loading quiz...</div>';

  const result = await getQuizByCode(quizCode);

  if (!result.success) {
    alert('Quiz not found or invalid code');
    showQuizCodeInput();
    return;
  }

  currentQuiz = result.quiz;
  startTime = Date.now();
  renderQuiz();
}

function renderQuiz() {
  const main = document.querySelector('main');
  const header = document.querySelector('header');

  // Update header with timer
  header.innerHTML = `
    <h1 class="font-bold text-xl">${currentQuiz.title}</h1>
    <span id="timer" class="font-semibold text-lg"></span>
  `;

  // Start timer if time limit exists
  if (currentQuiz.timeLimit) {
    startTimer(currentQuiz.timeLimit);
  }

  // Render questions
  let questionsHTML = '';
  currentQuiz.questions.forEach((question, index) => {
    questionsHTML += `
      <div class="mb-6 p-4 bg-gray-700 rounded">
        <p class="font-semibold mb-3">${index + 1}. ${question.text}</p>
        ${question.options.map((option, optIndex) => `
          <label class="block mb-2 p-2 hover:bg-gray-600 rounded cursor-pointer">
            <input type="radio" name="q${index}" value="${optIndex}" class="mr-2" />
            ${option}
          </label>
        `).join('')}
      </div>
    `;
  });

  main.innerHTML = `
    <div class="max-w-3xl mx-auto bg-gray-800 p-6 mt-8 rounded shadow">
      <h2 class="text-2xl font-semibold mb-2">${currentQuiz.title}</h2>
      <p class="text-gray-400 mb-6">${currentQuiz.description || ''}</p>
      
      <form id="quizForm">
        <div class="space-y-4">
          ${questionsHTML}
        </div>
        
        <button type="submit" class="w-full bg-green-600 text-white py-3 mt-6 rounded hover:bg-green-700 font-bold">
          Submit Answers
        </button>
      </form>
    </div>
  `;

  // Handle form submission
  document.getElementById('quizForm').addEventListener('submit', handleQuizSubmit);
}

function startTimer(seconds) {
  let timeLeft = seconds;
  const timerElement = document.getElementById('timer');

  const interval = setInterval(() => {
    timeLeft--;
    const minutes = Math.floor(timeLeft / 60);
    const secs = timeLeft % 60;
    timerElement.textContent = `Time: ${minutes}:${secs.toString().padStart(2, '0')}`;

    if (timeLeft <= 0) {
      clearInterval(interval);
      alert('Time is up! Submitting your answers...');
      document.getElementById('quizForm').dispatchEvent(new Event('submit'));
    }
  }, 1000);
}

async function handleQuizSubmit(e) {
  e.preventDefault();

  // Collect responses
  const responses = [];
  currentQuiz.questions.forEach((question, index) => {
    const selected = document.querySelector(`input[name="q${index}"]:checked`);
    responses[index] = selected ? parseInt(selected.value) : null;
  });

  // Check if all questions are answered
  if (responses.includes(null)) {
    const confirm = window.confirm('Some questions are unanswered. Submit anyway?');
    if (!confirm) return;
  }

  // Show loading
  const submitBtn = e.target.querySelector('button[type="submit"]');
  submitBtn.textContent = 'Submitting...';
  submitBtn.disabled = true;

  const result = await submitQuizResponse(currentQuiz.id, responses, currentQuiz.quizCode);

  if (result.success) {
    // Redirect to results page
    window.location.href = `thanks.html?score=${result.score}&total=${currentQuiz.questions.length}&percentage=${result.percentage}&status=${result.status}`;
  } else {
    alert('Error submitting quiz: ' + result.error);
    submitBtn.textContent = 'Submit Answers';
    submitBtn.disabled = false;
  }
}
