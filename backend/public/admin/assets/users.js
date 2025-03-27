document.addEventListener('DOMContentLoaded', async function() {
    const searchInput = document.getElementById('searchInput');
    const userTableBody = document.getElementById('usersTableBody');
    const userCount = document.getElementById('userCount');
    
    // Fetch and display users
    async function loadUsers() {
        try {
            const response = await fetch('/admin/users');
            if (!response.ok) throw new Error('Failed to fetch users');
            const data = await response.json();
            const users = data.users;
            
            userTableBody.innerHTML = users.map(user => `
                <tr class="user-row">
                    <td><img src="${user.profilePhoto || '../images/default-profile.jpg'}" alt="Profile" class="profile-photo"></td>
                    <td class="user-name">${user.name}</td>
                    <td class="user-email">${user.email}</td>
                    <td>${user._id}</td>
                    <td>
                        <button class="view-btn btn-primary" data-user-id="${user._id}"><i class="fas fa-eye"></i></button>
                        <button class="update-btn btn-warning" data-user-id="${user._id}"><i class="fas fa-edit"></i></button>
                        <button class="delete-btn btn-danger" data-user-id="${user._id}"><i class="fas fa-trash-alt"></i></button>
                    </td>
                </tr>
            `).join('');
            
            userCount.textContent = data.pagination.total || users.length;
            setupButtons();
        } catch (error) {
            console.error('Error loading users:', error);
            showAlert('Error loading users', 'error');
        }
    }

    function setupButtons() {
        // Setup view buttons
        document.querySelectorAll('.view-btn').forEach(button => {
            button.addEventListener('click', async function() {
                const userId = this.getAttribute('data-user-id');
                try {
                    const response = await fetch(`/admin/users/${userId}`);
                    if (!response.ok) throw new Error('Failed to fetch user details');
                    const user = await response.json();
                    
                    // Show user details in a modal
                    showUserDetailsModal(user);
                } catch (error) {
                    console.error('Error viewing user:', error);
                    showAlert('Failed to view user details', 'error');
                }
            });
        });

        // Setup update buttons
        document.querySelectorAll('.update-btn').forEach(button => {
            button.addEventListener('click', async function() {
                const userId = this.getAttribute('data-user-id');
                try {
                    const response = await fetch(`/admin/users/${userId}`);
                    if (!response.ok) throw new Error('Failed to fetch user details');
                    const user = await response.json();
                    
                    // Show update modal with user details
                    showUpdateModal(user);
                } catch (error) {
                    console.error('Error fetching user for update:', error);
                    showAlert('Failed to fetch user details', 'error');
                }
            });
        });

        // Setup delete buttons
        document.querySelectorAll('.delete-btn').forEach(button => {
            button.addEventListener('click', async function() {
                const userId = this.getAttribute('data-user-id');
                if (confirm('Are you sure you want to delete this user?')) {
                    try {
                        const response = await fetch(`/admin/users/${userId}`, {
                            method: 'DELETE'
                        });
                        
                        if (response.ok) {
                            this.closest('tr').remove();
                            userCount.textContent = parseInt(userCount.textContent) - 1;
                            showAlert('User deleted successfully', 'success');
                        } else {
                            throw new Error('Failed to delete user');
                        }
                    } catch (error) {
                        console.error('Error deleting user:', error);
                        showAlert('Failed to delete user', 'error');
                    }
                }
            });
        });
    }

    function showUserDetailsModal(user) {
        const modalHtml = `
            <div class="modal fade" id="userDetailsModal" tabindex="-1">
                <div class="modal-dialog">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title">User Details</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <div class="text-center mb-3">
                                <img src="${user.profilePhoto || '../images/default-profile.jpg'}" 
                                     alt="Profile" class="rounded-circle" style="width: 150px; height: 150px;">
                            </div>
                            <div class="user-info">
                                <p><strong>Name:</strong> ${user.name}</p>
                                <p><strong>Email:</strong> ${user.email}</p>
                                <p><strong>User ID:</strong> ${user._id}</p>
                                <p><strong>Created At:</strong> ${new Date(user.createdAt).toLocaleString()}</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>`;

        // Remove existing modal if any
        const existingModal = document.getElementById('userDetailsModal');
        if (existingModal) existingModal.remove();

        // Add new modal to document
        document.body.insertAdjacentHTML('beforeend', modalHtml);

        // Show the modal
        const modal = new bootstrap.Modal(document.getElementById('userDetailsModal'));
        modal.show();
    }

    function showUpdateModal(user) {
        const modalHtml = `
            <div class="modal fade" id="updateUserModal" tabindex="-1">
                <div class="modal-dialog">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title">Update User</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <form id="updateUserForm">
                                <div class="mb-3">
                                    <label for="updateName" class="form-label">Name</label>
                                    <input type="text" class="form-control" id="updateName" value="${user.name}" required>
                                </div>
                                <div class="mb-3">
                                    <label for="updateEmail" class="form-label">Email</label>
                                    <input type="email" class="form-control" id="updateEmail" value="${user.email}" required>
                                </div>
                                <button type="submit" class="btn btn-primary">Update User</button>
                            </form>
                        </div>
                    </div>
                </div>
            </div>`;

        // Remove existing modal if any
        const existingModal = document.getElementById('updateUserModal');
        if (existingModal) existingModal.remove();

        // Add new modal to document
        document.body.insertAdjacentHTML('beforeend', modalHtml);

        // Show the modal
        const modal = new bootstrap.Modal(document.getElementById('updateUserModal'));
        modal.show();

        // Handle form submission
        document.getElementById('updateUserForm').addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const updatedData = {
                name: document.getElementById('updateName').value,
                email: document.getElementById('updateEmail').value
            };

            try {
                const response = await fetch(`/admin/users/${user._id}`, {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(updatedData)
                });

                if (!response.ok) throw new Error('Failed to update user');

                // Update the table row
                const row = document.querySelector(`[data-user-id="${user._id}"]`).closest('tr');
                row.querySelector('.user-name').textContent = updatedData.name;
                row.querySelector('.user-email').textContent = updatedData.email;

                modal.hide();
                showAlert('User updated successfully', 'success');
            } catch (error) {
                console.error('Error updating user:', error);
                showAlert('Failed to update user', 'error');
            }
        });
    }

    // Search functionality
    searchInput.addEventListener('input', function() {
        const searchTerm = this.value.toLowerCase();
        const userRows = document.querySelectorAll('.user-row');
        let visibleCount = 0;
        
        userRows.forEach(row => {
            const name = row.querySelector('.user-name').textContent.toLowerCase();
            const email = row.querySelector('.user-email').textContent.toLowerCase();
            
            if (name.includes(searchTerm) || email.includes(searchTerm)) {
                row.style.display = '';
                visibleCount++;
            } else {
                row.style.display = 'none';
            }
        });
        
        userCount.textContent = visibleCount;
    });

    // Load users when page loads
    loadUsers();
});