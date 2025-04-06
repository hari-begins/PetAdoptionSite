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
console.log('URL Parameters Debug:', {
    url: window.location.href,
    petId,
    petName,
    petBreed,
    petAge,
    petType
});

// Check if pet is in favorites
async function checkFavoriteStatus() {
    try {
        // First check sessionStorage
        const favorites = JSON.parse(sessionStorage.getItem('favorites') || '[]');
        if (favorites.includes(petId)) {
            updateFavoriteButton(true);
            return;
        }

        // If not in sessionStorage, check server
        const response = await fetch('/user/favorites/pets');
        if (response.ok) {
            const favPets = await response.json();
            const isFavorite = favPets.some(pet => pet._id === petId);
            updateFavoriteButton(isFavorite);
            // Update sessionStorage
            sessionStorage.setItem('favorites', JSON.stringify(favPets.map(pet => pet._id)));
        }
    } catch (error) {
        console.error('Error checking favorite status:', error);
    }
}

// Toggle favorite status
async function toggleFavorite() {
    try {
        const favoriteBtn = document.querySelector('.favorite-btn');
        const isFavorite = favoriteBtn.classList.contains('favorited');
        const method = isFavorite ? 'DELETE' : 'POST';
        
        const response = await fetch(`/user/favorites/pets/${petId}`, {
            method: method
        });

        if (response.ok) {
            updateFavoriteButton(!isFavorite);
            // Update sessionStorage
            let favorites = JSON.parse(sessionStorage.getItem('favorites') || '[]');
            if (isFavorite) {
                favorites = favorites.filter(id => id !== petId);
            } else {
                favorites.push(petId);
            }
            sessionStorage.setItem('favorites', JSON.stringify(favorites));
            showAlert(isFavorite ? 'Removed from favorites' : 'Added to favorites', 'success');
        }
    } catch (error) {
        console.error('Error toggling favorite:', error);
        showAlert('Error updating favorites', 'error');
    }
}

// Update favorite button appearance
function updateFavoriteButton(isFavorite) {
    const favoriteBtn = document.querySelector('.favorite-btn');
    const icon = favoriteBtn.querySelector('i');

    if (isFavorite) {
        favoriteBtn.classList.add('favorited');
        icon.classList.remove('far');
        icon.classList.add('fas');
    } else {
        favoriteBtn.classList.remove('favorited');
        icon.classList.remove('fas');
        icon.classList.add('far');
    }
}

// Set pet details dynamically
if (petName && petImage && petBreed && petAge && petDescription) {
    document.getElementById('pet-name').innerText = petName;
    document.getElementById('pet-image').src = petImage;
    document.getElementById('pet-image').alt = petName;
    document.getElementById('pet-breed').innerText = `Breed: ${petBreed}`;
    document.getElementById('pet-age').innerText = `Age: ${petAge}`;
    document.getElementById('pet-description').innerText = `${petName} is a friendly and energetic ${petType} who loves to play fetch and go for long walks. He is looking for a loving home!`;
    
    // Check if user is logged in
    const username = sessionStorage.getItem('username');
    console.log('Username from sessionStorage:', username);
    
    if (username) {
        checkFavoriteStatus();
    }
}

// Initialize event listeners
document.addEventListener('DOMContentLoaded', () => {
    const favoriteBtn = document.querySelector('.favorite-btn');
    if (favoriteBtn) {
        favoriteBtn.addEventListener('click', toggleFavorite);
    }

    const adoptButton = document.querySelector('.adopt-button');
    if (adoptButton) {
        adoptButton.addEventListener('click', (event) => {
            const username = sessionStorage.getItem('username');
            if (!username) {
                event.preventDefault();
                window.location.href = 'register.html';
            } else {
                console.log('User logged in:', username);
                const adoptionUrl = `adoption.html?id=${encodeURIComponent(petId)}&name=${encodeURIComponent(petName)}&image=${encodeURIComponent(petImage)}&breed=${encodeURIComponent(petBreed)}&age=${encodeURIComponent(petAge)}&description=${encodeURIComponent(petDescription || '')}`;
                console.log('Redirecting to:', adoptionUrl);
                window.location.href = adoptionUrl;
            }
        });
    }
});
