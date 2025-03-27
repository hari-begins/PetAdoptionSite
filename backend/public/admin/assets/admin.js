// Check if already authenticated
checkAuth();

function checkAuth() {
    fetch('/admin/dashboard', {
        credentials: 'include' // Important for sending cookies
    })
    .then(response => {
        if (response.ok) {
            // If already authenticated, redirect to dashboard
            window.location.href = '/admin/dashboard.html';
        }
    })
    .catch(error => console.error('Auth check failed:', error));
}

document.getElementById('login-form').addEventListener('submit', function(e) {
    e.preventDefault();
    
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    
    fetch('/admin/login', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        credentials: 'include', // Important for session cookies
        body: JSON.stringify({ email, password }),
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            showAlert('Login successful! Redirecting...', 'success');
            setTimeout(() => {
                window.location.href = '/admin/dashboard.html';
            }, 1000);
        } else {
            const errorMessage = document.getElementById('error-message');
            errorMessage.textContent = data.message || 'Invalid email or password';
            errorMessage.classList.remove('d-none');
            showAlert(data.message || 'Invalid email or password', 'error');
        }
    })
    .catch(error => {
        console.error('Error:', error);
        const errorMessage = document.getElementById('error-message');
        errorMessage.textContent = 'An error occurred. Please try again.';
        errorMessage.classList.remove('d-none');
        showAlert('An error occurred. Please try again.', 'error');
    });
});