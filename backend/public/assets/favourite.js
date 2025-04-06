// Pet data structure
let favorites = [];
let filteredPets = [];

// DOM elements
const petsGrid = document.getElementById('pets-grid');
const loadingElement = document.getElementById('loading');
const emptyStateElement = document.getElementById('empty-state');
const petFilter = document.getElementById('pet-filter');
const searchInput = document.getElementById('search-input');
const modal = document.getElementById('petDetailsModal');
const closeBtn = document.querySelector('.close-btn');

// Close modal when clicking the close button
closeBtn.addEventListener('click', () => {
    modal.style.display = 'none';
    document.body.style.overflow = 'auto';
});

// Close modal when clicking outside
window.addEventListener('click', (e) => {
    if (e.target === modal) {
        modal.style.display = 'none';
        document.body.style.overflow = 'auto';
    }
});

// Show pet details in modal
function showPetDetails(pet) {
    document.getElementById('modal-pet-image').src = pet.imageUrl || '/images/pet.jpeg';
    document.getElementById('modal-pet-name').textContent = pet.name;
    document.getElementById('modal-pet-breed').innerHTML = `<strong>Breed:</strong> ${pet.breed}`;
    document.getElementById('modal-pet-age').innerHTML = `<strong>Age:</strong> ${pet.age} years`;
    document.getElementById('modal-pet-description').textContent = pet.description || `${pet.name} is a lovely ${pet.type} looking for a forever home!`;
    
    // Update adopt button link
    const adoptButton = modal.querySelector('.adopt-button');
    adoptButton.onclick = () => {
        window.location.href = `adoption.html?id=${pet._id}&name=${encodeURIComponent(pet.name)}&image=${encodeURIComponent(pet.imageUrl)}&breed=${encodeURIComponent(pet.breed)}&age=${encodeURIComponent(pet.age)}&type=${encodeURIComponent(pet.type)}&description=${encodeURIComponent(pet.description || '')}`;
    };

    // Show modal with animation
    modal.style.display = 'block';
    document.body.style.overflow = 'hidden';
    setTimeout(() => {
        modal.classList.add('active');
    }, 10);
}

// Fetch pet favorites from backend
async function fetchFavorites() {
    try {
        loadingElement.style.display = 'flex';
        
        const response = await fetch('/user/favorites/pets');
        if (!response.ok) {
            throw new Error('Failed to fetch favorites');
        }
        
        favorites = await response.json();
        filteredPets = [...favorites];
        
        // Update sessionStorage
        sessionStorage.setItem('favorites', JSON.stringify(favorites.map(pet => pet._id)));
        
        // Hide loading, show content
        loadingElement.style.display = 'none';
        
        // Check if we have pets to display
        if (favorites.length === 0) {
            emptyStateElement.style.display = 'flex';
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
        emptyStateElement.style.display = 'flex';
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
                <img src="${pet.imageUrl || '/images/pet.jpeg'}" alt="${pet.name}">
                <div class="pet-overlay">
                    <button class="action-btn view-btn" 
                            data-tooltip="View Details">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="action-btn remove-btn" 
                            onclick="event.stopPropagation(); removeFavorite('${pet._id}')"
                            data-tooltip="Remove from Favorites">
                        <i class="fas fa-heart-broken"></i>
                    </button>
                    <button class="action-btn adopt-btn" 
                            onclick="event.stopPropagation(); window.location.href='adoption.html?id=${pet._id}&name=${encodeURIComponent(pet.name)}&image=${encodeURIComponent(pet.imageUrl)}&breed=${encodeURIComponent(pet.breed)}&age=${encodeURIComponent(pet.age)}&type=${encodeURIComponent(pet.type)}&description=${encodeURIComponent(pet.description || '')}'"
                            data-tooltip="Start Adoption">
                        <i class="fas fa-home"></i>
                    </button>
                </div>
            </div>
            <div class="pet-card-content">
                <h2>${pet.name}</h2>
                <div class="pet-info">
                    <p><i class="fas fa-paw"></i> ${pet.breed}</p>
                    <p><i class="fas fa-birthday-cake"></i> ${pet.age} years old</p>
                </div>
            </div>
        `;
        
        // Add click event for view details
        const viewBtn = petCard.querySelector('.view-btn');
        viewBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            showPetDetails(pet);
        });
        
        petsGrid.appendChild(petCard);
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
        const response = await fetch(`/user/favorites/pets/${petId}`, {
            method: 'DELETE'
        });
        
        if (!response.ok) {
            throw new Error('Failed to remove from favorites');
        }
        
        // Find the pet to show its name in the notification
        const pet = favorites.find(p => p._id === petId);
        const petName = pet ? pet.name : 'Pet';
        
        // Remove from local data
        favorites = favorites.filter(pet => pet._id !== petId);
        // Update sessionStorage
        sessionStorage.setItem('favorites', JSON.stringify(favorites.map(pet => pet._id)));
        filterPets(); // This will update filteredPets and re-render
        
        // Dispatch custom event for home page to update heart icons
        window.dispatchEvent(new CustomEvent('favoriteRemoved', { detail: { petId } }));
        
        showAlert(`${petName} removed from favorites`, 'success');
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
            card.style.transform = 'translateY(0)';
        }
    });
}

// Add floating animation to cards
function addFloatingAnimation() {
    const cards = document.querySelectorAll('.pet-card');
    cards.forEach(card => {
        card.addEventListener('mousemove', e => {
            const rect = card.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            
            const centerX = rect.width / 2;
            const centerY = rect.height / 2;
            
            const angleX = (y - centerY) / 20;
            const angleY = (centerX - x) / 20;
            
            card.style.transform = `perspective(1000px) rotateX(${angleX}deg) rotateY(${angleY}deg) translateZ(10px)`;
        });
        
        card.addEventListener('mouseleave', () => {
            card.style.transform = 'perspective(1000px) rotateX(0) rotateY(0) translateZ(0)';
        });
    });
}

// Initialize floating animation after rendering pets
document.addEventListener('DOMContentLoaded', () => {
    fetchFavorites();
    // Add scroll event listener for animations
    window.addEventListener('scroll', handleScroll);
    // Initialize floating animation
    addFloatingAnimation();
});