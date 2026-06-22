console.log("✅ SafeNet script loaded");
'use strict';

/* ============================================================
   HELPERS
============================================================ */
const $ = id => document.getElementById(id);

const getCookie = name => {
  let cookieValue = null;
  if (document.cookie && document.cookie !== '') {
    const cookies = document.cookie.split(';');
    for (let i = 0; i < cookies.length; i++) {
      const cookie = cookies[i].trim();
      if (cookie.substring(0, name.length + 1) === (name + '=')) {
        cookieValue = decodeURIComponent(cookie.substring(name.length + 1));
        break;
      }
    }
  }
  return cookieValue;
};

const catIcon = c => ({
  accident: "🚗", fire: "🔥", medical: "🏥", women_safety: "🛡️",
  flood: "🌊", earthquake: "⚡", other: "⚠️"
}[c] || "⚠️");

const catLabel = c => ({
  accident: "Accident", fire: "Fire", medical: "Medical Emergency",
  women_safety: "Women Safety", flood: "Flood", earthquake: "Earthquake", other: "Other"
}[c] || c);

const sevLabel = s => ({
  low: "🟢 Low", medium: "🟡 Medium", high: "🟠 High", critical: "🔴 Critical"
}[s] || s);

let toastTimer = null;

/* ============================================================
   TOAST
============================================================ */
function showToast(msg, type = 'success') {
  const toast = $('toast');
  if (!toast) return;
  const icons = { success: '✓', error: '⚠️', info: 'ℹ️' };
  toast.className = 'toast toast-' + type;
  toast.innerHTML = `<span>${icons[type] || ''}</span><span>${msg}</span>`;
  toast.style.display = 'flex';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.style.display = 'none'; }, 3500);
}

/* ============================================================
   SCREEN NAVIGATION (landing / login / register / user)
============================================================ */
function showScreen(screenId) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  const screenMap = {
    landing: 'screen-landing', login: 'screen-login',
    register: 'screen-register', user: 'screen-user', admin: 'screen-admin'
  };
  const el = $(screenMap[screenId] || `screen-${screenId}`);
  if (el) el.classList.add('active');
  window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
}

function scrollToSection(id) {
  const el = document.querySelector(`#${id}`);
  if (el) el.scrollIntoView({ behavior: 'smooth' });
}

/* ============================================================
   PASSWORD VISIBILITY + STRENGTH
============================================================ */
function togglePass(inputId, btn) {
  const inp = $(inputId);
  if (!inp) return;
  if (inp.type === 'password') { inp.type = 'text'; btn.textContent = '🙈'; }
  else { inp.type = 'password'; btn.textContent = '👁️'; }
}

function updateStrength(p) {
  let s = 0;
  if (p.length >= 8) s++;
  if (/[A-Z]/.test(p)) s++;
  if (/[0-9]/.test(p)) s++;
  if (/[^A-Za-z0-9]/.test(p)) s++;

  const colors = ['#E8304A', '#FF6B35', '#F59E0B', '#10B981'];
  const labels = ['Weak', 'Fair', 'Good', 'Strong'];
  [1, 2, 3, 4].forEach(i => {
    const bar = $('sb' + i);
    if (bar) bar.style.background = i <= s ? colors[s - 1] : 'rgba(255,255,255,0.06)';
  });
  const lbl = $('str-label');
  if (lbl) {
    lbl.textContent = p ? (labels[s - 1] || '') : '';
    lbl.style.color = p && s > 0 ? colors[s - 1] : 'var(--dim)';
  }
}

/* ============================================================
   FIELD VALIDATION HELPER (visual error state)
============================================================ */
function flagError(id) {
  const el = $(id);
  if (!el) return;
  el.classList.add('error');
  setTimeout(() => el.classList.remove('error'), 600);
}

/* ============================================================
   REGISTRATION
============================================================ */
function doRegister() {
  const name = $('reg-name')?.value.trim() || '';
  const email = $('reg-email')?.value.trim() || '';
  const pass = $('reg-pass')?.value || '';
  const confirm = $('reg-confirm')?.value || '';
  const errEl = $('reg-error');

  const showErr = (text, fieldId) => {
    if (errEl) { errEl.textContent = text; errEl.style.display = 'block'; }
    if (fieldId) flagError(fieldId);
  };

  if (!name) return showErr('Please enter your full name', 'reg-name');
  if (!email) return showErr('Please enter your email', 'reg-email');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return showErr('Enter a valid email address', 'reg-email');
  if (!pass || pass.length < 6) return showErr('Password must be at least 6 characters', 'reg-pass');
  if (pass !== confirm) return showErr("Passwords don't match", 'reg-confirm');

  if (errEl) errEl.style.display = 'none';

  fetch('/register/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-CSRFToken': getCookie('csrftoken') },
    body: JSON.stringify({ name, email, password: pass })
  })
    .then(res => res.json())
    .then(data => {
      if (data.success) {
        showToast(data.message || 'Registration successful!', 'success');
        setTimeout(() => { window.location.href = data.redirect || '/dashboard/'; }, 1000);
      } else {
        showErr(data.error || 'Registration failed');
      }
    })
    .catch(err => {
      console.error(err);
      showErr('Network error — please try again');
    });
}

/* ============================================================
   LOGIN
============================================================ */
function doLogin() {
  const email = $('login-email')?.value.trim() || '';
  const pass = $('login-pass')?.value || '';
  const errEl = $('login-error');

  const showErr = (text, fieldId) => {
    if (errEl) { errEl.textContent = text; errEl.style.display = 'block'; }
    if (fieldId) flagError(fieldId);
  };

  if (!email) return showErr('Please enter your email', 'login-email');
  if (!pass) return showErr('Please enter your password', 'login-pass');

  if (errEl) errEl.style.display = 'none';

  fetch('/login/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-CSRFToken': getCookie('csrftoken') },
    body: JSON.stringify({ email, password: pass })
  })
    .then(res => res.json())
    .then(data => {
      if (data.success) {
        showToast(data.message || 'Login successful!', 'success');
        setTimeout(() => { window.location.href = data.redirect || '/dashboard/'; }, 800);
      } else {
        showErr(data.error || 'Invalid email or password');
      }
    })
    .catch(err => {
      console.error(err);
      showErr('Network error — please try again');
    });
}

function doLogout() {
  window.location.href = '/logout/';
}

/* ============================================================
   MODAL
============================================================ */
function openModal() {
  const m = $('alert-modal');
  if (m) m.style.display = 'flex';
  autoCaptureLocation();
}
function closeModal() {
  const m = $('alert-modal');
  if (m) m.style.display = 'none';
}
function closeModalOutside(e) {
  if (e.target === e.currentTarget) closeModal();
}

/* ============================================================
   AUTO-CAPTURE LOCATION (silent, on modal open)
   Tries to fill lat/lng automatically so the user doesn't have
   to remember to click "Use my location". Fails silently if
   permission isn't granted — the manual button still works,
   and submitAlert() falls back to a default if both fail.
============================================================ */
function autoCaptureLocation() {
  if (!navigator.geolocation) return;
  if ($('new-lat')?.value && $('new-lng')?.value) return; // already filled

  navigator.geolocation.getCurrentPosition(
    pos => {
      const lat = pos.coords.latitude, lng = pos.coords.longitude;
      if ($('new-lat')) $('new-lat').value = lat.toFixed(6);
      if ($('new-lng')) $('new-lng').value = lng.toFixed(6);
      const status = $('location-status');
      if (status) { status.textContent = `✓ Auto-detected: ${lat.toFixed(4)}, ${lng.toFixed(4)}`; status.style.color = '#10B981'; }
    },
    () => { /* silent — user can still tap "Use my location" or type manually */ },
    { enableHighAccuracy: true, timeout: 6000, maximumAge: 60000 }
  );
}

/* ============================================================
   GEOLOCATION — "Use my location" button
   Fixed: never throws if button/status missing; always falls back.
============================================================ */
function getLocation() {
  const status = $('location-status');
  const setStatus = (text, color) => { if (status) { status.textContent = text; status.style.color = color; } };

  if (!navigator.geolocation) {
    setStatus('Geolocation not supported — enter coordinates manually', '#F59E0B');
    return;
  }

  setStatus('Getting your location…', '#3B82F6');

  navigator.geolocation.getCurrentPosition(
    position => {
      const lat = position.coords.latitude;
      const lng = position.coords.longitude;
      if ($('new-lat')) $('new-lat').value = lat.toFixed(6);
      if ($('new-lng')) $('new-lng').value = lng.toFixed(6);
      setStatus(`✓ Location captured: ${lat.toFixed(4)}, ${lng.toFixed(4)}`, '#10B981');
    },
    error => {
      // Common cause of "location error": permission denied, or page not served over HTTPS/localhost.
      const messages = {
        1: 'Permission denied — allow location access in your browser settings, or enter coordinates manually',
        2: 'Location unavailable right now — enter coordinates manually',
        3: 'Location request timed out — enter coordinates manually'
      };
      setStatus(messages[error.code] || 'Could not get location — enter coordinates manually', '#E8304A');
    },
    { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }
  );
}

/* ============================================================
   PHOTO PREVIEW
============================================================ */
function previewPhoto(input) {
  const preview = $('photo-preview');
  if (!preview) return;
  const file = input.files && input.files[0];
  if (!file) { preview.style.display = 'none'; return; }

  if (!file.type.startsWith('image/')) {
    showToast('Please select an image file', 'error');
    input.value = '';
    preview.style.display = 'none';
    return;
  }
  if (file.size > 5 * 1024 * 1024) {
    showToast('Image must be under 5MB', 'error');
    input.value = '';
    preview.style.display = 'none';
    return;
  }

  const reader = new FileReader();
  reader.onload = e => {
    preview.src = e.target.result;
    preview.style.display = 'block';
  };
  reader.readAsDataURL(file);
}

/* ============================================================
   SUBMIT ALERT
   Fixed: matches the actual modal field IDs, validates clearly,
   disables button while submitting so it can't double-fire,
   and renders the new alert into the DOM immediately.
============================================================ */
function submitAlert() {
  const cat = $('new-cat')?.value || '';
  const msg = $('new-msg')?.value.trim() || '';
  const severity = $('new-severity')?.value || '';
  const phone = $('new-phone')?.value.trim() || '';
  const address = $('new-location')?.value.trim() || '';
  let lat = $('new-lat')?.value.trim() || '';
  let lng = $('new-lng')?.value.trim() || '';
  const photoInput = $('new-photo');

  if (!cat) { showToast('Please select an emergency category', 'error'); flagError('new-cat'); return; }
  if (!msg) { showToast('Please describe the emergency', 'error'); flagError('new-msg'); return; }
  if (!severity) { showToast('Please select a severity level', 'error'); flagError('new-severity'); return; }
  if (phone && !/^\d{10}$/.test(phone)) { showToast('Phone number must be exactly 10 digits', 'error'); flagError('new-phone'); return; }

  // Location is optional — fall back to a default rather than blocking submission.
  if (!lat || !lng || isNaN(parseFloat(lat)) || isNaN(parseFloat(lng))) {
    lat = '17.3850'; lng = '78.4867'; // Hyderabad fallback
  }

  const submitBtn = document.querySelector('#alert-modal .btn-primary');
  if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Submitting…'; }

  const fd = new FormData();
  fd.append('category', cat);
  fd.append('message', msg);
  fd.append('severity', severity);
  fd.append('contact_phone', phone);
  fd.append('latitude', lat);
  fd.append('longitude', lng);
  fd.append('address', address);
  if (photoInput && photoInput.files && photoInput.files[0]) {
    fd.append('image', photoInput.files[0]);
  }

  fetch('/save-alert/', {
    method: 'POST',
    body: fd,
    headers: { 'X-CSRFToken': getCookie('csrftoken') }
  })
    .then(res => res.json())
    .then(data => {
      if (data.success) {
        showToast('🚨 Alert submitted successfully', 'success');
        if (data.alert) addAlertToDOM(data.alert);
        if (userMap) {
          const newLat = parseFloat(lat), newLng = parseFloat(lng);
          const marker = L.circleMarker([newLat, newLng], {
            radius: 9, color: '#fff', weight: 2,
            fillColor: sevMapColor(severity), fillOpacity: 0.9
          }).addTo(userMap).bindPopup(`<strong>${catLabel(cat)}</strong><br>${escapeHtml(msg)}`);
          userMapMarkers.push(marker);
          userMap.setView([newLat, newLng], 13);
        }
        resetAlertForm();
        closeModal();
        refreshDashboard();
      } else {
        showToast(data.error || 'Could not submit alert', 'error');
      }
    })
    .catch(err => {
      console.error(err);
      showToast('Network error — alert was not submitted', 'error');
    })
    .finally(() => {
      if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'Submit Emergency Alert'; }
    });
}

function resetAlertForm() {
  ['new-cat', 'new-msg', 'new-severity', 'new-phone', 'new-location', 'new-lat', 'new-lng']
    .forEach(id => { const e = $(id); if (e) e.value = ''; });
  const photo = $('new-photo');
  if (photo) photo.value = '';
  const preview = $('photo-preview');
  if (preview) preview.style.display = 'none';
  const status = $('location-status');
  if (status) status.textContent = '';
}

/* ============================================================
   RENDER A NEW ALERT INTO THE LIST IMMEDIATELY
============================================================ */
function addAlertToDOM(alert) {
  const ral = $('recent-alerts-list') || $('alerts-list');
  if (!ral) return;

  const card = document.createElement('div');
  card.className = 'alert-card';
  card.innerHTML = `
    <span class="ac-icon">${catIcon(alert.category)}</span>
    <div class="ac-body">
      <p style="font-size:13px;font-weight:500;margin-bottom:2px">${catLabel(alert.category)}</p>
      <p style="font-size:12px;color:var(--dim)">${escapeHtml(alert.message || '')}</p>
      <div class="ac-meta">
        <span class="badge badge-pending">Pending</span>
        ${alert.severity ? `<span class="badge badge-${alert.severity}">${alert.severity}</span>` : ''}
      </div>
    </div>`;
  ral.insertAdjacentElement('afterbegin', card);
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

/* ============================================================
   DASHBOARD STATS REFRESH
============================================================ */
function refreshDashboard() {
  fetch('/stats/dashboard/')
    .then(res => res.json())
    .then(data => {
      if (data.success) {
        const s = data.stats;
        const setText = (id, v) => { const e = $(id); if (e) e.textContent = v ?? 0; };
        setText('stat-total', s.total_alerts);
        setText('stat-pending', s.pending);
        setText('stat-progress', s.in_progress);
        setText('stat-resolved', s.resolved);
      }
    })
    .catch(err => console.error(err));
}

/* ============================================================
   PROFILE UPDATE
============================================================ */
function updateProfile() {
  const firstName = $('first-name')?.value.trim() || '';
  const lastName = $('last-name')?.value.trim() || '';
  const email = $('email')?.value.trim() || '';
  const phone = $('phone')?.value.trim() || '';
  const location = $('location')?.value.trim() || '';

  fetch('/profile/update/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-CSRFToken': getCookie('csrftoken') },
    body: JSON.stringify({ first_name: firstName, last_name: lastName, email, phone, location })
  })
    .then(res => res.json())
    .then(data => {
      if (data.success) showToast('Profile updated successfully', 'success');
      else showToast(data.error || 'Update failed', 'error');
    })
    .catch(err => { console.error(err); showToast('Network error', 'error'); });
}

/* ============================================================
   CHANGE PASSWORD
============================================================ */
function changePassword() {
  const oldPass = $('old-password')?.value || '';
  const newPass = $('new-password')?.value || '';
  const confirmPass = $('confirm-password')?.value || '';

  if (!oldPass || !newPass || !confirmPass) { showToast('Please fill all fields', 'error'); return; }
  if (newPass !== confirmPass) { showToast('New passwords do not match', 'error'); return; }
  if (newPass.length < 6) { showToast('New password must be at least 6 characters', 'error'); return; }

  fetch('/profile/change-password/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-CSRFToken': getCookie('csrftoken') },
    body: JSON.stringify({ old_password: oldPass, new_password: newPass, confirm_password: confirmPass })
  })
    .then(res => res.json())
    .then(data => {
      if (data.success) {
        showToast('Password changed successfully', 'success');
        ['old-password', 'new-password', 'confirm-password'].forEach(id => { const e = $(id); if (e) e.value = ''; });
      } else {
        showToast(data.error || 'Change failed', 'error');
      }
    })
    .catch(err => { console.error(err); showToast('Network error', 'error'); });
}

/* ============================================================
   THEME
============================================================ */
function updateTheme(theme) {
  applyThemeLocally(theme);
  fetch('/profile/update-theme/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-CSRFToken': getCookie('csrftoken') },
    body: JSON.stringify({ theme })
  })
    .then(res => res.json())
    .then(data => {
      if (data.success) showToast('Theme updated', 'success');
    })
    .catch(err => console.error(err));
}

function applyThemeLocally(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  document.querySelectorAll('.theme-btn').forEach(b => b.classList.remove('active-theme'));
  const btn = document.querySelector(`.theme-btn[data-theme="${theme}"]`);
  if (btn) btn.classList.add('active-theme');
}

/* ============================================================
   PAGE NAVIGATION (sidebar pages within a screen)
============================================================ */
function showPage(pageId, btn) {
  const scope = btn ? btn.closest('.dashboard') : document;
  (scope || document).querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  const pg = $(pageId);
  if (pg) pg.classList.add('active');

  const sidebar = btn ? btn.closest('.sidebar') : document.querySelector('.sidebar');
  if (sidebar) sidebar.querySelectorAll('.sidebar-link').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');

  if (pageId === 'u-map') initUserMap();
}

function showAdminPage(pageId, btn) {
  document.querySelectorAll('#screen-admin .page').forEach(p => p.classList.remove('active'));
  const pg = $(pageId);
  if (pg) pg.classList.add('active');
  document.querySelectorAll('#admin-sidebar .sidebar-link').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
}

/* ============================================================
   FILTER TABS (alerts list)
============================================================ */
function filterAlerts(status, btn) {
  document.querySelectorAll('#u-alerts .filter-tab').forEach(b => b.classList.remove('active-tab'));
  if (btn) btn.classList.add('active-tab');

  document.querySelectorAll('#u-alerts [data-status]').forEach(row => {
    row.style.display = (status === 'all' || row.dataset.status === status) ? '' : 'none';
  });
}

/* ============================================================
   ADMIN ACTIONS
============================================================ */
function adminResolveAlert(alertId) {
  fetch(`/alert/${alertId}/update-status/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-CSRFToken': getCookie('csrftoken') },
    body: JSON.stringify({ status: 'resolved' })
  })
    .then(res => res.json())
    .then(data => {
      if (data.success) { showToast('Alert resolved', 'success'); setTimeout(() => location.reload(), 900); }
      else showToast(data.error || 'Update failed', 'error');
    })
    .catch(err => { console.error(err); showToast('Network error', 'error'); });
}

function adminDeleteAlert(alertId) {
  if (!confirm('Delete this alert? This cannot be undone.')) return;
  fetch(`/alert/${alertId}/delete/`, {
    method: 'POST',
    headers: { 'X-CSRFToken': getCookie('csrftoken') }
  })
    .then(res => res.json())
    .then(data => {
      if (data.success) { showToast('Alert deleted', 'success'); setTimeout(() => location.reload(), 900); }
      else showToast(data.error || 'Delete failed', 'error');
    })
    .catch(err => { console.error(err); showToast('Network error', 'error'); });
}

/* ============================================================
   USER MAP — Leaflet
   Initializes on first visit to the Map page (lazy, since the
   container is display:none until then and Leaflet needs a
   visible container with real dimensions to size itself).
============================================================ */
let userMap = null;
let userMapMarkers = [];

const sevMapColor = s => ({
  critical: '#E8304A', high: '#FF6B35', medium: '#F59E0B', low: '#10B981'
}[s] || '#8892A4');

function getAlertsGeoData() {
  const tag = $('alerts-geo-data');
  if (!tag) return [];
  try {
    return JSON.parse(tag.textContent || '[]');
  } catch (e) {
    console.error('Could not parse alert geo data', e);
    return [];
  }
}

function initUserMap() {
  const container = $('user-map-full');
  if (!container || typeof L === 'undefined') return;

  if (!userMap) {
    userMap = L.map('user-map-full', { zoomControl: true }).setView([17.3850, 78.4867], 11);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19
    }).addTo(userMap);
  }

  // Clear old markers before re-drawing (so re-opening the page doesn't duplicate pins)
  userMapMarkers.forEach(m => userMap.removeLayer(m));
  userMapMarkers = [];

  const alerts = getAlertsGeoData();
  const bounds = [];

  alerts.forEach(a => {
    if (a.lat == null || a.lng == null) return;
    const marker = L.circleMarker([a.lat, a.lng], {
      radius: 9,
      color: '#fff',
      weight: 2,
      fillColor: sevMapColor(a.severity),
      fillOpacity: 0.9
    }).addTo(userMap);

    marker.bindPopup(`
      <strong>${catLabel(a.category)}</strong><br>
      ${escapeHtml(a.message || '')}<br>
      <span style="text-transform:capitalize">${a.severity} · ${a.status.replace('_',' ')}</span><br>
      <small>${a.created_at}</small>
    `);

    userMapMarkers.push(marker);
    bounds.push([a.lat, a.lng]);
  });

  if (bounds.length > 0) {
    userMap.fitBounds(bounds, { padding: [30, 30], maxZoom: 14 });
  }

  // Leaflet needs a nudge after its container becomes visible (display:none -> block)
  setTimeout(() => userMap.invalidateSize(), 150);
}

function centerOnMyLocation() {
  if (!userMap) return;
  if (!navigator.geolocation) { showToast('Geolocation not supported on this device', 'error'); return; }

  navigator.geolocation.getCurrentPosition(
    pos => {
      const { latitude, longitude } = pos.coords;
      userMap.setView([latitude, longitude], 14);
      L.marker([latitude, longitude], {
        icon: L.divIcon({ className: '', html: '<div style="width:14px;height:14px;border-radius:50%;background:#3B82F6;border:3px solid #fff;box-shadow:0 0 8px rgba(59,130,246,.6)"></div>' })
      }).addTo(userMap).bindPopup('You are here').openPopup();
    },
    () => showToast('Could not access your location', 'error'),
    { enableHighAccuracy: true, timeout: 8000 }
  );
}

document.addEventListener('DOMContentLoaded', () => {
  // Apply saved theme if present on <html data-theme="...">
  const savedTheme = document.documentElement.getAttribute('data-theme');
  if (savedTheme) applyThemeLocally(savedTheme);

  // Friendly date in header
  const dateText = new Date().toLocaleDateString('en-IN', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
  });
  document.querySelectorAll('#user-date, #admin-date').forEach(el => { el.textContent = dateText; });

  // Navbar smooth-scroll links on the landing page
  document.querySelectorAll('.nav-link[data-scroll]').forEach(link => {
    link.addEventListener('click', () => scrollToSection(link.dataset.scroll));
  });

  // Hero typing animation (landing page only)
  startHeroTyping();

  // Sync theme toggle icon with current theme
  const toggleBtn = $('theme-toggle-btn');
  if (toggleBtn) {
    const t = document.documentElement.getAttribute('data-theme') || 'light';
    toggleBtn.textContent = t === 'dark' ? '☀️' : '🌙';
  }
});

/* ============================================================
   NAVBAR THEME TOGGLE (light <-> dark)
============================================================ */
function toggleSiteTheme() {
  const current = document.documentElement.getAttribute('data-theme') || 'light';
  const next = current === 'dark' ? 'light' : 'dark';
  applyThemeLocally(next);
  const btn = $('theme-toggle-btn');
  if (btn) btn.textContent = next === 'dark' ? '☀️' : '🌙';
  // Persist if logged in; silently ignore for logged-out visitors on the landing page
  fetch('/profile/update-theme/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-CSRFToken': getCookie('csrftoken') },
    body: JSON.stringify({ theme: next })
  }).catch(() => {});
}

/* ============================================================
   HERO TYPING ANIMATION
   Types the plain prefix letter by letter, then reveals the
   gradient-highlighted phrase and trailing text in one go.
============================================================ */
function startHeroTyping() {
  const el = $('hero-typed');
  if (!el) return;

  const plainPart = el.getAttribute('data-plain') || '';
  const gradPart = el.getAttribute('data-grad') || '';
  const tail = el.getAttribute('data-tail') || '';

  el.innerHTML = '<span class="type-target"></span><span class="type-cursor"></span>';
  const target = el.querySelector('.type-target');
  let i = 0;

  function tick() {
    if (i <= plainPart.length) {
      target.textContent = plainPart.slice(0, i);
      i++;
      setTimeout(tick, 32);
    } else {
      el.innerHTML = `${escapeHtml(plainPart)}<span class="hero-grad">${escapeHtml(gradPart)}</span>${escapeHtml(tail)}`;
    }
  }
  tick();
}

window.addEventListener('error', e => console.error('🔴 JS error:', e.message));
window.addEventListener('unhandledrejection', e => console.error('🔴 Promise rejection:', e.reason));