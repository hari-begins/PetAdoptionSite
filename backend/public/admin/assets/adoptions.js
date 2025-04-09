// Initialize allAdoptions as a global variable
let allAdoptions = [];

document.addEventListener('DOMContentLoaded', function() {
    // Check if admin is authenticated immediately
    const isAdmin = sessionStorage.getItem('isAdmin');
    if (isAdmin !== 'true') {
        window.location.href = 'index.html';
        return;
    }

    const adoptionsTableBody = document.getElementById('adoptionsTableBody');
    const statusFilter = document.getElementById('statusFilter');
    const searchInput = document.getElementById('searchInput');

    // Load adoptions immediately
    loadAdoptions();

    // Add event listeners for filtering
    if (statusFilter) {
        statusFilter.addEventListener('change', filterAdoptions);
    }
    if (searchInput) {
        searchInput.addEventListener('input', filterAdoptions);
    }
});

// Function to update stats cards
function updateStats(adoptions) {
    document.getElementById('totalAdoptions').textContent = adoptions.length;
    document.getElementById('pendingAdoptions').textContent = 
        adoptions.filter(a => a.status === 'pending').length;
    document.getElementById('approvedAdoptions').textContent = 
        adoptions.filter(a => a.status === 'approved').length;
    document.getElementById('rejectedAdoptions').textContent = 
        adoptions.filter(a => a.status === 'rejected').length;
}

// Function to load all adoptions
async function loadAdoptions() {
    const adoptionsTableBody = document.getElementById('adoptionsTableBody');
    if (adoptionsTableBody) {
        adoptionsTableBody.innerHTML = '<tr><td colspan="5" class="text-center">Loading adoptions...</td></tr>';
        
        try {
            const response = await fetch('/admin/adoptions', {
                credentials: 'include'
            });

            if (!response.ok) {
                throw new Error('Failed to fetch adoptions');
            }

            const adoptions = await response.json();
            console.log('Adoptions loaded:', adoptions);
            allAdoptions = adoptions; // Update global allAdoptions
            updateStats(adoptions); // Update stats cards
            renderAdoptions(adoptions);
        } catch (error) {
            console.error('Error loading adoptions:', error);
            adoptionsTableBody.innerHTML = '<tr><td colspan="5" class="text-center text-danger">Failed to load adoptions. Please try again.</td></tr>';
            showAlert('Failed to load adoptions', 'error');
        }
    }
}

// Function to render adoptions
function renderAdoptions(adoptions) {
    const adoptionsTableBody = document.getElementById('adoptionsTableBody');
    if (!adoptions.length) {
        adoptionsTableBody.innerHTML = '<tr><td colspan="5" class="text-center">No adoption requests found</td></tr>';
        return;
    }

    adoptionsTableBody.innerHTML = adoptions.map(adoption => {
        // Handle image path
        let imagePath = 'assets/paws.png';
        if (adoption.petId?.imageUrl) {
            if (adoption.petId.imageUrl.startsWith('/')) {
                imagePath = '..' + adoption.petId.imageUrl;
            } else if (adoption.petId.imageUrl.startsWith('images/')) {
                imagePath = '../' + adoption.petId.imageUrl;
            } else {
                imagePath = '../images/' + adoption.petId.imageUrl;
            }
        }

        return `
        <tr>
            <td>
                <div class="d-flex align-items-center">
                    <img src="${imagePath}" alt="${adoption.petId?.name || 'Pet'}" class="pet-image me-2">
                    <div>
                        <h6 class="mb-0">${adoption.petId?.name || 'Unknown Pet'}</h6>
                        <small class="text-muted">${adoption.petId?.breed || 'Unknown'}, ${adoption.petId?.age || '?'} years</small>
                    </div>
                </div>
            </td>
            <td>
                <div>
                    <h6 class="mb-0">${adoption.applicantInfo?.firstName} ${adoption.applicantInfo?.lastName}</h6>
                    <small class="text-muted">${adoption.applicantInfo?.email}</small>
                </div>
            </td>
            <td>${new Date(adoption.applicationDate).toLocaleDateString()}</td>
            <td><span class="badge bg-${getStatusColor(adoption.status)}">${adoption.status}</span></td>
            <td>
                <div class="btn-group btn-group-sm">
                    <button class="btn btn-outline-primary" onclick="viewAdoptionDetails('${adoption._id}')">
                        <i class="fas fa-eye"></i>
                    </button>
                    ${adoption.status === 'pending' ? `
                        <button class="btn btn-outline-success" onclick="updateAdoptionStatus('${adoption._id}', 'approved')">
                            <i class="fas fa-check"></i>
                        </button>
                        <button class="btn btn-outline-danger" onclick="updateAdoptionStatus('${adoption._id}', 'rejected')">
                            <i class="fas fa-times"></i>
                        </button>
                    ` : ''}
                    <button class="btn btn-outline-danger" onclick="deleteAdoption('${adoption._id}')">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </td>
        </tr>
        `;
    }).join('');
}

// Function to filter adoptions
function filterAdoptions() {
    const status = document.getElementById('statusFilter').value;
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();

    const filtered = allAdoptions.filter(adoption => {
        const matchesStatus = status === 'all' || adoption.status === status;
        const matchesSearch = 
            (adoption.petId?.name || '').toLowerCase().includes(searchTerm) ||
            (adoption.applicantInfo?.firstName || '').toLowerCase().includes(searchTerm) ||
            (adoption.applicantInfo?.lastName || '').toLowerCase().includes(searchTerm) ||
            (adoption.applicantInfo?.email || '').toLowerCase().includes(searchTerm);
        
        return matchesStatus && matchesSearch;
    });

    // Update both the table and stats with filtered data
    renderAdoptions(filtered);
    updateStats(filtered); // Update stats based on filtered data
}

// Helper functions
function getStatusColor(status) {
    switch (status) {
        case 'pending': return 'warning';
        case 'approved': return 'success';
        case 'rejected': return 'danger';
        default: return 'secondary';
    }
}

// Function to view adoption details
function viewAdoptionDetails(adoptionId) {
    fetch(`/admin/adoptions/${adoptionId}`, {
        credentials: 'include'
    })
    .then(response => {
        if (!response.ok) throw new Error('Failed to fetch adoption details');
        return response.json();
    })
    .then(adoption => {
        // Handle image path
        let imagePath = 'assets/paws.png';
        if (adoption.petId?.imageUrl) {
            if (adoption.petId.imageUrl.startsWith('/')) {
                imagePath = '..' + adoption.petId.imageUrl;
            } else if (adoption.petId.imageUrl.startsWith('images/')) {
                imagePath = '../' + adoption.petId.imageUrl;
            } else {
                imagePath = '../images/' + adoption.petId.imageUrl;
            }
        }

        const detailsHtml = `
            <div class="row">
                <div class="col-md-6">
                    <h6 class="mb-3">Pet Information</h6>
                    <img src="${imagePath}" alt="${adoption.petId?.name || 'Pet'}" class="img-fluid rounded mb-3" style="max-height: 200px; object-fit: cover;">
                    <p><strong>Name:</strong> ${adoption.petId?.name || 'Unknown'}</p>
                    <p><strong>Breed:</strong> ${adoption.petId?.breed || 'Unknown'}</p>
                    <p><strong>Age:</strong> ${adoption.petId?.age || '?'} years</p>
                </div>
                <div class="col-md-6">
                    <h6 class="mb-3">Applicant Information</h6>
                    <p><strong>Name:</strong> ${adoption.applicantInfo.firstName} ${adoption.applicantInfo.lastName}</p>
                    <p><strong>Email:</strong> ${adoption.applicantInfo.email}</p>
                    <p><strong>Phone:</strong> ${adoption.applicantInfo.phone}</p>
                    <p><strong>Address:</strong> ${adoption.applicantInfo.address}</p>
                </div>
            </div>
            <div class="row mt-3">
                <div class="col-12">
                    <h6 class="mb-3">Application Details</h6>
                    <p><strong>Status:</strong> <span class="badge bg-${getStatusColor(adoption.status)}">${adoption.status}</span></p>
                    <p><strong>Application Date:</strong> ${new Date(adoption.applicationDate).toLocaleString()}</p>
                </div>
            </div>
        `;

        // Show modal with details
        showDetailsModal(detailsHtml, adoption);
    })
    .catch(error => {
        console.error('Error fetching adoption details:', error);
        showAlert('Failed to load adoption details', 'error');
    });
}

// Function to show details modal
function showDetailsModal(detailsHtml, adoption) {
    // Remove existing modal if any
    const existingModal = document.getElementById('adoptionDetailsModal');
    if (existingModal) {
        existingModal.remove();
    }

    // Create new modal
    const modalHtml = `
        <div class="modal fade" id="adoptionDetailsModal" tabindex="-1">
            <div class="modal-dialog modal-lg">
                <div class="modal-content">
                    <div class="modal-header">
                        <h5 class="modal-title">Adoption Details</h5>
                        <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                    </div>
                    <div class="modal-body">
                        ${detailsHtml}
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Close</button>
                        ${adoption.status === 'pending' ? `
                            <button type="button" class="btn btn-success" onclick="updateAdoptionStatus('${adoption._id}', 'approved')">
                                Approve
                            </button>
                            <button type="button" class="btn btn-danger" onclick="updateAdoptionStatus('${adoption._id}', 'rejected')">
                                Reject
                            </button>
                        ` : ''}
                    </div>
                </div>
            </div>
        </div>
    `;

    // Add modal to body
    document.body.insertAdjacentHTML('beforeend', modalHtml);

    // Show modal
    const modal = new bootstrap.Modal(document.getElementById('adoptionDetailsModal'));
    modal.show();
}

// Function to update adoption status
async function updateAdoptionStatus(adoptionId, status) {
    try {
        const response = await fetch(`/admin/adoptions/${adoptionId}/status`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ status })
        });

        if (!response.ok) {
            throw new Error('Failed to update status');
        }

        const adoption = await response.json();
        
        // If approved, update the pet status to adopted
        if (status === 'approved' && adoption.petId) {
            await fetch(`/admin/pets/${adoption.petId}/status`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ status: 'adopted' })
            });
        }
        
        // If rejected or deleted, make sure the pet is available
        if ((status === 'rejected' || status === 'deleted') && adoption.petId) {
            await fetch(`/admin/pets/${adoption.petId}/status`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ status: 'available' })
            });
        }

        // Update the adoption in allAdoptions array
        const index = allAdoptions.findIndex(a => a._id === adoptionId);
        if (index !== -1) {
            allAdoptions[index] = { ...allAdoptions[index], status };
        }

        // Get current filtered data and update UI
        const currentFiltered = getCurrentFilteredData();
        renderAdoptions(currentFiltered);
        updateStats(currentFiltered);

        // Close modal if open
        const modal = document.getElementById('adoptionDetailsModal');
        if (modal) {
            const bootstrapModal = bootstrap.Modal.getInstance(modal);
            if (bootstrapModal) {
                bootstrapModal.hide();
            }
        }

        showAlert(`Adoption ${status} successfully`, 'success');
    } catch (error) {
        console.error('Error updating adoption status:', error);
        showAlert('Failed to update adoption status', 'error');
    }
}

// Add delete adoption function
async function deleteAdoption(adoptionId) {
    if (!adoptionId || typeof adoptionId !== 'string') {
        showAlert('Invalid adoption ID', 'error');
        return;
    }

    if (!confirm('Are you sure you want to delete this adoption? This will also reset the pet\'s status to available.')) {
        return;
    }

    try {
        const response = await fetch(`/admin/adoptions/${adoptionId.trim()}`, {
            method: 'DELETE',
            credentials: 'include',
            headers: {
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({ error: 'Unknown error occurred' }));
            throw new Error(errorData.error || 'Failed to delete adoption');
        }

        const result = await response.json();

        // Close any open modals
        const modal = document.getElementById('adoptionDetailsModal');
        if (modal) {
            const bootstrapModal = bootstrap.Modal.getInstance(modal);
            if (bootstrapModal) {
                bootstrapModal.hide();
            }
        }

        // Remove the deleted adoption from allAdoptions
        allAdoptions = allAdoptions.filter(adoption => adoption._id !== adoptionId);
        
        // Re-render the table and update stats
        const currentFiltered = getCurrentFilteredData();
        renderAdoptions(currentFiltered);
        updateStats(currentFiltered);
        
        // Show success message
        showAlert(result.message || 'Adoption deleted successfully', 'success');
    } catch (error) {
        console.error('Error deleting adoption:', error);
        showAlert(error.message || 'Failed to delete adoption', 'error');
    }
}

// Helper function to get current filtered data based on filters
function getCurrentFilteredData() {
    const status = document.getElementById('statusFilter').value;
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();

    return allAdoptions.filter(adoption => {
        const matchesStatus = status === 'all' || adoption.status === status;
        const matchesSearch = 
            (adoption.petId?.name || '').toLowerCase().includes(searchTerm) ||
            (adoption.applicantInfo?.firstName || '').toLowerCase().includes(searchTerm) ||
            (adoption.applicantInfo?.lastName || '').toLowerCase().includes(searchTerm) ||
            (adoption.applicantInfo?.email || '').toLowerCase().includes(searchTerm);
        
        return matchesStatus && matchesSearch;
    });
}

// Function to show alerts (requires alert.js)
function showAlert(message, type) {
    if (window.showAlert) {
        window.showAlert(message, type);
    } else {
        alert(message);
    }
}