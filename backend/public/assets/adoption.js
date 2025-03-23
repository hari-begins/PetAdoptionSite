console.log("Full URL:", window.location.href);
console.log("URL Params:", new URLSearchParams(window.location.search).toString());
document.addEventListener('DOMContentLoaded', function() {
    // 1. Handle pet details display
    const urlParams = new URLSearchParams(window.location.search);
    const petId = urlParams.get('id');
    console.log('Pet ID from URL:', petId);
    const petName = urlParams.get('name');
    const petImage = urlParams.get('image');
    const petBreed = urlParams.get('breed');
    const petAge = urlParams.get('age');
    const petDescription = urlParams.get('description');
    
    if (petName && petImage && petBreed && petAge) {
        document.querySelector('#pet-image').src = petImage;
        document.querySelector('#pet-image').alt = petName;
        document.querySelector('#pet-name').innerText = petName;
        document.querySelector('#pet-type').innerHTML = `<strong>Breed:</strong> ${petBreed}`;
        document.querySelector('#pet-age').innerHTML = `<strong>Age:</strong> ${petAge}`;
        
        // Add the description if it exists (based on your HTML structure)
        const descriptionElement = document.querySelector('.pet-details p:nth-of-type(3)');
        if (descriptionElement && petDescription) {
            descriptionElement.innerHTML = petDescription;
        }
    }
    
    // 2. Set up form submission handler
    const adoptionForm = document.getElementById('adoptionForm');
    adoptionForm.addEventListener('submit', handleAdoptionSubmit);
    
    // 3. Try to fetch user details if logged in (but don't require it)
    tryFetchUserDetails();
});

// Function to try fetching user details, but handle gracefully if not logged in
function tryFetchUserDetails() {
    // Use the correct URL format with proper route
    fetch('/api/users/me', {
        method: 'GET',
        credentials: 'include' // Include cookies for session authentication
    })
        .then(response => {
            if (!response.ok) {
                // Not logged in or server error - just return null instead of throwing error
                if (response.status === 401) {
                    console.log("User not logged in - continuing with empty form");
                    return null;
                }
                throw new Error(`Server error: ${response.status}`);
            }
            return response.json();
        })
        .then(userData => {
            // Only populate form if we have user data
            if (userData) {
                document.getElementById('firstName').value = userData.firstName || '';
                document.getElementById('lastName').value = userData.lastName || '';
                document.getElementById('email').value = userData.email || '';
                document.getElementById('phone').value = userData.phone || '';
                
                // Address fields remain empty as they're not stored in the user data
            }
        })
        .catch(error => {
            console.log('Could not fetch user data:', error);
            // Form will remain empty for the user to fill out
        });
}

function debugAuthenticationIssue() {
    console.log("--- DEBUGGING AUTH ISSUE ---");
    
    // Check what's in sessionStorage
    const userId = sessionStorage.getItem('userId');
    console.log("User ID in sessionStorage:", userId);
    
    // Check if any authentication cookies exist
    console.log("Document cookies:", document.cookie);
    
    // Log the headers being sent with the request
    const headers = new Headers();
    if (userId) {
      headers.append('Authorization', `Bearer ${userId}`);
      // or however you're structuring your auth
    }
    console.log("Headers being sent:", [...headers.entries()]);
    
    return userId;
  }

// Function to handle form submission
function handleAdoptionSubmit(event) {
    event.preventDefault();
    
    // Get user ID from sessionStorage
    const userId = sessionStorage.getItem('userId');
    
    // Check if user is logged in
    if (!userId) {
        showAlert('You must be logged in to submit an adoption application.', 'error');
        // Optionally redirect to login page
        // window.location.href = 'login.html?redirect=' + encodeURIComponent(window.location.href);
        return;
    }
    
    // Get form data
    const firstName = document.getElementById('firstName').value;
    const lastName = document.getElementById('lastName').value;
    const email = document.getElementById('email').value;
    const phone = document.getElementById('phone').value;
    const address = document.getElementById('address').value;
    const city = document.getElementById('city').value;
    const state = document.getElementById('state').value;
    const zip = document.getElementById('zip').value;
    
    // Get pet details from URL params
    const urlParams = new URLSearchParams(window.location.search);
    const petId = urlParams.get('id');
    if (!petId) {
        showAlert('Missing pet information. Please select a pet from the listing page.', 'error');
        return;
    }
    
    // Validate form data
    if (!firstName || !lastName || !email || !phone || !address || !city || !state || !zip) {
        showAlert('Please fill in all required fields', 'error');
        return;
    }
    
    // First submit the adoption application with all details, including userId
    submitAdoptionApplication({
        petId,
        userId, // Add the userId to the request payload
        firstName,
        lastName,
        email,
        phone,
        address,
        city,
        state,
        zip
    })
    .then(response => {
        // Show success message and redirect
        showAlert('Application submitted successfully!', 'success');
        setTimeout(() => {
            window.location.href = 'home.html'; // Redirect to home or success page
        }, 2000);
    })
    .catch(error => {
        console.error('Error:', error);
        showAlert('There was an error submitting your application. Please try again.', 'error');
        
        // Additional error handling for auth issues
        if (error.status === 401) {
            showAlert('Your session has expired. Please log in again.', 'error');
            // Optionally redirect to login
            // setTimeout(() => window.location.href = 'login.html', 2000);
        }
    });
}

// Function to submit the adoption application
function submitAdoptionApplication(applicationData) {
    // Get the userId from sessionStorage
    const userId = sessionStorage.getItem('userId');
    
    if (!userId) {
        return Promise.reject(new Error('User not authenticated. Please log in.'));
    }
    
    // Add userId to the application data
    const dataWithAuth = {
        ...applicationData,
        userId: userId  // Add userId to the request payload
    };
    
    // Log the data being sent to help with debugging
    console.log('Sending application data with userId:', dataWithAuth);
    
    return fetch('/api/adoptions', {  // Use relative URL
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${userId}`  // Add Authorization header
        },
        body: JSON.stringify(dataWithAuth),
        credentials: 'include' // Still include cookies for additional session data if needed
    })
    .then(response => {
        if (!response.ok) {
            return response.json().catch(e => {
                // If it's not JSON, get it as text
                return response.text().then(text => {
                    throw new Error(`Failed to submit application: ${response.status} - ${text}`);
                });
            }).then(errorData => {
                throw new Error(`Failed to submit application: ${response.status} - ${JSON.stringify(errorData)}`);
            });
        }
        return response.json();
    });
}
// Function to show alerts (assuming you have an alert.js file)
function showAlert(message, type) {
    // Check if the showAlert function exists in alert.js
    if (window.showAlert) {
        window.showAlert(message, type);
    } else {
        // Fallback alert if the function doesn't exist
        alert(message);
    }
}