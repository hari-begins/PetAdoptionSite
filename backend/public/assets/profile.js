//profile.js
document.addEventListener('DOMContentLoaded', function() {
    // Get DOM elements
    const profileForm = document.getElementById('profileForm');
    const profileDisplay = document.getElementById('profileDisplay');
    const editBtn = document.getElementById('editBtn');
    const updateBtn = document.getElementById('updateBtn');
    const backBtn = document.getElementById('backBtn');
    const backBtnDisplay    = document.getElementById('backBtnDisplay');
    const photoUploadBtn = document.getElementById('photoUploadBtn');
    const photoUpload = document.getElementById('photoUpload');
    const profilePhotoPreview = document.getElementById('profilePhotoPreview');
    const profilePhotoDisplay = document.getElementById('profilePhotoDisplay');
    
    // Form inputs
    const usernameInput = document.getElementById('usernameInput');
    const firstNameInput = document.getElementById('firstNameInput');
    const lastNameInput = document.getElementById('lastNameInput');
    const phoneInput = document.getElementById('phoneInput');
    const emailInput = document.getElementById('emailInput');
    
    // Display elements
    const usernameDisplay = document.getElementById('usernameDisplay');
    const firstNameDisplay = document.getElementById('firstNameDisplay');
    const lastNameDisplay = document.getElementById('lastNameDisplay');
    const phoneDisplay = document.getElementById('phoneDisplay');
    const emailDisplay = document.getElementById('emailDisplay');
    
    function loadUserData() {
        const userId = sessionStorage.getItem('userId');
        
        if (!userId) {
            showAlert('No user ID found. Please log in.', 'error');
            return;
        }
    
        fetch(`/api/user/${userId}`) // Add userId to the request
            .then(response => {
                if (!response.ok) {
                    if (response.status === 401) {
                        throw new Error('You must be logged in to view your profile');
                    }
                    throw new Error(`Error: ${response.status}`);
                }
                return response.json();
            })
            .then(userData => {
                userData.username = userData.name;
                displayUserData(userData);
                populateFormInputs(userData);
                showAlert('Profile loaded successfully!', 'success');
            })
            .catch(error => {
                showAlert('Error loading profile: ' + error.message, 'error');
                console.error('Error details:', error);
            });
    }
    
    
    // STEP 4: Function to display user data in read-only view
    function displayUserData(userData) {
        usernameDisplay.textContent = userData.username || 'Not set';
        firstNameDisplay.textContent = userData.firstName || 'Not set';
        lastNameDisplay.textContent = userData.lastName || 'Not set';
        phoneDisplay.textContent = userData.phone || 'Not set';
        emailDisplay.textContent = userData.email || 'Not set';
        
        // Display profile photo if available, or show default user icon
        if (userData.profilePhoto) {
            profilePhotoDisplay.innerHTML = `<img src="${userData.profilePhoto}" alt="Profile Photo">`;
        } else {
            profilePhotoDisplay.innerHTML = `<img src="images/user-icon.jpg" alt="Default User Icon">`;
        }
    }
    
    // STEP 5: Function to populate form inputs for editing
    function populateFormInputs(userData) {
        usernameInput.value = userData.username || '';
        firstNameInput.value = userData.firstName || '';
        lastNameInput.value = userData.lastName || '';
        phoneInput.value = userData.phone || '';
        emailInput.value = userData.email || '';
        
        // Set preview photo if available
        if (userData.profilePhoto) {
            profilePhotoPreview.innerHTML = `<img src="${userData.profilePhoto}" alt="Profile Photo">`;
        }
        
        // Add has-value class to inputs that have values
        const inputs = [usernameInput, firstNameInput, lastNameInput, phoneInput, emailInput];
        inputs.forEach(input => {
            if (input.value) {
                input.classList.add('has-value');
            }
        });
    }
    
    // STEP 6: Handle the edit button click
    editBtn.addEventListener('click', function() {
        // Hide display view and show edit form
        profileDisplay.style.display = 'none';
        profileForm.style.display = 'block';
        
        // Show the photo upload button in edit mode
        photoUploadBtn.style.display = 'block';
        
        // Show edit mode alert
        showAlert('You can now edit your profile', 'info');
    });
    
    // STEP 7: Handle form submission to update profile
    profileForm.addEventListener('submit', function(event) {
        event.preventDefault();
        
        // Form validation
        let isValid = true;
        let emptyFields = [];
        const inputs = [usernameInput, firstNameInput, lastNameInput, phoneInput, emailInput];
        
        inputs.forEach(input => {
            if (!input.value.trim()) {
                isValid = false;
                input.style.borderColor = 'red';
                emptyFields.push(input.name);
            } else {
                input.style.borderColor = '#ddd';
            }
        });
        
        if (!isValid) {
            showAlert(`Please fill in all required fields: ${emptyFields.join(', ')}`, 'error');
            return;
        }
        
        // STEP 8: Gather updated user data
        const updatedUserData = {
            username: usernameInput.value,
            firstName: firstNameInput.value,
            lastName: lastNameInput.value,
            phone: phoneInput.value,
            email: emailInput.value,
            profilePhoto: profilePhotoPreview.querySelector('img')?.src || null
        };
        
        // STEP 9: Send updated user data to the backend API
        fetch('/api/user', { // Adjust the endpoint as necessary
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(updatedUserData)
        })
        .then(response => {
            if (!response.ok) {
                throw new Error('Network response was not ok');
            }
            return response.json();
        })
        .then(data => {
            // Update display view with new data
            displayUserData(data);
            
            // Show success message
            showAlert('Profile updated successfully!', 'success');
            
            // Switch back to display view
            profileForm.style.display = 'none';
            profileDisplay.style.display = 'block';
        })
        .catch(error => {
            showAlert('Error updating profile: ' + error.message, 'error');
        });
    });
    
    // STEP 10: Handle photo upload functionality
    photoUploadBtn.addEventListener('click', function() {
        photoUpload.click();
    });
    
    photoUpload.addEventListener('change', function() {
        if (this.files && this.files[0]) {
            const reader = new FileReader();
            
            reader.onload = function(e) {
                profilePhotoPreview.innerHTML = `<img src="${e.target.result}" alt="Profile Photo">`;
                
                // Show success message for photo upload
                showAlert('Photo uploaded successfully! Save to update your profile.', 'success');
            };
            
            reader.readAsDataURL(this.files[0]);
        }
    });
    
    // STEP 11: Handle back buttons
    backBtn.addEventListener('click', function() {
        if (confirm('Are you sure you want to cancel? Any unsaved changes will be lost.')) {
            // Switch back to display mode without saving changes
            profileForm.style.display = 'none';
            profileDisplay.style.display = 'block';
            
            showAlert('Changes canceled', 'warning');
        }
    });
    
    backBtnDisplay.addEventListener('click', function() {
        // Navigate back in history
        window.history.back();
    });
    
    // STEP 12: Handle floating label animations
    const allInputs = document.querySelectorAll('.form-group input');
    
    allInputs.forEach(input => {
        // Check initial state
        if (input.value) {
            input.classList.add('has-value');
        }
        
        // Handle input events
        input.addEventListener('input', function() {
            if (this.value) {
                this.classList.add('has-value');
            } else {
                this.classList.remove('has-value');
            }
        });
        
        // Handle focus events
        input.addEventListener('focus', function() {
            this.parentElement.classList.add('focused');
        });
        
        input.addEventListener('blur', function() {
            this.parentElement.classList.remove('focused');
            if (!this.value) {
                this.classList.remove('has-value');
            }
        });
    });
    
    // Load user data when page initializes
    loadUserData();
});
