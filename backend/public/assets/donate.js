// DOM elements
const donateForm = document.getElementById('donate-form');
const imageUpload = document.getElementById('imageUpload');
const fileNameDisplay = document.getElementById('file-name');
const filePreview = document.getElementById('file-preview');
const previewImage = document.getElementById('preview-image');

// Show file name and preview when a file is selected
imageUpload.addEventListener('change', function() {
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
        document.getElementById('imageUpload').click();
    }
});

// Handle form submission
donateForm.addEventListener('submit', async function(e) {
    e.preventDefault();
    
    // Validate form before submission
    if (!validateForm()) return;
    
    // Update button text during submission
    const submitButton = this.querySelector('button[type="submit"]');
    const originalButtonText = submitButton.innerHTML;
    submitButton.innerHTML = '<span>Submitting...</span>';
    submitButton.disabled = true;
    
    try {
        // First upload the image
        const imageFile = document.getElementById('imageUpload').files[0];
        const formData = new FormData();
        formData.append('image', imageFile);
        
        // Upload the image first
        const uploadResponse = await fetch('/upload', {
            method: 'POST',
            body: formData
        });
        
        // Check if the response is actually JSON
        const contentType = uploadResponse.headers.get('content-type');
        if (!contentType || !contentType.includes('application/json')) {
            throw new Error('Server did not return JSON response');
        }
        if (!uploadResponse.ok) {
            const errorText = await uploadResponse.text();
            console.error('Server error response:', errorText);
            throw new Error('Failed to upload image');
        }
        
        // Get the image URL from the response
        const responseData = await uploadResponse.json();
        const imageUrl = responseData.imageUrl;
        
        // Then submit the pet data with the image URL
        const petData = {
            name: document.getElementById('name').value,
            age: parseInt(document.getElementById('age').value),
            breed: document.getElementById('breed').value,
            type: document.getElementById('type').value,
            imageUrl: imageUrl // Use the returned URL from the image upload
        };
        
        const petResponse = await fetch('/api/pets', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(petData)
        });
        
        const result = await petResponse.json();
        
        if (petResponse.ok) {
            // Show success message
            showAlert('Pet donated successfully!', 'success');
            // Reset form
            donateForm.reset();
            filePreview.style.display = 'none';
            fileNameDisplay.textContent = 'No file chosen';
        } else {
            // Show error message
            showAlert(result.error || 'Failed to donate pet', 'error');
        }
    } catch (error) {
        console.error('Error:', error);
        showAlert(error.message || 'An error occurred. Please try again.', 'error');
    } finally {
        // Restore button state
        submitButton.innerHTML = originalButtonText;
        submitButton.disabled = false;
    }
});

// Function to validate form
function validateForm() {
    const name = document.getElementById('name').value;
    const age = document.getElementById('age').value;
    const breed = document.getElementById('breed').value;
    const type = document.getElementById('type').value;
    const image = document.getElementById('imageUpload').files[0];
    const terms = document.getElementById('terms').checked;
    
    if (!name || !age || !breed || !type || !image) {
        showAlert('Please fill in all required fields and upload an image', 'error');
        return false;
    }
    
    if (age <= 0) {
        showAlert('Age must be a positive number', 'error');
        return false;
    }
    
    if (!terms) {
        showAlert('Please agree to the terms to continue', 'error');
        return false;
    }
    
    return true;
}

// Function for showing alerts (assuming you have an alert.js file)
// This is a fallback in case the external alert.js isn't loaded
if (typeof showAlert !== 'function') {
    window.showAlert = function(message, type) {
        alert(message);
        console.log(`${type} alert: ${message}`);
    };
}