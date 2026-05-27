document.addEventListener('DOMContentLoaded', () => {
  // Elements
  const header = document.getElementById('mainHeader');
  const burgerToggle = document.getElementById('burgerToggle');
  const navMenu = document.getElementById('navMenu');
  const specialtiesGrid = document.getElementById('specialtiesGrid');
  const newsletterForm = document.getElementById('newsletterForm');

  // ==========================================================================
  // 1. Header Scroll Transformation
  // ==========================================================================
  const handleScroll = () => {
    if (window.scrollY > 50) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }
  };

  window.addEventListener('scroll', handleScroll);
  handleScroll(); // Run once at boot

  // ==========================================================================
  // 2. Mobile Menu Drawer Toggle
  // ==========================================================================
  burgerToggle.addEventListener('click', () => {
    burgerToggle.classList.toggle('active');
    navMenu.classList.toggle('open');
  });

  // Close menu when clicking nav links
  const navLinks = document.querySelectorAll('.nav-link');
  navLinks.forEach(link => {
    link.addEventListener('click', () => {
      burgerToggle.classList.remove('active');
      navMenu.classList.remove('open');
    });
  });

  // ==========================================================================
  // 3. Dynamic Featured Menu Selections
  // ==========================================================================
  const loadFeaturedSpecialties = async () => {
    if (!specialtiesGrid) return;
    try {
      const response = await fetch('/api/menu');
      if (!response.ok) throw new Error('Failed to retrieve menu selections');
      
      const json = await response.json();
      if (!json.success || !json.data) return;

      const featuredItems = json.data.filter(item => item.featured).slice(0, 3);
      if (featuredItems.length === 0) return;

      // Clear existing static fallback elements
      specialtiesGrid.innerHTML = '';

      // Populate with dynamic items
      featuredItems.forEach(item => {
        const card = document.createElement('div');
        card.className = 'glass-card specialty-card';
        card.innerHTML = `
          <div class="specialty-card-img">
            <img src="${item.image}" alt="${item.name}" onerror="this.onerror=null; this.src='https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=600&q=80';">
            <span class="specialty-tag">Signature</span>
          </div>
          <div class="specialty-card-content">
            <h3 class="specialty-card-title">${item.name}</h3>
            <p class="specialty-card-desc">${item.description}</p>
            <span class="specialty-card-price">$${item.price}</span>
          </div>
        `;
        specialtiesGrid.appendChild(card);
      });
    } catch (error) {
      console.warn('Could not populate specialties dynamically, keeping fallback cards:', error);
    }
  };

  loadFeaturedSpecialties();

  // ==========================================================================
  // 4. Newsletter Subscription Handling
  // ==========================================================================
  if (newsletterForm) {
    newsletterForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const emailInput = document.getElementById('newsletterEmail');
      const email = emailInput.value;

      if (email) {
        // Build a gorgeous custom styled alert modal dynamically
        const alertBox = document.createElement('div');
        alertBox.style.position = 'fixed';
        alertBox.style.top = '20px';
        alertBox.style.right = '20px';
        alertBox.style.background = 'rgba(13, 13, 18, 0.95)';
        alertBox.style.backdropFilter = 'blur(10px)';
        alertBox.style.border = '1px solid #d4af37';
        alertBox.style.padding = '20px 30px';
        alertBox.style.borderRadius = '4px';
        alertBox.style.color = '#f7f7f9';
        alertBox.style.boxShadow = '0 10px 30px rgba(0,0,0,0.5)';
        alertBox.style.zIndex = '1000';
        alertBox.style.transition = 'all 0.5s ease';
        alertBox.style.opacity = '0';
        alertBox.style.transform = 'translateY(-20px)';

        alertBox.innerHTML = `
          <h5 style="color: #d4af37; font-family: 'Playfair Display', serif; font-size: 1.1rem; margin-bottom: 5px;">Thank you!</h5>
          <p style="font-size: 0.85rem; font-weight: 300;">You have successfully subscribed to L'Étoile's Starlist.</p>
        `;

        document.body.appendChild(alertBox);

        // Animate in
        setTimeout(() => {
          alertBox.style.opacity = '1';
          alertBox.style.transform = 'translateY(0)';
        }, 100);

        // Reset form
        newsletterForm.reset();

        // Animate out and remove
        setTimeout(() => {
          alertBox.style.opacity = '0';
          alertBox.style.transform = 'translateY(-20px)';
          setTimeout(() => alertBox.remove(), 500);
        }, 4000);
      }
    });
  }
});
