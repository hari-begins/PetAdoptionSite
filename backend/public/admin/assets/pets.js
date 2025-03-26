let currentPage = 1;
let petIdToDelete = null;
let debugMode = true;

let allPets = []; // Added to store all pets for filtering/searching

// Load pets when page loads
$(document).ready(function() {
    // Setup debug toggle
    $('#toggleDebug').click(function() {
        debugMode = !debugMode;
        $('#debug-output').toggle(debugMode);
        $(this).text(debugMode ? 'Hide Debug Panel' : 'Show Debug Panel');
    });

    // Global error handler for AJAX requests
    $(document).ajaxError(function(event, jqxhr, settings, thrownError) {
        console.error('AJAX Error:', thrownError);
        console.error('Response Text:', jqxhr.responseText);
        
        // Log to debug panel
        $('#error-log').append(`Error on ${settings.url}: ${thrownError}\n${jqxhr.responseText}\n\n`);
        
        // Show debug panel if there's an error
        if (!debugMode) {
            $('#toggleDebug').click();
        }
    });
    
    // Check if admin is logged in
    checkAdminAuth();
    
    // Load pets for the first page
    loadPets(currentPage);
    
    // Add event listener for form submission
    $('#submitPet').click(function() {
        addPet();
    });
    
    // Set up delete confirmation
    $('#confirmDelete').click(function() {
        if (petIdToDelete) {
            deletePet(petIdToDelete);
        }
    });

    // Add click event for "Total Pets" card on dashboard
    $('.total-pets-card, #viewAllPets').click(function() {
        fetchAllPets();
    });

    // Add search functionality
    setupSearch();
});

// Function to check if admin is logged in
function checkAdminAuth() {
    $.ajax({
        url: '/admin/dashboard',
        type: 'GET',
        success: function() {
            // User is authenticated, do nothing
            logDebug('Authentication successful');
        },
        error: function(xhr) {
            logDebug('Authentication error: ' + xhr.status);
            if (xhr.status === 401) {
                // Redirect to login page if not authenticated
                window.location.href = '/admin/index.html';
            }
        }
    });
}

// Function to load pets from API
function loadPets(page) {
    // Show loading indicator
    $('#petsContainer').html(`
        <div class="col-12 text-center">
            <div class="spinner-border text-primary" role="status">
                <span class="visually-hidden">Loading...</span>
            </div>
            <p>Loading pets...</p>
        </div>
    `);
    
    logDebug('Requesting pets for page ' + page);
    
    $.ajax({
        url: '/admin/pets?page=' + page + '&limit=8',
        type: 'GET',
        dataType: 'json',
        success: function(response) {
            logDebug('API Response received:', response);
            
            // Update the debug panel with the API response
            $('#api-response').text(JSON.stringify(response, null, 2));
            
            if (!response || !response.pets) {
                console.error('Invalid API response structure:', response);
                $('#petsContainer').html(`
                    <div class="col-12 text-center">
                        <div class="alert alert-danger">
                            <p>Error: Invalid data received from server</p>
                            <pre>${JSON.stringify(response, null, 2)}</pre>
                        </div>
                    </div>
                `);
                return;
            }
            
            renderPets(response.pets);
            renderPagination(response.pagination);
            currentPage = page;
        },
        error: function(xhr, status, error) {
            console.error('Error loading pets:', status, error);
            logDebug('Error loading pets: ' + status + ' - ' + error);
            logDebug('Response text: ' + xhr.responseText);
            
            try {
                // Try to parse the response to see what's happening
                const errorResponse = JSON.parse(xhr.responseText);
                $('#petsContainer').html(`
                    <div class="col-12 text-center">
                        <div class="alert alert-danger">
                            <p>Error: ${errorResponse.error || 'Failed to load pets'}</p>
                        </div>
                    </div>
                `);
            } catch (e) {
                // If we can't parse JSON, display the raw response for debugging
                $('#petsContainer').html(`
                    <div class="col-12 text-center">
                        <div class="alert alert-danger">
                            <p>Error loading pets. Raw response:</p>
                            <pre class="text-start">${xhr.responseText || 'No response received'}</pre>
                        </div>
                        <button class="btn btn-primary mt-3" onclick="loadPets(${page})">Try Again</button>
                    </div>
                `);
            }
        }
    });
}

// Function to fetch all pets (for view all functionality)
function fetchAllPets() {
    // Show loading indicator
    $('#petsContainer').html(`
        <div class="col-12 text-center">
            <div class="spinner-border text-primary" role="status">
                <span class="visually-hidden">Loading...</span>
            </div>
            <p>Loading all pets...</p>
        </div>
    `);
    
    logDebug('Requesting all pets');
    
    $.ajax({
        url: '/admin/pets?limit=1000', // Using a high limit to get all pets
        type: 'GET',
        dataType: 'json',
        success: function(response) {
            logDebug('All Pets API Response received:', response);
            
            if (!response || !response.pets) {
                console.error('Invalid API response structure:', response);
                $('#petsContainer').html(`
                    <div class="col-12 text-center">
                        <div class="alert alert-danger">
                            <p>Error: Invalid data received from server</p>
                        </div>
                    </div>
                `);
                return;
            }
            
            // Store all pets for filtering
            allPets = response.pets;
            
            // Update UI
            $('#viewModeTitle').html('All Pets <span class="badge bg-primary">' + allPets.length + '</span>');
            
            // Show the search bar when viewing all pets
            $('#searchContainer').show();
            
            // Render all pets
            renderPets(allPets);
            
            // Hide pagination when showing all pets
            $('#paginationContainer').hide();
        },
        error: function(xhr, status, error) {
            console.error('Error loading all pets:', status, error);
            showAlert('Failed to load all pets. Please try again.', 'danger');
            
            // Go back to paginated view
            loadPets(currentPage);
        }
    });
}

// Function to set up search functionality
function setupSearch() {
    // Add search input to the page (if not already present)
    if ($('#searchContainer').length === 0) {
        $('#topControls').append(`
            <div id="searchContainer" class="col-md-6 mb-3" style="display: none;">
                <div class="input-group">
                    <input type="text" id="searchInput" class="form-control" placeholder="Search pets...">
                    <button class="btn btn-primary" id="searchButton" type="button">
                        <i class="fas fa-search"></i>
                    </button>
                    
                </div>
            </div>
        `);
    }
    
    // Add event listeners for search
    $('#searchButton').click(function() {
        const query = $('#searchInput').val().toLowerCase().trim();
        if (query) {
            filterPets(query);
        }
    });
    
    $('#searchInput').on('keypress', function(e) {
        if (e.which === 13) { // Enter key
            const query = $(this).val().toLowerCase().trim();
            if (query) {
                filterPets(query);
            }
        }
    });
    
    $('#clearSearch').click(function() {
        $('#searchInput').val('');
        if (allPets.length > 0) {
            renderPets(allPets);
            $('#viewModeTitle').html('All Pets <span class="badge bg-primary">' + allPets.length + '</span>');
        } else {
            loadPets(currentPage);
        }
    });
}

// Function to filter pets
function filterPets(query) {
    if (!allPets.length) {
        showAlert('Please view all pets first before searching.', 'warning');
        return;
    }
    
    const filteredPets = allPets.filter(pet => 
        (pet.name && pet.name.toLowerCase().includes(query)) ||
        (pet.breed && pet.breed.toLowerCase().includes(query)) ||
        (pet.type && pet.type.toLowerCase().includes(query)) ||
        (pet.description && pet.description.toLowerCase().includes(query))
    );
    
    if (filteredPets.length === 0) {
        $('#petsContainer').html(`
            <div class="col-12 text-center">
                <div class="alert alert-info">
                    <p>No pets found matching "${query}"</p>
                </div>
                <button class="btn btn-primary mt-3" id="clearSearchBtn">Show All Pets</button>
            </div>
        `);
        
        $('#clearSearchBtn').click(function() {
            $('#searchInput').val('');
            renderPets(allPets);
            $('#viewModeTitle').html('All Pets <span class="badge bg-primary">' + allPets.length + '</span>');
        });
    } else {
        $('#viewModeTitle').html(`Search Results: "${query}" <span class="badge bg-primary">${filteredPets.length}</span>`);
        renderPets(filteredPets);
    }
}

// Function to render pets on the page
function renderPets(pets) {
    // Add this at the start of renderPets function
    console.log('Attempting to render pets:', pets);
    const container = $('#petsContainer');
    container.empty();
    
    if (!Array.isArray(pets)) {
        logDebug('Pets data is not an array:', pets);
        container.html(`
            <div class="col-12 text-center">
                <div class="alert alert-warning">
                    <p>Invalid pet data format. Expected an array.</p>
                    <pre>${JSON.stringify(pets, null, 2)}</pre>
                </div>
            </div>
        `);
        return;
    }
    
    if (pets.length === 0) {
        container.html(`
            <div class="col-12 text-center">
                <div class="alert alert-info">
                    <p>No pets found. Add some pets to get started!</p>
                </div>
            </div>
        `);
        return;
    }
    
    pets.forEach(pet => {
        // Check if pet has all required properties
        if (!pet || !pet._id || !pet.name) {
            logDebug('Invalid pet object:', pet);
            return;
        }
        
        // Handle image path correctly based on your folder structure
        let imagePath;
        if (pet.imageUrl) {
            // If imageUrl already starts with 'images/', add just one level up
            if (pet.imageUrl.startsWith('images/')) {
                imagePath = '../' + pet.imageUrl;
            }
            // If it contains the full path like '/images/cat1.jpg'
            else if (pet.imageUrl.startsWith('/images/')) {
                imagePath = '..' + pet.imageUrl;
            }
            // For any other format
            else {
                imagePath = '../images/' + pet.imageUrl.replace(/^images\//, '');
            }
        } else {
            imagePath = 'assets/paws.png';
        }
        
        container.append(`
            <div class="col-lg-3 col-md-4 col-sm-6 mb-4">
                <div class="card pet-card h-100" data-id="${pet._id}" data-name="${pet.name}" data-type="${pet.type}" data-breed="${pet.breed}">
                    <img src="${imagePath}" class="card-img-top pet-image" alt="${pet.name}" onerror="this.src='assets/paws.png'">
                    <div class="card-body">
                        <h5 class="card-title">${pet.name}</h5>
                        <p class="card-text">
                            <strong>Age:</strong> ${pet.age || 'N/A'}<br>
                            <strong>Breed:</strong> ${pet.breed || 'N/A'}<br>
                            <strong>Type:</strong> ${capitalizeFirstLetter(pet.type || 'unknown')}
                        </p>
                    </div>
                    <div class="card-footer">
                        <div class="d-flex justify-content-between">
                            <button class="btn btn-sm btn-info" onclick="viewPetDetails('${pet._id}')"><i class="fas fa-eye"></i></button>
                            <button class="btn btn-sm btn-primary" onclick="editPet('${pet._id}')"><i class="fas fa-edit"></i></button>
                            <button class="btn btn-sm btn-danger" onclick="confirmDelete('${pet._id}')"><i class="fas fa-trash-alt"></i></button>
                        </div>
                    </div>
                </div>
            </div>
        `);
        
        // Add this for debugging
        console.log(`Rendered pet: ${pet.name}, image path: ${imagePath}`);
    });
}

// New function to view pet details
function viewPetDetails(id) {
    
    const pet = allPets.find(p => p._id === id);
    console.log(pet);
    if (!pet) {
        showAlert('Pet not found.', 'error');
        return;
    }

    // Create and show a modal with pet details
    const modal = $(`
        <div class="modal fade" id="petDetailsModal" tabindex="-1" aria-hidden="true">
            <div class="modal-dialog modal-lg">
                <div class="modal-content">
                    <div class="modal-header">
                        <h5 class="modal-title">${pet.name} Details</h5>
                        <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
                    </div>
                    <div class="modal-body">
                        <div class="row">
                            <div class="col-md-6">
                                <img src="${pet.imageUrl ? '../' + pet.imageUrl : 'assets/paws.png'}" class="img-fluid rounded" alt="${pet.name}">
                            </div>
                            <div class="col-md-6">
                                <h4>${pet.name}</h4>
                                <p><strong>Type:</strong> ${capitalizeFirstLetter(pet.type || 'unknown')}</p>
                                <p><strong>Breed:</strong> ${pet.breed || 'N/A'}</p>
                                <p><strong>Age:</strong> ${pet.age || 'N/A'}</p>
                                <p><strong>Description:</strong> ${pet.description || 'No description available.'}</p>
                            </div>
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Close</button>
                        <button type="button" class="btn btn-primary" onclick="editPet('${pet._id}')">Edit</button>
                    </div>
                </div>
            </div>
        </div>
    `);
    
    $('body').append(modal);
    const bsModal = new bootstrap.Modal(document.getElementById('petDetailsModal'));
    bsModal.show();
    
    // Clean up when modal is hidden
    $('#petDetailsModal').on('hidden.bs.modal', function () {
        $(this).remove();
    });
}

// Function to capitalize first letter
function capitalizeFirstLetter(string) {
    if (!string) return '';
    return string.charAt(0).toUpperCase() + string.slice(1);
}

// Function to render pagination
function renderPagination(pagination) {
    const container = $('#pagination');
    container.empty();
    
    if (!pagination || !pagination.pages) {
        logDebug('Invalid pagination data:', pagination);
        return;
    }
    
    if (pagination.pages <= 1) {
        return; // Don't show pagination if only one page
    }
    
    // Previous button
    if (pagination.page > 1) {
        container.append(`
            <li class="page-item">
                <a class="page-link" href="#" onclick="loadPets(${pagination.page - 1}); return false;">Previous</a>
            </li>
        `);
    } else {
        container.append(`
            <li class="page-item disabled">
                <a class="page-link" href="#" tabindex="-1">Previous</a>
            </li>
        `);
    }
    
    // Page numbers
    for (let i = 1; i <= pagination.pages; i++) {
        container.append(`
            <li class="page-item ${pagination.page === i ? 'active' : ''}">
                <a class="page-link" href="#" onclick="loadPets(${i}); return false;">${i}</a>
            </li>
        `);
    }
    
    // Next button
    if (pagination.page < pagination.pages) {
        container.append(`
            <li class="page-item">
                <a class="page-link" href="#" onclick="loadPets(${pagination.page + 1}); return false;">Next</a>
            </li>
        `);
    } else {
        container.append(`
            <li class="page-item disabled">
                <a class="page-link" href="#" tabindex="-1">Next</a>
            </li>
        `);
    }
}

// Function to add a new pet
function addPet() {
    // Form validation
    if (!validatePetForm()) {
        return;
    }
    
    const petData = {
        name: $('#name').val(),
        age: parseInt($('#age').val()),
        breed: $('#breed').val(),
        type: $('#type').val(),
        imageUrl: $('#imageUrl').val(),
        description: $('#description').val() // Added description field
    };
    
    logDebug('Adding new pet:', petData);
    
    $.ajax({
        url: '/admin/pets',
        type: 'POST',
        contentType: 'application/json',
        data: JSON.stringify(petData),
        success: function(response) {
            logDebug('Add pet response:', response);
            
            if (response.success) {
                // Close modal and reset form
                $('#addPetModal').modal('hide');
                $('#addPetForm')[0].reset();
                
                // Show success message
                showAlert('Pet added successfully!', 'success');
                
                // Reload pets
                if (allPets.length > 0) {
                    fetchAllPets(); // Refresh all pets view if we're in that mode
                } else {
                    loadPets(currentPage);
                }
            } else {
                showAlert('Failed to add pet: ' + (response.error || 'Unknown error'), 'danger');
            }
        },
        error: function(xhr, status, error) {
            console.error('Error adding pet:', status, error);
            logDebug('Error adding pet: ' + status + ' - ' + error);
            logDebug('Response: ' + xhr.responseText);
            
            showAlert('Failed to add pet. Please try again.', 'danger');
        }
    });
}

// Function to validate the pet form
function validatePetForm() {
    let isValid = true;
    
    // Check each required field
    $('#addPetForm input[required], #addPetForm select[required]').each(function() {
        if (!$(this).val()) {
            $(this).addClass('is-invalid');
            isValid = false;
        } else {
            $(this).removeClass('is-invalid');
        }
    });
    
    return isValid;
}

// Function to confirm delete
function confirmDelete(id) {
    petIdToDelete = id;
    $('#deleteConfirmModal').modal('show');
}

// Function to delete a pet
function deletePet(id) {
    logDebug('Deleting pet with ID: ' + id);
    
    $.ajax({
        url: '/admin/pets/' + id,
        type: 'DELETE',
        success: function(response) {
            logDebug('Delete pet response:', response);
            
            if (response.success) {
                // Close modal
                $('#deleteConfirmModal').modal('hide');
                
                // Show success message
                showAlert('Pet deleted successfully!', 'success');
                
                // Reload pets based on current view mode
                if (allPets.length > 0) {
                    fetchAllPets(); // Refresh all pets view if we're in that mode
                } else {
                    // Check if current page becomes empty
                    if (currentPage > 1) {
                        $.ajax({
                            url: '/admin/pets?page=' + currentPage + '&limit=8',
                            type: 'GET',
                            success: function(data) {
                                if (data.pets.length === 0) {
                                    loadPets(currentPage - 1);
                                } else {
                                    loadPets(currentPage);
                                }
                            },
                            error: function() {
                                loadPets(currentPage);
                            }
                        });
                    } else {
                        loadPets(1);
                    }
                }
            } else {
                showAlert('Failed to delete pet: ' + (response.error || 'Unknown error'), 'danger');
            }
        },
        error: function(xhr, status, error) {
            console.error('Error deleting pet:', status, error);
            logDebug('Error deleting pet: ' + status + ' - ' + error);
            logDebug('Response: ' + xhr.responseText);
            
            showAlert('Failed to delete pet. Please try again.', 'danger');
        }
    });
}

// Function to edit a pet
function editPet(id) {
    // Get pet details from current view or fetch from server
    const pet = allPets.find(p => p._id === id);
    
    if (pet) {
        // Populate edit form with pet data
        populateEditForm(pet);
    } else {
        // If pet not in current view, fetch it from server
        $.ajax({
            url: '/admin/pets/' + id,
            type: 'GET',
            success: function(response) {
                if (response.pet) {
                    populateEditForm(response.pet);
                } else {
                    showAlert('Failed to load pet details.', 'danger');
                }
            },
            error: function() {
                showAlert('Failed to load pet details.', 'danger');
            }
        });
    }
}

// Function to populate edit form
function populateEditForm(pet) {
    // Create a modal for editing if it doesn't exist
    if ($('#editPetModal').length === 0) {
        $('body').append(`
            <div class="modal fade" id="editPetModal" tabindex="-1" aria-hidden="true">
                <div class="modal-dialog">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title">Edit Pet</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
                        </div>
                        <div class="modal-body">
                            <form id="editPetForm">
                                <input type="hidden" id="edit-id">
                                <div class="mb-3">
                                    <label for="edit-name" class="form-label">Name</label>
                                    <input type="text" class="form-control" id="edit-name" required>
                                </div>
                                <div class="mb-3">
                                    <label for="edit-age" class="form-label">Age</label>
                                    <input type="number" class="form-control" id="edit-age" required>
                                </div>
                                <div class="mb-3">
                                    <label for="edit-breed" class="form-label">Breed</label>
                                    <input type="text" class="form-control" id="edit-breed" required>
                                </div>
                                <div class="mb-3">
                                    <label for="edit-type" class="form-label">Type</label>
                                    <select class="form-select" id="edit-type" required>
                                        <option value="">Select type</option>
                                        <option value="dog">Dog</option>
                                        <option value="cat">Cat</option>
                                        <option value="bird">Bird</option>
                                        <option value="fish">Fish</option>
                                        <option value="other">Other</option>
                                    </select>
                                </div>
                                <div class="mb-3">
                                    <label for="edit-imageUrl" class="form-label">Image URL</label>
                                    <input type="text" class="form-control" id="edit-imageUrl">
                                </div>
                                <div class="mb-3">
                                    <label for="edit-description" class="form-label">Description</label>
                                    <textarea class="form-control" id="edit-description" rows="3"></textarea>
                                </div>
                            </form>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
                            <button type="button" class="btn btn-primary" id="updatePet">Save Changes</button>
                        </div>
                    </div>
                </div>
            </div>
        `);
        
        // Add event listener for update button
        $('#updatePet').click(function() {
            updatePet();
        });
    }
    
    // Fill the form with pet data
    $('#edit-id').val(pet._id);
    $('#edit-name').val(pet.name);
    $('#edit-age').val(pet.age);
    $('#edit-breed').val(pet.breed);
    $('#edit-type').val(pet.type);
    $('#edit-imageUrl').val(pet.imageUrl);
    $('#edit-description').val(pet.description);
    
    // Show the modal
    const editModal = new bootstrap.Modal(document.getElementById('editPetModal'));
    editModal.show();
}

// Function to update a pet
function updatePet() {
    // Validate form
    let isValid = true;
    $('#editPetForm input[required], #editPetForm select[required]').each(function() {
        if (!$(this).val()) {
            $(this).addClass('is-invalid');
            isValid = false;
        } else {
            $(this).removeClass('is-invalid');
        }
    });
    
    if (!isValid) {
        return;
    }
    
    const petId = $('#edit-id').val();
    const petData = {
        name: $('#edit-name').val(),
        age: parseInt($('#edit-age').val()),
        breed: $('#edit-breed').val(),
        type: $('#edit-type').val(),
        imageUrl: $('#edit-imageUrl').val(),
        description: $('#edit-description').val()
    };
    
    logDebug('Updating pet:', petData);
    
    $.ajax({
        url: '/admin/pets/' + petId,
        type: 'PUT',
        contentType: 'application/json',
        data: JSON.stringify(petData),
        success: function(response) {
            if (response.success) {
                // Close modal
                $('#editPetModal').modal('hide');
                
                // Show success message
                showAlert('Pet updated successfully!', 'success');
                
                // Reload pets based on current view mode
                if (allPets.length > 0) {
                    fetchAllPets();
                } else {
                    loadPets(currentPage);
                }
            } else {
                showAlert('Failed to update pet: ' + (response.error || 'Unknown error'), 'danger');
            }
        },
        error: function(xhr, status, error) {
            console.error('Error updating pet:', status, error);
            showAlert('Failed to update pet. Please try again.', 'danger');
        }
    });
}

// Function to log debug messages
function logDebug(message, data) {
    if (debugMode) {
        if (data) {
            console.log(message, data);
            $('#debug-log').append(`${message} ${JSON.stringify(data)}\n`);
        } else {
            console.log(message);
            $('#debug-log').append(`${message}\n`);
        }
    }
}

// Function to show alerts
function showAlert(message, type) {
    // Remove any existing alerts
    $('.alert-container').remove();
    
    // Create alert container and alert
    const alertContainer = $('<div class="alert-container" style="position: fixed; top: 20px; right: 20px; z-index: 9999;"></div>');
    const alert = $(`<div class="alert alert-${type} alert-dismissible fade show" role="alert">
        ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
    </div>`);
    
    // Add to body
    alertContainer.append(alert);
    $('body').append(alertContainer);
    
    // Auto-dismiss after 3 seconds
    setTimeout(function() {
        alert.alert('close');
    }, 3000);
}
