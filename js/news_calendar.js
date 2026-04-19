document.addEventListener('DOMContentLoaded', () => {
    const tableBody = document.querySelector('#news-table-body');
    const loading = document.querySelector('.loading');
    const timeframeBtns = document.querySelectorAll('.filter-btn');
    const impactBtns = document.querySelectorAll('.impact-filter-btn');
    const currencyFiltersContainer = document.querySelector('#currency-filters');
    const selectAllCurBtn = document.querySelector('#select-all-currencies');
    const clearAllCurBtn = document.querySelector('#clear-all-currencies');

    let allEvents = [];
    let state = {
        timeframe: 'today', // 'today', 'tomorrow', 'week'
        impacts: ['High', 'Medium', 'Low'],
        currencies: []
    };

    // Fetch Data
    fetch('/api/forex-news')
        .then(response => response.json())
        .then(data => {
            // Sort events by date ascending just in case
            allEvents = data.sort((a, b) => new Date(a.date) - new Date(b.date));

            // Initialize unique currencies
            const uniqueCurrencies = [...new Set(data.map(e => e.country))].sort();
            state.currencies = [...uniqueCurrencies];

            renderCurrencyFilters(uniqueCurrencies);
            renderEvents();
            loading.style.display = 'none';
        })
        .catch(err => {
            console.error('Error fetching news:', err);
            loading.innerHTML = '<p>Error loading data. Please try again later.</p>';
        });

    // Timeframe Filter Logic
    timeframeBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            timeframeBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            state.timeframe = btn.dataset.filter;
            renderEvents();
        });
    });

    // Impact Filter Logic
    impactBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const impact = btn.dataset.impact;
            if (state.impacts.includes(impact)) {
                state.impacts = state.impacts.filter(i => i !== impact);
                btn.classList.remove('active');
            } else {
                state.impacts.push(impact);
                btn.classList.add('active');
            }
            renderEvents();
        });
    });

    // Currency Actions
    selectAllCurBtn.addEventListener('click', () => {
        state.currencies = [...new Set(allEvents.map(e => e.country))];
        document.querySelectorAll('.currency-chip').forEach(chip => chip.classList.add('active'));
        renderEvents();
    });

    clearAllCurBtn.addEventListener('click', () => {
        state.currencies = [];
        document.querySelectorAll('.currency-chip').forEach(chip => chip.classList.remove('active'));
        renderEvents();
    });

    function renderCurrencyFilters(currencies) {
        currencyFiltersContainer.innerHTML = '';
        currencies.forEach(currency => {
            const chip = document.createElement('div');
            chip.className = 'currency-chip active';
            chip.textContent = currency;
            chip.dataset.currency = currency;

            chip.addEventListener('click', () => {
                if (state.currencies.includes(currency)) {
                    state.currencies = state.currencies.filter(c => c !== currency);
                    chip.classList.remove('active');
                } else {
                    state.currencies.push(currency);
                    chip.classList.add('active');
                }
                renderEvents();
            });

            currencyFiltersContainer.appendChild(chip);
        });
    }

    function renderEvents() {
        tableBody.innerHTML = '';

        const now = new Date();
        // Reset "Now" to start of day if we want to include earlier events today?
        // User said: "next upcoming data, not the previous data".
        // This implies strictly future events. 
        // But usually for "Today" users might want to see what happened earlier too?
        // "I want to display the next upcoming data, not the previous data" -> Strictly future.

        // Let's filter strictly only future events.

        let filteredEvents = allEvents.filter(e => {
            const eventDate = new Date(e.date);
            return eventDate > now;
        });

        // 1. Timeframe Filtering (after filtering for upcoming)
        // If "Today" is selected, we show remaining events for today.
        // If "Tomorrow", we show events for tomorrow.
        // If "This Week", we show remaining events for this week.

        const today = new Date();
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);

        // Reset times for date comparison (start of day)
        const startOfToday = new Date(today.setHours(0, 0, 0, 0));
        const startOfTomorrow = new Date(tomorrow.setHours(0, 0, 0, 0));
        const endOfTomorrow = new Date(tomorrow.setHours(23, 59, 59, 999));

        // Helper to check same day
        const isSameDay = (d1, d2) =>
            d1.getFullYear() === d2.getFullYear() &&
            d1.getMonth() === d2.getMonth() &&
            d1.getDate() === d2.getDate();

        if (state.timeframe === 'today') {
            filteredEvents = filteredEvents.filter(e => {
                const d = new Date(e.date);
                return isSameDay(d, new Date());
            });
        } else if (state.timeframe === 'tomorrow') {
            // Note: because we filter > now above, assume tomorrow is strictly future which is true.
            filteredEvents = filteredEvents.filter(e => {
                const d = new Date(e.date);
                return isSameDay(d, tomorrow);
            });
        }
        // 'week' implies 'rest of the week' (default behavior since we filter > now). 
        // Ideally we might want to cutoff at end of week?
        // The endpoint returns "this week" data anyway, so no extra upper bound filter needed usually.

        // 2. Impact Filtering
        filteredEvents = filteredEvents.filter(e => state.impacts.includes(e.impact) || e.impact === 'Holiday');

        // 3. Currency Filtering
        filteredEvents = filteredEvents.filter(e => state.currencies.includes(e.country));

        if (filteredEvents.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="7" style="text-align:center; padding: 40px; color: #9ca3af;">No upcoming events match your selected filters.</td></tr>';
            return;
        }

        let currentDateStr = '';

        filteredEvents.forEach(event => {
            const eventDate = new Date(event.date);
            // Format date for separator: "Mon, Jan 12, 2026"
            const dateStr = eventDate.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });

            // Add Date Separator if date changes
            if (dateStr !== currentDateStr) {
                currentDateStr = dateStr;
                const separatorRow = document.createElement('tr');
                separatorRow.innerHTML = `
                    <td colspan="7" style="padding: 0;">
                        <div class="date-separator">${dateStr}</div>
                    </td>
                `;
                tableBody.appendChild(separatorRow);
            }

            const tr = document.createElement('tr');
            tr.className = 'event-row';

            // Impact Class
            let impactClass = 'impact-low';
            if (event.impact === 'High') impactClass = 'impact-high';
            else if (event.impact === 'Medium') impactClass = 'impact-medium';
            else if (event.impact === 'Holiday') impactClass = 'impact-holiday';

            const flagUrl = getFlagUrl(event.country);

            // Format time: "1:30pm"
            const timeStr = eventDate.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true }).toLowerCase();

            tr.innerHTML = `
                <td class="col-time">${timeStr}</td>
                <td class="col-currency">
                    ${flagUrl ? `<img src="${flagUrl}" class="currency-flag" alt="${event.country}">` : ''}
                    ${event.country}
                </td>
                <td class="col-impact"><span class="impact-badge ${impactClass}">${event.impact}</span></td>
                <td class="col-event">${event.title}</td>
                <td class="col-data">${event.previous}</td>
                <td class="col-data">${event.forecast}</td>
                <td class="col-data" style="font-weight: 700;">${event.actual || ''}</td>
            `;

            tableBody.appendChild(tr);
        });
    }

    function getFlagUrl(currencyCode) {
        return `https://flagcdn.com/24x18/${getCountryCode(currencyCode)}.png`;
    }

    function getCountryCode(currency) {
        const map = {
            'USD': 'us', 'EUR': 'eu', 'GBP': 'gb', 'JPY': 'jp', 'AUD': 'au',
            'CAD': 'ca', 'CHF': 'ch', 'CNY': 'cn', 'NZD': 'nz', 'INR': 'in',
            'BRL': 'br', 'SGD': 'sg', 'HKD': 'hk', 'ZAR': 'za', 'RUB': 'ru',
            'TRY': 'tr', 'KRW': 'kr', 'SEK': 'se', 'NOK': 'no', 'MXN': 'mx'
        };
        return map[currency] || 'us';
    }
});
