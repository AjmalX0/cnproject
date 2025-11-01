// Signup Page Handler
import { signUp } from './auth.js';

document.addEventListener('DOMContentLoaded', () => {
  const signupForm = document.querySelector('form');
  
  if (signupForm) {
    signupForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      const name = document.querySelector('input[name="name"]').value;
      const email = document.querySelector('input[name="email"]').value;
      const password = document.querySelector('input[name="password"]').value;
      const role = document.querySelector('select[name="role"]').value;

      // Show loading state
      const submitBtn = signupForm.querySelector('button[type="submit"]');
      const originalText = submitBtn.textContent;
      submitBtn.textContent = 'Creating Account...';
      submitBtn.disabled = true;

      const result = await signUp(email, password, name, role);
      
      if (result.success) {
        alert('Account created successfully!');
        // Redirect based on role
        if (role === 'creator') {
          window.location.href = 'host2.html';
        } else {
          window.location.href = 'participants1.html';
        }
      } else {
        alert('Error: ' + result.error);
        submitBtn.textContent = originalText;
        submitBtn.disabled = false;
      }
    });
  }
});
