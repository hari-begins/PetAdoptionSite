// DOM elements
const donateForm = document.getElementById('donate-form');
const imageInput = document.getElementById('image');
const fileNameDisplay = document.getElementById('file-name');
const filePreview = document.getElementById('file-preview');
const previewImage = document.getElementById('preview-image');

// Show file name and preview when a file is selected
imageInput.addEventListener('change', function() {
    if (this.files && this.files[0]) {
        // Display file name
        fileNameDisplay.textContent = this.files[0].name;
        
        // Show image preview
        const reader = new FileReader();
        reader.onload = function(e) {
            previewImage.src = e.target.result;
            filePreview.style.display = 'block';
        };
        reader.readAsDataURL(this.files[0]);
    } else {
        fileNameDisplay.textContent = 'No file chosen';
        filePreview.style.display = 'none';
    }
});

// Accessible keyboard handling for custom file upload button
document.querySelector('.file-upload-button').addEventListener('keydown', function(e) {
    if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        document.getElementById('image').click();
    }
});

// Function to handle donation form submission
async function handleDonationSubmit(event) {
    event.preventDefault();

    const form = event.target;
    const formData = new FormData(form);
    
    try {
        // First upload the image
        console.log('Uploading image...');
        const imageFile = formData.get('image');
        if (!imageFile) {
            showAlert('Please select an image', 'error');
            return;
        }

        const imageFormData = new FormData();
        imageFormData.append('image', imageFile);

        const uploadResponse = await fetch('/upload', {
            method: 'POST',
            body: imageFormData
        });

        if (!uploadResponse.ok) {
            throw new Error('Image upload failed');
        }

        const uploadData = await uploadResponse.json();
        if (!uploadData.imageUrl) {
            throw new Error('No image URL received from server');
        }
        console.log('Image uploaded successfully:', uploadData.imageUrl);

        // Prepare donation data
        const donationData = {
            petName: formData.get('petName'),
            age: formData.get('age'),
            breed: formData.get('breed'),
            type: formData.get('type'),
            imageUrl: uploadData.imageUrl // Use imageUrl from response
        };

        console.log('Submitting donation data:', donationData);

        // Submit donation data
        const donationResponse = await fetch('/api/donations', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(donationData),
            credentials: 'include' // Important for session authentication
        });

        const responseData = await donationResponse.json();

        if (!donationResponse.ok) {
            throw new Error(responseData.error || 'Failed to submit donation');
        }

        // Show success message and reset form
        showAlert('Pet donation submitted successfully!', 'success');
        form.reset();
        filePreview.style.display = 'none';
        fileNameDisplay.textContent = 'No file chosen';
        
        // Optional: Redirect to profile or donations page after success
        setTimeout(() => {
            window.location.href = 'Home.html';
        }, 2000);

    } catch (error) {
        console.error('Error:', error);
        showAlert(error.message || 'Failed to submit donation. Please try again.', 'error');
        
        // Handle authentication errors
        if (error.status === 401) {
            showAlert('Please log in to submit a donation', 'error');
            setTimeout(() => {
                window.location.href = 'index.html';
            }, 2000);
        }
    }
}

// Attach submit handler to form
donateForm.addEventListener('submit', handleDonationSubmit);

// Helper function to validate form before submission
function validateDonationForm(formData) {
    const required = ['petName', 'age', 'breed', 'type', 'image'];
    const missing = required.filter(field => !formData.get(field));
    
    if (missing.length > 0) {
        throw new Error(`Please provide: ${missing.join(', ')}`);
    }
    
    const age = parseInt(formData.get('age'));
    if (isNaN(age) || age <= 0) {
        throw new Error('Please provide a valid age');
    }
}

// Add form validation before submission
donateForm.addEventListener('submit', function(event) {
    const formData = new FormData(event.target);
    try {
        validateDonationForm(formData);
    } catch (error) {
        event.preventDefault();
        showAlert(error.message, 'error');
    }
});

// Function for showing alerts (assuming you have an alert.js file)
// This is a fallback in case the external alert.js isn't loaded
if (typeof showAlert !== 'function') {
    window.showAlert = function(message, type) {
        alert(message);
        console.log(`${type} alert: ${message}`);
    };
}