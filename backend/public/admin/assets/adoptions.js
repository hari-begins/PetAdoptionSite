document.addEventListener('DOMContentLoaded', function() {
    const adoptionsTableBody = document.getElementById('adoptionsTableBody');
    const statusFilter = document.getElementById('statusFilter');
    const searchInput = document.getElementById('searchInput');
    
    let allAdoptions = [];

    // Load all adoptions when page loads
    loadAdoptions();

    // Add event listeners for filtering
    statusFilter.addEventListener('change', filterAdoptions);
    searchInput.addEventListener('input', filterAdoptions);

    // Function to load all adoptions
    function loadAdoptions() {
        fetch('/admin/adoptions')
            .then(response => response.json())
            .then(adoptions => {
                allAdoptions = adoptions;
                renderAdoptions(adoptions);
            })
            .catch(error => {
                console.error('Error loading adoptions:', error);
                showAlert('Failed to load adoptions', 'error');
            });
    }

    // Function to render adoptions to the table
    function renderAdoptions(adoptions) {
        adoptionsTableBody.innerHTML = adoptions.map(adoption => `
            <tr>
                <td>
                    <div class="d-flex align-items-center">
                        <img src="${adoption.petId.image || '../images/paws.png'}" alt="${adoption.petId.name}" class="pet-image me-2">
                        <div>
                            <h6 class="mb-0">${adoption.petId.name}</h6>
                            <small class="text-muted">${adoption.petId.breed}, ${adoption.petId.age} years</small>
                        </div>
                    </div>
                </td>
                <td>
                    <div>
                        <h6 class="mb-0">${adoption.applicantInfo.firstName} ${adoption.applicantInfo.lastName}</h6>
                        <small class="text-muted">${adoption.applicantInfo.email}</small>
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
                adoption.petId.name.toLowerCase().includes(searchTerm) ||
                adoption.applicantInfo.firstName.toLowerCase().includes(searchTerm) ||
                adoption.applicantInfo.lastName.toLowerCase().includes(searchTerm) ||
                adoption.applicantInfo.email.toLowerCase().includes(searchTerm);
            
            return matchesStatus && matchesSearch;
        });

        renderAdoptions(filtered);
    }
});

// Function to get appropriate badge color for status
function getStatusColor(status) {
    switch (status) {
        case 'pending': return 'warning';
        case 'approved': return 'success';
        case 'rejected': return 'danger';
        case 'completed': return 'info';
        default: return 'secondary';
    }
}

// Function to view adoption details
function viewAdoptionDetails(adoptionId) {
    fetch(`/admin/adoptions/${adoptionId}`)
        .then(response => response.json())
        .then(adoption => {
            const detailsHtml = `
                <div class="row">
                    <div class="col-md-6">
                        <h6 class="mb-3">Pet Information</h6>
                        <p><strong>Name:</strong> ${adoption.petId.name}</p>
                        <p><strong>Breed:</strong> ${adoption.petId.breed}</p>
                        <p><strong>Age:</strong> ${adoption.petId.age} years</p>
                    </div>
                    <div class="col-md-6">
                        <h6 class="mb-3">Applicant Information</h6>
                        <p><strong>Name:</strong> ${adoption.applicantInfo.firstName} ${adoption.applicantInfo.lastName}</p>
                        <p><strong>Email:</strong> ${adoption.applicantInfo.email}</p>
                        <p><strong>Phone:</strong> ${adoption.applicantInfo.phone}</p>
                        <p><strong>Address:</strong> ${adoption.applicantInfo.address}, ${adoption.applicantInfo.city}, ${adoption.applicantInfo.state} ${adoption.applicantInfo.zip}</p>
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

            document.getElementById('adoptionDetails').innerHTML = detailsHtml;
            document.getElementById('approveBtn').dataset.adoptionId = adoptionId;
            document.getElementById('rejectBtn').dataset.adoptionId = adoptionId;

            const modal = new bootstrap.Modal(document.getElementById('adoptionDetailsModal'));
            modal.show();
        })
        .catch(error => {
            console.error('Error fetching adoption details:', error);
            showAlert('Failed to load adoption details', 'error');
        });
}

// Function to update adoption status
function updateAdoptionStatus(adoptionId, status) {
    fetch(`/admin/adoptions/${adoptionId}/status`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ status })
    })
    .then(response => response.json())
    .then(updatedAdoption => {
        // Reload adoptions to reflect changes
        location.reload();
        showAlert(`Adoption ${status} successfully`, 'success');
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