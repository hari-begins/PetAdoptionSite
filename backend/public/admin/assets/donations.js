document.addEventListener('DOMContentLoaded', function() {
    // Check if admin is authenticated
    const isAdmin = sessionStorage.getItem('isAdmin');
    if (isAdmin !== 'true') {
        window.location.href = 'index.html';
        return;
    }

    // Initialize filters
    const statusFilter = document.getElementById('statusFilter');
    const typeFilter = document.getElementById('typeFilter');

    // Add event listeners for filters
    statusFilter?.addEventListener('change', filterDonations);
    typeFilter?.addEventListener('change', filterDonations);

    // Load donations initially
    loadDonations();
});

let allDonations = []; // Store all donations for filtering

async function loadDonations() {
    try {
        const response = await fetch('/admin/pet-donations');
        if (!response.ok) {
            throw new Error('Failed to fetch donations');
        }
        const donations = await response.json();
        allDonations = donations; // Store all donations
        
        updateStats(donations);
        filterDonations(); // This will handle the rendering
        
    } catch (error) {
        console.error('Error loading donations:', error);
        showAlert('Failed to load donations', 'error');
    }
}

function updateStats(donations) {
    // Update stats cards
    document.getElementById('totalDonations').textContent = donations.length;
    document.getElementById('pendingDonations').textContent = 
        donations.filter(d => d.status === 'pending').length;
    document.getElementById('approvedDonations').textContent = 
        donations.filter(d => d.status === 'approved').length;
    document.getElementById('rejectedDonations').textContent = 
        donations.filter(d => d.status === 'rejected').length;
}

function filterDonations() {
    const statusFilter = document.getElementById('statusFilter');
    const typeFilter = document.getElementById('typeFilter');
    
    let filteredDonations = [...allDonations];
    
    // Apply status filter
    if (statusFilter?.value) {
        filteredDonations = filteredDonations.filter(d => d.status === statusFilter.value);
    }
    
    // Apply type filter
    if (typeFilter?.value) {
        filteredDonations = filteredDonations.filter(d => d.type.toLowerCase() === typeFilter.value);
    }
    
    renderDonations(filteredDonations);
}

function renderDonations(donations) {
    const donationsTableBody = document.getElementById('donations-table-body');
    
    if (!donations.length) {
        donationsTableBody.innerHTML = '<tr><td colspan="8" class="text-center">No donations found</td></tr>';
        return;
    }

    donationsTableBody.innerHTML = donations.map(donation => `
        <tr>
            <td>
                <div class="d-flex align-items-center">
                    <img src="${donation.imageUrl || '../images/paws.png'}" alt="${donation.petName}" 
                         class="me-2" style="width: 40px; height: 40px; object-fit: cover; border-radius: 4px;">
                    <span>${donation.petName}</span>
                </div>
            </td>
            <td><span class="text-capitalize">${donation.type}</span></td>
            <td>${donation.breed}</td>
            <td>${donation.age} ${donation.age === 1 ? 'year' : 'years'}</td>
            <td>${donation.user?.name || 'Anonymous'}</td>
            <td><span class="badge bg-${getStatusColor(donation.status)}">${donation.status}</span></td>
            <td>${new Date(donation.createdAt).toLocaleDateString()}</td>
            <td>
                <div class="btn-group btn-group-sm">
                    ${donation.status === 'pending' ? `
                        <button class="btn btn-outline-success" onclick="updateDonationStatus('${donation._id}', 'approved')">
                            <i class="fas fa-check"></i>
                        </button>
                        <button class="btn btn-outline-danger" onclick="updateDonationStatus('${donation._id}', 'rejected')">
                            <i class="fas fa-times"></i>
                        </button>
                    ` : ''}
                    <button class="btn btn-outline-primary" onclick="viewDonationDetails('${donation._id}')">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="btn btn-outline-danger" onclick="deleteDonation('${donation._id}')">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </td>
        </tr>
    `).join('');
}

function getStatusColor(status) {
    switch (status.toLowerCase()) {
        case 'approved': return 'success';
        case 'rejected': return 'danger';
        default: return 'warning';
    }
}

async function updateDonationStatus(donationId, status) {
    if (!confirm(`Are you sure you want to ${status} this donation?`)) {
        return;
    }

    try {
        const response = await fetch(`/admin/pet-donations/${donationId}/status`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ status })
        });

        if (!response.ok) {
            throw new Error('Failed to update donation status');
        }

        showAlert(`Donation ${status} successfully`, 'success');
        loadDonations(); // Refresh the table
    } catch (error) {
        console.error('Error updating donation status:', error);
        showAlert('Failed to update donation status', 'error');
    }
}

async function deleteDonation(donationId) {
    if (!confirm('Are you sure you want to delete this donation? This action cannot be undone.')) {
        return;
    }

    try {
        const response = await fetch(`/admin/donations/${donationId}`, {
            method: 'DELETE',
            headers: {
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            throw new Error('Failed to delete donation');
        }

        showAlert('Donation deleted successfully', 'success');
        loadDonations(); // Refresh the table
    } catch (error) {
        console.error('Error deleting donation:', error);
        showAlert('Failed to delete donation', 'error');
    }
}

// Function to view donation details
async function viewDonationDetails(donationId) {
    try {
        const response = await fetch(`/admin/pet-donations/${donationId}`, {
            credentials: 'include'
        });

        if (!response.ok) throw new Error('Failed to fetch donation details');
        const donation = await response.json();

        // Handle image path
        let imagePath = '../images/paws.png';
        if (donation.imageUrl) {
            if (donation.imageUrl.startsWith('/')) {
                imagePath = '..' + donation.imageUrl;
            } else if (donation.imageUrl.startsWith('images/')) {
                imagePath = '../' + donation.imageUrl;
            } else {
                imagePath = '../images/' + donation.imageUrl;
            }
        }

        const detailsHtml = `
            <div class="row">
                <div class="col-md-6">
                    <h6 class="mb-3">Pet Information</h6>
                    <img src="${imagePath}" alt="${donation.petName}" class="img-fluid rounded mb-3" style="max-height: 200px; object-fit: cover;">
                    <p><strong>Name:</strong> ${donation.petName}</p>
                    <p><strong>Type:</strong> ${donation.type}</p>
                    <p><strong>Breed:</strong> ${donation.breed}</p>
                    <p><strong>Age:</strong> ${donation.age} ${donation.age === 1 ? 'year' : 'years'}</p>
                </div>
                <div class="col-md-6">
                    <h6 class="mb-3">Donor Information</h6>
                    <p><strong>Name:</strong> ${donation.user?.name || 'Anonymous'}</p>
                    <p><strong>Email:</strong> ${donation.user?.email || 'N/A'}</p>
                    <p><strong>Status:</strong> <span class="badge bg-${getStatusColor(donation.status)}">${donation.status}</span></p>
                    <p><strong>Donation Date:</strong> ${new Date(donation.createdAt).toLocaleString()}</p>
                </div>
            </div>
        `;

        showDetailsModal(detailsHtml, donation);
    } catch (error) {
        console.error('Error fetching donation details:', error);
        showAlert('Failed to load donation details', 'error');
    }
}

// Function to show details modal
function showDetailsModal(detailsHtml, donation) {
    // Remove existing modal if any
    const existingModal = document.getElementById('donationDetailsModal');
    if (existingModal) {
        existingModal.remove();
    }

    // Create new modal
    const modalHtml = `
        <div class="modal fade" id="donationDetailsModal" tabindex="-1">
            <div class="modal-dialog modal-lg">
                <div class="modal-content">
                    <div class="modal-header">
                        <h5 class="modal-title">Donation Details</h5>
                        <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                    </div>
                    <div class="modal-body">
                        ${detailsHtml}
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Close</button>
                        ${donation.status === 'pending' ? `
                            <button type="button" class="btn btn-success" onclick="updateDonationStatus('${donation._id}', 'approved')">
                                Approve
                            </button>
                            <button type="button" class="btn btn-danger" onclick="updateDonationStatus('${donation._id}', 'rejected')">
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
    const modal = new bootstrap.Modal(document.getElementById('donationDetailsModal'));
    modal.show();
}
