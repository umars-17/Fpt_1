document.addEventListener('DOMContentLoaded', () => {
    // Existing scroll spy logic
    const sections = document.querySelectorAll('.content-sections section');
    const navLinks = document.querySelectorAll('.sidebar nav a');

    const observerOptions = {
        root: null,
        rootMargin: '-100px 0px -60% 0px',
        threshold: 0.1
    };

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                navLinks.forEach(link => link.classList.remove('active'));
                const id = entry.target.getAttribute('id');
                const activeLink = document.querySelector(`.sidebar nav a[href="#${id}"]`);
                if (activeLink) {
                    activeLink.classList.add('active');
                }
            }
        });
    }, observerOptions);

    sections.forEach(section => {
        observer.observe(section);
    });
});

// Copy to Clipboard Function
function copyToClipboard(element, text) {
    navigator.clipboard.writeText(text).then(() => {
        const label = element.querySelector('.code-label');
        const icon = element.querySelector('i');
        const originalText = label.textContent;

        // Feedback
        label.textContent = 'Copied';
        icon.classList.remove('fa-copy');
        icon.classList.add('fa-check');
        element.style.borderColor = '#4ade80'; // Green border

        // Revert after 2 seconds
        setTimeout(() => {
            label.textContent = originalText;
            icon.classList.remove('fa-check');
            icon.classList.add('fa-copy');
            element.style.borderColor = '#7c3aed'; // Original border
        }, 2000);
    }).catch(err => {
        console.error('Failed to copy: ', err);
    });
}
