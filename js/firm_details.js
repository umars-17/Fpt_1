document.addEventListener('DOMContentLoaded', () => {
    // Scroll Spy Logic for Sidebar
    const links = document.querySelectorAll('.sidebar a');
    const sections = document.querySelectorAll('.content-sections section');

    if (!links.length || !sections.length) return;

    window.addEventListener('scroll', () => {
        let current = '';

        // Find the section currently in view
        sections.forEach(section => {
            const sectionTop = section.offsetTop;
            const sectionHeight = section.clientHeight;
            // -150 offset for sticky header
            if (pageYOffset >= (sectionTop - 150)) {
                current = section.getAttribute('id');
            }
        });

        // Update active class
        links.forEach(link => {
            link.classList.remove('active');
            if (link.getAttribute('href').includes(current)) {
                link.classList.add('active');
            }
        });
    });
});

if (!firmName) {
    contentArea.innerHTML =
        '<div class="error">No firm specified. <a href="/" style="color:var(--primary)">Go back home</a>.</div>';
    return;
}

// Update Page Title
document.title = `${firmName} Details | FX Prop Traders`;

// ===============================
// 2. FETCH FIRM DETAILS DATA
// ===============================
fetch('/static/data/firm_details.json')
    .then(res => {
        if (!res.ok) throw new Error("Failed to load data");
        return res.json();
    })
    .then(data => {
        const firmData = data[firmName];

        if (!firmData) {
            contentArea.innerHTML =
                `<div class="error">Data not found for "${firmName}". <a href="/" style="color:var(--primary)">Go back home</a>.</div>`;
            return;
        }

        renderDetails(firmName, firmData);
    })
    .catch(err => {
        console.error(err);
        contentArea.innerHTML =
            '<div class="error">Error loading details. Please try again later.</div>';
    });

// ===============================
// 3. RENDER DETAILS
// ===============================
function renderDetails(name, data) {
    let html = '';

    // -------- HEADER ----------
    const h = data.header_info;
    const r = h?.rating;

    if (h && r) {
        const total = r.total_reviews || 1;
        const getPct = v => (v / total) * 100;

        html += `
            <div class="firm-header-card">
                <div class="header-top">
                    <div class="firm-identity">
                        <div class="firm-logo-large">
                            <img src="${h.logo}" alt="${name}" onerror="this.style.display='none'">
                        </div>
                        <h1>${name}</h1>
                    </div>

                    <div class="firm-stats-row">
                        <div class="stat-box"><span class="stat-label">CEO</span><span class="stat-value">${h.ceo}</span></div>
                        <div class="stat-box">
                            <span class="stat-label">Country</span>
                            <span class="stat-value">
                                <img src="https://flagcdn.com/24x18/${getCountryCode(h.country)}.png">
                                ${h.country}
                            </span>
                        </div>
                        <div class="stat-box"><span class="stat-label">TrustPilot</span><span class="stat-value">${h.trust_pilot}</span></div>
                        <div class="stat-box"><span class="stat-label">Founded</span><span class="stat-value">${h.date_created}</span></div>
                        <div class="stat-box"><span class="stat-label">Years</span><span class="stat-value">${h.years_in_operation}</span></div>
                    </div>
                </div>

                <div class="header-rating-section">
                    <div class="rating-display">
                        <span class="rating-number">${r.score}</span>
                        <div class="rating-stars">${getStarHTML(r.score)}</div>
                        <span>${r.total_reviews} reviews</span>
                    </div>

                    <div class="rating-bars">
                        ${[5, 4, 3, 2, 1].map(i => `
                        <div class="bar-row">
                            <span>${i}★</span>
                            <div class="bar-track">
                                <div class="bar-fill" style="width:${getPct(r.breakdown[i])}%"></div>
                            </div>
                            <span>${r.breakdown[i]}</span>
                        </div>`).join('')}
                    </div>
                </div>
            </div>`;
    }

    // -------- OFFERS ----------
    if (data.offers?.length) {
        html += `<div class="offers-container">`;
        data.offers.forEach(o => {
            html += `
                <div class="offer-card">
                    <span class="offer-title">${o.title}</span>
                    <span>${o.description}</span>
                    <div class="coupon-code">
                        ${o.code}
                        <i class="fa-regular fa-copy" onclick="navigator.clipboard.writeText('${o.code}')"></i>
                    </div>
                </div>`;
        });
        html += `</div>`;
    }

    // -------- OVERVIEW ----------
    html += `
        <section id="firm-overview">
            <h2>Firm Overview</h2>
            <p><strong>Broker:</strong> ${data.firm_overview.broker}</p>
            <p><strong>Platforms:</strong> ${data.firm_overview.platform.join(', ')}</p>
            <p><strong>Payments:</strong> ${data.firm_overview.payment_methods.join(', ')}</p>
        </section>`;

    // -------- PAYOUT ----------
    html += `
        <section id="payout">
            <h2>Payout Policy</h2>
            <p>${data.payout_policy.description}</p>
        </section>`;

    // -------- RESTRICTED ----------
    html += `
        <section id="restricted">
            <h2>Restricted Countries</h2>
            <p>${data.restricted_countries.join(', ')}</p>
        </section>`;

    contentArea.innerHTML = html;
    setupScrollSpy();
}

// ===============================
// SCROLL SPY
// ===============================
function setupScrollSpy() {
    const links = document.querySelectorAll('.sidebar-nav a');
    const sections = document.querySelectorAll('.content-area section');

    window.addEventListener('scroll', () => {
        let current = '';
        sections.forEach(s => {
            if (scrollY >= s.offsetTop - 150) current = s.id;
        });

        links.forEach(l => {
            l.classList.toggle('active', l.getAttribute('href').includes(current));
        });
    });
}
});

// ===============================
// HELPERS
// ===============================
function getCountryCode(name) {
    const map = { USA: 'us', UK: 'gb', 'United Kingdom': 'gb', UAE: 'ae', India: 'in', Canada: 'ca' };
    return map[name] || 'un';
}

function getStarHTML(rating) {
    let out = '';
    for (let i = 1; i <= 5; i++) {
        out += i <= rating ? '★' : '☆';
    }
    return out;
}
