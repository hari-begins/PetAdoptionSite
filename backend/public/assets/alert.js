/**
 * alerts.js - Reusable alert notification system
 * 
 * Include this file in any HTML page where you need alert messages:
 * <script src="path/to/alerts.js"></script>
 */

(function() {
    // Create alert container when the script loads
    document.addEventListener('DOMContentLoaded', function() {
      if (!document.getElementById('alert-container')) {
        const alertContainer = document.createElement('div');
        alertContainer.id = 'alert-container';
        document.body.appendChild(alertContainer);
      }
      
      // Add styles if not already in stylesheet
      if (!document.getElementById('alert-styles')) {
        const styleSheet = document.createElement('style');
        styleSheet.id = 'alert-styles';
        styleSheet.textContent = `
          #alert-container {
            position: fixed;
            top: 20px;
            left: 50%;
            transform: translateX(-50%);
            z-index: 1000;
            width: 100%;
            max-width: 400px;
          }
          
          .alert-message {
            background-color: white;
            border-radius: 6px;
            box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
            margin-bottom: 10px;
            overflow: hidden;
            position: relative;
            opacity: 1;
            transition: opacity 0.5s ease;
          }
          
          .alert-content {
            padding: 15px 20px;
            display: flex;
            align-items: center;
          }
          
          .alert-icon {
            width: 32px;
            height: 32px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            margin-right: 15px;
            color: white;
          }
          
          .alert-success .alert-icon {
            background-color: #4caf50;
          }
          
          .alert-error .alert-icon {
            background-color: #d32f2f;
          }
          
          .alert-warning .alert-icon {
            background-color: #ff8f00;
          }
          
          .alert-info .alert-icon {
            background-color: #2196f3;
          }
          
          .alert-progress {
            height: 4px;
            background-color: #e0e0e0;
            width: 100%;
          }
          
          .alert-progress-value {
            height: 100%;
            width: 100%;
          }
          
          .alert-success .alert-progress-value {
            background-color: #4caf50;
          }
          
          .alert-error .alert-progress-value {
            background-color: #d32f2f;
          }
          
          .alert-warning .alert-progress-value {
            background-color: #ff8f00;
          }
          
          .alert-info .alert-progress-value {
            background-color: #2196f3;
          }
        `;
        document.head.appendChild(styleSheet);
      }
    });
  
    // Define alert types and their properties
    const alertTypes = {
      success: {
        icon: '✓',
        color: '#4caf50'
      },
      error: {
        icon: '✕',
        color: '#d32f2f'
      },
      warning: {
        icon: '⚠',
        color: '#ff8f00'
      },
      info: {
        icon: 'ℹ',
        color: '#2196f3'
      }
    };
  
    /**
     * Show an alert notification
     * @param {string} message - The message to display
     * @param {string} type - Alert type: 'success', 'error', 'warning', or 'info'
     * @param {Object} options - Additional options
     * @param {number} options.duration - Duration in milliseconds (default: 5000)
     * @param {Function} options.onClose - Callback when alert closes
     */
    function showAlert(message, type = 'info', options = {}) {
      // Default options
      const settings = {
        duration: 5000,
        onClose: null,
        ...options
      };
      
      // Ensure container exists
      let alertContainer = document.getElementById('alert-container');
      if (!alertContainer) {
        alertContainer = document.createElement('div');
        alertContainer.id = 'alert-container';
        document.body.appendChild(alertContainer);
      }
      
      // Get alert type configuration
      const alertConfig = alertTypes[type] || alertTypes.info;
      
      // Create the alert element
      const alertElement = document.createElement('div');
      alertElement.className = `alert-message alert-${type}`;
      
      // Create content div
      const contentDiv = document.createElement('div');
      contentDiv.className = 'alert-content';
      
      // Create icon circle
      const iconCircle = document.createElement('div');
      iconCircle.className = 'alert-icon';
      iconCircle.innerHTML = alertConfig.icon;
      
      // Create message span
      const messageSpan = document.createElement('span');
      messageSpan.textContent = message;
      
      // Create progress bar
      const progressBar = document.createElement('div');
      progressBar.className = 'alert-progress';
      
      const progressValue = document.createElement('div');
      progressValue.className = 'alert-progress-value';
      
      // Assemble the alert
      progressBar.appendChild(progressValue);
      contentDiv.appendChild(iconCircle);
      contentDiv.appendChild(messageSpan);
      alertElement.appendChild(contentDiv);
      alertElement.appendChild(progressBar);
      
      // Add to container
      alertContainer.appendChild(alertElement);
      
      // Remove after timeout
      setTimeout(() => {
        alertElement.style.opacity = '0';
        
        setTimeout(() => {
          alertContainer.removeChild(alertElement);
          if (typeof settings.onClose === 'function') {
            settings.onClose();
          }
        }, 500);
      }, settings.duration);
      
      // Return the alert element (allows for manual manipulation)
      return alertElement;
    }
  
    // Make showAlert available globally
    window.showAlert = showAlert;
  })();