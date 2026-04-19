document.addEventListener('DOMContentLoaded', () => {
    const splineBg = document.querySelector('.spline-bg');

    if (!splineBg) return;

    window.addEventListener('scroll', () => {
        const scrollY = window.scrollY;
        // Fade out completely by 700px scroll
        const maxScroll = 700;

        // Calculate opacity: 1 at top, 0 at maxScroll
        let opacity = 1 - (scrollY / maxScroll);

        // Clamp opacity between 0 and 1
        if (opacity < 0) opacity = 0;
        if (opacity > 1) opacity = 1;

        splineBg.style.opacity = opacity;
    });
});
