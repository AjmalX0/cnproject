// Login Page Handler
import { signIn, redirectBasedOnRole } from './auth.js';

document.addEventListener('DOMContentLoaded', () => {
  const loginForm = document.querySelector('form');
  
  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      const email = document.querySelector('input[name="email"]').value;
      const password = document.querySelector('input[name="password"]').value;

      // Show loading state
      const submitBtn = loginForm.querySelector('button[type="submit"]');
      const originalText = submitBtn.textContent;
      submitBtn.textContent = 'Logging in...';
      submitBtn.disabled = true;

      const result = await signIn(email, password);
      
      if (result.success) {
        // Redirect based on user role
        await redirectBasedOnRole();
      } else {
        alert('Error: ' + result.error);
        submitBtn.textContent = originalText;
        submitBtn.disabled = false;
      }
    });
  }
});
