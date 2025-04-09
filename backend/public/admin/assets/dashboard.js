// Wait for DOM to be fully loaded
document.addEventListener('DOMContentLoaded', function() {
    // Initialize sidebar toggle for mobile
    const menuToggle = document.querySelector('.menu-toggle');
    const sidebar = document.querySelector('.sidebar');
    
    if (menuToggle) {
        menuToggle.addEventListener('click', function() {
            sidebar.classList.toggle('open');
        });
    }

    // Initialize dropdowns
    const dropdownToggleList = [].slice.call(document.querySelectorAll('[data-bs-toggle="dropdown"]'));
    dropdownToggleList.map(function (dropdownToggle) {
        return new bootstrap.Dropdown(dropdownToggle);
    });

    // Fetch dashboard statistics and recent data
    fetch('/admin/dashboard')
        .then(response => response.json())
        .then(data => {
            // Update statistics
            const statValues = document.querySelectorAll('.stat-value');
            statValues[0].textContent = data.stats.pets || 0;
            statValues[1].textContent = data.stats.adoptions || 0;
            statValues[2].textContent = data.stats.users || 0;
            statValues[3].textContent = data.stats.pending || 0;
            
            // Initialize Pet Categories Chart if enabled
            if (data.stats.petCategories) {
                initializePetCategoriesChart(data.stats.petCategories);
            }
            
            // Update recent adoptions table
            if (data.recentAdoptions && data.recentAdoptions.length > 0) {
                updateRecentAdoptions(data.recentAdoptions);
            }

            // Update recent donations list
            if (data.recentDonations && data.recentDonations.length > 0) {
                updateRecentDonations(data.recentDonations);
            }

            // Update recent users section
            if (data.recentUsers && data.recentUsers.length > 0) {
                updateRecentUsers(data.recentUsers);
            }
        })
        .catch(error => {
            console.error('Error fetching dashboard data:', error);
            showAlert('Failed to load dashboard data', 'error');
        });

    // Function to initialize the pet categories chart
    function initializePetCategoriesChart(categories = null) {
        const petCategoriesChart = document.getElementById('petCategoriesChart');
        if (petCategoriesChart) {
            const chartData = categories ? {
                labels: categories.map(cat => cat.label),
                data: categories.map(cat => cat.count)
            } : {
                labels: ['Dogs', 'Cats', 'Birds', 'Fish', 'Others'],
                data: [0, 0, 0, 0, 0]
            };

            new Chart(petCategoriesChart, {
                type: 'doughnut',
                data: {
                    labels: chartData.labels,
                    datasets: [{
                        data: chartData.data,
                        backgroundColor: [
                            '#FF6B6B',  // Warm red for dogs
                            '#4ECDC4',  // Teal for cats
                            '#45B7D1',  // Sky blue for birds
                            '#96CEB4',  // Soft green for fish
                            '#FFEEAD'   // Soft yellow for others
                        ],
                        borderWidth: 2,
                        borderColor: '#ffffff',
                        hoverBorderWidth: 4,
                        hoverBorderColor: '#ffffff',
                        hoverOffset: 10
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            position: 'right',
                            labels: {
                                padding: 20,
                                usePointStyle: true,
                                pointStyle: 'circle',
                                font: {
                                    size: 12,
                                    family: "'Segoe UI', sans-serif"
                                }
                            }
                        },
                        tooltip: {
                            callbacks: {
                                label: function(context) {
                                    const label = context.label || '';
                                    const value = context.raw || 0;
                                    const total = context.dataset.data.reduce((acc, data) => acc + data, 0);
                                    const percentage = Math.round((value / total) * 100);
                                    return ` ${label}: ${value} (${percentage}%)`;
                                }
                            },
                            titleFont: {
                                size: 14,
                                family: "'Segoe UI', sans-serif"
                            },
                            bodyFont: {
                                size: 13,
                                family: "'Segoe UI', sans-serif"
                            },
                            padding: 12,
                            boxPadding: 6
                        }
                    },
                    cutout: '65%',
                    animation: {
                        animateScale: true,
                        animateRotate: true,
                        duration: 800,
                        easing: 'easeOutQuart'
                    }
                }
            });
        }
    }

    // Function to update recent adoptions table
    function updateRecentAdoptions(adoptions) {
        const tbody = document.querySelector('.table tbody');
        tbody.innerHTML = '';

        // Filter only pending adoptions
        const pendingAdoptions = adoptions.filter(adoption => adoption.status === 'pending');

        if (pendingAdoptions.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" class="text-center">No pending adoption requests</td></tr>';
            return;
        }

        pendingAdoptions.forEach(adoption => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>
                    <div class="d-flex align-items-center">
                        <img src="../${adoption.pet.imageUrl}" alt="${adoption.pet.name}" class="me-2" style="width: 40px; height: 40px; object-fit: cover; border-radius: 4px;">
                        <span>${adoption.pet.name}</span>
                    </div>
                </td>
                <td>${adoption.user.name}</td>
                <td>${new Date(adoption.createdAt).toLocaleDateString()}</td>
                <td><span class="badge bg-warning">Pending</span></td>
                <td>
                    <div class="btn-group btn-group-sm">
                        <a href="adoption.html?id=${adoption._id}" class="btn btn-outline-primary">View</a>
                        <button class="btn btn-outline-success approve-btn" data-id="${adoption._id}">Approve</button>
                    </div>
                </td>
            `;
            tbody.appendChild(row);
        });

        // Setup approve buttons
        setupApproveButtons();
    }

    let filteredDonations = []; // Store donations for filtering

    // Function to update recent donations list
    function updateRecentDonations(donations) {
        const tbody = document.getElementById('recent-donations-tbody');
        if (!tbody) return;

        if (!donations.length) {
            tbody.innerHTML = '<tr><td colspan="5" class="text-center">No recent donations</td></tr>';
            return;
        }

        tbody.innerHTML = donations.map(donation => `
            <tr>
                <td>
                    <div class="d-flex align-items-center">
                        <img src="${donation.petImage || '../images/paws.png'}" alt="${donation.petName}" 
                            class="me-2" style="width: 40px; height: 40px; object-fit: cover; border-radius: 4px;">
                        <span>${donation.petName}</span>
                    </div>
                </td>
                <td>${donation.donorName || 'Anonymous'}</td>
                <td>${formatDate(donation.createdAt)}</td>
                <td><span class="badge bg-${getStatusBadgeColor(donation.status)}">${donation.status}</span></td>
                <td>
                    <div class="btn-group btn-group-sm">
                        ${donation.status === 'pending' ? `
                            <button class="btn btn-outline-success" onclick="handleDonationAction('${donation._id}', 'approved')">
                                <i class="fas fa-check"></i>
                            </button>
                            <button class="btn btn-outline-danger" onclick="handleDonationAction('${donation._id}', 'rejected')">
                                <i class="fas fa-times"></i>
                            </button>
                        ` : ''}
                        <a href="donation.html?id=${donation._id}" class="btn btn-outline-primary">
                            <i class="fas fa-eye"></i>
                        </a>
                    </div>
                </td>
            </tr>
        `).join('');
    }

    function setupDonationFilters() {
        const filterButtons = document.querySelectorAll('.donations-list + .btn-group .btn');
        filterButtons.forEach(button => {
            button.addEventListener('click', (e) => {
                // Remove active class from all buttons
                filterButtons.forEach(btn => btn.classList.remove('active'));
                // Add active class to clicked button
                e.target.classList.add('active');
                
                const filter = e.target.dataset.filter;
                let filtered = filteredDonations;
                
                if (filter !== 'all') {
                    filtered = filteredDonations.filter(d => d.status === filter);
                }
                
                renderDonations(filtered);
            });
        });
    }

    function formatDate(dateString) {
        const date = new Date(dateString);
        const now = new Date();
        const diffInHours = Math.floor((now - date) / (1000 * 60 * 60));
        
        if (diffInHours < 24) {
            return diffInHours === 0 ? 'Just now' : `${diffInHours}h ago`;
        }
        return date.toLocaleDateString();
    }

    async function handleDonationAction(donationId, status) {
        try {
            const response = await fetch(`/admin/pet-donations/${donationId}/status`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ status })
            });

            if (!response.ok) throw new Error('Failed to update donation');

            showAlert(`Donation ${status} successfully`, 'success');
            // Refresh dashboard data
            fetchDashboardData();
        } catch (error) {
            console.error('Error updating donation:', error);
            showAlert('Failed to update donation status', 'error');
        }
    }

    // Function to fetch dashboard data
    function fetchDashboardData() {
        fetch('/admin/dashboard')
            .then(response => response.json())
            .then(data => {
                // Update statistics
                const statValues = document.querySelectorAll('.stat-value');
                statValues[0].textContent = data.stats.pets || 0;
                statValues[1].textContent = data.stats.adoptions || 0;
                statValues[2].textContent = data.stats.users || 0;
                statValues[3].textContent = data.stats.pending || 0;
                
                // Update recent adoptions table
                if (data.recentAdoptions && data.recentAdoptions.length > 0) {
                    updateRecentAdoptions(data.recentAdoptions);
                }

                // Update recent donations list
                if (data.recentDonations && data.recentDonations.length > 0) {
                    updateRecentDonations(data.recentDonations);
                }

                // Update recent users section
                if (data.recentUsers && data.recentUsers.length > 0) {
                    updateRecentUsers(data.recentUsers);
                }
            })
            .catch(error => {
                console.error('Error fetching dashboard data:', error);
                showAlert('Failed to refresh dashboard data', 'error');
            });
    }

    // Function to update recent users list
    function updateRecentUsers(users) {
        const usersList = document.querySelector('.dashboard-card:last-child .list-group');
        if (!usersList) return;

        if (users.length === 0) {
            usersList.innerHTML = '<li class="list-group-item">No recent users</li>';
            return;
        }

        usersList.innerHTML = users.map(user => `
            <li class="list-group-item d-flex justify-content-between align-items-center">
                <div>
                    <h6 class="mb-0">${user.name}</h6>
                    <small class="text-muted">${user.email}</small>
                </div>
                <span class="badge bg-primary">New</span>
            </li>
        `).join('');
    }

    // Function to get appropriate badge color for status
    function getStatusBadgeColor(status) {
        switch (status.toLowerCase()) {
            case 'pending': return 'warning';
            case 'approved': return 'success';
            case 'rejected': return 'danger';
            default: return 'secondary';
        }
    }

    // Setup approve buttons
    function setupApproveButtons() {
        document.querySelectorAll('.approve-btn').forEach(button => {
            button.addEventListener('click', async function() {
                const adoptionId = this.dataset.id;
                if (confirm('Are you sure you want to approve this adoption?')) {
                    try {
                        const response = await fetch(`/admin/adoptions/${adoptionId}/status`, {
                            method: 'PUT',
                            headers: {
                                'Content-Type': 'application/json'
                            },
                            body: JSON.stringify({ status: 'approved' })
                        });
                        
                        if (!response.ok) {
                            throw new Error('Failed to approve adoption');
                        }

                        showAlert('Adoption approved successfully', 'success');
                        // Refresh the dashboard data
                        window.location.reload();
                    } catch (error) {
                        console.error('Error approving adoption:', error);
                        showAlert('Failed to approve adoption. Please try again.', 'error');
                    }
                }
            });
        });
    }

    // Check if admin is logged in
    const isAdmin = sessionStorage.getItem('isAdmin');
    if (isAdmin !== 'true') {
        console.warn('Warning: Non-admin user detected on admin page');
        // In a production environment, you might want to redirect:
        // window.location.href = '/login.html';
    }
});