document.addEventListener('DOMContentLoaded', () => {

    // =======================
    // DOM ELEMENTS
    // =======================
    const firmsTableBody = document.querySelector('#firms-table tbody');
    const challengesTableBody = document.querySelector('#challenges-table tbody');
    const offersTableBody = document.querySelector('#offer-table tbody');
    const logoSlideTrack = document.getElementById('logo-track');

    const searchInput = document.getElementById('firm-search');

    let allFirmsData = [];
    let currentAssetFilter = 'CFD';

    // =======================
    // INIT
    // =======================
    init();

    function init() {
        Promise.all([
            fetch('/api/firms').then(r => r.json()),
            fetch('/static/data/challenges.json').then(r => r.json()),
            fetch('/static/data/offers.json').then(r => r.json()).catch(() => [])
        ])
            .then(([firms, challenges, offers]) => {
                allFirmsData = firms;

                populateFilters(firms);


                // Default 'CFD' Active State
                const cfdBtn = document.querySelector('.filter-asset-btn[data-asset="CFD"]');
                if (cfdBtn) cfdBtn.classList.add('active');

                filterFirms(); // Renders with default filter

                renderLogoSlider(firms);
                renderChallenges(challenges);
            })
            .catch(err => console.error('Error loading data:', err));

        setupEventListeners();
    }

    // =======================
    // EVENT LISTENERS
    // =======================
    function setupEventListeners() {

        // Tabs
        const tabButtons = document.querySelectorAll('.pricing-btn[data-table]');
        const tables = {
            firms: document.getElementById('firms-table'),
            challenges: document.getElementById('challenges-table'),
            offer: document.getElementById('offer-table'),
            reviews: document.getElementById('reviews-table')
        };

        tabButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                tabButtons.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');

                Object.values(tables).forEach(t => t && (t.style.display = 'none'));

                const key = btn.dataset.table;
                if (tables[key]) tables[key].style.display = 'block';

                // Toggle Filters Visibility
                // We hide Asset Buttons and Filters container if NOT on 'firms' tab
                const assetButtons = document.getElementById('asset-class-buttons');
                const filtersContainer = document.querySelector('.filters-container');

                const shouldShow = key === 'firms' || key === 'reviews' || key === 'challenges';
                const displayStyle = shouldShow ? '' : 'none';

                if (assetButtons) assetButtons.style.display = displayStyle;
                if (filtersContainer) filtersContainer.style.display = displayStyle;

                // Force re-render for the active table
                filterFirms();
            });
        });


        // Filters (null-safe)
        searchInput && searchInput.addEventListener('input', filterFirms);


        // Asset Filters
        const assetBtns = document.querySelectorAll('.filter-asset-btn');
        assetBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                // Toggle active state
                if (btn.classList.contains('active')) {
                    btn.classList.remove('active');
                    currentAssetFilter = null;
                } else {
                    assetBtns.forEach(b => b.classList.remove('active'));
                    btn.classList.add('active');
                    currentAssetFilter = btn.dataset.asset;
                }
                filterFirms();
            });
        });
    }



    // =======================
    // FILTER DROPDOWNS
    // =======================
    // =======================
    // FILTER POPULATION & LOGIC
    // =======================
    const selectedAssets = new Set();
    const sortSelect = document.getElementById('sort-filter');
    const assetDropdown = document.getElementById('asset-dropdown');
    const assetSelectBtn = document.getElementById('asset-select-btn');

    function populateFilters(data) {
        // Collect unique assets
        const assetsSet = new Set();
        data.forEach(firm => {
            if (firm.assets && firm.assets !== '-') {
                firm.assets.split(',').forEach(a => assetsSet.add(a.trim()));
            }
        });

        if (assetDropdown) {
            assetDropdown.innerHTML = '';
            [...assetsSet].sort().forEach(asset => {
                const label = document.createElement('label');
                label.className = 'asset-option';

                const checkbox = document.createElement('input');
                checkbox.type = 'checkbox';
                checkbox.value = asset;
                checkbox.addEventListener('change', (e) => {
                    if (e.target.checked) selectedAssets.add(asset);
                    else selectedAssets.delete(asset);

                    updateAssetButtonLabel();
                    filterFirms();
                });

                label.appendChild(checkbox);
                label.appendChild(document.createTextNode(` ${asset}`));
                assetDropdown.appendChild(label);
            });
        }
    }

    function updateAssetButtonLabel() {
        if (!assetSelectBtn) return;
        const count = selectedAssets.size;
        const span = assetSelectBtn.querySelector('span');
        if (count === 0) span.textContent = 'Select Assets';
        else span.textContent = `${count} Asset${count > 1 ? 's' : ''} Selected`;
    }

    // Toggle Dropdown
    if (assetSelectBtn) {
        assetSelectBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            assetDropdown.classList.toggle('show');
            assetSelectBtn.classList.toggle('active');
        });
    }

    // Close dropdown on click outside
    document.addEventListener('click', (e) => {
        if (assetSelectBtn && !assetSelectBtn.contains(e.target) && !assetDropdown.contains(e.target)) {
            assetDropdown.classList.remove('show');
            assetSelectBtn.classList.remove('active');
        }
    });

    // Sort Listener
    if (sortSelect) {
        sortSelect.addEventListener('change', filterFirms);
    }

    function filterFirms() {
        const search = searchInput?.value.toLowerCase() || '';
        const sortValue = sortSelect?.value || 'rank';

        // 1. First, create the "Category Universe" based on Asset Filters
        // We rank firms relative to this universe (CFD vs Futures vs Crypto)
        let categoryFirms = allFirmsData.filter(firm => {
            // Re-creating existing category logic
            let matchesAssetBtn = true;
            if (currentAssetFilter === 'CFD') matchesAssetBtn = firm.assets && (firm.assets.includes('FX') || firm.assets.includes('CFD'));
            else if (currentAssetFilter === 'Futures') matchesAssetBtn = firm.assets && firm.assets.includes('Futures');
            else if (currentAssetFilter === 'Crypto') matchesAssetBtn = firm.assets ? firm.assets.trim() === 'Crypto' : false;

            // Dropdown Multiselect Logic
            let matchesAssets = true;
            if (selectedAssets.size > 0) {
                const firmAssets = firm.assets ? firm.assets.split(',').map(s => s.trim()) : [];
                matchesAssets = [...selectedAssets].every(sel => firmAssets.includes(sel));
            }

            return matchesAssetBtn && matchesAssets;
        });

        // 2. Assign Dynamic Rank based on Performance (Rating -> Reviews)
        // Clone array to sort without affecting original order if needed, or just sort logic
        // We sort by Rating Desc, then Reviews Desc
        categoryFirms.sort((a, b) => {
            if (b.rating !== a.rating) return b.rating - a.rating;
            return (b.reviews || 0) - (a.reviews || 0);
        });

        // Assign Rank (1-based)
        categoryFirms.forEach((firm, index) => {
            firm.dynamicRank = index + 1;
        });

        // 3. Now apply Search Filter on this ranked list
        let finalDisplay = categoryFirms.filter(firm => {
            return firm.name.toLowerCase().includes(search);
        });

        // 4. Finally, apply User Sort preference
        finalDisplay.sort((a, b) => {
            if (sortValue === 'rank') return a.dynamicRank - b.dynamicRank;
            if (sortValue === 'rating_desc') return b.rating - a.rating;
            if (sortValue === 'rating_asc') return a.rating - b.rating;
            if (sortValue === 'name_asc') return a.name.localeCompare(b.name);
            if (sortValue === 'name_desc') return b.name.localeCompare(a.name);
            return 0;
        });

        // Check which tab is active to decide what to render
        const activeTabBtn = document.querySelector('.pricing-btn[data-table].active');
        const activeTableKey = activeTabBtn ? activeTabBtn.dataset.table : 'firms';

        if (activeTableKey === 'reviews') {
            renderReviewsTable(finalDisplay);
        } else {
            renderFirms(finalDisplay);
        }
    }

    // =======================
    // RENDER FIRMS
    // =======================
    function renderFirms(data) {
        if (!firmsTableBody) return;

        firmsTableBody.innerHTML = '';

        if (!data.length) {
            firmsTableBody.innerHTML =
                `<tr><td colspan="11" style="text-align:center; padding:40px;">No firms found</td></tr>`;
            return;
        }

        data.forEach(firm => {
            const tr = document.createElement('tr');
            tr.style.cursor = 'pointer';

            tr.addEventListener('click', () => {
                window.location.href = `/firm/${encodeURIComponent(firm.name)}`;
            });

            const logoPath = firm.logo || '';

            // Generate Stars
            const numScore = parseFloat(firm.rating) || 0;
            const fullStars = Math.floor(numScore);
            const hasHalf = numScore % 1 >= 0.5;
            const emptyStars = 5 - fullStars - (hasHalf ? 1 : 0);
            let starHtml = '';
            for (let i = 0; i < fullStars; i++) starHtml += '<i class="fa-solid fa-star"></i>';
            if (hasHalf) starHtml += '<i class="fa-solid fa-star-half-stroke"></i>';
            for (let i = 0; i < emptyStars; i++) starHtml += '<i class="fa-regular fa-star" style="opacity:0.3"></i>';

            // Helper: Country Code Map (Partial)
            const getCountryCode = (c) => {
                if (!c) return 'un';
                const lower = c.toLowerCase();
                if (lower.includes('uae') || lower.includes('arab')) return 'ae';
                if (lower.includes('uk') || lower.includes('kingdom') || lower.includes('britain')) return 'gb';
                if (lower.includes('usa') || lower.includes('america') || lower.includes('states')) return 'us';
                if (lower.includes('cyprus')) return 'cy';
                if (lower.includes('vanuatu')) return 'vu';
                if (lower.includes('lucia')) return 'lc';
                if (lower.includes('africa')) return 'za';
                if (lower.includes('czech')) return 'cz';
                return 'un';
            };
            const cCode = getCountryCode(firm.country);

            tr.innerHTML = `
                <td>
                    <div class="firm-cell">
                        <img src="${logoPath}" class="firm-logo-img"
                             onerror="this.style.display='none'; this.nextElementSibling.style.display='flex'">
                        <div class="firm-logo-img"
                             style="display:none; background:#eee; justify-content:center; align-items:center; font-weight:bold;">
                             ${firm.name.charAt(0)}
                        </div>
                        <div class="firm-info-col">
                            <div class="firm-name">${firm.name}</div>
                        </div>
                    </div>
                </td>
                <td>
                    <div class="rank-review-cell">
                        <div class="rating-badge-large">${firm.rating}</div>
                        <div class="stars-row">${starHtml}</div>
                        <div class="review-count-text">${firm.reviews?.toLocaleString() || 0} reviews</div>
                    </div>
                </td>
                <td>
                    <div class="country-cell">
                        <img src="https://flagcdn.com/24x18/${cCode}.png" alt="${firm.country}">
                        <span class="country-code">${cCode.toUpperCase()}</span>
                    </div>
                </td>
                <td>
                    <div class="years-circle">
                        <svg viewBox="0 0 36 36" class="circular-chart">
                            <path class="circle-bg" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
                            <path class="circle" stroke-dasharray="${Math.min((firm.years / 10) * 100, 100)}, 100" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
                            <text x="18" y="20.35" class="percentage">${firm.years}</text>
                        </svg>
                    </div>
                </td>
                <td><div class="assets-cell">${renderAssets(firm.assets)}</div></td>
                <td>${renderPlatforms(firm.platforms)}</td>
                <td>
                    <div class="allocation-cell">
                        <div class="allocation-val">${firm.max_allocation}</div>
                    </div>
                </td>
                <td>${renderPromo(firm)}</td>
            `;

            firmsTableBody.appendChild(tr);
        });
    }

    function renderPromo(firm) {
        // Use real promo data if available (injected by backend)
        const percent = firm.promo_title || '10% OFF'; // Fallback
        const code = firm.promo_code || null;

        if (code) {
            return `
                <div class="promo-cell">
                    <div class="promo-card">
                        <div class="promo-top">${percent}</div>
                        <div class="promo-bottom" onclick="event.stopPropagation(); copyCode(this, '${code}')">
                            <span>${code}</span>
                            <i class="fa-regular fa-copy"></i>
                        </div>
                    </div>
                </div>
            `;
        } else {
            return `
                <div class="promo-cell">
                    <div class="promo-card simple">
                        <div class="promo-single">${percent}</div>
                    </div>
                </div>
            `;
        }
    }

    // Assign to window for onclick access
    window.copyCode = function (el, code) {
        navigator.clipboard.writeText(code).then(() => {
            const original = el.innerHTML;
            el.innerHTML = '<span>Copied!</span> <i class="fa-solid fa-check"></i>';
            setTimeout(() => {
                el.innerHTML = original;
            }, 2000);
        });
    };

    function renderAssets(assetsStr) {
        if (!assetsStr || assetsStr === '-') return '-';

        // Handle comma separated or single words
        const list = assetsStr.split(',').map(s => s.trim()).filter(s => s);

        return list.map(item => `<span class="asset-pill">${item}</span>`).join('');
    }

    function renderPlatforms(platforms) {
        if (!platforms) return '';

        const platformMap = {
            'MT4': '/static/assets/mt5.webp',
            'MT5': '/static/assets/mt5.webp',
            'cTrader': '/static/assets/C trader.png',
            'MatchTrader': '/static/assets/Match trader.webp',
            'Match Trader': '/static/assets/Match trader.webp',
            'DXTrade': '/static/assets/dx traderpng.png',
            'DX Trade': '/static/assets/dx traderpng.png',
            'TradeLocker': '/static/assets/Tradelocker.webp',
            'Bybit': '/static/assets/bybit.png',
            'Tradovate': '/static/assets/tradovate.png',
            'Quantower': '/static/assets/quant power.png',
            'Project X': '/static/assets/project x.png',
            'ProjectX': '/static/assets/project x.png',
            'TopstepX': '/static/assets/top_x.png',
            'Rithmic': '/static/assets/rithmic_logo.jpg',
            'Tickblaze': '/static/assets/tickblaze.jpg',
            'NinjaTrader': '/static/assets/Ninja trader.png',
            'EdgeProX': '/static/assets/edge-prox-logo_2_2_1_1.webp',
            'MotiveWave': '/static/assets/motive wave.png'
        };

        const list = platforms.split(',').map(p => p.trim());

        // If both MT4 and MT5 are present, keep only MT5
        let finalPlatforms = list;
        if (list.includes('MT5') && list.includes('MT4')) {
            finalPlatforms = list.filter(p => p !== 'MT4');
        }

        const platformsHtml = finalPlatforms.map(p => {
            const icon = platformMap[p];
            return icon
                ? `<img src="${icon}" class="platform-icon" title="${p}">`
                : `<span class="platform-text">${p}</span>`;
        }).join('');

        return `<div class="platforms-cell">${platformsHtml}</div>`;
    }

    // =======================
    // RENDER CHALLENGES
    // =======================
    function renderChallenges(data) {
        if (!challengesTableBody) return;

        challengesTableBody.innerHTML = '';

        data.forEach(c => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${c.firmName}</td>
                <td>${c.steps} Step</td>
                <td>${c.accountSizeK}</td>
                <td style="color:#00f3ff">${c.profitTargetPercent}%</td>
                <td>${c.dailyLossLimitPercent}%</td>
                <td>${c.maxLossLimitPercent}%</td>
                <td>${c.profitSplitPercent}%</td>
                <td style="font-weight:bold;">$${c.price}</td>
                <td><button class="btn pricing-btn" style="font-size:0.8rem;">View</button></td>
            `;
            challengesTableBody.appendChild(tr);
        });
    }

    // =======================
    // RENDER LOGO SLIDER
    // =======================
    function renderLogoSlider(data) {
        if (!logoSlideTrack) return;

        logoSlideTrack.innerHTML = '';

        // Double the data to ensure smooth infinite loop if not enough items
        // Or just duplicate enough times to fill width
        const sliderContent = [...data, ...data];

        sliderContent.forEach(firm => {
            const div = document.createElement('div');
            div.className = 'logo-slide-item';

            const logoPath = firm.logo || '';

            // Using error handling to hide broken images so they don't break the layout
            div.innerHTML = `
                <a href="/firm/${encodeURIComponent(firm.name)}" style="display:flex; justify-content:center; align-items:center; width:100%; height:100%;">
                    <img src="${logoPath}" alt="${firm.name}" 
                        onerror="this.closest('.logo-slide-item').style.display='none'">
                </a>
            `;

            logoSlideTrack.appendChild(div);
        });
    }

    // =======================
    // RENDER REVIEWS TABLE
    // =======================
    function renderReviewsTable(data) {
        const reviewsTableBody = document.querySelector('#reviews-table tbody');
        if (!reviewsTableBody) return;

        reviewsTableBody.innerHTML = '';

        if (!data.length) {
            reviewsTableBody.innerHTML =
                `<tr><td colspan="8" style="text-align:center; padding:40px;">No reviews found</td></tr>`;
            return;
        }

        data.forEach(firm => {
            const tr = document.createElement('tr');

            // Helper to generate Star Pill HTML
            const generateStarPill = (score) => {
                const numScore = parseFloat(score) || 0;
                const fullStars = Math.floor(numScore);
                const hasHalf = numScore % 1 >= 0.5;
                const emptyStars = 5 - fullStars - (hasHalf ? 1 : 0);

                let starHtml = '';
                for (let i = 0; i < fullStars; i++) starHtml += '<i class="fa-solid fa-star"></i>';
                if (hasHalf) starHtml += '<i class="fa-solid fa-star-half-stroke"></i>';
                for (let i = 0; i < emptyStars; i++) starHtml += '<i class="fa-regular fa-star" style="opacity:0.3"></i>';

                return `
                    <div class="star-rating-pill">
                        <span class="rating-number">${numScore.toFixed(1)}</span>
                        <div class="rating-stars">${starHtml}</div>
                    </div>
                `;
            };

            const logoPath = firm.logo || '';

            tr.innerHTML = `
                <td>
                     <div class="firm-cell">
                        <img src="${logoPath}" class="firm-logo-img" style="width: 38px; height: 38px; border-radius: 10px; margin-right: 12px; box-shadow: 0 4px 10px rgba(0,0,0,0.3);"
                             onerror="this.style.display='none'">
                        <div class="firm-name" style="font-size: 0.95rem; letter-spacing: 0.5px;">${firm.name}</div>
                    </div>
                </td>
                <td>
                    <div style="display: flex; align-items: center; gap: 12px;">
                        <div style="font-weight: 700; color: #fff; min-width: 40px;">${firm.reviews?.toLocaleString() || 0}</div>
                        <div class="review-progress-container">
                            <div class="review-progress-bar" style="width: ${Math.min((firm.reviews / 5000) * 100, 100)}%;"></div>
                        </div>
                    </div>
                </td>
                <td>${generateStarPill(firm.rating_conditions)}</td>
                <td>${generateStarPill(firm.rating_support)}</td>
                <td>${generateStarPill(firm.rating_dashboard)}</td>
                <td>${generateStarPill(firm.rating_payout)}</td>
                <td>
                    <div class="rank-score-badge">${firm.rating || '0.0'}</div>
                </td>
                <td>
                    <button class="btn btn-view-reviews"
                        onclick="window.location.href='/firm/${encodeURIComponent(firm.name)}/reviews'">
                        View Reviews
                    </button>
                </td>
            `;
            reviewsTableBody.appendChild(tr);
        });
    }

});
