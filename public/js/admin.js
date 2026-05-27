document.addEventListener('DOMContentLoaded', () => {
  // Elements
  const loginOverlay = document.getElementById('loginOverlay');
  const loginForm = document.getElementById('loginForm');
  const adminPass = document.getElementById('adminPass');
  const loginSubmitBtn = document.getElementById('loginSubmitBtn');
  const dashboardPanel = document.getElementById('dashboardPanel');
  const logoutBtn = document.getElementById('adminLogoutBtn');

  // Booking table body
  const bookingsTableBody = document.getElementById('bookingsTableBody');

  // HUD stats
  const statTotal = document.getElementById('statTotal');
  const statConfirmed = document.getElementById('statConfirmed');
  const statPending = document.getElementById('statPending');
  const statCancelled = document.getElementById('statCancelled');

  // Token session State
  let adminToken = localStorage.getItem('adminToken') || '';

  // ==========================================================================
  // 1. Session Verification on boot
  // ==========================================================================
  const verifySession = async () => {
    if (!adminToken) {
      revealLogin();
      return;
    }

    try {
      const response = await fetch('/api/admin/verify', {
        headers: { 'Authorization': `Bearer ${adminToken}` }
      });
      const json = await response.json();

      if (response.ok && json.success) {
        revealDashboard();
      } else {
        throw new Error('Session expired');
      }
    } catch (error) {
      console.warn('Session verification failed, prompting login:', error);
      localStorage.removeItem('adminToken');
      adminToken = '';
      revealLogin();
    }
  };

  const revealLogin = () => {
    loginOverlay.classList.remove('hidden');
    dashboardPanel.style.display = 'none';
    logoutBtn.style.display = 'none';
  };

  const revealDashboard = () => {
    loginOverlay.classList.add('hidden');
    dashboardPanel.style.display = 'block';
    logoutBtn.style.display = 'inline-block';
    loadBookingsData();
  };

  // ==========================================================================
  // 2. Login Form Submit Handler
  // ==========================================================================
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const password = adminPass.value;

    loginSubmitBtn.disabled = true;
    loginSubmitBtn.textContent = 'Unveiling...';

    try {
      const response = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password })
      });

      const json = await response.json();

      if (response.ok && json.success) {
        adminToken = json.token;
        localStorage.setItem('adminToken', adminToken);
        adminPass.value = '';
        revealDashboard();
      } else {
        throw new Error(json.error || 'Incorrect security credentials');
      }
    } catch (error) {
      alert(error.message);
    } finally {
      loginSubmitBtn.disabled = false;
      loginSubmitBtn.textContent = 'Unveil Dashboard';
    }
  });

  // ==========================================================================
  // 3. Logout Handler
  // ==========================================================================
  logoutBtn.addEventListener('click', () => {
    localStorage.removeItem('adminToken');
    adminToken = '';
    revealLogin();
  });

  // ==========================================================================
  // 4. Fetch Bookings Feed and Populate Tables/HUD
  // ==========================================================================
  const loadBookingsData = async () => {
    bookingsTableBody.innerHTML = '<tr><td colspan="8" style="text-align: center; padding: 40px; color: var(--gold-primary);">Retrieving logs...</td></tr>';

    try {
      const response = await fetch('/api/bookings', {
        headers: { 'Authorization': `Bearer ${adminToken}` }
      });
      const json = await response.json();

      if (response.ok && json.success) {
        populateDashboard(json.data || []);
      } else {
        throw new Error(json.error || 'Access denied');
      }
    } catch (error) {
      console.error('Error fetching bookings:', error);
      bookingsTableBody.innerHTML = `<tr><td colspan="8" style="text-align: center; padding: 40px; color: #f5848e;">Failed to load reservations database: ${error.message}</td></tr>`;
    }
  };

  const populateDashboard = (bookings) => {
    // 4.1 Update HUD Stats counters
    statTotal.textContent = bookings.length;
    statConfirmed.textContent = bookings.filter(b => b.status === 'confirmed').length;
    statPending.textContent = bookings.filter(b => b.status === 'pending').length;
    statCancelled.textContent = bookings.filter(b => b.status === 'cancelled').length;

    // 4.2 Populate table body rows
    if (bookings.length === 0) {
      bookingsTableBody.innerHTML = '<tr><td colspan="8" style="text-align: center; padding: 60px; color: var(--text-muted);">No reservations booked in the system yet.</td></tr>';
      return;
    }

    bookingsTableBody.innerHTML = '';

    bookings.forEach(b => {
      const tr = document.createElement('tr');
      
      const formattedDate = new Date(b.date).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });

      const zoneName = b.zoneName || (b.zone === 'salle' ? 'The Grand Hall' : b.zone === 'jardin' ? 'The Garden of Stars' : 'The Chef\'s Table');
      
      tr.innerHTML = `
        <td class="booking-id">${b.id}</td>
        <td>
          <div style="font-weight: 500;">${b.name}</div>
          <div style="font-size: 0.8rem; color: var(--text-muted);">${b.email}</div>
          <div style="font-size: 0.8rem; color: var(--text-muted);">${b.phone}</div>
        </td>
        <td>
          <div style="font-weight: 500;">${formattedDate}</div>
          <div style="font-size: 0.8rem; color: var(--gold-light);">${b.time}</div>
        </td>
        <td>${b.guests} Guests</td>
        <td>${zoneName}</td>
        <td class="requests-td" title="${b.requests || 'None'}">${b.requests || '—'}</td>
        <td>
          <span class="status-badge ${b.status}" id="badge-${b.id}">${b.status}</span>
        </td>
        <td>
          <select class="status-selector" data-id="${b.id}" id="select-${b.id}">
            <option value="confirmed" ${b.status === 'confirmed' ? 'selected' : ''}>Confirm</option>
            <option value="pending" ${b.status === 'pending' ? 'selected' : ''}>Hold (Pending)</option>
            <option value="seated" ${b.status === 'seated' ? 'selected' : ''}>Seated</option>
            <option value="cancelled" ${b.status === 'cancelled' ? 'selected' : ''}>Cancel</option>
            <option value="declined" ${b.status === 'declined' ? 'selected' : ''}>Decline</option>
          </select>
        </td>
      `;

      bookingsTableBody.appendChild(tr);

      // Attach event listener to status dropdown in row
      const select = tr.querySelector('.status-selector');
      select.addEventListener('change', (e) => updateBookingStatus(b.id, e.target.value));
    });
  };

  // ==========================================================================
  // 5. Asynchronous Seating Status Modifier (PATCH /api/bookings/:id/status)
  // ==========================================================================
  const updateBookingStatus = async (id, status) => {
    const badge = document.getElementById(`badge-${id}`);
    const select = document.getElementById(`select-${id}`);
    
    // Disable temporarily
    select.disabled = true;

    try {
      const response = await fetch(`/api/bookings/${id}/status`, {
        method: 'PATCH',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${adminToken}`
        },
        body: JSON.stringify({ status })
      });

      const json = await response.json();

      if (response.ok && json.success) {
        // Success: visually transition status badge CSS class
        badge.className = `status-badge ${status}`;
        badge.textContent = status;
        
        // Refresh statistics locally without full table rebuild
        const total = parseInt(statTotal.textContent) || 0;
        // Re-read grid to re-calculate stats
        setTimeout(loadBookingsData, 200);
      } else {
        throw new Error(json.error || 'Failed to update reservation status');
      }
    } catch (error) {
      alert(error.message);
      // Reset selector option
      verifySession();
    } finally {
      select.disabled = false;
    }
  };

  // Run on Boot
  verifySession();
});
