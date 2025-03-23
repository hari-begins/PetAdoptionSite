document.addEventListener('DOMContentLoaded', async function() {
    const loginBtn = document.getElementById('login-btn');
    const usernameDisplay = document.getElementById('username-display');

    // Fetch and display username if logged in
    try {
        const response = await fetch('/get-user');
        if (!response.ok) {
            throw new Error('Failed to fetch user');
        }

        const data = await response.json();
        console.log('User data:', data);

        if (data.username) {
            sessionStorage.setItem('username', data.username); // Ensure sessionStorage is used
            usernameDisplay.innerHTML = `${data.username} <i class="ri-arrow-down-s-line" id="dropdown-arrow"></i>`;
            document.getElementById('user-info').style.display = 'block';

            loginBtn.style.display = 'none'; // Hide login button when user is logged in
            

            createDropdown();
        } else {
            sessionStorage.removeItem('username'); // Clear session if no user data
            usernameDisplay.textContent = '';
            loginBtn.style.display = 'block'; // Show login button when user is not logged in
        }
    } catch (error) {
        console.error('Error fetching user:', error);
        sessionStorage.removeItem('username'); // Clear session on error too
        usernameDisplay.textContent = '';
        loginBtn.style.display = 'block'; // Ensure login button shows on error
    }

    function createDropdown() {
        const dropdown = document.createElement('div');
        dropdown.classList.add('dropdown');
        dropdown.innerHTML = `
            <ul>
                <li><a href="profile.html">Profile</a></li>
                <li><a href="notifications.html">Notifications</a></li>
                <li><a href="favourites.html">Favourites</a></li>
                <li id="logout-btn">Logout</li>
            </ul>
        `;
        usernameDisplay.appendChild(dropdown);

        const dropdownArrow = document.getElementById('dropdown-arrow');
        dropdownArrow.addEventListener('click', function(event) {
            event.stopPropagation(); // Prevent window click event from immediately closing the dropdown
            dropdown.classList.toggle('show');
        });

        document.getElementById('logout-btn').addEventListener('click', async function() {
            try {
                const response = await fetch('/logout', { method: 'POST' });
                const data = await response.json();
                if (data.message === 'Logout successful') {
                    sessionStorage.removeItem('username'); // Clear session on logout
                    window.location.href = 'home.html'; // Redirect to home after logout
                }
            } catch (error) {
                console.error('Error logging out:', error);
            }
        });

        window.addEventListener('click', function(e) {
            if (!usernameDisplay.contains(e.target)) {
                dropdown.classList.remove('show');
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
                <div class="pet pet-card" data-id="${pet._id}" data-name="${pet.name}" data-image="${pet.imageUrl}" data-breed="${pet.breed}" data-age="${pet.age}" data-type="${pet.type}" data-description="${pet.description}">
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
        document.getElementById('search-heading').innerHTML = `<h4>Search results for "${query}":</h4>`;
        const searchResults = document.getElementById('search-results');
        searchResults.innerHTML = '';
        searchResults.style.display = 'grid'; // Ensure search results section is visible
        searchResults.style.gridTemplateColumns = 'repeat(auto-fill, minmax(200px, 1fr))'; // Grid view styling
        searchResults.style.gap = '20px';
        searchResults.style.marginTop = '0'; // Adjusted margin to bring the row a little up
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
                            <div class="pet pet-card" data-id="${pet._id}" data-name="${pet.name}" data-image="${pet.imageUrl}" data-breed="${pet.breed}" data-age="${pet.age}" data-description="${pet.description}">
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
                    showAlert('No pets found matching your search.',"error");
                    searchResults.style.display = 'none'; // Hide search results if no match
                    categorySections.forEach(section => section.style.display = 'block');
                }
            })
            .catch(error => console.error('Error filtering pets:', error));
    }

    fetchPets();

    document.addEventListener('click', function(e) {
        const card = e.target.closest('.pet-card');
        if (card) {
            const petId = encodeURIComponent(card.getAttribute('data-id'));
            const petName = encodeURIComponent(card.getAttribute('data-name'));
            const petImage = encodeURIComponent(card.getAttribute('data-image'));
            const petBreed = encodeURIComponent(card.getAttribute('data-breed'));
            const petAge = encodeURIComponent(card.getAttribute('data-age'));
            const petType = encodeURIComponent(card.getAttribute('data-type')); 
            const petDescription = encodeURIComponent(card.getAttribute('data-description'));
    
            window.location.href = `pet_details.html?id=${petId}&name=${petName}&image=${petImage}&breed=${petBreed}&age=${petAge}&type=${petType}&description=${petDescription}`;
        }
    });
});
