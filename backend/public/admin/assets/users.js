document.addEventListener('DOMContentLoaded', function() {
    const searchInput = document.getElementById('searchInput');
    const userRows = document.querySelectorAll('.user-row');
    const userCount = document.getElementById('userCount');
    
    searchInput.addEventListener('input', function() {
      const searchTerm = this.value.toLowerCase();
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
    
    // Delete user functionality
    const deleteButtons = document.querySelectorAll('.delete-btn');
    deleteButtons.forEach(button => {
      button.addEventListener('click', function() {
        const userId = this.getAttribute('data-user-id');
        if (confirm('Are you sure you want to delete this user?')) {
          fetch(`/users/${userId}`, {
            method: 'DELETE'
          })
          .then(response => {
            if (response.ok) {
              // Remove row from table on successful delete
              this.closest('tr').remove();
              // Update count
              userCount.textContent = parseInt(userCount.textContent) - 1;
            } else {
              alert('Failed to delete user');
            }
          })
          .catch(error => {
            console.error('Error deleting user:', error);
            alert('An error occurred while deleting user');
          });
        }
      });
    });
  });