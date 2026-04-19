
function getCountryCode(countryName) {
    const map = {
        'USA': 'us', 'UK': 'gb', 'United Kingdom': 'gb', 'UAE': 'ae', 'Cyprus': 'cy',
        'Canada': 'ca', 'Australia': 'au', 'Germany': 'de'
    };
    return map[countryName] || 'un';
}

function getStarHTML(rating) {
    let stars = '';
    for (let i = 1; i <= 5; i++) {
        if (i <= rating) stars += '<i class="fa-solid fa-star"></i>';
        else if (i - 0.5 <= rating) stars += '<i class="fa-solid fa-star-half-stroke"></i>';
        else stars += '<i class="fa-regular fa-star"></i>';
    }
    return stars;
}
