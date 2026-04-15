// ============================================
// GO FOODIES — Admin Panel JS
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

let adminPin = '';
let currentPinLength = 4;

// ── Initialize ──
document.addEventListener('DOMContentLoaded', async () => {
  try {
    const res = await fetch('/api/admin/pin-length');
    const data = await res.json();
    if (data.length) {
      setPinLength(data.length);
    } else {
      initPinInputs();
    }
  } catch (err) {
    initPinInputs();
  }
  
  initMobileMenu();
  initScrollAnimations();

  // Check if PIN is already cached this session
  const cached = sessionStorage.getItem('adminPin');
  if (cached) {
    adminPin = cached;
    showDashboard();
  }

  // Enter key on inputs
  document.getElementById('stampPhone').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') addStamp();
  });
  document.getElementById('searchPhone').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') searchCustomer();
  });
});

// ── PIN Length Toggle (used in settings only) ──
function setPinLength(len) {
  currentPinLength = len;
  const container = document.getElementById('pinInputs');
  container.innerHTML = '';

  for (let i = 0; i < len; i++) {
    const input = document.createElement('input');
    input.type = 'password';
    input.maxLength = 1;
    input.inputMode = 'numeric';
    input.pattern = '[0-9]';
    if (i === 0) input.autofocus = true;
    container.appendChild(input);
  }

  // Update toggle buttons (only exist in settings)
  const btn4 = document.getElementById('pinLen4');
  const btn6 = document.getElementById('pinLen6');
  if (btn4) btn4.classList.toggle('active', len === 4);
  if (btn6) btn6.classList.toggle('active', len === 6);

  initPinInputs();
  container.querySelector('input')?.focus();
}

// ── PIN Input Logic ──
function initPinInputs() {
  const inputs = document.querySelectorAll('#pinInputs input');
  inputs.forEach((input, i) => {
    input.addEventListener('input', (e) => {
      const val = e.target.value;
      if (val && i < inputs.length - 1) {
        inputs[i + 1].focus();
      }
      if (val && i === inputs.length - 1) {
        setTimeout(verifyPin, 100);
      }
    });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Backspace' && !e.target.value && i > 0) {
        inputs[i - 1].focus();
      }
      if (e.key === 'Enter') {
        verifyPin();
      }
    });
  });
}

// ── Verify PIN ──
async function verifyPin() {
  const inputs = document.querySelectorAll('#pinInputs input');
  const pin = Array.from(inputs).map(i => i.value).join('');

  if (pin.length < currentPinLength) {
    showPinError();
    return;
  }

  try {
    const res = await fetch('/api/admin/verify-pin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin })
    });

    if (res.ok) {
      adminPin = pin;
      sessionStorage.setItem('adminPin', pin);
      showDashboard();
    } else {
      showPinError();
    }
  } catch (err) {
    showToast('Connection error', 'error');
  }
}

function showPinError() {
  const errorEl = document.getElementById('pinError');
  errorEl.style.display = 'block';
  const inputs = document.querySelectorAll('#pinInputs input');
  inputs.forEach(i => {
    i.value = '';
    i.style.borderColor = 'var(--red-primary)';
  });
  inputs[0].focus();
  setTimeout(() => {
    errorEl.style.display = 'none';
    inputs.forEach(i => i.style.borderColor = '');
  }, 2000);
}

// ── Show Dashboard ──
function showDashboard() {
  document.getElementById('pinGate').style.display = 'none';
  document.getElementById('adminDashboard').classList.add('show');
  loadStats();
  loadCustomers();
}

// ── Logout ──
function logout() {
  sessionStorage.removeItem('adminPin');
  adminPin = '';
  document.getElementById('pinGate').style.display = 'flex';
  document.getElementById('adminDashboard').classList.remove('show');
  document.getElementById('settingsPanel').style.display = 'none';
  const inputs = document.querySelectorAll('#pinInputs input');
  inputs.forEach(i => i.value = '');
  if (inputs[0]) inputs[0].focus();
}

// ── Toggle Settings ──
function toggleSettings() {
  const panel = document.getElementById('settingsPanel');
  panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
}

// ── Change PIN ──
async function changePin() {
  const newPin = document.getElementById('newPinInput').value.trim();
  const confirmPin = document.getElementById('confirmPinInput').value.trim();
  const resultBox = document.getElementById('pinChangeResult');

  if (newPin !== confirmPin) {
    resultBox.className = 'result-box show error';
    resultBox.innerHTML = '<strong>❌ PINs do not match!</strong>';
    return;
  }

  if (newPin.length !== 4 && newPin.length !== 6) {
    resultBox.className = 'result-box show error';
    resultBox.innerHTML = '<strong>❌ PIN must be 4 or 6 digits</strong>';
    return;
  }

  if (!/^\d+$/.test(newPin)) {
    resultBox.className = 'result-box show error';
    resultBox.innerHTML = '<strong>❌ PIN must be numbers only</strong>';
    return;
  }

  try {
    const res = await fetch('/api/admin/change-pin', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Admin-Pin': adminPin
      },
      body: JSON.stringify({ newPin })
    });

    let data;
    try {
      const clonedRes = res.clone();
      try {
        data = await res.json();
      } catch (e) {
        const textData = await clonedRes.text();
        console.error("Invalid response from server:", textData);
        resultBox.className = 'result-box show error';
        resultBox.innerHTML = `<strong>❌ Server returned an invalid response. Check console.</strong><br/><small>${textData.substring(0, 100)}</small>`;
        showToast('Server error — invalid response', 'error');
        return;
      }
    } catch (parseErr) {
      resultBox.className = 'result-box show error';
      resultBox.innerHTML = '<strong>❌ Server returned an invalid response</strong>';
      showToast('Server error — invalid response', 'error');
      return;
    }

    if (res.ok) {
      adminPin = newPin;
      currentPinLength = newPin.length;
      setPinLength(newPin.length);
      sessionStorage.setItem('adminPin', newPin);
      resultBox.className = 'result-box show success';
      resultBox.innerHTML = `<strong>✅ ${data.message}</strong>`;
      showToast('PIN updated!', 'success');
      document.getElementById('newPinInput').value = '';
      document.getElementById('confirmPinInput').value = '';
    } else {
      resultBox.className = 'result-box show error';
      resultBox.innerHTML = `<strong>❌ ${data.error || 'Failed to change PIN'}</strong>`;
    }
  } catch (err) {
    resultBox.className = 'result-box show error';
    resultBox.innerHTML = '<strong>❌ Connection error — make sure the server is running</strong>';
    showToast('Connection error — check server', 'error');
  }
}

// ── Load Stats ──
async function loadStats() {
  try {
    const res = await fetch('/api/admin/stats', {
      headers: { 'X-Admin-Pin': adminPin }
    });
    const data = await res.json();
    document.getElementById('statCustomers').textContent = data.totalCustomers || 0;
    document.getElementById('statPurchases').textContent = data.totalPurchases || 0;
    document.getElementById('statRedemptions').textContent = data.totalRedemptions || 0;
    document.getElementById('statReady').textContent = data.readyToRedeem || 0;
  } catch (err) {
    console.error('Failed to load stats:', err);
  }
}

// ── Load Customers ──
async function loadCustomers() {
  try {
    const res = await fetch('/api/admin/customers', {
      headers: { 'X-Admin-Pin': adminPin }
    });
    const data = await res.json();
    const tbody = document.getElementById('customersBody');

    if (!data.customers || data.customers.length === 0) {
      tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; color: var(--text-muted); padding: 30px;">No customers yet. Add a stamp to get started! 🔴</td></tr>';
      return;
    }

    tbody.innerHTML = data.customers.map(c => {
      const stampClass = c.stamps >= 10 ? 'full' : 'partial';
      const lastVisit = new Date(c.lastVisit).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

      let actionCell;
      if (c.canRedeem) {
        const daysLeft = c.daysToRedeem !== null ? ` (${c.daysToRedeem}d left)` : '';
        actionCell = `<button class="redeem-btn-table" onclick="redeemDish('${c.phone}')">🎁 Redeem${daysLeft}</button>`;
      } else if (c.redeemExpired) {
        actionCell = `<span class="text-muted" style="font-size:0.75rem;">⏰ Expired</span>`;
      } else {
        actionCell = `<span class="text-muted" style="font-size:0.8rem;">${c.stamps}/10</span>`;
      }

      return `
        <tr>
          <td>${c.phone}</td>
          <td>${c.name || '—'}</td>
          <td><span class="stamps-badge ${stampClass}">${c.stamps}/10</span></td>
          <td>${c.totalPurchases}</td>
          <td>${c.redemptions}</td>
          <td>${lastVisit}</td>
          <td>${actionCell}</td>
        </tr>
      `;
    }).join('');
  } catch (err) {
    console.error('Failed to load customers:', err);
  }
}

// ── Add Stamp ──
async function addStamp() {
  const phone = document.getElementById('stampPhone').value.trim();
  const name = document.getElementById('stampName').value.trim();
  const resultBox = document.getElementById('stampResult');

  if (!/^[6-9]\d{9}$/.test(phone)) {
    showToast('Enter a valid 10-digit phone number', 'error');
    return;
  }

  try {
    const res = await fetch('/api/admin/add-stamp', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Admin-Pin': adminPin
      },
      body: JSON.stringify({ phone, name })
    });

    const data = await res.json();

    if (res.ok) {
      const member = AKATSUKI_MEMBERS[data.stamps - 1];
      resultBox.className = 'result-box show success';
      resultBox.innerHTML = `
        <strong>✅ ${data.message}</strong>
        <div class="stamp-info">
          <img src="${member.img}" alt="${member.name}">
          <div>
            <strong>${member.name}</strong> unlocked!<br>
            <span class="text-muted">${data.stamps}/10 stamps • ${data.phone}</span>
          </div>
        </div>
      `;
      showToast(data.message, 'success');
      document.getElementById('stampPhone').value = '';
      document.getElementById('stampName').value = '';
      refreshAll();
    } else {
      resultBox.className = 'result-box show error';
      resultBox.innerHTML = `<strong>❌ ${data.error}</strong>`;
      if (data.canRedeem) {
        resultBox.innerHTML += `<br><button class="btn btn-gold btn-small mt-2" onclick="redeemDish('${phone}')">🎁 Redeem Free Dish</button>`;
      }
    }
  } catch (err) {
    showToast('Connection error', 'error');
  }
}

// ── Search Customer ──
async function searchCustomer() {
  const phone = document.getElementById('searchPhone').value.trim();
  const resultBox = document.getElementById('searchResult');

  if (!/^[6-9]\d{9}$/.test(phone)) {
    showToast('Enter a valid 10-digit phone number', 'error');
    return;
  }

  try {
    const res = await fetch(`/api/customer/${phone}`);
    const data = await res.json();

    if (data.found) {
      const stampsDots = AKATSUKI_MEMBERS.map((m, i) => {
        const earned = i < data.stamps;
        return `<span style="display:inline-block; width:24px; height:24px; border-radius:50%; margin:2px; border:2px solid ${earned ? 'var(--red-primary)' : 'var(--border-color)'}; overflow:hidden;">
          <img src="${m.img}" style="width:100%; height:100%; object-fit:cover; filter:${earned ? 'none' : 'grayscale(100%) brightness(0.3)'};">
        </span>`;
      }).join('');

      let validityInfo = '';
      if (data.canRedeem && data.daysToRedeem !== null) {
        validityInfo = `<br><span class="text-gold">🎁 Can redeem! ${data.daysToRedeem} days remaining</span>`;
      } else if (data.redeemExpired) {
        validityInfo = `<br><span class="text-red">⏰ Free dish expired — stamps will reset on next visit</span>`;
      }

      resultBox.className = 'result-box show success';
      resultBox.innerHTML = `
        <strong>📱 ${data.phone}</strong> ${data.name ? ` — ${data.name}` : ''}<br>
        <div class="mt-2">
          <strong class="text-red">${data.stamps}/10</strong> stamps • 
          <strong>${data.totalPurchases}</strong> total visits • 
          <strong>${data.redemptions}</strong> redeemed${validityInfo}
          <div class="mt-2">${stampsDots}</div>
        </div>
        ${data.canRedeem ? `<button class="btn btn-gold btn-small mt-4" onclick="redeemDish('${phone}')">🎁 Redeem Free Dish</button>` : ''}
      `;
    } else {
      resultBox.className = 'result-box show error';
      resultBox.innerHTML = '<strong>No customer found with this number.</strong>';
    }
  } catch (err) {
    showToast('Connection error', 'error');
  }
}

// ── Redeem Free Dish ──
async function redeemDish(phone) {
  if (!confirm(`Redeem FREE Cone Overloaded for ${phone}? Stamps will reset for a new Akatsuki quest!`)) return;

  try {
    const res = await fetch('/api/admin/redeem', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Admin-Pin': adminPin
      },
      body: JSON.stringify({ phone })
    });

    const data = await res.json();

    if (res.ok) {
      showToast('🎉 ' + data.message, 'success');
      refreshAll();
    } else {
      showToast('❌ ' + data.error, 'error');
    }
  } catch (err) {
    showToast('Connection error', 'error');
  }
}

// ── Refresh All ──
function refreshAll() {
  loadStats();
  loadCustomers();
}

// ── Mobile menu ──
function initMobileMenu() {
  const btn = document.getElementById('mobileMenuBtn');
  const links = document.getElementById('navLinks');
  if (btn && links) {
    btn.addEventListener('click', () => {
      links.classList.toggle('show');
      btn.textContent = links.classList.contains('show') ? '✕' : '☰';
    });
  }
}

// ── Toast ──
function showToast(message, type = 'success') {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.className = `toast ${type} show`;
  setTimeout(() => toast.classList.remove('show'), 3000);
}

// ── Scroll Animations ──
function initScrollAnimations() {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      // Add a slight delay to allow the dashboard to render first if it was hidden
      setTimeout(() => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
        }
      }, 50);
    });
  }, { threshold: 0.05 });

  document.querySelectorAll('.fade-up').forEach(el => observer.observe(el));
}
