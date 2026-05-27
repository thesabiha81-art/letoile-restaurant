document.addEventListener('DOMContentLoaded', () => {
  // Page Elements
  const menuGrid = document.getElementById('menuGrid');
  const searchInput = document.getElementById('menuSearch');
  const tabButtons = document.querySelectorAll('.filter-tab');
  const dietaryCheckboxes = document.querySelectorAll('.dietary-checkbox');

  // Page State
  let menuItems = [];
  let activeCategory = 'all';
  let activeDietary = [];
  let searchQuery = '';

  // Standard Unsplash fallbacks based on category to keep absolute premium aesthetics
  const FALLBACK_IMAGES = {
    appetizers: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=600&q=80',
    mains: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80',
    desserts: 'https://images.unsplash.com/photo-1551024601-bec78aea704b?auto=format&fit=crop&w=600&q=80',
    drinks: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=600&q=80'
  };

  // ==========================================================================
  // 1. Fetch Menu Data from Backend API
  // ==========================================================================
  const fetchMenu = async () => {
    try {
      const response = await fetch('/api/menu');
      if (!response.ok) throw new Error('API server returned an error code');
      
      const json = await response.json();
      if (json.success && json.data) {
        menuItems = json.data;
        renderMenu();
      } else {
        showErrorState('Failed to load menu data. Please try again.');
      }
    } catch (error) {
      console.error('Error retrieving L\'Étoile menu:', error);
      showErrorState('Apologies. Our system is currently undergoing fine adjustment. Please refresh or contact our Concierge.');
    }
  };

  // ==========================================================================
  // 2. Render Card Grid with Fading Animations
  // ==========================================================================
  const renderMenu = () => {
    // 2.1 Filter logic
    const filteredItems = menuItems.filter(item => {
      // Category filter
      const matchesCategory = activeCategory === 'all' || item.category === activeCategory;

      // Dietary tags filter (item must satisfy ALL selected checkboxes)
      const matchesDietary = activeDietary.every(diet => item.dietary && item.dietary.includes(diet));

      // Search query filter (matches name, description, or tags)
      const query = searchQuery.toLowerCase().trim();
      const matchesSearch = !query || 
        item.name.toLowerCase().includes(query) || 
        item.description.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query);

      return matchesCategory && matchesDietary && matchesSearch;
    });

    // 2.2 Clear grid
    menuGrid.innerHTML = '';

    // 2.3 Render check
    if (filteredItems.length === 0) {
      menuGrid.innerHTML = `
        <div class="no-results">
          <div class="no-results-icon">🍽️</div>
          <h3 style="font-family: var(--font-serif); font-size: 1.4rem; color: var(--gold-light); margin-bottom: 8px;">No Culinary Match Found</h3>
          <p style="font-size: 0.9rem;">Try selecting a different filter or clearing your search term.</p>
        </div>
      `;
      return;
    }

    // 2.4 Append cards with a small delay for smooth entering transitions
    filteredItems.forEach((item, index) => {
      const card = document.createElement('div');
      card.className = 'glass-card menu-card';
      card.style.opacity = '0';
      card.style.transform = 'translateY(15px)';
      card.style.transition = 'all 0.4s cubic-bezier(0.16, 1, 0.3, 1)';
      card.style.transitionDelay = `${index * 30}ms`;

      // Format dietary tags
      const dietaryTagsHTML = item.dietary && item.dietary.length > 0
        ? `<div class="menu-dietary-tags">
            ${item.dietary.map(d => `<span class="menu-dietary-tag">${d}</span>`).join('')}
           </div>`
        : '';

      const featuredTagHTML = item.featured
        ? `<span class="specialty-tag" style="background: linear-gradient(135deg, var(--gold-primary), var(--gold-dark)); color: var(--bg-dark); border-color: var(--gold-primary); font-weight: 600;">Chef's Star</span>`
        : '';

      card.innerHTML = `
        <div class="menu-card-img">
          <img src="${item.image}" alt="${item.name}" onerror="this.onerror=null; this.src='${FALLBACK_IMAGES[item.category] || FALLBACK_IMAGES.appetizers}';">
          ${featuredTagHTML}
        </div>
        <div class="menu-card-content">
          <div class="menu-card-header">
            <h3 class="menu-card-title">${item.name}</h3>
            <span class="menu-card-price">$${item.price}</span>
          </div>
          <p class="menu-card-desc">${item.description}</p>
          ${dietaryTagsHTML}
        </div>
      `;

      menuGrid.appendChild(card);

      // Force reflow and set visible
      requestAnimationFrame(() => {
        setTimeout(() => {
          card.style.opacity = '1';
          card.style.transform = 'translateY(0)';
        }, 50);
      });
    });
  };

  // ==========================================================================
  // 3. Setup Error and Loading fallbacks
  // ==========================================================================
  const showErrorState = (message) => {
    menuGrid.innerHTML = `
      <div style="grid-column: 1 / -1; text-align: center; padding: 60px 20px; border: 1px dashed var(--border-gold); background: var(--glass-bg); border-radius: 4px;">
        <div style="font-size: 2.5rem; color: var(--gold-primary); margin-bottom: 12px;">✨</div>
        <p style="color: var(--text-light); font-size: 1rem; margin-bottom: 16px;">${message}</p>
        <button class="btn btn-outline" onclick="window.location.reload()" style="padding: 10px 20px; font-size: 0.75rem;">Reload Selections</button>
      </div>
    `;
  };

  // ==========================================================================
  // 4. Attach Filtering Listeners
  // ==========================================================================
  
  // 4.1 Search event (debounced slightly to maximize rendering performance)
  let searchTimeout;
  searchInput.addEventListener('input', (e) => {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => {
      searchQuery = e.target.value;
      renderMenu();
    }, 150);
  });

  // 4.2 Category tabs
  tabButtons.forEach(button => {
    button.addEventListener('click', (e) => {
      // Remove active from all
      tabButtons.forEach(btn => btn.classList.remove('active'));
      
      // Set active to clicked
      e.target.classList.add('active');
      
      // Update state & render
      activeCategory = e.target.getAttribute('data-category');
      renderMenu();
    });
  });

  // 4.3 Dietary checkboxes
  dietaryCheckboxes.forEach(checkbox => {
    checkbox.addEventListener('change', () => {
      const activeTags = [];
      dietaryCheckboxes.forEach(cb => {
        if (cb.checked) activeTags.push(cb.value);
      });
      activeDietary = activeTags;
      renderMenu();
    });
  });

  // ==========================================================================
  // Initialization
  // ==========================================================================
  fetchMenu();
});
