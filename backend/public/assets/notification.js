document.addEventListener('DOMContentLoaded', function() {
    loadNotifications();
});

// Function to load notifications
async function loadNotifications() {
    try {
        const response = await fetch('/api/notifications/user');
        if (!response.ok) {
            throw new Error('Failed to fetch notifications');
        }
        const notifications = await response.json();
        renderNotifications(notifications);
    } catch (error) {
        console.error('Error loading notifications:', error);
        showAlert('Failed to load notifications', 'error');
    }
}

// Function to render notifications
function renderNotifications(notifications) {
    const notificationsList = document.getElementById('notifications-list');
    
    if (!notifications || notifications.length === 0) {
        notificationsList.innerHTML = `
            <div class="no-notifications">
                <h3>No notifications</h3>
                <p>You don't have any notifications at this time.</p>
            </div>
        `;
        return;
    }

    notificationsList.innerHTML = notifications.map(notification => `
        <div class="notification-card ${notification.status === 'unread' ? 'unread' : ''}" 
             onclick="markAsRead('${notification._id}')">
            <div class="notification-type ${notification.type}">
                ${notification.type.charAt(0).toUpperCase() + notification.type.slice(1)}
            </div>
            <div class="notification-title">${notification.title}</div>
            <div class="notification-message">${notification.message}</div>
            <div class="notification-time">
                ${new Date(notification.createdAt).toLocaleString()}
            </div>
        </div>
    `).join('');
}

// Function to mark a notification as read
async function markAsRead(notificationId) {
    try {
        const response = await fetch(`/api/notifications/${notificationId}/read`, {
            method: 'PUT'
        });
        if (!response.ok) {
            throw new Error('Failed to mark notification as read');
        }
        // Refresh notifications
        loadNotifications();
    } catch (error) {
        console.error('Error marking notification as read:', error);
        showAlert('Failed to mark notification as read', 'error');
    }
}

// Function to mark all notifications as read
async function markAllAsRead() {
    try {
        const response = await fetch('/api/notifications/user/read-all', {
            method: 'PUT'
        });
        if (!response.ok) {
            throw new Error('Failed to mark all notifications as read');
        }
        // Refresh notifications
        loadNotifications();
        showAlert('All notifications marked as read', 'success');
    } catch (error) {
        console.error('Error marking all notifications as read:', error);
        showAlert('Failed to mark all notifications as read', 'error');
    }
}