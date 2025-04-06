document.addEventListener('DOMContentLoaded', loadDonations);

let currentDonationId = null;

async function loadDonations() {
    try {
        const response = await fetch('/api/donations');
        const donations = await response.json();
        const donationsTableBody = document.getElementById('donations-table-body');
        donationsTableBody.innerHTML = '';
        donations.forEach(donation => {
            donationsTableBody.innerHTML += `
                <tr>
                    <td>${donation.petName}</td>
                    <td>${donation.type}</td>
                    <td>${donation.breed}</td>
                    <td>${donation.age}</td>
                    <td>${donation.donor}</td>
                    <td>${donation.status}</td>
                    <td>${donation.date}</td>
                    <td>
                        <button class="btn btn-danger" onclick="rejectDonation('${donation._id}')">Reject</button>
                        <button class="btn btn-success" onclick="approveDonation('${donation._id}')">Approve</button>
                        <button class="btn btn-danger" onclick="deleteDonation('${donation._id}')">Delete</button>
                    </td>
                </tr>
            `;
        });
    } catch (error) {
        console.error('Error loading donations:', error);
    }
}

async function deleteDonation(donationId) {
    try {
        const response = await fetch(`/api/admin/donations/${donationId}`, {
            method: 'DELETE',
        });
        if (response.ok) {
            console.log('Donation deleted:', donationId);
            loadDonations(); // Refresh the donations table
        } else {
            console.error('Failed to delete donation:', response.statusText);
        }
    } catch (error) {
        console.error('Error deleting donation:', error);
    }
}
