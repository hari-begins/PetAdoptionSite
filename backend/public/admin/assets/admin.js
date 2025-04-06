document.addEventListener('DOMContentLoaded', function() {
    const loginForm = document.getElementById('adminLoginForm');
    
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }
    
    // Check if already authenticated
    checkAuth();
});

function checkAuth() {
    fetch('/admin/dashboard', {
        credentials: 'include' // Important for sending cookies
    })
    .then(response => {
        if (response.ok) {
            // If already authenticated, redirect to dashboard
            window.location.href = 'dashboard.html';
        }
    })
    .catch(error => console.error('Auth check failed:', error));
}

function handleLogin(event) {
    event.preventDefault();
    
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    
    fetch('/admin/login', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email, password }),
        credentials: 'include' // Important for cookies
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            // Save admin status in sessionStorage
            sessionStorage.setItem('isAdmin', 'true');
            window.location.href = 'dashboard.html';
        } else {
            showAlert(data.message || 'Login failed', 'error');
        }
    })
    .catch(error => {
        console.error('Login error:', error);
        showAlert('Login failed. Please try again.', 'error');
    });
}