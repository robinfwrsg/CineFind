// Global Variables
   let currentUser = null;

   // DOM Elements
   const loginPage = document.getElementById('loginPage');
   const signupPage = document.getElementById('signupPage');

   // Initialize App
   document.addEventListener('DOMContentLoaded', function() {
       showLoginPage();
       setupEventListeners();
   });

   function setupEventListeners() {
       document.getElementById('loginForm').addEventListener('submit', handleLogin);
       document.getElementById('signupForm').addEventListener('submit', handleSignup);
       document.getElementById('showSignup').addEventListener('click', showSignupPage);
       document.getElementById('showLogin').addEventListener('click', showLoginPage);
   }

   function handleLogin(e) {
       e.preventDefault();
       const username = document.getElementById('loginUsername').value.trim();
       const password = document.getElementById('loginPassword').value;

       if (!username || !password) {
           showToast('Please fill in all fields', 'error');
           return;
       }

       const users = JSON.parse(localStorage.getItem('users') || '{}');
       
       if (users[username] && users[username].password === password) {
           currentUser = username;
           localStorage.setItem('currentUser', username);
           showToast('Login successful!', 'success');
           window.location.href = 'main.html'; // Redirect to main app
       } else {
           showToast('Invalid username or password', 'error');
       }
   }

   function handleSignup(e) {
       e.preventDefault();
       const username = document.getElementById('signupUsername').value.trim();
       const password = document.getElementById('signupPassword').value;

       if (!username || !password) {
           showToast('Please fill in all fields', 'error');
           return;
       }

       if (username.length < 3) {
           showToast('Username must be at least 3 characters', 'error');
           return;
       }

       if (password.length < 6) {
           showToast('Password must be at least 6 characters', 'error');
           return;
       }

       const users = JSON.parse(localStorage.getItem('users') || '{}');
       
       if (users[username]) {
           showToast('Username already exists', 'error');
           return;
       }

       users[username] = {
           password: password,
           watchlist: [],
           preferences: {
               selectedGenres: [],
               lastSearch: ''
           }
       };

       localStorage.setItem('users', JSON.stringify(users));
       currentUser = username;
       localStorage.setItem('currentUser', username);
       showToast('Account created successfully!', 'success');
       window.location.href = 'main.html'; // Redirect to main app
   }

   function showLoginPage() {
       loginPage.style.display = 'flex';
       signupPage.style.display = 'none';
       document.getElementById('loginUsername').value = '';
       document.getElementById('loginPassword').value = '';
   }

   function showSignupPage() {
       loginPage.style.display = 'none';
       signupPage.style.display = 'flex';
       document.getElementById('signupUsername').value = '';
       document.getElementById('signupPassword').value = '';
   }

   function showToast(message, type = 'info') {
       const toastContainer = document.getElementById('toastContainer');
       const toast = document.createElement('div');
       toast.className = `toast ${type}`;
       toast.textContent = message;
       
       toastContainer.appendChild(toast);
       
       setTimeout(() => {
           toast.style.animation = 'slideOut 0.3s ease forwards';
           setTimeout(() => {
               if (toast.parentNode) {
                   toast.parentNode.removeChild(toast);
               }
           }, 300);
       }, 3000);
   }

   const style = document.createElement('style');
   style.textContent = `
       @keyframes slideOut {
           to {
               transform: translateX(400px);
               opacity: 0;
           }
       }
   `;
   document.head.appendChild(style);