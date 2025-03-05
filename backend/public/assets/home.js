document.addEventListener('DOMContentLoaded', function() {
    document.getElementById('login-btn').addEventListener('click', function() {
        // Redirect to register page for authentication
        window.location.href = 'register.html';
    });

    // Functionality for the search input
    const searchBtn = document.getElementById('search-btn');
    const searchInput = document.querySelector('.search__input');
    const searchDiv = document.getElementById('search');
    const closeBtn = document.getElementById('search-close'); // Updated ID to 'search-close'

    console.log("Search button:", searchBtn); // Log the search button element
    console.log("Search input:", searchInput); // Log the search input element
    console.log("Search div:", searchDiv); // Log the search div element

    if (searchBtn && searchInput && searchDiv) {
        searchBtn.addEventListener('click', function() {
            console.log("Search button clicked"); // Log when the search button is clicked
            searchInput.placeholder = "search"; // Set placeholder text
            searchDiv.classList.toggle('active'); // Toggle the visibility of the search input
            searchDiv.classList.add('show-search'); // Add class to show the search modal
            searchInput.focus(); // Focus on the search input
            console.log("Search input focused"); // Log when the search input is focused
        });
    } else {
        console.error("Search elements not found");
    }

    // Close button functionality
    if (closeBtn) {
        closeBtn.addEventListener('click', function() {
            searchDiv.classList.remove('show-search'); // Remove class to hide the search modal
            searchDiv.classList.toggle('active'); // Toggle the visibility of the search input
            searchInput.value = ''; // Clear the search input
            console.log("Search modal closed"); // Log when the search modal is closed
        });
    } else {
        console.error("Close button not found");
    }

    // Allow pressing Enter to trigger search
    searchInput.addEventListener('keypress', function(event) {
        if (event.key === 'Enter') {
            console.log("Enter key pressed in search input");
            const query = searchInput.value;
            if (query) {
                window.location.href = `search_results.html?query=${encodeURIComponent(query)}`;
            }
        }
    });
});
