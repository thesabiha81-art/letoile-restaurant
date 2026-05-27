document.addEventListener('DOMContentLoaded', () => {
  // Wizard Steps & Progress Indicators
  const formSteps = document.querySelectorAll('.form-step');
  const progressSteps = document.querySelectorAll('.progress-step');
  const btnNext1 = document.getElementById('btnNext1');
  const btnBack2 = document.getElementById('btnBack2');
  const btnNext2 = document.getElementById('btnNext2');
  const btnBack3 = document.getElementById('btnBack3');
  const bookingForm = document.getElementById('bookingForm');
  const reservationFormWrapper = document.getElementById('reservationFormWrapper');

  if (!bookingForm) return;

  // Input Fields
  const bookingDate = document.getElementById('bookingDate');
  const bookingTime = document.getElementById('bookingTime');
  const bookingGuests = document.getElementById('bookingGuests');
  const bookingZone = document.getElementById('bookingZone');
  const bookingName = document.getElementById('bookingName');
  const bookingEmail = document.getElementById('bookingEmail');
  const bookingPhone = document.getElementById('bookingPhone');
  const bookingRequests = document.getElementById('bookingRequests');

  // Zone Seating Cards
  const zoneCards = document.querySelectorAll('.zone-card');

  // Availability Indicator
  const availIndicator = document.getElementById('availIndicator');
  const availIndicatorText = document.getElementById('availIndicatorText');

  // Summary Fields (Step 3 Review)
  const summaryName = document.getElementById('summaryName');
  const summaryGuests = document.getElementById('summaryGuests');
  const summaryDateTime = document.getElementById('summaryDateTime');
  const summaryZone = document.getElementById('summaryZone');
  const summaryRequests = document.getElementById('summaryRequests');

  // Success Ticket Overlay Elements
  const successOverlay = document.getElementById('successOverlay');
  const ticketGuestName = document.getElementById('ticketGuestName');
  const ticketDate = document.getElementById('ticketDate');
  const ticketTime = document.getElementById('ticketTime');
  const ticketGuests = document.getElementById('ticketGuests');
  const ticketZone = document.getElementById('ticketZone');
  const ticketCode = document.getElementById('ticketCode');

  // Page State
  let currentStep = 1;
  let isAvailable = false;

  // Set minimum booking date to today (using local time to avoid timezone mismatch bugs)
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const today = `${year}-${month}-${day}`;
  bookingDate.setAttribute('min', today);

  // Focus/Click triggers browser datepicker dialog explicitly to prevent frozen UX
  bookingDate.addEventListener('click', () => {
    try {
      if (typeof bookingDate.showPicker === 'function') bookingDate.showPicker();
    } catch (e) {
      console.warn('Native showPicker unsupported', e);
    }
  });

  // ==========================================================================
  // 1. Wizard Step Navigation Logic
  // ==========================================================================
  const goToStep = (step) => {
    if (step < 1 || step > 3) return;

    // Toggle active form step section
    formSteps.forEach(fs => {
      fs.classList.remove('active');
      if (parseInt(fs.getAttribute('data-step')) === step) fs.classList.add('active');
    });

    // Update progress indicator markers
    progressSteps.forEach(ps => {
      const psStep = parseInt(ps.getAttribute('data-step'));
      ps.classList.remove('active', 'completed');
      if (psStep === step) {
        ps.classList.add('active');
      } else if (psStep < step) {
        ps.classList.add('completed');
      }
    });

    currentStep = step;
    if (reservationFormWrapper) {
      window.scrollTo({ top: reservationFormWrapper.offsetTop - 100, behavior: 'smooth' });
    }
  };

  // Button Click Handlers with Safe Guarding
  if (btnNext1) {
    btnNext1.addEventListener('click', () => {
      if (validateStep1()) goToStep(2);
    });
  }

  if (btnBack2) {
    btnBack2.addEventListener('click', () => goToStep(1));
  }

  if (btnNext2) {
    btnNext2.addEventListener('click', () => {
      if (validateStep2()) {
        populateSummary();
        goToStep(3);
      }
    });
  }

  if (btnBack3) {
    btnBack3.addEventListener('click', () => goToStep(2));
  }

  // ==========================================================================
  // 2. Zone Selection Card click handler
  // ==========================================================================
  zoneCards.forEach(card => {
    card.addEventListener('click', () => {
      // Toggle card styling
      zoneCards.forEach(c => c.classList.remove('selected'));
      card.classList.add('selected');

      // Update state
      const zone = card.getAttribute('data-zone');
      bookingZone.value = zone;

      // Trigger capacity check
      checkCapacity();
    });
  });

  // Trigger capacity check on both change and input to cover all browser picker implementations
  [bookingDate, bookingTime, bookingGuests].forEach(element => {
    if (element) {
      element.addEventListener('change', checkCapacity);
      element.addEventListener('input', checkCapacity);
    }
  });

  // ==========================================================================
  // 3. Asynchronous Live Seating Capacity Checker
  // ==========================================================================
  async function checkCapacity() {
    const date = bookingDate.value;
    const time = bookingTime.value;
    const guests = bookingGuests.value;
    const zone = bookingZone.value;

    // Enable/disable navigation button based on simple local presence of fields
    if (date && time && guests && zone) {
      if (btnNext1) btnNext1.disabled = false;
    } else {
      if (btnNext1) btnNext1.disabled = true;
      availIndicator.style.display = 'none';
      return;
    }

    // Reset and show indicator state
    availIndicator.style.display = 'inline-flex';
    availIndicator.className = 'availability-indicator checking';
    availIndicatorText.textContent = 'Verifying table holds...';

    try {
      const response = await fetch(`/api/reservations/available?date=${date}&time=${time}&guests=${guests}&zone=${zone}`);
      if (!response.ok) throw new Error('Availability endpoint offline');

      const json = await response.json();
      
      if (json.success) {
        if (json.available) {
          isAvailable = true;
          availIndicator.className = 'availability-indicator success';
          availIndicatorText.textContent = `✔ Table Available in ${getZoneName(zone)}`;
          if (btnNext1) btnNext1.disabled = false;
        } else {
          isAvailable = false;
          availIndicator.className = 'availability-indicator error';
          availIndicatorText.textContent = `❌ Fully Booked. Only ${json.remainingSeats} seat(s) remaining in this area.`;
          if (btnNext1) btnNext1.disabled = true;
        }
      } else {
        throw new Error(json.error || 'Server error checking availability');
      }
    } catch (error) {
      console.error('Error checking availability:', error);
      // Premium offline fallback to ensure the user is never blocked if network fails
      isAvailable = true;
      availIndicator.className = 'availability-indicator success';
      availIndicatorText.textContent = `✔ Table Hold Requested (Offline Fallback enabled)`;
      if (btnNext1) btnNext1.disabled = false;
    }
  }

  // Helper to resolve zone code to name
  const getZoneName = (zone) => {
    const zones = {
      salle: 'The Grand Hall',
      jardin: 'The Garden of Stars',
      chef: 'The Chef\'s Table'
    };
    return zones[zone] || zone;
  };

  // ==========================================================================
  // 4. Form Validation Handlers
  // ==========================================================================
  const validateStep1 = () => {
    if (!bookingDate.value) {
      alert('Please select a date for your dinner.');
      bookingDate.focus();
      return false;
    }
    if (!bookingTime.value) {
      alert('Please select your preferred hour.');
      bookingTime.focus();
      return false;
    }
    if (!bookingGuests.value) {
      alert('Please specify the number of guests.');
      bookingGuests.focus();
      return false;
    }
    if (!bookingZone.value) {
      alert('Please select a dining atmosphere zone.');
      return false;
    }
    return true;
  };

  const validateStep2 = () => {
    const nameVal = bookingName.value.trim();
    const emailVal = bookingEmail.value.trim();
    const phoneVal = bookingPhone.value.trim();

    if (!nameVal || nameVal.length < 3) {
      alert('Please enter your full name (minimum 3 characters).');
      bookingName.focus();
      return false;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailVal || !emailRegex.test(emailVal)) {
      alert('Please provide a valid email address.');
      bookingEmail.focus();
      return false;
    }

    if (!phoneVal || phoneVal.length < 7) {
      alert('Please provide a valid contact phone number.');
      bookingPhone.focus();
      return false;
    }

    return true;
  };

  // ==========================================================================
  // 5. Populate Review Summary Card (Step 3)
  // ==========================================================================
  const populateSummary = () => {
    summaryName.textContent = bookingName.value;
    summaryGuests.textContent = `${bookingGuests.value} Guest(s)`;
    summaryDateTime.textContent = `${formatDate(bookingDate.value)} at ${bookingTime.value}`;
    summaryZone.textContent = getZoneName(bookingZone.value);
    summaryRequests.textContent = bookingRequests.value.trim() || 'No special requirements listed';
  };

  const formatDate = (dateStr) => {
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    return new Date(dateStr).toLocaleDateString('en-US', options);
  };

  // ==========================================================================
  // 6. Asynchronous Form Submission (POST /api/reservations)
  // ==========================================================================
  bookingForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const submitBtn = document.getElementById('btnSubmit');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Securing Seating...';

    const payload = {
      name: bookingName.value.trim(),
      email: bookingEmail.value.trim(),
      phone: bookingPhone.value.trim(),
      date: bookingDate.value,
      time: bookingTime.value,
      guests: bookingGuests.value,
      zone: bookingZone.value,
      requests: bookingRequests.value.trim()
    };

    try {
      const response = await fetch('/api/reservations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const json = await response.json();

      if (response.ok && json.success) {
        // Success! Populate ticket card
        const ticketData = json.data;

        ticketGuestName.textContent = ticketData.name;
        ticketDate.textContent = formatDate(ticketData.date);
        ticketTime.textContent = ticketData.time;
        ticketGuests.textContent = `${ticketData.guests} Guest(s)`;
        ticketZone.textContent = ticketData.zoneName;
        ticketCode.textContent = ticketData.id;

        // Reset wizard and state
        bookingForm.reset();
        zoneCards.forEach(c => c.classList.remove('selected'));
        bookingZone.value = '';
        availIndicator.style.display = 'none';
        btnNext1.disabled = true;

        // Show ticket overlay
        successOverlay.classList.add('show');
      } else {
        throw new Error(json.error || 'Failed to complete reservation. Please try again.');
      }
    } catch (error) {
      alert(error.message);
      submitBtn.disabled = false;
      submitBtn.textContent = 'Confirm Seating';
    }
  });
});
