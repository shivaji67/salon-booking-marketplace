document.addEventListener('DOMContentLoaded', () => {

    // --- 1. Master Mock Database ---
    const salonData = [
        {
            id: "salon_01",
            name: "Elite Grooming",
            area: "Downtown",
            rating: 4.8,
            staff: [
                { id: "st_1", name: "Rahul", rating: 4.9, busySlots: ["2026-04-16T10:00", "2026-04-16T10:30"] },
                { id: "st_2", name: "Amit", rating: 4.7, busySlots: ["2026-04-16T14:00"] }
            ],
            services: [
                { id: "sv_1", name: "Haircut", duration: 30, price: 300 },
                { id: "sv_2", name: "Beard Trim", duration: 30, price: 150 }, // Standardizing intervals to 30m
                { id: "sv_3", name: "Deluxe Facial", duration: 60, price: 500 }
            ]
        },
        {
            id: "salon_02",
            name: "Royal Elements",
            area: "Uptown",
            rating: 4.9,
            staff: [
                { id: "st_3", name: "Vijay", rating: 5.0, busySlots: [] }
            ],
            services: [
                { id: "sv_4", name: "Signature Haircut", duration: 30, price: 400 },
                { id: "sv_5", name: "Hot Towel Shave", duration: 30, price: 200 }
            ]
        }
    ];

    // Global Mock State
    let globalBookings = []; // Simulates our PostgreSQL table
    
    // --- 2. View Routing (Mock SPA) ---
    window.switchView = function(viewId) {
        document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
        document.getElementById(`view-${viewId}`).classList.add('active');
        
        if (viewId === 'user') renderUserDashboard();
        if (viewId === 'owner') renderOwnerDashboard();
    };

    // --- 3. UI Helpers ---
    function renderStars(rating) {
        let stars = '';
        for(let i=1; i<=5; i++) {
            stars += (i <= Math.round(rating)) ? '<i class="fa-solid fa-star"></i>' : '<i class="fa-regular fa-star"></i>';
        }
        return `<span style="color: #D97706; margin-right: 4px;">${stars}</span> ${rating}`;
    }

    // --- 4. Marketplace Rendering ---
    const salonContainer = document.getElementById('salon-container');
    const searchInput = document.getElementById('search-input');
    
    function renderSalons(dataArray) {
        salonContainer.innerHTML = ''; 
        if (dataArray.length === 0) return salonContainer.innerHTML = `<p>No salons found.</p>`;

        dataArray.forEach(salon => {
            const card = document.createElement('div');
            card.className = 'salon-card';
            card.innerHTML = `
                <div class="salon-name">${salon.name}</div>
                <div class="salon-area"><i class="fa-solid fa-location-dot"></i> ${salon.area}</div>
                <div class="salon-meta">
                    <span class="rating">${renderStars(salon.rating)}</span>
                </div>
                <button class="btn-book" onclick="openBookingModal('${salon.id}')">View Services</button>
            `;
            salonContainer.appendChild(card);
        });
    }
    renderSalons(salonData);

    searchInput.addEventListener('input', (e) => {
        const query = e.target.value.toLowerCase().trim();
        const filtered = salonData.filter(s => s.name.toLowerCase().includes(query) || s.area.toLowerCase().includes(query));
        renderSalons(filtered);
    });

    // --- 5. Modal & Booking State Management ---
    let currentSalon = null;
    let selectedStaffId = null;
    let selectedServices = []; // Store full service objects
    let totalDuration = 0;
    let totalPrice = 0;
    let selectedTime = null;

    const modal = document.getElementById('booking-modal');
    const staffSelectContainer = document.getElementById('staff-select-container');
    const serviceCheckboxContainer = document.getElementById('service-checkbox-container');
    const timeSlotsContainer = document.getElementById('time-slots-container');
    const dateInput = document.getElementById('date-input');
    
    const uiDuration = document.getElementById('summary-duration');
    const uiPrice = document.getElementById('summary-price');

    // Init Date Picker
    const defaultDate = new Date();
    dateInput.setAttribute('min', new Date(defaultDate.getTime() - (defaultDate.getTimezoneOffset() * 60000)).toISOString().split('T')[0]);
    dateInput.value = dateInput.getAttribute('min');

    // Triggered when "View Services" is clicked
    window.openBookingModal = function(id) {
        currentSalon = salonData.find(s => s.id === id);
        selectedStaffId = null;
        selectedServices = [];
        totalDuration = 0;
        totalPrice = 0;
        selectedTime = null;
        updateSummaryUI();

        document.getElementById('modal-salon-name').textContent = currentSalon.name;
        document.getElementById('modal-salon-rating').innerHTML = renderStars(currentSalon.rating);

        renderStaffOptions();
        renderServiceCheckboxes();
        timeSlotsContainer.innerHTML = '<p style="grid-column: 1/-1; text-align:center; color:gray; font-size: 0.9rem;">Select Staff and Services first.</p>';

        modal.classList.add('active');
    };

    document.getElementById('close-modal').addEventListener('click', () => modal.classList.remove('active'));

    function updateSummaryUI() {
        uiDuration.textContent = totalDuration;
        uiPrice.textContent = totalPrice;
    }

    function renderStaffOptions() {
        staffSelectContainer.innerHTML = '';
        currentSalon.staff.forEach((staff, index) => {
            // Default select the first staff member
            if(index === 0) selectedStaffId = staff.id;
            
            const div = document.createElement('div');
            div.className = `custom-option ${index === 0 ? 'selected' : ''}`;
            div.innerHTML = `
                <div>
                    <input type="radio" name="staffGroup" value="${staff.id}" ${index === 0 ? 'checked' : ''}>
                    ${staff.name}
                </div>
                <div style="font-size: 0.8rem;">${renderStars(staff.rating)}</div>
            `;
            // Handle custom radio click
            div.addEventListener('click', () => {
                document.querySelectorAll('input[name="staffGroup"]').forEach(r => {
                    r.checked = false;
                    r.parentElement.parentElement.classList.remove('selected');
                });
                div.querySelector('input').checked = true;
                div.classList.add('selected');
                selectedStaffId = staff.id;
                evaluateTimeSlots(); // Re-eval conflicts
            });
            staffSelectContainer.appendChild(div);
        });
    }

    function renderServiceCheckboxes() {
        serviceCheckboxContainer.innerHTML = '';
        currentSalon.services.forEach(service => {
            const div = document.createElement('div');
            div.className = 'custom-option';
            div.innerHTML = `
                <div>
                    <input type="checkbox" value="${service.id}">
                    ${service.name} <span style="color:var(--text-muted); font-size: 0.85rem;">(${service.duration}m)</span>
                </div>
                <span class="info-span">₹${service.price}</span>
            `;
            
            div.addEventListener('click', (e) => {
                if(e.target.tagName === "INPUT") return; // Let default handle native checkbox
                const cb = div.querySelector('input');
                cb.checked = !cb.checked;
                
                // Toggle tracking
                if(cb.checked) {
                    div.classList.add('selected');
                    selectedServices.push(service);
                } else {
                    div.classList.remove('selected');
                    selectedServices = selectedServices.filter(s => s.id !== service.id);
                }

                // Recalculate
                totalDuration = selectedServices.reduce((sum, s) => sum + s.duration, 0);
                totalPrice = selectedServices.reduce((sum, s) => sum + s.price, 0);
                selectedTime = null; // reset time selection
                updateSummaryUI();
                evaluateTimeSlots();
            });
            serviceCheckboxContainer.appendChild(div);
        });
    }

    dateInput.addEventListener('change', evaluateTimeSlots);

    // --- 6. The Concurrency Algorithm ---
    function evaluateTimeSlots() {
        if (!selectedStaffId || selectedServices.length === 0) {
            timeSlotsContainer.innerHTML = '<p style="grid-column: 1/-1; text-align:center; color:gray; font-size: 0.9rem;">Select Staff and Services first.</p>';
            return;
        }

        const dateVal = dateInput.value;
        const staffNode = currentSalon.staff.find(s => s.id === selectedStaffId);
        const bookedISOs = staffNode.busySlots;

        // Generate base slots: 10:00 to 18:00
        const baseSlots = ["10:00", "10:30", "11:00", "11:30", "12:00", "12:30", "13:00", "13:30", "14:00", "14:30", "15:00", "15:30", "16:00", "16:30", "17:00", "17:30"];
        timeSlotsContainer.innerHTML = '';

        const blocksNeeded = Math.ceil(totalDuration / 30); // 45min = 2 blocks

        baseSlots.forEach((timeStr, index) => {
            let isBusy = false;

            // Lookahead loop. If we need 2 blocks, slot[i] and slot[i+1] MUST both be free.
            for(let step = 0; step < blocksNeeded; step++) {
                if (index + step >= baseSlots.length) {
                    // Not enough time left in the day to finish the service
                    isBusy = true; break;
                }
                const targetTime = baseSlots[index + step];
                const compositeIso = `${dateVal}T${targetTime}`;
                if (bookedISOs.includes(compositeIso)) {
                    isBusy = true; break;
                }
            }

            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = `time-slot ${isBusy ? 'status-busy' : ''}`;
            btn.textContent = timeStr;
            btn.disabled = isBusy;

            if(!isBusy) {
                btn.addEventListener('click', () => {
                    document.querySelectorAll('.time-slot').forEach(b => b.classList.remove('active'));
                    btn.classList.add('active');
                    selectedTime = timeStr;
                });
            }
            timeSlotsContainer.appendChild(btn);
        });
    }

    // --- 7. Checkout / Booking Creation ---
    document.getElementById('booking-form').addEventListener('submit', (e) => {
        e.preventDefault();
        if(selectedServices.length === 0) return alert("Select at least one service.");
        if(!selectedTime) return alert("Select an available time slot.");

        const dateVal = dateInput.value;
        const blocksNeeded = Math.ceil(totalDuration / 30);
        const baseSlots = ["10:00", "10:30", "11:00", "11:30", "12:00", "12:30", "13:00", "13:30", "14:00", "14:30", "15:00", "15:30", "16:00", "16:30", "17:00", "17:30"];
        const startIndex = baseSlots.indexOf(selectedTime);

        // 1. Mark slots as busy in our mock DB to prevent next users from double booking
        const staffObj = currentSalon.staff.find(s => s.id === selectedStaffId);
        for(let i=0; i<blocksNeeded; i++) {
            staffObj.busySlots.push(`${dateVal}T${baseSlots[startIndex+i]}`);
        }

        // 2. Create Ticket string representation
        const serviceNames = selectedServices.map(s => s.name).join(", ");
        
        // Push to global mock DB
        globalBookings.push({
            id: 'BK_' + Math.floor(Math.random()*10000),
            salon: currentSalon.name,
            staffName: staffObj.name,
            servicesString: serviceNames,
            date: dateVal,
            time: selectedTime,
            cost: totalPrice
        });

        modal.classList.remove('active');
        showToast("Booking Confirmed!", `Successfully booked ${serviceNames} with ${staffObj.name}.`);
    });

    // --- 8. User Dashboard Rendering ---
    function renderUserDashboard() {
        const container = document.getElementById('user-bookings-container');
        container.innerHTML = '';

        if(globalBookings.length === 0){
            container.innerHTML = `<p style="color:var(--secondary)">You have no upcoming appointments.</p>`;
            return;
        }

        // Map backwards to show newest first!
        [...globalBookings].reverse().forEach(bk => {
            const ticket = document.createElement('div');
            ticket.className = 'booking-ticket';
            ticket.innerHTML = `
                <div class="booking-details">
                    <h4>${bk.salon} - ${bk.servicesString}</h4>
                    <p><i class="fa-regular fa-calendar"></i> ${bk.date} @ ${bk.time}</p>
                    <p><i class="fa-solid fa-user"></i> Professional: ${bk.staffName}</p>
                    <p style="font-size: 0.8rem; margin-top:0.5rem; color: #94A3B8;">Ref: ${bk.id}</p>
                </div>
                <div class="ticket-actions">
                    <span class="ticket-price">₹${bk.cost}</span>
                    <button class="btn-cancel" onclick="alert('In a real app, this would free the slot in the db.')">Cancel</button>
                </div>
            `;
            container.appendChild(ticket);
        });
    }

    // --- 9. Owner Dashboard Rendering ---
    function renderOwnerDashboard() {
        // Find Salon 1 for our demo
        const ownerSalon = salonData[0]; 
        
        // Calculate metrics
        const relatedBookings = globalBookings.filter(b => b.salon === ownerSalon.name);
        const totalRev = relatedBookings.reduce((sum, b) => sum + b.cost, 0);

        document.getElementById('owner-revenue').textContent = `₹${totalRev}`;
        document.getElementById('owner-appointments').textContent = relatedBookings.length;

        const staffWrap = document.getElementById('owner-staff-container');
        staffWrap.innerHTML = '';

        ownerSalon.staff.forEach(staff => {
            const card = document.createElement('div');
            card.className = 'salon-card'; // Reuse styled card
            card.innerHTML = `
                <div class="salon-name">${staff.name}</div>
                <div class="salon-area">Rating: ${renderStars(staff.rating)}</div>
                <div style="margin-top: 1rem; padding-top: 1rem; border-top: 1px solid var(--border);">
                    <p style="font-size: 0.9rem; margin-bottom: 0.5rem;"><strong>Busy Slots:</strong> ${staff.busySlots.length}</p>
                    <button class="btn-outline" style="width: 100%; font-size: 0.9rem;">Mark On Leave</button>
                </div>
            `;
            staffWrap.appendChild(card);
        });
    }

    // --- Utils ---
    function showToast(title, subtitle) {
        const toast = document.getElementById('success-toast');
        toast.querySelector('strong').textContent = title;
        document.getElementById('toast-message').textContent = subtitle;
        toast.classList.add('show');
        setTimeout(() => toast.classList.remove('show'), 4000);
    }
});
