let favorites = new Set();

// Function to load user's favorites
async function loadFavorites() {
    try {
        const response = await fetch('/user/favorites/pets');
        if (response.ok) {
            const favPets = await response.json();
            favorites = new Set(favPets.map(pet => pet._id));
            // Store in sessionStorage for cross-page sync
            sessionStorage.setItem('favorites', JSON.stringify([...favorites]));
            updateFavoriteIcons();
        }
    } catch (error) {
        console.error('Error loading favorites:', error);
    }
}

// Function to toggle favorite status
async function toggleFavorite(petId, event) {
    event.stopPropagation(); // Prevent card click when clicking favorite button
    
    const username = sessionStorage.getItem('username');
    if (!username) {
        window.location.href = 'register.html';
        return;
    }

    try {
        const isFavorite = favorites.has(petId);
        const method = isFavorite ? 'DELETE' : 'POST';
        const response = await fetch(`/user/favorites/pets/${petId}`, {
            method: method
        });

        if (response.ok) {
            if (isFavorite) {
                favorites.delete(petId);
                showAlert('Removed from favorites', 'success');
            } else {
                favorites.add(petId);
                showAlert('Added to favorites', 'success');
            }
            // Update sessionStorage
            sessionStorage.setItem('favorites', JSON.stringify([...favorites]));
            updateFavoriteIcons();
        }
    } catch (error) {
        console.error('Error toggling favorite:', error);
        showAlert('Error updating favorites', 'error');
    }
}

// Function to update favorite icons
function updateFavoriteIcons() {
    document.querySelectorAll('.pet').forEach(card => {
        const petId = card.dataset.id;
        const heartIcon = card.querySelector('.favorite-icon');
        if (heartIcon) {
            if (favorites.has(petId)) {
                heartIcon.classList.remove('far');
                heartIcon.classList.add('fas', 'favorited');
            } else {
                heartIcon.classList.remove('fas', 'favorited');
                heartIcon.classList.add('far');
            }
        }
    });
}

document.addEventListener('DOMContentLoaded', async function() {
    const loginBtn = document.getElementById('login-btn');
    const usernameDisplay = document.getElementById('username-display');

    // Check session and display username
    try {
        const response = await fetch('/get-user');
        const data = await response.json();

        if (data.username) {
            sessionStorage.setItem('username', data.username);
            usernameDisplay.innerHTML = `${data.username} <i class="ri-arrow-down-s-line"></i>`;
            document.getElementById('user-info').style.display = 'block';
            document.getElementById('login-btn').style.display = 'none';

            // Create dropdown menu
            createDropdown();

            // Handle dropdown toggle
            usernameDisplay.addEventListener('click', function(e) {
                e.stopPropagation();
                const dropdown = document.getElementById('user-dropdown');
                const isVisible = dropdown.style.display === 'block';
                dropdown.style.display = isVisible ? 'none' : 'block';
                
                if (!isVisible) {
                    updateNotificationCount();
                }
            });

            // Close dropdown when clicking outside
            document.addEventListener('click', function(e) {
                const dropdown = document.getElementById('user-dropdown');
                if (dropdown && !document.getElementById('user-info').contains(e.target)) {
                    dropdown.style.display = 'none';
                }
            });

            // Initialize and start notification updates
            updateNotificationCount();
            setInterval(updateNotificationCount, 30000);
        } else {
            loginBtn.style.display = 'block';
        }
    } catch (error) {
        console.error('Error:', error);
        loginBtn.style.display = 'block';
    }

    function createDropdown() {
        const dropdown = document.createElement('div');
        dropdown.setAttribute('id', 'user-dropdown');
        dropdown.style.display = 'none';
        
        dropdown.innerHTML = `
            <a href="profile.html" class="dropdown-item">
                <i class="ri-user-line"></i>
                Profile
            </a>
            <a href="notifications.html" class="dropdown-item notifications-link">
                <div style="display: flex; align-items: center;">
                    <i class="ri-notification-line"></i>
                    <span>Notifications</span>
                </div>
                <span class="notification-badge"></span>
            </a>
            <a href="favourites.html" class="dropdown-item">
                <i class="ri-star-line"></i>
                Favourites
            </a>
            <a href="#" class="dropdown-item" id="logout-btn">
                <i class="ri-logout-box-line"></i>
                Logout
            </a>
        `;

        const userInfo = document.getElementById('user-info');
        userInfo.appendChild(dropdown);

        // Update notification count immediately
        updateNotificationCount();

        // Add logout handler
        document.getElementById('logout-btn').addEventListener('click', async function(e) {
            e.preventDefault();
            try {
                const response = await fetch('/logout', { method: 'POST' });
                const data = await response.json();
                if (data.message === 'Logout successful') {
                    sessionStorage.removeItem('username');
                    window.location.href = 'home.html';
                }
            } catch (error) {
                console.error('Error logging out:', error);
            }
        });
    }

    // Functionality for the search input
    const searchBtn = document.getElementById('search-btn');
    const searchInput = document.querySelector('.search__input');
    const searchDiv = document.getElementById('search');
    const closeBtn = document.getElementById('search-close');
    const searchResults = document.getElementById('search-results');
    const categorySections = document.querySelectorAll('.category-section');

    if (searchBtn && searchInput && searchDiv) {
        searchBtn.addEventListener('click', function() {
            searchInput.placeholder = "search";
            searchDiv.classList.toggle('active');
            searchDiv.classList.add('show-search');
            searchInput.focus();
        });
    }

    if (closeBtn) {
        closeBtn.addEventListener('click', function() {
            searchDiv.classList.remove('show-search');
            searchDiv.classList.toggle('active');
            searchInput.value = '';
            searchResults.innerHTML = '';
            searchResults.style.display = 'none'; // Ensure search results are hidden when closing
            categorySections.forEach(section => section.style.display = 'block');
        });
    }

    searchInput.addEventListener('keypress', function(event) {
        if (event.key === 'Enter') {
            event.preventDefault(); // Prevent form submission behavior
            const query = searchInput.value.toLowerCase();
            if (query) {
                filterPets(query);
                searchDiv.classList.remove('show-search'); // Automatically close search on enter
                searchDiv.classList.toggle('active');
                searchInput.value = ''; // Clear search input after search
            }
        }
    });

    // Fetch and display pets dynamically
    async function fetchPets() {
        try {
            const response = await fetch('/api/pets');
            const pets = await response.json();
            console.log(pets); // Debugging line to see fetched pets
            await loadFavorites(); // Load favorites before displaying pets
            displayPets(pets);
        } catch (error) {
            console.error('Error fetching pets:', error);
        }
    }

    // Function to display pets
    function displayPets(pets) {
        const categories = {
            cat: document.getElementById('cat-list'),
            dog: document.getElementById('dog-list'),
            fish: document.getElementById('fish-list'),
            bird: document.getElementById('bird-list')
        };

        Object.values(categories).forEach(container => container.innerHTML = '');

        pets.forEach(pet => {
            const statusBadge = (pet.status === 'adopted' || pet.status === 'pending') ? 
                `<div class="status-badge ${pet.status}">${pet.status === 'adopted' ? 'Adopted' : 'Pending'}</div>` : '';
            const petCard = `
                <div class="pet" data-id="${pet._id}" data-name="${pet.name}" data-image="${pet.imageUrl}" 
                     data-breed="${pet.breed}" data-age="${pet.age}" data-type="${pet.type}" 
                     data-description="${pet.description || ''}" data-status="${pet.status}">
                    <div class="pet-image-container">
                        <img src="${pet.imageUrl}" alt="${pet.name}">
                        ${statusBadge}
                        <button class="favorite-button" onclick="toggleFavorite('${pet._id}', event)" 
                                ${(pet.status === 'adopted' || pet.status === 'pending') ? 'disabled' : ''}>
                            <i class="fa-heart favorite-icon ${favorites.has(pet._id) ? 'fas favorited' : 'far'}"></i>
                        </button>
                    </div>
                    <div class="pet-info-container">
                        <div class="pet-header">
                            <h3>${pet.name}</h3>
                        </div>
                        <p>Age: ${pet.age} years | Breed: ${pet.breed}</p>
                    </div>
                </div>
            `;
            if (categories[pet.type]) {
                categories[pet.type].innerHTML += petCard;
            }
        });
    }

    function filterPets(query) {
        document.getElementById('search-heading').innerHTML = `<h4>Search results for "${query}":</h4>`;
        const searchResults = document.getElementById('search-results');
        searchResults.innerHTML = '';
        searchResults.style.display = 'grid';
        searchResults.style.gridTemplateColumns = 'repeat(auto-fill, minmax(200px, 1fr))';
        searchResults.style.gap = '20px';
        searchResults.style.marginTop = '0';
        let matchFound = false;

        fetch('/api/pets')
            .then(response => response.json())
            .then(pets => {
                const filteredPets = pets.filter(pet => 
                    pet.name.toLowerCase().includes(query) ||
                    pet.breed.toLowerCase().includes(query) ||
                    pet.type.toLowerCase().includes(query)
                );

                if (filteredPets.length > 0) {
                    filteredPets.forEach(pet => {
                        const petCard = `
                            <div class="pet pet-card" data-id="${pet._id}" data-name="${pet.name}" data-image="${pet.imageUrl}" data-breed="${pet.breed}" data-age="${pet.age}" data-type="${pet.type}" data-description="${pet.description}">
                                <div class="pet-image-container">
                                    <img src="${pet.imageUrl}" alt="${pet.name}">
                                    <button class="favorite-button" onclick="toggleFavorite('${pet._id}', event)">
                                        <i class="fa-heart favorite-icon ${favorites.has(pet._id) ? 'fas favorited' : 'far'}"></i>
                                    </button>
                                </div>
                                <div class="pet-info-container">
                                    <div class="pet-header">
                                        <h3>${pet.name}</h3>
                                    </div>
                                    <p>Age: ${pet.age} years | Breed: ${pet.breed}</p>
                                </div>
                            </div>
                        `;
                        searchResults.innerHTML += petCard;
                    });
                    matchFound = true;
                }

                categorySections.forEach(section => section.style.display = 'none');

                if (!matchFound) {
                    showAlert('No pets found matching your search.', "error");
                    searchResults.style.display = 'none';
                    categorySections.forEach(section => section.style.display = 'block');
                }
            })
            .catch(error => console.error('Error filtering pets:', error));
    }

    fetchPets();

    // Listen for favorite removal from favourites.html
    window.addEventListener('favoriteRemoved', (event) => {
        const petId = event.detail.petId;
        if (favorites.has(petId)) {
            favorites.delete(petId);
            updateFavoriteIcons();
        }
    });

    // Add click event listener for pet cards
    document.addEventListener('click', function(e) {
        const pet = e.target.closest('.pet');
        if (pet && !e.target.closest('.favorite-button')) {
            const petData = {
                id: pet.getAttribute('data-id'),
                name: pet.getAttribute('data-name'),
                image: pet.getAttribute('data-image'),
                breed: pet.getAttribute('data-breed'),
                age: pet.getAttribute('data-age'),
                type: pet.getAttribute('data-type'),
                description: pet.getAttribute('data-description'),
                status: pet.getAttribute('data-status')
            };

            const url = `pet_details.html?${new URLSearchParams(petData).toString()}`;
            window.location.href = url;
        }
    });

    // Notification count functionality
    updateNotificationCount(); // Initial check for notifications
    startNotificationCheck(); // Start periodic checks
});

// Function to update notification badge count
async function updateNotificationCount() {
    try {
        const response = await fetch('/api/notifications/user');
        if (!response.ok) throw new Error('Failed to fetch notifications');
        
        const notifications = await response.json();
        const unreadCount = notifications.filter(n => n.status === 'unread').length;
        
        const badge = document.querySelector('.notification-badge');
        if (badge) {
            badge.textContent = unreadCount || '';
            badge.style.display = unreadCount > 0 ? 'inline-flex' : 'none';
        }
    } catch (error) {
        console.error('Error fetching notification count:', error);
    }
}

// Function to periodically check for new notifications
function startNotificationCheck() {
    // Check every 30 seconds
    setInterval(updateNotificationCount, 30000);
}
