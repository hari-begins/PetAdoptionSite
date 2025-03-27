// Load donations on page load
document.addEventListener('DOMContentLoaded', loadDonations);

let currentDonationId = null;

async function loadDonations() {
    try {
        const response = await fetch('/admin/pet-donations', {
            headers: {
                'Accept': 'application/json'
            }
        });
        if (!response.ok) throw new Error('Failed to load donations');
        const donations = await response.json();
        
        const tableBody = document.getElementById('donations-table-body');
        tableBody.innerHTML = '';
        
        donations.forEach(donation => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${donation.petName}</td>
                <td>${donation.type}</td>
                <td>${donation.breed}</td>
                <td>${donation.age}</td>
                <td>${donation.user ? donation.user.name : 'Unknown'}</td>
                <td>
                    <span class="badge ${getBadgeClass(donation.status)}">
                        ${donation.status}
                    </span>
                </td>
                <td>${new Date(donation.createdAt).toLocaleDateString()}</td>
                <td>
                    <button class="btn btn-sm btn-primary view-details" data-id="${donation._id}">
                        View Details
                    </button>
                </td>
            `;
            
            tableBody.appendChild(tr);
        });
        
        // Add event listeners to view details buttons
        document.querySelectorAll('.view-details').forEach(button => {
            button.addEventListener('click', () => showDonationDetails(button.dataset.id));
        });
        
    } catch (error) {
        console.error('Error loading donations:', error);
        showAlert('Error loading donations', 'error');
    }
}

function getBadgeClass(status) {
    switch (status) {
        case 'approved':
            return 'bg-success';
        case 'rejected':
            return 'bg-danger';
        default:
            return 'bg-warning';
    }
}

async function showDonationDetails(donationId) {
    try {
        const response = await fetch(`/admin/pet-donations/${donationId}`, {
            headers: {
                'Accept': 'application/json'
            }
        });
        if (!response.ok) throw new Error('Failed to fetch donation details');
        const donation = await response.json();
        
        currentDonationId = donationId;
        
        // Update modal content
        document.getElementById('modal-pet-image').src = donation.imageUrl;
        
        const detailsHtml = `
            <h5>Pet Information</h5>
            <p><strong>Name:</strong> ${donation.petName}</p>
            <p><strong>Type:</strong> ${donation.type}</p>
            <p><strong>Breed:</strong> ${donation.breed}</p>
            <p><strong>Age:</strong> ${donation.age} years</p>
            
            <h5 class="mt-4">Donor Information</h5>
            <p><strong>Name:</strong> ${donation.user.name}</p>
            <p><strong>Email:</strong> ${donation.user.email}</p>
            
            <h5 class="mt-4">Status</h5>
            <p><span class="badge ${getBadgeClass(donation.status)}">${donation.status}</span></p>
        `;
        
        document.getElementById('modal-pet-details').innerHTML = detailsHtml;
        
        // Show/hide action buttons based on status
        const approveBtn = document.getElementById('approve-donation');
        const rejectBtn = document.getElementById('reject-donation');
        
        if (donation.status === 'pending') {
            approveBtn.style.display = 'block';
            rejectBtn.style.display = 'block';
        } else {
            approveBtn.style.display = 'none';
            rejectBtn.style.display = 'none';
        }
        
        // Open modal
        new bootstrap.Modal(document.getElementById('donationDetailsModal')).show();
        
    } catch (error) {
        console.error('Error fetching donation details:', error);
        showAlert('Error fetching donation details', 'error');
    }
}

// Handle approve/reject actions
document.getElementById('approve-donation').addEventListener('click', () => updateDonationStatus('approved'));
document.getElementById('reject-donation').addEventListener('click', () => updateDonationStatus('rejected'));

async function updateDonationStatus(status) {
    if (!currentDonationId) return;
    
    try {
        const response = await fetch(`/admin/pet-donations/${currentDonationId}/status`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ status })
        });
        
        if (response.ok) {
            showAlert(`Pet donation ${status} successfully`, 'success');
            // Close modal
            bootstrap.Modal.getInstance(document.getElementById('donationDetailsModal')).hide();
            // Reload donations
            loadDonations();
        } else {
            throw new Error('Failed to update status');
        }
    } catch (error) {
        console.error('Error updating donation status:', error);
        showAlert('Error updating donation status', 'error');
    }
}