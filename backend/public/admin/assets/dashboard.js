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

    // Fetch dashboard statistics and recent adoptions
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
                            '#3498db',
                            '#e74c3c',
                            '#2ecc71',
                            '#f39c12',
                            '#9b59b6'
                        ],
                        borderWidth: 0
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            position: 'bottom',
                            labels: {
                                padding: 20,
                                boxWidth: 12
                            }
                        },
                        tooltip: {
                            callbacks: {
                                label: function(context) {
                                    const label = context.label || '';
                                    const value = context.raw || 0;
                                    const total = context.dataset.data.reduce((acc, data) => acc + data, 0);
                                    const percentage = Math.round((value / total) * 100);
                                    return `${label}: ${value} (${percentage}%)`;
                                }
                            }
                        }
                    },
                    cutout: '70%'
                }
            });
        }
    }

    // Function to update recent adoptions table
    function updateRecentAdoptions(adoptions) {
        const tbody = document.querySelector('.table tbody');
        tbody.innerHTML = '';

        adoptions.forEach(adoption => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>
                    <div class="d-flex align-items-center">
                        <img src="${adoption.pet.imageUrl || 'assets/paws.png'}" alt="${adoption.pet.name}" class="me-2" style="width: 40px; height: 40px; object-fit: cover; border-radius: 4px;">
                        <span>${adoption.pet.name}</span>
                    </div>
                </td>
                <td>${adoption.user.name}</td>
                <td>${new Date(adoption.createdAt).toLocaleDateString()}</td>
                <td><span class="badge bg-${getStatusBadgeColor(adoption.status)}">${adoption.status}</span></td>
                <td>
                    <div class="btn-group btn-group-sm">
                        <a href="adoption.html?id=${adoption._id}" class="btn btn-outline-primary">View</a>
                        ${adoption.status === 'pending' ? 
                            `<button class="btn btn-outline-success approve-btn" data-id="${adoption._id}">Approve</button>` : 
                            ''}
                    </div>
                </td>
            `;
            tbody.appendChild(row);
        });

        // Setup approve buttons
        setupApproveButtons();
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