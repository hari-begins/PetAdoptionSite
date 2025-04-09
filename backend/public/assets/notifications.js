document.addEventListener('DOMContentLoaded', function() {
    loadNotifications();
    startNotificationCheck();
});

// Function to load notifications
async function loadNotifications() {
    const loadingIndicator = document.getElementById('loading-indicator');
    const notificationsList = document.getElementById('notifications-list');
    
    try {
        loadingIndicator.style.display = 'block';
        notificationsList.style.opacity = '0.5';
        notificationsList.style.pointerEvents = 'none';
        
        const response = await fetch('/api/notifications/user');
        if (!response.ok) {
            throw new Error('Failed to fetch notifications');
        }
        const notifications = await response.json();
        
        // Add slight delay for smoother loading transition
        await new Promise(resolve => setTimeout(resolve, 500));
        
        // Fade out loading indicator
        loadingIndicator.style.opacity = '0';
        await new Promise(resolve => setTimeout(resolve, 300));
        loadingIndicator.style.display = 'none';
        loadingIndicator.style.opacity = '1';
        
        // Fade in notifications
        notificationsList.style.opacity = '0';
        renderNotifications(notifications);
        await new Promise(resolve => setTimeout(resolve, 50));
        notificationsList.style.opacity = '1';
        notificationsList.style.pointerEvents = 'auto';
        
    } catch (error) {
        console.error('Error loading notifications:', error);
        showAlert('Failed to load notifications', 'error');
        loadingIndicator.style.display = 'none';
        notificationsList.style.opacity = '1';
        notificationsList.style.pointerEvents = 'auto';
    }
}

// Function to render notifications
function renderNotifications(notifications) {
    const notificationsList = document.getElementById('notifications-list');
    
    if (!notifications || notifications.length === 0) {
        notificationsList.innerHTML = `
            <div class="no-notifications">
                <i class="ri-notification-off-line" style="font-size: 3em; color: #888; margin-bottom: 15px;"></i>
                <h3>No notifications</h3>
                <p>You don't have any notifications at this time.</p>
            </div>
        `;
        return;
    }

    notificationsList.innerHTML = notifications.map((notification, index) => `
        <div class="notification-card ${notification.status === 'unread' ? 'unread' : ''}" 
             onclick="markAsRead('${notification._id}')"
             style="animation-delay: ${index * 0.1}s">
            <div class="notification-type ${notification.type}">
                ${getNotificationIcon(notification.type)}
                ${notification.type.charAt(0).toUpperCase() + notification.type.slice(1)}
            </div>
            <div class="notification-title">${notification.title}</div>
            <div class="notification-message">${notification.message}</div>
            <div class="notification-time">
                ${formatNotificationTime(notification.createdAt)}
            </div>
        </div>
    `).join('');
}

// Helper function to get icon for notification type
function getNotificationIcon(type) {
    const icons = {
        adoption: '<i class="ri-heart-line"></i>',
        donation: '<i class="ri-gift-line"></i>',
        info: '<i class="ri-information-line"></i>',
        new_pet: '<i class="ri-paw-line"></i>'
    };
    return icons[type] || icons.info;
}

// Helper function to format notification time
function formatNotificationTime(timestamp) {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now - date;
    
    // Less than a minute
    if (diff < 60000) {
        return 'Just now';
    }
    
    // Less than 24 hours
    if (diff < 86400000) {
        const hours = Math.floor(diff / 3600000);
        if (hours < 1) {
            const minutes = Math.floor(diff / 60000);
            return `${minutes} minute${minutes !== 1 ? 's' : ''} ago`;
        }
        return `${hours} hour${hours !== 1 ? 's' : ''} ago`;
    }
    
    // Less than 7 days
    if (diff < 604800000) {
        const days = Math.floor(diff / 86400000);
        return `${days} day${days !== 1 ? 's' : ''} ago`;
    }
    
    // Format date for older notifications
    const options = { year: 'numeric', month: 'short', day: 'numeric' };
    return date.toLocaleDateString(undefined, options);
}

// Function to mark a notification as read with smooth transition
async function markAsRead(notificationId) {
    const card = document.querySelector(`[onclick="markAsRead('${notificationId}')"]`);
    if (!card || !card.classList.contains('unread')) return;

    try {
        // Start transition before the API call
        card.style.transition = 'all 0.3s ease';
        card.style.backgroundColor = 'rgba(0, 123, 255, 0.05)';
        
        const response = await fetch(`/api/notifications/${notificationId}/read`, {
            method: 'PUT'
        });
        
        if (!response.ok) {
            throw new Error('Failed to mark notification as read');
        }
        
        // Smooth transition to remove unread status
        card.classList.remove('unread');
        await new Promise(resolve => setTimeout(resolve, 300));
        card.style.backgroundColor = '';
        
    } catch (error) {
        console.error('Error marking notification as read:', error);
        showAlert('Failed to mark notification as read', 'error');
        // Revert visual changes on error
        card.style.backgroundColor = '';
    }
}

// Function to mark all notifications as read with smooth transition
async function markAllAsRead() {
    const unreadCards = document.querySelectorAll('.notification-card.unread');
    if (unreadCards.length === 0) return;

    try {
        // Start transition before the API call
        unreadCards.forEach(card => {
            card.style.transition = 'all 0.3s ease';
            card.style.backgroundColor = 'rgba(0, 123, 255, 0.05)';
        });
        
        const response = await fetch('/api/notifications/user/read-all', {
            method: 'PUT'
        });
        
        if (!response.ok) {
            throw new Error('Failed to mark all notifications as read');
        }
        
        // Smooth transition to remove unread status
        unreadCards.forEach((card, index) => {
            setTimeout(() => {
                card.classList.remove('unread');
                setTimeout(() => {
                    card.style.backgroundColor = '';
                }, 300);
            }, index * 100);
        });
        
        showAlert('All notifications marked as read', 'success');
        
    } catch (error) {
        console.error('Error marking all notifications as read:', error);
        showAlert('Failed to mark all notifications as read', 'error');
        // Revert visual changes on error
        unreadCards.forEach(card => {
            card.style.backgroundColor = '';
        });
    }
}

// Function to delete all read notifications with smooth transition
async function deleteAllRead() {
    const readCards = document.querySelectorAll('.notification-card:not(.unread)');
    if (readCards.length === 0) {
        showAlert('No read notifications to delete', 'info');
        return;
    }

    if (!confirm('Are you sure you want to delete all read notifications?')) {
        return;
    }

    try {
        // Start fade out transition
        readCards.forEach((card, index) => {
            card.style.transition = 'all 0.3s ease';
            setTimeout(() => {
                card.style.opacity = '0';
                card.style.transform = 'translateX(-20px)';
            }, index * 100);
        });

        const response = await fetch('/api/notifications/user/read', {
            method: 'DELETE'
        });

        if (!response.ok) {
            throw new Error('Failed to delete read notifications');
        }

        const result = await response.json();

        // Remove cards after fade out
        setTimeout(() => {
            loadNotifications(); // Refresh the notifications list
        }, readCards.length * 100 + 300);

        showAlert(result.message, 'success');
    } catch (error) {
        console.error('Error deleting read notifications:', error);
        showAlert('Failed to delete read notifications', 'error');
        // Revert visual changes on error
        readCards.forEach(card => {
            card.style.opacity = '1';
            card.style.transform = '';
        });
    }
}

// Function to check for unread notifications periodically
function startNotificationCheck() {
    let lastCount = 0;
    
    setInterval(async () => {
        try {
            const response = await fetch('/api/notifications/user');
            if (!response.ok) {
                throw new Error('Failed to fetch notifications');
            }
            const notifications = await response.json();
            const unreadCount = notifications.filter(n => n.status === 'unread').length;
            
            // Update UI if there are new notifications
            if (unreadCount > lastCount) {
                loadNotifications();
                showAlert(`You have ${unreadCount - lastCount} new notification${unreadCount - lastCount !== 1 ? 's' : ''}`, 'info');
            }
            
            // Update document title
            document.title = unreadCount > 0 
                ? `(${unreadCount}) Notifications - Pet Adoption`
                : 'Notifications - Pet Adoption';
                
            lastCount = unreadCount;
            
        } catch (error) {
            console.error('Error checking notifications:', error);
        }
    }, 30000); // Check every 30 seconds
}

// Mouse tracking for notification cards
document.addEventListener('mousemove', e => {
    const cards = document.querySelectorAll('.notification-card');
    cards.forEach(card => {
        const rect = card.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        
        card.style.setProperty('--mouse-x', `${x}px`);
        card.style.setProperty('--mouse-y', `${y}px`);
    });
});

// Add touch feedback for mobile devices
document.addEventListener('touchstart', e => {
    const card = e.target.closest('.notification-card');
    if (card) {
        card.style.transform = 'scale(0.98)';
    }
}, { passive: true });

document.addEventListener('touchend', e => {
    const card = e.target.closest('.notification-card');
    if (card) {
        card.style.transform = '';
    }
}, { passive: true });

// Update document title when tab is hidden/visible
document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
        loadNotifications();
    }
});