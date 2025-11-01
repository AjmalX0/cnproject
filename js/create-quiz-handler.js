// Create Quiz Page Handler
import { createQuiz } from './quiz-manager.js';
import { checkAuthState } from './auth.js';

// Protect page - redirect if not authenticated
checkAuthState((user) => {
  if (!user) {
    window.location.href = 'login.html';
  }
});

document.addEventListener('DOMContentLoaded', () => {
  const createForm = document.getElementById('createForm');
  const addQuestionBtn = document.getElementById('addQuestion');
  const questionsContainer = document.getElementById('questions');
  const typeSelect = createForm.querySelector('select[name="type"]');

  // Toggle correct answer fields based on type
  function toggleCorrectAnswerFields() {
    const isQuiz = typeSelect.value === 'quiz';
    const correctSelects = questionsContainer.querySelectorAll('select[name="correct[]"]');
    
    correctSelects.forEach(select => {
      if (isQuiz) {
        select.style.display = 'block';
        select.required = true;
      } else {
        select.style.display = 'none';
        select.required = false;
        select.value = ''; // Clear value for surveys
      }
    });
  }

  // Listen for type changes
  typeSelect.addEventListener('change', toggleCorrectAnswerFields);

  // Initial state
  toggleCorrectAnswerFields();

  // Add question functionality
  if (addQuestionBtn) {
    addQuestionBtn.addEventListener('click', () => {
      const isQuiz = typeSelect.value === 'quiz';
      const questionDiv = document.createElement('div');
      questionDiv.className = 'p-4 border rounded bg-gray-700 question-block';
      questionDiv.innerHTML = `
        <input name="question[]" placeholder="Question text" class="w-full p-2 border rounded mb-2 bg-gray-800 text-white" required />
        <input name="option1[]" placeholder="Option 1" class="w-full p-2 border rounded mb-1 bg-gray-800 text-white" required />
        <input name="option2[]" placeholder="Option 2" class="w-full p-2 border rounded mb-1 bg-gray-800 text-white" required />
        <input name="option3[]" placeholder="Option 3 (optional)" class="w-full p-2 border rounded mb-1 bg-gray-800 text-white" />
        <input name="option4[]" placeholder="Option 4 (optional)" class="w-full p-2 border rounded mb-2 bg-gray-800 text-white" />
        <select name="correct[]" class="w-full p-2 border rounded bg-gray-800 text-white" ${isQuiz ? 'required' : ''} style="display: ${isQuiz ? 'block' : 'none'};">
          <option value="">Select Correct Answer</option>
          <option value="0">Option 1</option>
          <option value="1">Option 2</option>
          <option value="2">Option 3</option>
          <option value="3">Option 4</option>
        </select>
        <button type="button" class="remove-question mt-2 bg-red-600 text-white px-3 py-1 rounded text-sm">Remove</button>
      `;
      questionsContainer.appendChild(questionDiv);

      // Add remove functionality
      questionDiv.querySelector('.remove-question').addEventListener('click', () => {
        questionDiv.remove();
      });
    });
  }

  // Handle form submission
  if (createForm) {
    createForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const title = document.querySelector('input[name="title"]').value;
      const description = document.querySelector('textarea[name="description"]').value;
      const type = document.querySelector('select[name="type"]').value;
      const isQuiz = type === 'quiz';

      // Collect all questions
      const questionBlocks = document.querySelectorAll('.question-block');
      const questions = [];

      questionBlocks.forEach((block) => {
        const questionText = block.querySelector('input[name="question[]"]').value;
        const option1 = block.querySelector('input[name="option1[]"]').value;
        const option2 = block.querySelector('input[name="option2[]"]').value;
        const option3 = block.querySelector('input[name="option3[]"]').value;
        const option4 = block.querySelector('input[name="option4[]"]').value;
        const correctSelect = block.querySelector('select[name="correct[]"]');
        const correctAnswer = correctSelect ? correctSelect.value : '';

        const options = [option1, option2, option3, option4].filter(opt => opt.trim() !== '');

        questions.push({
          text: questionText,
          options: options,
          correctAnswer: isQuiz ? (correctAnswer ? parseInt(correctAnswer) : 0) : null,
          type: 'multiple-choice'
        });
      });

      // Validate
      if (questions.length === 0) {
        alert('Please add at least one question');
        return;
      }

      // For quizzes, validate that all questions have correct answers
      if (isQuiz) {
        const missingCorrect = questions.some(q => q.correctAnswer === null || isNaN(q.correctAnswer));
        if (missingCorrect) {
          alert('Please select the correct answer for all questions in the quiz.');
          return;
        }
      }

      // Create quiz data
      const quizData = {
        title,
        description,
        type,
        questions,
        timeLimit: isQuiz ? 300 : null, // 5 minutes for quiz, no limit for survey
        settings: {
          showResults: isQuiz, // Only show results for quizzes
          allowRetake: !isQuiz, // Allow retake for surveys
          shuffleQuestions: false
        }
      };

      // Show loading
      const submitBtn = createForm.querySelector('button[type="submit"]');
      submitBtn.textContent = 'Creating...';
      submitBtn.disabled = true;

      // Create quiz
      const result = await createQuiz(quizData);

      if (result.success) {
        alert(`${isQuiz ? 'Quiz' : 'Survey'} created successfully!\nYour code is: ${result.quizCode}\n\nShare this code with participants.`);
        window.location.href = 'host2.html';
      } else {
        alert(`Error creating ${isQuiz ? 'quiz' : 'survey'}: ` + result.error);
        submitBtn.textContent = 'Publish Form';
        submitBtn.disabled = false;
      }
    });
  }
});
