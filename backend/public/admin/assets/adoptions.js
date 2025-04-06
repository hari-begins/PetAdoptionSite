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
    
    let allAdoptions = [];

    // Load adoptions immediately
    loadAdoptions();

    // Add event listeners for filtering
    if (statusFilter) {
        statusFilter.addEventListener('change', filterAdoptions);
    }
    if (searchInput) {
        searchInput.addEventListener('input', filterAdoptions);
    }

    // Function to load all adoptions
    function loadAdoptions() {
        adoptionsTableBody.innerHTML = '<tr><td colspan="5" class="text-center">Loading adoptions...</td></tr>';
        
        fetch('/admin/adoptions', {
            credentials: 'include' // Include cookies for session authentication
        })
        .then(response => {
            if (!response.ok) {
                throw new Error('Failed to fetch adoptions');
            }
            return response.json();
        })
        .then(adoptions => {
            console.log('Adoptions loaded:', adoptions);
            allAdoptions = adoptions;
            renderAdoptions(adoptions);
        })
        .catch(error => {
            console.error('Error loading adoptions:', error);
            adoptionsTableBody.innerHTML = '<tr><td colspan="5" class="text-center text-danger">Failed to load adoptions. Please try again.</td></tr>';
            showAlert('Failed to load adoptions', 'error');
        });
    }

    // Function to render adoptions to the table
    function renderAdoptions(adoptions) {
        if (!adoptions.length) {
            adoptionsTableBody.innerHTML = '<tr><td colspan="5" class="text-center">No adoption requests found</td></tr>';
            return;
        }

        adoptionsTableBody.innerHTML = adoptions.map(adoption => `
            <tr>
                <td>
                    <div class="d-flex align-items-center">
                        <img src="${adoption.petId?.image || '../images/paws.png'}" alt="${adoption.petId?.name}" class="pet-image me-2" style="width: 40px; height: 40px; object-fit: cover; border-radius: 4px;">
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
                    </div>
                </td>
            </tr>
        `).join('');
    }

    // Function to filter adoptions
    function filterAdoptions() {
        const status = statusFilter.value;
        const searchTerm = searchInput.value.toLowerCase();

        const filtered = allAdoptions.filter(adoption => {
            const matchesStatus = status === 'all' || adoption.status === status;
            const matchesSearch = 
                (adoption.petId?.name || '').toLowerCase().includes(searchTerm) ||
                (adoption.applicantInfo?.firstName || '').toLowerCase().includes(searchTerm) ||
                (adoption.applicantInfo?.lastName || '').toLowerCase().includes(searchTerm) ||
                (adoption.applicantInfo?.email || '').toLowerCase().includes(searchTerm);
            
            return matchesStatus && matchesSearch;
        });

        renderAdoptions(filtered);
    }
});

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
        const detailsHtml = `
            <div class="row">
                <div class="col-md-6">
                    <h6 class="mb-3">Pet Information</h6>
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
function updateAdoptionStatus(adoptionId, status) {
    fetch(`/admin/adoptions/${adoptionId}/status`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ status }),
        credentials: 'include'
    })
    .then(response => {
        if (!response.ok) throw new Error('Failed to update status');
        return response.json();
    })
    .then(updatedAdoption => {
        // Close modal if open
        const modal = bootstrap.Modal.getInstance(document.getElementById('adoptionDetailsModal'));
        if (modal) {
            modal.hide();
        }
        
        // Show success message and reload data
        showAlert(`Adoption ${status} successfully`, 'success');
        // Reload adoptions after a short delay
        setTimeout(() => window.location.reload(), 1000);
    })
    .catch(error => {
        console.error('Error updating adoption status:', error);
        showAlert('Failed to update adoption status', 'error');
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