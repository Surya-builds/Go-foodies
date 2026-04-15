// ============================================
// GO FOODIES — Customer-Facing App JS
// ============================================

const AKATSUKI_MEMBERS = [
  { name: 'Deidara', img: '/assets/stamps/stamp-1.png' },
  { name: 'Sasori', img: '/assets/stamps/stamp-2.png' },
  { name: 'Hidan', img: '/assets/stamps/stamp-3.png' },
  { name: 'Kakuzu', img: '/assets/stamps/stamp-4.png' },
  { name: 'Kisame', img: '/assets/stamps/stamp-5.png' },
  { name: 'Konan', img: '/assets/stamps/stamp-6.png' },
  { name: 'Zetsu', img: '/assets/stamps/stamp-7.png' },
  { name: 'Tobi', img: '/assets/stamps/stamp-8.png' },
  { name: 'Pain', img: '/assets/stamps/stamp-9.png' },
  { name: 'Itachi', img: '/assets/stamps/stamp-10.png' }
];

// ── Initialize ──
document.addEventListener('DOMContentLoaded', () => {
  initStampsGrid();
  initNavbar();
  initMobileMenu();
  initSmoothScroll();
  initScrollAnimations();

  // Allow Enter key on phone input
  document.getElementById('phoneInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') checkStamps();
  });
});

// ── Stamps Grid ──
function initStampsGrid() {
  const grid = document.getElementById('stampsGrid');
  grid.innerHTML = '';
  AKATSUKI_MEMBERS.forEach((member, i) => {
    const slot = document.createElement('div');
    slot.className = 'stamp-slot';
    slot.id = `stamp-${i + 1}`;
    slot.innerHTML = `
      <span class="stamp-number">${i + 1}</span>
      <img src="${member.img}" alt="${member.name}" class="stamp-img" loading="lazy">
      <span class="stamp-name">${member.name}</span>
    `;
    grid.appendChild(slot);
  });
}

// ── Check Stamps ──
async function checkStamps() {
  const phone = document.getElementById('phoneInput').value.trim();
  const btn = document.getElementById('checkStampsBtn');

  if (!/^[6-9]\d{9}$/.test(phone)) {
    showToast('Please enter a valid 10-digit phone number', 'error');
    return;
  }

  btn.innerHTML = '<span class="loading"></span>';
  btn.disabled = true;

  try {
    const res = await fetch(`/api/customer/${phone}`);
    const data = await res.json();

    // Reset all stamps
    document.querySelectorAll('.stamp-slot').forEach(s => s.classList.remove('earned'));

    if (data.found) {
      // Animate stamps one by one
      for (let i = 0; i < data.stamps; i++) {
        setTimeout(() => {
          const stampEl = document.getElementById(`stamp-${i + 1}`);
          stampEl.classList.add('earned');
          stampEl.classList.add('stamp-pop');
          
          // Trigger Genjutsu on final 10th stamp
          if (data.stamps === 10 && i === 9) {
            triggerGenjutsu();
          }
        }, i * 250);
      }

      // Show reward message
      const msgEl = document.getElementById('rewardMessage');
      if (data.canRedeem) {
        const daysLeft = data.daysToRedeem !== null ? data.daysToRedeem : 7;
        msgEl.className = 'reward-message show can-redeem';
        msgEl.innerHTML = `
          🎉 <strong>ALL 10 AKATSUKI MEMBERS COLLECTED!</strong><br>
          You've earned a <strong>FREE Cone Overloaded!</strong><br>
          Show this to the counter to redeem.<br>
          <span class="validity-countdown">⏰ ${daysLeft} day${daysLeft !== 1 ? 's' : ''} remaining to redeem!</span>
        `;
      } else if (data.redeemExpired) {
        msgEl.className = 'reward-message show progress';
        msgEl.innerHTML = `
          ⏰ <strong>Free dish expired!</strong> Your 7-day window has passed.<br>
          Don't worry — your stamps have been reset. Start a <strong>new Akatsuki quest!</strong> 🔴
        `;
      } else {
        msgEl.className = 'reward-message show progress';
        msgEl.innerHTML = `
          <strong>${data.stamps}/10</strong> stamps collected • 
          <strong>${10 - data.stamps}</strong> more to go! 
          ${data.stamps > 0 ? `<br>Last unlocked: <span class="text-red">${AKATSUKI_MEMBERS[data.stamps - 1].name}</span>` : ''}
          <br><span class="text-muted" style="font-size:0.85rem;">Total visits: ${data.totalPurchases} • Redeemed: ${data.redemptions} time${data.redemptions !== 1 ? 's' : ''}</span>
          ${data.redemptions > 0 ? `<br><span class="text-muted" style="font-size:0.8rem;">🔄 Current quest: Round ${data.redemptions + 1}</span>` : ''}
        `;
      }
    } else {
      const msgEl = document.getElementById('rewardMessage');
      msgEl.className = 'reward-message show progress';
      msgEl.innerHTML = `No stamps yet! Make your first purchase to start your Akatsuki collection. 🔴`;
    }
  } catch (err) {
    showToast('Connection error. Please try again.', 'error');
  }

  btn.innerHTML = 'Check';
  btn.disabled = false;
}

// ── Navbar scroll effect ──
function initNavbar() {
  const navbar = document.getElementById('navbar');
  window.addEventListener('scroll', () => {
    if (window.scrollY > 50) {
      navbar.classList.add('scrolled');
    } else {
      navbar.classList.remove('scrolled');
    }
  });
}

// ── Mobile menu ──
function initMobileMenu() {
  const btn = document.getElementById('mobileMenuBtn');
  const links = document.getElementById('navLinks');

  btn.addEventListener('click', () => {
    links.classList.toggle('show');
    btn.textContent = links.classList.contains('show') ? '✕' : '☰';
  });

  // Close menu on link click
  links.querySelectorAll('a').forEach(a => {
    a.addEventListener('click', () => {
      links.classList.remove('show');
      btn.textContent = '☰';
    });
  });
}

// ── Smooth scroll ──
function initSmoothScroll() {
  document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const target = document.querySelector(link.getAttribute('href'));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });
}

// ── Scroll Animations ──
function initScrollAnimations() {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
      }
    });
  }, { threshold: 0.1 });

  document.querySelectorAll('.fade-up').forEach(el => observer.observe(el));
}

// ── Genjutsu Flash ──
function triggerGenjutsu() {
  const flash = document.createElement('div');
  flash.className = 'genjutsu-flash';
  document.body.appendChild(flash);
  setTimeout(() => flash.remove(), 1500);
}

// ── Toast ──
function showToast(message, type = 'success') {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.className = `toast ${type} show`;
  setTimeout(() => toast.classList.remove('show'), 3000);
}
