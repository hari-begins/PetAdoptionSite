 // File upload preview
 document.getElementById('imageUpload').addEventListener('change', function(event) {
    const fileNameElement = document.getElementById('file-name');
    const filePreview = document.getElementById('file-preview');
    const previewImage = document.getElementById('preview-image');
    
    if (this.files && this.files[0]) {
        const fileName = this.files[0].name;
        fileNameElement.textContent = fileName;
        
        const reader = new FileReader();
        reader.onload = function(e) {
            previewImage.src = e.target.result;
            filePreview.style.display = 'block';
        }
        reader.readAsDataURL(this.files[0]);
    } else {
        fileNameElement.textContent = 'Choose a file...';
        filePreview.style.display = 'none';
    }
});

// Form submission
document.getElementById('donate-form').addEventListener('submit', async function(event) {
    event.preventDefault();
    const formData = new FormData(this);
    const imageFile = document.getElementById('imageUpload').files[0];
    const petData = Object.fromEntries(formData.entries());
    
    try {
        // Simulate image upload
        // In a real application, this would be an actual API call
        console.log('Uploading image:', imageFile.name);
        
        // Simulate API response
        setTimeout(() => {
            // Show success message
            document.getElementById('success-message').style.display = 'block';
            
            // Reset the form after a delay
            setTimeout(() => {
                document.getElementById('donate-form').reset();
                document.getElementById('file-name').textContent = 'Choose a file...';
                document.getElementById('file-preview').style.display = 'none';
                document.getElementById('success-message').style.display = 'none';
            }, 3000);
        }, 1500);
        
    } catch (error) {
        console.error('Error:', error);
        showAlert('Error adding pet. Please try again.',"error");
    }
});