document.addEventListener('DOMContentLoaded', () => {

    // --- State & Elements ---
    let currentStep = 1;
    const totalSteps = 4;

    const steps = document.querySelectorAll('.form-step');
    const dots = document.querySelectorAll('.step-dot');
    const nextBtn = document.getElementById('nextBtn');
    const prevBtn = document.getElementById('prevBtn');
    const firmSelect = document.getElementById('firmSelect');
    const submitBtn = document.querySelector('.btn-submit');

    // --- Initialization ---
    const firmSearchInput = document.getElementById('firmSearchInput');
    const firmListItems = document.querySelectorAll('.firm-list-item');
    const filterTabs = document.querySelectorAll('.filter-tab');
    const firmCategoryLabel = document.querySelector('.firm-category-label');
    const firmListContainer = document.getElementById('firmListContainer');

    let currentFilter = 'all';

    // Show/Hide firm list on search input focus
    firmSearchInput.addEventListener('focus', () => {
        firmListContainer.classList.add('active');
    });

    // Hide firm list when clicking outside
    document.addEventListener('click', (e) => {
        const isClickInsideSearch = firmSearchInput.contains(e.target);
        const isClickInsideList = firmListContainer.contains(e.target);

        if (!isClickInsideSearch && !isClickInsideList) {
            firmListContainer.classList.remove('active');
        }
    });

    // Keep list open when clicking inside it
    firmListContainer.addEventListener('click', (e) => {
        e.stopPropagation();
    });

    // Calculate filter counts
    function updateFilterCounts() {
        let forexCount = 0;
        let futuresCount = 0;

        firmListItems.forEach(item => {
            const assets = item.dataset.assets.toLowerCase();
            if (assets.includes('fx') || assets.includes('forex') || assets.includes('metals') || assets.includes('indices') || assets.includes('crypto')) {
                forexCount++;
            }
            if (assets.includes('futures')) {
                futuresCount++;
            }
        });

        document.getElementById('forexCount').textContent = forexCount;
        document.getElementById('futuresCount').textContent = futuresCount;
    }

    updateFilterCounts();

    // Filter tabs functionality
    filterTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            // Update active tab
            filterTabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');

            currentFilter = tab.dataset.filter;

            // Update category label
            if (currentFilter === 'all') {
                firmCategoryLabel.textContent = 'ALL FIRMS';
            } else if (currentFilter === 'forex') {
                firmCategoryLabel.textContent = 'FOREX FIRMS';
            } else if (currentFilter === 'futures') {
                firmCategoryLabel.textContent = 'FUTURES FIRMS';
            }

            // Apply filter
            filterFirmList();
        });
    });

    // Search functionality
    firmSearchInput.addEventListener('input', () => {
        filterFirmList();
    });

    function filterFirmList() {
        const searchTerm = firmSearchInput.value.toLowerCase();

        firmListItems.forEach(item => {
            const firmName = item.dataset.firmName.toLowerCase();
            const assets = item.dataset.assets.toLowerCase();

            // Check search match
            const matchesSearch = firmName.includes(searchTerm);

            // Check filter match
            let matchesFilter = true;
            if (currentFilter === 'forex') {
                matchesFilter = assets.includes('fx') || assets.includes('forex') || assets.includes('metals') || assets.includes('indices') || assets.includes('crypto');
            } else if (currentFilter === 'futures') {
                matchesFilter = assets.includes('futures');
            }

            // Show/hide based on both criteria
            if (matchesSearch && matchesFilter) {
                item.classList.remove('hidden');
            } else {
                item.classList.add('hidden');
            }
        });
    }

    // Firm list item click
    firmListItems.forEach(item => {
        item.addEventListener('click', () => {
            // Remove selection from all items
            firmListItems.forEach(i => i.classList.remove('selected'));

            // Select this item
            item.classList.add('selected');

            // Update hidden input
            firmSelect.value = item.dataset.firmName;

            // Update search input to show selected firm
            firmSearchInput.value = item.dataset.firmName;

            // Deselect top firm chips
            chips.forEach(c => c.classList.remove('selected'));

            // Remove any dynamic chip
            const existingDynamicChip = document.querySelector('.firm-chip.dynamic');
            if (existingDynamicChip) {
                existingDynamicChip.remove();
            }

            // Add selected firm to top firms if not already there
            const firmName = item.dataset.firmName;
            let isInTopFirms = false;
            chips.forEach(c => {
                if (c.dataset.value === firmName) {
                    c.classList.add('selected');
                    isInTopFirms = true;
                }
            });

            // If not in top firms, add it dynamically
            if (!isInTopFirms) {
                const firmChipsContainer = document.querySelector('.top-firms-group .firm-chips');
                const logoSrc = item.querySelector('.firm-list-logo').src;

                const newChip = document.createElement('div');
                newChip.className = 'firm-chip selected dynamic';
                newChip.dataset.value = firmName;
                newChip.innerHTML = `
                    <img src="${logoSrc}" alt="${firmName}">
                    <span>${firmName}</span>
                `;

                firmChipsContainer.appendChild(newChip);
            }

            // Close the firm list after selection
            firmListContainer.classList.remove('active');
        });
    });

    // If firm pre-selected (via query param), update UI
    const preSelectedFirm = firmSelect.value;
    if (preSelectedFirm) {
        firmSearchInput.value = preSelectedFirm;

        // Find and select the firm in the list
        let selectedFirmItem = null;
        firmListItems.forEach(item => {
            if (item.dataset.firmName === preSelectedFirm) {
                item.classList.add('selected');
                selectedFirmItem = item;
            }
        });

        // Check if firm is in top firms and display chip
        if (selectedFirmItem) {
            const chips = document.querySelectorAll('.firm-chip:not(.dynamic)');
            let isInTopFirms = false;

            chips.forEach(c => {
                if (c.dataset.value === preSelectedFirm) {
                    c.classList.add('selected');
                    isInTopFirms = true;
                }
            });

            // If not in top firms, add it dynamically
            if (!isInTopFirms) {
                const firmChipsContainer = document.querySelector('.top-firms-group .firm-chips');
                const logoSrc = selectedFirmItem.querySelector('.firm-list-logo').src;

                const newChip = document.createElement('div');
                newChip.className = 'firm-chip selected dynamic';
                newChip.dataset.value = preSelectedFirm;
                newChip.innerHTML = `
                    <img src="${logoSrc}" alt="${preSelectedFirm}">
                    <span>${preSelectedFirm}</span>
                `;

                firmChipsContainer.appendChild(newChip);
            }
        }
    }

    // --- Navigation Logic ---
    nextBtn.addEventListener('click', () => {
        if (validateStep(currentStep)) {
            if (currentStep < totalSteps) {
                currentStep++;
                updateUI();
            }
        }
    });

    prevBtn.addEventListener('click', () => {
        if (currentStep > 1) {
            currentStep--;
            updateUI();
        }
    });

    function updateUI() {
        // Show/Hide Steps
        steps.forEach(step => {
            step.classList.remove('active');
            if (parseInt(step.dataset.step) === currentStep) {
                step.classList.add('active');
            }
        });

        // Update Dots
        dots.forEach(dot => {
            dot.classList.remove('active');
            if (parseInt(dot.dataset.step) <= currentStep) {
                dot.classList.add('active');
            }
        });

        // Button Visibility
        if (currentStep === 1) prevBtn.style.display = 'none';
        else prevBtn.style.display = 'block';

        if (currentStep === totalSteps) {
            nextBtn.style.display = 'none';
        } else {
            nextBtn.style.display = 'block';
        }
    }

    function validateStep(step) {
        // Step 1: Firm must be selected
        if (step === 1) {
            const val = firmSelect.value;
            const otherCheck = document.getElementById('otherFirmCheck').checked;
            if (!val && !otherCheck) {
                alert("Please select a firm or check 'Other'.");
                return false;
            }
        }

        // Step 2: Account size
        if (step === 2) {
            const form = document.getElementById('reviewForm');
            const accountSize = form.querySelector('input[name="account_size"]').value;
            if (!accountSize.trim()) {
                alert("Please enter your account size.");
                return false;
            }
        }

        // Step 3: Ratings (Optional? Or enforce at least one?)
        // Let's enforce Overall Rating at least.
        if (step === 3) {
            const overall = document.querySelector('input[name="rating"]').value;
            if (overall == "0") {
                alert("Please provide an overall rating.");
                return false;
            }
        }

        return true;
    }


    // --- Interaction Logic ---

    // 1. Firm Chips
    const chips = document.querySelectorAll('.firm-chip');
    chips.forEach(chip => {
        chip.addEventListener('click', () => {
            // Deselect others
            chips.forEach(c => c.classList.remove('selected'));
            // Select this
            chip.classList.add('selected');
            // Update hidden input
            firmSelect.value = chip.dataset.value;
            // Update search input
            firmSearchInput.value = chip.dataset.value;

            // Update firm list selection
            firmListItems.forEach(item => {
                if (item.dataset.firmName === chip.dataset.value) {
                    item.classList.add('selected');
                } else {
                    item.classList.remove('selected');
                }
            });
        });
    });

    // 2. Star Ratings (All Instances)
    const ratingContainers = document.querySelectorAll('.star-rating');

    ratingContainers.forEach(container => {
        const stars = container.querySelectorAll('i');
        const input = container.querySelector('input');

        stars.forEach(star => {
            // Hover Effect
            star.addEventListener('mouseover', () => {
                const val = parseInt(star.dataset.val);
                highlightStars(container, val);
            });

            // Mouse Leave (reset to saved value)
            star.addEventListener('mouseleave', () => {
                const savedVal = parseInt(input.value);
                highlightStars(container, savedVal);
            });

            // Click (Save value)
            star.addEventListener('click', () => {
                const val = parseInt(star.dataset.val);
                input.value = val;
                highlightStars(container, val);

                // If this is a sub-rating, verify if we should auto-update overall?
                // For now, let's just keep them independent to avoid confusion unless requested.
            });
        });
    });

    function highlightStars(container, value) {
        const stars = container.querySelectorAll('i');
        stars.forEach(s => {
            const sVal = parseInt(s.dataset.val);
            if (sVal <= value) {
                s.classList.remove('fa-regular');
                s.classList.add('fa-solid', 'active');
            } else {
                s.classList.remove('fa-solid', 'active');
                s.classList.add('fa-regular');
            }
        });
    }

});
