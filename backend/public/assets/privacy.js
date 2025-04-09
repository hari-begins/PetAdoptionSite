document.addEventListener('DOMContentLoaded', () => {
    // Check if user has already accepted cookies
    const hasAcceptedCookies = localStorage.getItem('cookieConsent');
    const consentSection = document.querySelector('.consent-section');

    if (hasAcceptedCookies) {
        consentSection.style.display = 'none';
    }

    // Handle cookie acceptance
    const acceptButton = document.getElementById('accept-cookies');
    acceptButton.addEventListener('click', () => {
        localStorage.setItem('cookieConsent', 'true');
        consentSection.style.display = 'none';
    });

    // Handle cookie customization
    const customizeButton = document.getElementById('customize-cookies');
    customizeButton.addEventListener('click', () => {
        // Open cookie settings modal (to be implemented)
        alert('Cookie settings customization will be implemented soon!');
    });

    // Add smooth scroll effect for privacy sections
    const privacySections = document.querySelectorAll('.privacy-section');
    privacySections.forEach(section => {
        section.addEventListener('click', () => {
            section.scrollIntoView({ behavior: 'smooth' });
        });
    });
});