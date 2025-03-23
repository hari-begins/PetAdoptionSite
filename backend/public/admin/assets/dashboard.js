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

    // Initialize Pet Categories Chart
    const petCategoriesChart = document.getElementById('petCategoriesChart');
    if (petCategoriesChart) {
        new Chart(petCategoriesChart, {
            type: 'doughnut',
            data: {
                labels: ['Dogs', 'Cats', 'Birds', 'Small Pets', 'Others'],
                datasets: [{
                    data: [45, 32, 15, 20, 12],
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

    // Function to handle view/approve actions
    const setupActionButtons = () => {
        const viewButtons = document.querySelectorAll('.btn-outline-primary');
        const approveButtons = document.querySelectorAll('.btn-outline-success');

        viewButtons.forEach(button => {
            button.addEventListener('click', function(e) {
                e.preventDefault();
                const row = this.closest('tr');
                const petName = row.querySelector('td:first-child span').textContent;
                const userName = row.querySelector('td:nth-child(2)').textContent;
                alert(`Viewing adoption request for ${petName} by ${userName}`);
                // In a real app, this would navigate to a detailed view
            });
        });

        approveButtons.forEach(button => {
            button.addEventListener('click', function(e) {
                e.preventDefault();
                const row = this.closest('tr');
                const petName = row.querySelector('td:first-child span').textContent;
                const userName = row.querySelector('td:nth-child(2)').textContent;
                
                if (confirm(`Are you sure you want to approve the adoption of ${petName} by ${userName}?`)) {
                    // In a real app, this would make an API call to update the status
                    const statusCell = row.querySelector('td:nth-child(4) .badge');
                    statusCell.className = 'badge bg-success';
                    statusCell.textContent = 'Approved';
                    
                    // Remove approve button
                    this.remove();
                }
            });
        });
    };

    // Setup action buttons
    setupActionButtons();

    // Additional dashboard functionality can be added here
    
    // Check if admin is logged in
    const isAdmin = sessionStorage.getItem('isAdmin');
    if (isAdmin !== 'true') {
        console.warn('Warning: Non-admin user detected on admin page');
        // In a production environment, you might want to redirect:
        // window.location.href = '/login.html';
    }
});