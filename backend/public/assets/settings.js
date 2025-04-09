document.addEventListener('DOMContentLoaded', function() {
    // Get all form elements
    const passwordForm = document.getElementById('passwordForm');
    const notificationToggles = {
        newPet: document.getElementById('newPetNotifications'),
        adoption: document.getElementById('adoptionNotifications'),
        email: document.getElementById('emailNotifications')
    };
    const privacyToggles = {
        profile: document.getElementById('profileVisibility'),
        activity: document.getElementById('activityVisibility')
    };
    const communicationToggles = {
        newsletter: document.getElementById('newsletterSubscription'),
        promotional: document.getElementById('promotionalEmails')
    };
    const accountButtons = {
        deactivate: document.getElementById('deactivateAccount'),
        delete: document.getElementById('deleteAccount')
    };

    const userId = sessionStorage.getItem('userId');
    if (!userId) {
        window.location.href = 'register.html';
        return;
    }

    // Load user preferences
    loadUserPreferences();

    // Handle password change
    passwordForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const currentPassword = document.getElementById('currentPassword').value;
        const newPassword = document.getElementById('newPassword').value;
        const confirmPassword = document.getElementById('confirmPassword').value;

        if (newPassword !== confirmPassword) {
            showAlert('New passwords do not match', 'error');
            return;
        }

        if (newPassword.length < 6) {
            showAlert('New password must be at least 6 characters long', 'error');
            return;
        }

        try {
            const response = await fetch(`/user/${userId}/password`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    currentPassword,
                    newPassword
                })
            });

            const data = await response.json();

            if (response.ok) {
                showAlert('Password updated successfully', 'success');
                passwordForm.reset();
            } else {
                showAlert(data.error || 'Failed to update password', 'error');
            }
        } catch (error) {
            console.error('Error updating password:', error);
            showAlert('Error updating password', 'error');
        }
    });

    // Handle notification preferences
    Object.entries(notificationToggles).forEach(([key, toggle]) => {
        toggle.addEventListener('change', () => updatePreferences('notifications', key, toggle.checked));
    });

    // Handle privacy settings
    Object.entries(privacyToggles).forEach(([key, toggle]) => {
        toggle.addEventListener('change', () => updatePreferences('privacy', key, toggle.checked));
    });

    // Handle communication preferences
    Object.entries(communicationToggles).forEach(([key, toggle]) => {
        toggle.addEventListener('change', () => updatePreferences('communication', key, toggle.checked));
    });

    // Account management handlers
    accountButtons.deactivate.addEventListener('click', async function() {
        if (confirm('Are you sure you want to deactivate your account? You can reactivate it later by logging in.')) {
            try {
                const response = await fetch(`/user/${userId}/deactivate`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' }
                });

                if (response.ok) {
                    showAlert('Account deactivated successfully', 'success');
                    setTimeout(() => {
                        sessionStorage.clear();
                        window.location.href = 'register.html';
                    }, 2000);
                } else {
                    throw new Error('Failed to deactivate account');
                }
            } catch (error) {
                console.error('Error deactivating account:', error);
                showAlert('Failed to deactivate account', 'error');
            }
        }
    });

    accountButtons.delete.addEventListener('click', async function() {
        if (confirm('WARNING: This action cannot be undone. Are you absolutely sure you want to delete your account?')) {
            try {
                const response = await fetch(`/user/${userId}`, {
                    method: 'DELETE'
                });

                if (response.ok) {
                    showAlert('Account deleted successfully', 'success');
                    setTimeout(() => {
                        sessionStorage.clear();
                        window.location.href = 'register.html';
                    }, 2000);
                } else {
                    throw new Error('Failed to delete account');
                }
            } catch (error) {
                console.error('Error deleting account:', error);
                showAlert('Failed to delete account', 'error');
            }
        }
    });

    // Function to load user preferences
    async function loadUserPreferences() {
        try {
            const [notificationPrefs, userSettings] = await Promise.all([
                fetch(`/user/${userId}/notifications/preferences`).then(res => res.json()),
                fetch(`/user/${userId}/settings`).then(res => res.json())
            ]);

            // Set notification toggles
            notificationToggles.newPet.checked = notificationPrefs.newPetNotifications;
            notificationToggles.adoption.checked = notificationPrefs.adoptionNotifications;
            notificationToggles.email.checked = notificationPrefs.emailNotifications;

            // Set privacy toggles
            privacyToggles.profile.checked = userSettings.privacy?.profileVisible ?? true;
            privacyToggles.activity.checked = userSettings.privacy?.activityVisible ?? true;

            // Set communication toggles
            communicationToggles.newsletter.checked = userSettings.communication?.newsletter ?? true;
            communicationToggles.promotional.checked = userSettings.communication?.promotional ?? false;

        } catch (error) {
            console.error('Error loading user preferences:', error);
            showAlert('Failed to load some settings', 'error');
        }
    }

    // Function to update user preferences
    async function updatePreferences(category, key, value) {
        try {
            const response = await fetch(`/user/${userId}/settings/${category}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    [key]: value
                })
            });

            if (response.ok) {
                showAlert(`${category} settings updated`, 'success');
            } else {
                throw new Error('Failed to update settings');
            }
        } catch (error) {
            console.error(`Error updating ${category} settings:`, error);
            showAlert(`Failed to update ${category} settings`, 'error');
            // Revert the toggle if update failed
            const toggles = {
                notifications: notificationToggles,
                privacy: privacyToggles,
                communication: communicationToggles
            };
            toggles[category][key].checked = !value;
        }
    }
});