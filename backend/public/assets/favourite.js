// Pet data structure
let favorites = [];
let filteredPets = [];

// DOM elements
const petsGrid = document.getElementById('pets-grid');
const loadingElement = document.getElementById('loading');
const emptyStateElement = document.getElementById('empty-state');
const petFilter = document.getElementById('pet-filter');
const searchInput = document.getElementById('search-input');
const notification = document.getElementById('notification');
const notificationMessage = document.getElementById('notification-message');

// Fetch pet favorites from backend
async function fetchFavorites() {
    try {
        // Replace with your actual API endpoint
        const response = await fetch('/api/pets/favorites');
        
        if (!response.ok) {
            throw new Error('Failed to fetch favorites');
        }
        
        favorites = await response.json();
        filteredPets = [...favorites];
        
        // Hide loading, show content
        loadingElement.style.display = 'none';
        
        // Check if we have pets to display
        if (favorites.length === 0) {
            emptyStateElement.style.display = 'block';
        } else {
            renderPets();
        }
    } catch (error) {
        console.error('Error fetching favorites:', error);
        loadingElement.style.display = 'none';
        showAlert('Error loading pets: ' + error.message, 'error');
    }
}

// Render pet cards to the grid
function renderPets() {
    petsGrid.innerHTML = '';
    
    if (filteredPets.length === 0) {
        emptyStateElement.style.display = 'block';
        return;
    }
    
    emptyStateElement.style.display = 'none';
    
    // Add animation delay to stagger the pets
    filteredPets.forEach((pet, index) => {
        const petCard = document.createElement('div');
        petCard.className = 'pet-card';
        petCard.style.animationDelay = `${index * 0.1}s`;
        
        petCard.innerHTML = `
            <div class="pet-card-image">
                <img src="${pet.imageUrl || '/api/placeholder/400/320'}" alt="${pet.name}">
                <span class="pet-type">${pet.type}</span>
            </div>
            <div class="pet-card-content">
                <h2>
                    ${pet.name}
                    <button class="favorite-btn" data-id="${pet._id}">
                        <i class="fas fa-heart"></i>
                    </button>
                </h2>
                <div class="pet-info">
                    <p><i class="fas fa-paw"></i> ${pet.breed}</p>
                    <p><i class="fas fa-birthday-cake"></i> ${pet.age} years old</p>
                </div>
                <div class="pet-card-actions">
                    <button class="btn btn-primary" onclick="window.location.href='/pets/${pet._id}'">
                        View Details
                    </button>
                    <button class="btn btn-secondary remove-btn" data-id="${pet._id}">
                        Remove
                    </button>
                </div>
            </div>
        `;
        
        petsGrid.appendChild(petCard);
    });
    
    // Add event listeners to the new buttons
    document.querySelectorAll('.remove-btn').forEach(button => {
        button.addEventListener('click', function() {
            const petId = this.getAttribute('data-id');
            removeFavorite(petId);
        });
    });
}

// Filter pets based on type and search term
function filterPets() {
    const filterValue = petFilter.value;
    const searchTerm = searchInput.value.toLowerCase();
    
    filteredPets = favorites.filter(pet => {
        // Apply type filter
        const typeMatch = filterValue === 'all' || pet.type === filterValue;
        
        // Apply search term filter
        const searchMatch = 
            pet.name.toLowerCase().includes(searchTerm) || 
            pet.breed.toLowerCase().includes(searchTerm);
            
        return typeMatch && searchMatch;
    });
    
    renderPets();
}

// Remove a pet from favorites
async function removeFavorite(petId) {
    try {
        const response = await fetch(`/api/pets/favorites/${petId}`, {
            method: 'DELETE',
        });
        
        if (!response.ok) {
            throw new Error('Failed to remove from favorites');
        }
        
        // Find the pet to show its name in the notification
        const pet = favorites.find(p => p._id === petId);
        const petName = pet ? pet.name : 'Pet';
        
        // Remove from local data
        favorites = favorites.filter(pet => pet._id !== petId);
        filterPets(); // This will update filteredPets and re-render
        
        showAlert(`${petName} removed from favorites`,"success");
    } catch (error) {
        console.error('Error removing favorite:', error);
        showAlert('Error removing pet: ' + error.message, 'error');
    }
}


// Event listeners
petFilter.addEventListener('change', filterPets);
searchInput.addEventListener('input', filterPets);

// Animate pet cards as they scroll into view
function handleScroll() {
    const cards = document.querySelectorAll('.pet-card');
    cards.forEach(card => {
        const cardPosition = card.getBoundingClientRect();
        
        // Check if card is in viewport
        if (cardPosition.top < window.innerHeight && cardPosition.bottom >= 0) {
            card.style.opacity = '1';
        }
    });
}

window.addEventListener('scroll', handleScroll);

// Initialize
document.addEventListener('DOMContentLoaded', fetchFavorites);