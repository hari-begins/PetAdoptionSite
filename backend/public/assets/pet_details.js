// Get the URL parameters
const urlParams = new URLSearchParams(window.location.search);
const petId = urlParams.get('id'); 
const petName = urlParams.get('name');
const petImage = urlParams.get('image');
const petBreed = urlParams.get('breed');
const petAge = urlParams.get('age');
const petType = urlParams.get('type');
const petDescription = urlParams.get('description');

// Debug output
console.log('URL Parameters Debug:');
console.log('Full URL:', window.location.href);
console.log('petId:', petId);
console.log('petName:', petName);
console.log('petBreed:', petBreed);
console.log('petAge:', petAge);
console.log('Pet Type:', petType);

// Set pet details dynamically
if (petName && petImage && petBreed && petAge && petDescription) {
    document.getElementById('pet-name').innerText = petName;
    document.getElementById('pet-image').src = petImage;
    document.getElementById('pet-image').alt = petName;
    document.getElementById('pet-breed').innerText = `Breed: ${petBreed}`;
    document.getElementById('pet-age').innerText = `Age: ${petAge}`;
    document.getElementById('pet-description').innerText = `${petName} is a friendly and energetic ${petType} who loves to play fetch and go for long walks. He is looking for a loving home!`;
}

const adoptButton = document.querySelector('.adopt-button');

// Check if user is logged in (from sessionStorage)
const username = sessionStorage.getItem('username');
console.log('Username from localStorage:', username);

// Add event listener for "Adopt Me" button
adoptButton.addEventListener('click', (event) => {
    if (!username || username === 'null') {
        console.log('User not logged in — redirecting to register.html');
        event.preventDefault();
        window.location.href = 'register.html';
    } else {
        console.log('User logged in:', username);
        const adoptionUrl = `adoption.html?id=${encodeURIComponent(petId)}&name=${encodeURIComponent(petName)}&image=${encodeURIComponent(petImage)}&breed=${encodeURIComponent(petBreed)}&age=${encodeURIComponent(petAge)}&description=${encodeURIComponent(petDescription || '')}`;
        console.log('Redirecting to:', adoptionUrl);
        window.location.href = adoptionUrl;
    }
}); 
