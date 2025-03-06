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

        Object.values(categories).forEach(container => container.innerHTML = '');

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

    function filterPets(query) {
        const searchResults = document.getElementById('search-results');
        searchResults.innerHTML = '';
        searchResults.style.display = 'grid'; // Ensure search results section is visible
        searchResults.style.gridTemplateColumns = 'repeat(auto-fill, minmax(200px, 1fr))'; // Grid view styling
        searchResults.style.gap = '20px';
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
                            <div class="pet">
                                <img src="${pet.imageUrl}" alt="${pet.name}">
                                <h3>${pet.name}</h3>
                                <p>Age: ${pet.age} years | Breed: ${pet.breed}</p>
                            </div>
                        `;
                        searchResults.innerHTML += petCard;
                    });
                    matchFound = true;
                }

                categorySections.forEach(section => section.style.display = 'none');

                if (!matchFound) {
                    alert('No pets found matching your search.');
                    searchResults.style.display = 'none'; // Hide search results if no match
                    categorySections.forEach(section => section.style.display = 'block');
                }
            })
            .catch(error => console.error('Error filtering pets:', error));
    }

    fetchPets();
});
