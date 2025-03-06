document.addEventListener('DOMContentLoaded', async function() {
    document.getElementById('login-btn').addEventListener('click', function() {
        // Redirect to register page for authentication
        window.location.href = 'register.html';
    });

    // Functionality for the search input
    const searchBtn = document.getElementById('search-btn');
    const searchInput = document.querySelector('.search__input');
    const searchDiv = document.getElementById('search');
    const closeBtn = document.getElementById('search-close');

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
        });
    }

    searchInput.addEventListener('keypress', function(event) {
        if (event.key === 'Enter') {
            const query = searchInput.value;
            if (query) {
                window.location.href = `search_results.html?query=${encodeURIComponent(query)}`;
            }
        }
    });

    
    // Fetch and display pets dynamically
    async function fetchPets() {
        try {
            const response = await fetch('/api/pets');
            const pets = await response.json();
            displayPets(pets);
        } catch (error) {
            console.error('Error fetching pets:', error);
        }
    }

    function displayPets(pets) {
        const categories = {
            cat: document.getElementById('cat-list'),
            dog: document.getElementById('dog-list'),
            fish: document.getElementById('fish-list'),
            bird: document.getElementById('bird-list')
        };

        pets.forEach(pet => {
            const petCard = `
                <div class="pet">
                    <img src="${pet.imageUrl}" alt="${pet.name}">
                    <h3>${pet.name}</h3>
                    <p>Age: ${pet.age} years | Breed: ${pet.breed}</p>
                </div>
            `;
            if (categories[pet.type]) {
                categories[pet.type].innerHTML += petCard;
            }
        });
    }

    fetchPets();
});
