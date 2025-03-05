document.getElementById('login-btn').addEventListener('click', async function() {
    const email = document.getElementById('email-input').value; // Assuming there's an input for email
    const password = document.getElementById('password-input').value; // Assuming there's an input for password

    try {
        const response = await fetch('/api/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ email, password }),
        });

        const data = await response.json();

        if (response.ok) {
            // Display the user's name next to the login icon
            document.getElementById('user-name').innerText = data.username;
            // Optionally redirect or perform other actions
        } else {
            alert(data.error); // Show error message
        }
    } catch (error) {
        console.error('Error:', error);
    }
});
