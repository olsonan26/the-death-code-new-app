'use strict';

/* ─────────────────────────────────────────────────────────────
   REAL SUPABASE AUTH + DATABASE LAYER
   Replaces the local-only mock client with real Supabase.
   The `sb` global keeps the same interface app-shell.js expects.
   ───────────────────────────────────────────────────────────── */

const AUTH_DISABLED = false;

/* ── Supabase config ──────────────────────────────────────── */
const SUPABASE_URL  = 'https://dkcpvzwkdvicebbskeuy.supabase.co';
const SUPABASE_ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRrY3B2endrZHZpY2ViYnNrZXV5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzI2NjEyMzEsImV4cCI6MjA4ODIzNzIzMX0.Lr_3GymSwc8SpUSDiWwvEwKqOSeJp34RcMWtbgd_3iw';

/* ── Initialise real Supabase client ─────────────────────── */
if (typeof supabase === 'undefined' || !supabase.createClient) {
  throw new Error('Supabase JS SDK not loaded. Add the CDN script before auth-system.js');
}
const sb = window.sb = supabase.createClient(SUPABASE_URL, SUPABASE_ANON);

/* ── Shared state (same globals app-shell.js reads/writes) ─ */
let currentUser   = null;
let userSettings  = null;
let savedProfiles = [];

/* ── Local-cache keys (for fast startup / offline fallback) ─ */
const CACHE_KEYS = {
  userSettings:  'vi-cache-user-settings',
  savedProfiles: 'vi-cache-saved-profiles',
  ownProfile:    'vi-cache-own-profile',
  guestEmail:    'vi-guest-email-used'
};

/* ── Helpers ──────────────────────────────────────────────── */
function loadJson(key, fallback) {
  try { const r = localStorage.getItem(key); return r ? JSON.parse(r) : fallback; }
  catch { return fallback; }
}
function saveJson(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
}
function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

function withTimeout(promise, ms, label = 'Request') {
  let timer = null;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${label} timed out.`)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => { if (timer) clearTimeout(timer); });
}

function showToast(msg, type = 'success') {
  const c = document.getElementById('toast-container');
  if (!c) return;
  const t = document.createElement('div');
  t.className = `toast toast-${type}`;
  t.textContent = msg;
  c.appendChild(t);
  setTimeout(() => t.remove(), 3300);
}

/* ── Own-profile local cache (fast restore before DB arrives) */
function getOwnProfileStorageKey() {
  return currentUser ? `${CACHE_KEYS.ownProfile}:${currentUser.id}` : null;
}
function persistOwnProfileSnapshot(profile) {
  const key = getOwnProfileStorageKey();
  if (key) saveJson(key, profile);
}
function getOwnProfileSnapshot() {
  const key = getOwnProfileStorageKey();
  if (!key) return null;
  return loadJson(key, null);
}

/* ── Saved-profiles local cache ────────────────────────────── */
function getSavedProfilesStorageKey() {
  return currentUser ? `${CACHE_KEYS.savedProfiles}:${currentUser.id}` : null;
}
function persistSavedProfilesSnapshot() {
  const key = getSavedProfilesStorageKey();
  if (key) saveJson(key, savedProfiles || []);
}
function getSavedProfilesSnapshot() {
  const key = getSavedProfilesStorageKey();
  if (!key) return [];
  const data = loadJson(key, []);
  return Array.isArray(data) ? data : [];
}

/* ── Current user name helper ────────────────────────────── */
function getUserMetadataValue(key) {
  return String(currentUser?.user_metadata?.[key] || '').trim();
}

function getCurrentUserPreferredName() {
  return (
    String(userSettings?.own_first_name || '').trim() ||
    getUserMetadataValue('first_name') ||
    String(currentUser?.email || '').split('@')[0] ||
    'Account'
  );
}
window.getCurrentUserPreferredName = getCurrentUserPreferredName;

function isUnlocked() { return true; }

/* ─────────────────────────────────────────────────────────────
   LOAD USER SETTINGS from Supabase DB
   Falls back to localStorage cache on error.
   ───────────────────────────────────────────────────────────── */
async function loadUserSettings() {
  if (!currentUser) { userSettings = null; return; }

  // 1. Restore from cache instantly
  const cacheKey = `${CACHE_KEYS.userSettings}:${currentUser.id}`;
  const cached = loadJson(cacheKey, null);
  if (cached) userSettings = cached;

  // 2. Fetch from DB
  try {
    const { data, error } = await withTimeout(
      sb.from('user_settings').select('*').eq('id', currentUser.id).single(),
      8000, 'Loading settings'
    );
    if (error && error.code !== 'PGRST116') {
      // PGRST116 = "no rows found" — that's fine for new users
      console.warn('[loadUserSettings] DB error:', error.message);
    }
    if (data) {
      userSettings = { ...data, is_unlocked: true };
      saveJson(cacheKey, userSettings);
    } else if (!cached) {
      // New user — seed defaults
      const metaFirst = getUserMetadataValue('first_name');
      const metaLast  = getUserMetadataValue('last_name');
      userSettings = {
        id:              currentUser.id,
        email:           currentUser.email || '',
        is_unlocked:     true,
        own_first_name:  metaFirst,
        own_middle_name: '',
        own_last_name:   metaLast,
        own_dob:         '',
        own_email:       currentUser.email || ''
      };
      saveJson(cacheKey, userSettings);
    }
  } catch (e) {
    console.warn('[loadUserSettings] Failed, using cache:', e.message);
    if (!userSettings) {
      userSettings = {
        id: currentUser.id,
        email: currentUser.email || '',
        is_unlocked: true,
        own_first_name: getUserMetadataValue('first_name'),
        own_middle_name: '',
        own_last_name: getUserMetadataValue('last_name'),
        own_dob: '',
        own_email: currentUser.email || ''
      };
    }
  }
}

/* ─────────────────────────────────────────────────────────────
   LOAD SAVED PROFILES from Supabase DB
   ───────────────────────────────────────────────────────────── */
async function loadSavedProfiles() {
  if (!currentUser) {
    savedProfiles = [];
    if (typeof renderSavedProfiles === 'function') renderSavedProfiles();
    return;
  }

  // 1. Restore from cache instantly
  const cached = getSavedProfilesSnapshot();
  if (cached.length > 0) {
    savedProfiles = cached;
    if (typeof renderSavedProfiles === 'function') renderSavedProfiles();
  }

  // 2. Fetch from DB
  try {
    const { data, error } = await withTimeout(
      sb.from('saved_profiles')
        .select('*')
        .eq('user_id', currentUser.id)
        .order('created_at', { ascending: false }),
      10000, 'Loading profiles'
    );
    if (error) {
      console.warn('[loadSavedProfiles] DB error:', error.message);
      return;
    }
    savedProfiles = data || [];
    persistSavedProfilesSnapshot();
    if (typeof renderSavedProfiles === 'function') renderSavedProfiles();
  } catch (e) {
    console.warn('[loadSavedProfiles] Failed, using cache:', e.message);
  }
}

/* ─────────────────────────────────────────────────────────────
   SET CURRENT USER — central state update
   ───────────────────────────────────────────────────────────── */
function setCurrentUser(user) {
  currentUser = user || null;
  if (currentUser) {
    // Kick off async loads; callers wait via polling (app-shell.js does this)
    loadUserSettings();
    loadSavedProfiles();
  } else {
    userSettings  = null;
    savedProfiles = [];
    if (typeof renderSavedProfiles === 'function') renderSavedProfiles();
  }
  updateHeaderAuthUI();
  updatePaywall();
}

/* ─────────────────────────────────────────────────────────────
   AUTH WRAPPERS — same signatures as before
   ───────────────────────────────────────────────────────────── */
async function signUp(email, password, profile = {}) {
  const firstName = String(profile.firstName || '').trim();
  const lastName  = String(profile.lastName  || '').trim();
  const { data, error } = await sb.auth.signUp({
    email,
    password,
    options: { data: { first_name: firstName, last_name: lastName } }
  });
  if (error) throw error;

  // If email confirmation is required, data.session will be null
  if (!data.session) {
    throw new Error('Check your email to confirm your account, then sign in.');
  }

  // Session exists → user is logged in
  // onAuthStateChange will fire and call setCurrentUser
  return data;
}

async function signIn(email, password) {
  const { data, error } = await sb.auth.signInWithPassword({ email, password });
  if (error) throw error;
  // onAuthStateChange will fire and call setCurrentUser
  return data;
}

async function signOut() {
  const { error } = await sb.auth.signOut();
  if (error) throw error;
  setCurrentUser(null);
  updateHeaderAuthUI();
  closeSidebar();
  showToast('Logged out ✦');
}
window.signOut = signOut;

/* ─────────────────────────────────────────────────────────────
   DELETE A SAVED PROFILE
   ───────────────────────────────────────────────────────────── */
async function deleteProfile(id) {
  if (!currentUser) return;
  // Optimistic local removal
  savedProfiles = (savedProfiles || []).filter(p => p.id !== id);
  persistSavedProfilesSnapshot();
  if (typeof renderProfilesPanel === 'function') renderProfilesPanel();
  showToast('Profile removed ✦');

  // Delete from DB
  try {
    const { error } = await sb.from('saved_profiles').delete().eq('id', id).eq('user_id', currentUser.id);
    if (error) console.error('[deleteProfile] DB error:', error.message);
  } catch (e) {
    console.error('[deleteProfile] Failed:', e.message);
  }
}

/* ─────────────────────────────────────────────────────────────
   LOAD SAVED PROFILE INTO FORM
   ───────────────────────────────────────────────────────────── */
function loadSavedProfileIntoForm(profile) {
  const fnEl  = document.getElementById('firstName');
  const mnEl  = document.getElementById('middleName');
  const lnEl  = document.getElementById('lastName');
  const dobEl = document.getElementById('dob');
  const emEl  = document.getElementById('email');

  if (fnEl)  fnEl.value = profile.first_name  || '';
  if (mnEl)  mnEl.value = profile.middle_name  || '.';
  if (lnEl)  lnEl.value = profile.last_name   || '';
  if (dobEl) dobEl.value = profile.dob         || '';
  if (emEl)  emEl.value = currentUser?.email   || '';

  if (typeof setLookupMode === 'function') setLookupMode('saved_profile');
}

/* ─────────────────────────────────────────────────────────────
   WRITE USER SETTINGS (local cache helper for app-shell.js)
   ───────────────────────────────────────────────────────────── */
function readUserSettings() {
  return userSettings;
}
function writeUserSettings(next) {
  userSettings = next;
  if (currentUser) {
    const cacheKey = `${CACHE_KEYS.userSettings}:${currentUser.id}`;
    saveJson(cacheKey, userSettings);
  }
}

/* ─────────────────────────────────────────────────────────────
   SAVED-PROFILES READ/WRITE (for local cache)
   ───────────────────────────────────────────────────────────── */
function readSavedProfiles() {
  return Array.isArray(savedProfiles) ? savedProfiles : [];
}
function writeSavedProfiles(nextProfiles) {
  savedProfiles = Array.isArray(nextProfiles) ? nextProfiles : [];
  persistSavedProfilesSnapshot();
  if (typeof renderSavedProfiles === 'function') renderSavedProfiles();
}

function renderLocalProfilesIntoStore(records) {
  savedProfiles = Array.isArray(records) ? records : [];
  persistSavedProfilesSnapshot();
  if (typeof renderSavedProfiles === 'function') renderSavedProfiles();
}

/* ─────────────────────────────────────────────────────────────
   GUEST MODE helpers
   ───────────────────────────────────────────────────────────── */
function getPreferredMode() {
  return currentUser ? 'home' : 'guest';
}

/* ─────────────────────────────────────────────────────────────
   GUEST EMAIL CAPTURE — one free yearly reading per email/year
   ───────────────────────────────────────────────────────────── */
const GUEST_STORAGE_KEY = 'vi-guest-email-used';

function hasGuestUsedFreeReading() {
  try {
    const stored = JSON.parse(localStorage.getItem(GUEST_STORAGE_KEY) || '{}');
    const currentYear = new Date().getFullYear();
    return stored.year === currentYear && !!stored.email;
  } catch { return false; }
}

function getGuestEmail() {
  try {
    const stored = JSON.parse(localStorage.getItem(GUEST_STORAGE_KEY) || '{}');
    return stored.email || null;
  } catch { return null; }
}

function markGuestReadingUsed(email) {
  try {
    localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify({
      email: normalizeEmail(email),
      year:  new Date().getFullYear(),
      ts:    Date.now()
    }));
  } catch {}
}

async function saveGuestEmail(email, readingType = 'yearly') {
  const normalized = normalizeEmail(email);
  if (!normalized) return false;

  markGuestReadingUsed(normalized);

  // Store in DB for email campaign
  try {
    await sb.from('guest_emails').insert({
      email:        normalized,
      reading_type: readingType
    });
  } catch (e) {
    // Table may not exist yet — that's OK, we still captured locally
    console.warn('[saveGuestEmail] DB insert failed:', e.message);
  }
  return true;
}

function showGuestEmailModal(onComplete) {
  // If already captured this year, skip
  if (hasGuestUsedFreeReading()) {
    if (onComplete) onComplete();
    return;
  }

  // Remove any existing modal
  document.getElementById('guest-email-overlay')?.remove();

  const overlay = document.createElement('div');
  overlay.id = 'guest-email-overlay';
  overlay.className = 'auth-overlay visible';
  overlay.style.cssText = 'display:flex;position:fixed;inset:0;z-index:10000;align-items:center;justify-content:center;background:rgba(0,0,0,0.7);backdrop-filter:blur(6px);';
  overlay.innerHTML = `
    <div class="auth-card" style="max-width:420px;width:90%;padding:32px 28px;border-radius:20px;background:var(--card-bg,#1a1a2e);border:1px solid var(--card-border,rgba(255,255,255,0.08));text-align:center;">
      <div style="font-size:2.2rem;margin-bottom:8px;">✦</div>
      <h2 style="font-size:1.25rem;font-weight:600;margin:0 0 8px;color:var(--text-primary,#fff);">Your Free Reading Awaits</h2>
      <p style="font-size:0.92rem;color:var(--text-secondary,#aaa);margin:0 0 20px;line-height:1.5;">
        Enter your email to unlock one free Yearly Cycle reading.<br>
        <span style="font-size:0.82rem;opacity:0.7;">We'll send you occasional vibrational insights — unsubscribe anytime.</span>
      </p>
      <form id="guest-email-form" autocomplete="on" style="display:flex;flex-direction:column;gap:12px;">
        <input id="guest-email-input" type="email" name="email" required autocomplete="email"
          placeholder="your@email.com"
          style="width:100%;padding:12px 16px;border-radius:12px;border:1px solid var(--card-border,rgba(255,255,255,0.12));background:var(--input-bg,rgba(255,255,255,0.06));color:var(--text-primary,#fff);font-size:1rem;outline:none;box-sizing:border-box;" />
        <button id="guest-email-submit" type="submit"
          style="width:100%;padding:12px;border-radius:12px;border:none;background:var(--accent,#7c5cbf);color:#fff;font-size:1rem;font-weight:600;cursor:pointer;transition:opacity 0.2s;">
          Unlock My Reading ✦
        </button>
        <div id="guest-email-error" style="color:#ff6b6b;font-size:0.85rem;min-height:1.2em;"></div>
      </form>
      <button onclick="document.getElementById('guest-email-overlay')?.remove()"
        style="margin-top:12px;background:none;border:none;color:var(--text-secondary,#aaa);font-size:0.82rem;cursor:pointer;text-decoration:underline;">
        No thanks, maybe later
      </button>
      <div style="margin-top:16px;border-top:1px solid var(--card-border,rgba(255,255,255,0.08));padding-top:14px;">
        <p style="font-size:0.85rem;color:var(--text-secondary,#aaa);margin:0 0 8px;">Want unlimited readings + saved profiles?</p>
        <button onclick="document.getElementById('guest-email-overlay')?.remove(); if(typeof showAuthModal==='function') showAuthModal('register');"
          style="background:none;border:1px solid var(--accent,#7c5cbf);color:var(--accent,#7c5cbf);padding:8px 20px;border-radius:10px;font-size:0.88rem;cursor:pointer;font-weight:500;">
          Create Free Account
        </button>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);

  // Focus the email input
  setTimeout(() => document.getElementById('guest-email-input')?.focus(), 100);

  // Close on backdrop click
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) overlay.remove();
  });

  // Form submission
  document.getElementById('guest-email-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const input  = document.getElementById('guest-email-input');
    const btn    = document.getElementById('guest-email-submit');
    const errEl  = document.getElementById('guest-email-error');
    const email  = (input?.value || '').trim();

    if (!email || !email.includes('@') || !email.includes('.')) {
      if (errEl) errEl.textContent = 'Please enter a valid email address.';
      return;
    }

    if (btn) { btn.disabled = true; btn.textContent = 'Unlocking…'; }

    try {
      await saveGuestEmail(email, 'yearly');
      overlay.remove();
      showToast('Your free reading is ready! ✦');
      if (onComplete) onComplete();
    } catch (err) {
      // Still grant access even if DB save failed
      markGuestReadingUsed(email);
      overlay.remove();
      if (onComplete) onComplete();
    }
  });
}

/** Called by app-shell.js before showing results for a guest.
 *  Returns true if the guest can proceed, false if blocked. */
function guestCanViewReading() {
  if (currentUser) return true;        // logged-in users always OK
  return hasGuestUsedFreeReading();    // guest already gave email this year
}

/** Gate for guest readings — call before showing results.
 *  Returns a promise that resolves when the user is cleared to see results. */
function gateGuestReading() {
  return new Promise((resolve) => {
    if (currentUser) { resolve(true); return; }
    if (hasGuestUsedFreeReading()) { resolve(true); return; }
    showGuestEmailModal(() => resolve(true));
  });
}

window.guestCanViewReading  = guestCanViewReading;
window.gateGuestReading     = gateGuestReading;
window.showGuestEmailModal  = showGuestEmailModal;
window.hasGuestUsedFreeReading = hasGuestUsedFreeReading;
window.getGuestEmail        = getGuestEmail;

/* ─────────────────────────────────────────────────────────────
   HEADER AUTH UI
   ───────────────────────────────────────────────────────────── */
function updateHeaderAuthUI() {
  const area = document.getElementById('header-auth-area');
  if (area) {
    if (currentUser) {
      const name = getCurrentUserPreferredName();
      area.innerHTML = `<button class="header-auth-btn" onclick="openAccountSheet()">👤 ${name}</button>`;
    } else {
      area.innerHTML = `<button class="header-auth-btn" onclick="showAuthModal('login')">Sign In / Register</button>`;
    }
  }
  if (typeof updateHomeHeroHeader === 'function') updateHomeHeroHeader();
}

function updateSidebarDashboard() {}

function renderSavedProfiles() {
  const list = document.getElementById('sidebar-profiles-list');
  if (list) list.innerHTML = '';
  if (typeof renderProfilesPanel === 'function') renderProfilesPanel();
}

/* ─────────────────────────────────────────────────────────────
   AUTH MODAL (login / register)
   ───────────────────────────────────────────────────────────── */
function showAuthModal(tab = 'login') {
  const overlay = document.getElementById('auth-overlay');
  if (!overlay) return;
  overlay.style.display = 'flex';
  overlay.classList.add('visible');
  switchAuthTab(tab);
}

function closeAuthModal() {
  const overlay = document.getElementById('auth-overlay');
  if (!overlay) return;
  overlay.classList.remove('visible');
  overlay.style.display = 'none';
  clearAuthMessages();
}

function switchAuthTab(tab) {
  document.querySelectorAll('.auth-tab').forEach(t => t.classList.toggle('active', t.dataset.tab === tab));
  const loginForm    = document.getElementById('auth-login-form');
  const registerForm = document.getElementById('auth-register-form');
  if (loginForm)    loginForm.style.display    = tab === 'login'    ? 'block' : 'none';
  if (registerForm) registerForm.style.display = tab === 'register' ? 'block' : 'none';
  clearAuthMessages();
  setTimeout(focusActiveAuthInput, 0);
}

function clearAuthMessages() {
  const err = document.getElementById('auth-error');
  const ok  = document.getElementById('auth-success');
  if (err) err.textContent = '';
  if (ok)  ok.textContent  = '';
}
function showAuthError(msg)   { const el = document.getElementById('auth-error');   if (el) el.textContent = msg; }
function showAuthSuccess(msg) { const el = document.getElementById('auth-success'); if (el) el.textContent = msg; }
function focusActiveAuthInput() {}

async function handleLogin(e) {
  e.preventDefault();
  clearAuthMessages();
  const email    = document.getElementById('login-email')?.value.trim() || '';
  const password = document.getElementById('login-password')?.value || '';
  const btn      = document.getElementById('login-submit-btn');
  if (!email || !password) { showAuthError('Please fill in all fields.'); return; }
  if (btn) { btn.disabled = true; btn.textContent = 'Signing in…'; }
  try {
    await signIn(email, password);
    showToast('Welcome back! ✦');
    closeAuthModal();
  } catch (error) {
    showAuthError(error.message || 'Login failed. Check your credentials.');
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = 'Sign In'; }
  }
}

async function handleRegister(e) {
  e.preventDefault();
  clearAuthMessages();
  const firstName = document.getElementById('register-first-name')?.value.trim() || '';
  const lastName  = document.getElementById('register-last-name')?.value.trim()  || '';
  const email     = document.getElementById('register-email')?.value.trim()      || '';
  const password  = document.getElementById('register-password')?.value          || '';
  const confirm   = document.getElementById('register-confirm-password')?.value  || '';
  const btn       = document.getElementById('register-submit-btn');

  if (!email || !password || !confirm) { showAuthError('Please fill in all required fields.'); return; }
  if (password.length < 6)             { showAuthError('Password must be at least 6 characters.'); return; }
  if (password !== confirm)            { showAuthError('Passwords do not match.'); return; }

  if (btn) { btn.disabled = true; btn.textContent = 'Creating account…'; }
  try {
    await signUp(email, password, { firstName, lastName });
    showToast(`Welcome, ${firstName || 'friend'}! ✦`);
    closeAuthModal();
  } catch (error) {
    // Special handling for email confirmation
    if (/confirm|check your email/i.test(error.message)) {
      showAuthSuccess(error.message);
    } else {
      showAuthError(error.message || 'Could not create account.');
    }
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = 'Create Account'; }
  }
}

function updatePaywall() {}

/* ─────────────────────────────────────────────────────────────
   ACCOUNT SHEET
   ───────────────────────────────────────────────────────────── */
function openAccountSheet() {
  if (!currentUser) { showAuthModal('login'); return; }
  const overlay = document.getElementById('account-sheet-overlay');
  if (!overlay) return;
  const name    = getCurrentUserPreferredName();
  const initial = (name[0] || '?').toUpperCase();
  const asAvatar = document.getElementById('account-sheet-avatar');
  const asName   = document.getElementById('account-sheet-name');
  const asEmail  = document.getElementById('account-sheet-email');
  if (asAvatar) asAvatar.textContent = initial;
  if (asName)   asName.textContent   = name;
  if (asEmail)  asEmail.textContent  = currentUser.email;
  overlay.classList.add('visible');
}

function closeAccountSheet() {
  document.getElementById('account-sheet-overlay')?.classList.remove('visible');
}

function updateHomeHeroHeader() {}

/* ─────────────────────────────────────────────────────────────
   BOOTSTRAP — restore session via Supabase's built-in persistence
   ───────────────────────────────────────────────────────────── */
function bootstrapSession() {
  // Supabase JS auto-restores session from localStorage.
  // onAuthStateChange fires INITIAL_SESSION on load.
  sb.auth.onAuthStateChange((event, session) => {
    if (event === 'SIGNED_IN' || event === 'INITIAL_SESSION' || event === 'TOKEN_REFRESHED') {
      if (session?.user) {
        currentUser = session.user;
        loadUserSettings();
        loadSavedProfiles();
        updateHeaderAuthUI();
        updatePaywall();
      }
    } else if (event === 'SIGNED_OUT') {
      currentUser   = null;
      userSettings  = null;
      savedProfiles = [];
      if (typeof renderSavedProfiles === 'function') renderSavedProfiles();
      updateHeaderAuthUI();
      updatePaywall();
    }
  });

  // Also do a sync check for immediate UI
  sb.auth.getSession().then(({ data }) => {
    if (data?.session?.user) {
      currentUser = data.session.user;
      updateHeaderAuthUI();
    }
  });
}

bootstrapSession();

/* ─────────────────────────────────────────────────────────────
   EXPOSE GLOBALS — same interface app-shell.js expects
   ───────────────────────────────────────────────────────────── */
Object.defineProperty(window, 'currentUser', {
  get: () => currentUser,
  set: (v) => { currentUser = v; }
});
Object.defineProperty(window, 'userSettings', {
  get: () => userSettings,
  set: (v) => { userSettings = v; }
});
Object.defineProperty(window, 'savedProfiles', {
  get: () => savedProfiles,
  set: (v) => { savedProfiles = Array.isArray(v) ? v : []; }
});

window.loadUserSettings            = loadUserSettings;
window.loadSavedProfiles           = loadSavedProfiles;
window.persistOwnProfileSnapshot   = persistOwnProfileSnapshot;
window.getOwnProfileSnapshot       = getOwnProfileSnapshot;
window.persistSavedProfilesSnapshot = persistSavedProfilesSnapshot;
window.getSavedProfilesSnapshot    = getSavedProfilesSnapshot;
window.getSavedProfilesStorageKey  = getSavedProfilesStorageKey;
window.getOwnProfileStorageKey     = getOwnProfileStorageKey;
window.updateHeaderAuthUI          = updateHeaderAuthUI;
window.updateSidebarDashboard      = updateSidebarDashboard;
window.renderSavedProfiles         = renderSavedProfiles;
window.showAuthModal               = showAuthModal;
window.closeAuthModal              = closeAuthModal;
window.switchAuthTab               = switchAuthTab;
window.handleLogin                 = handleLogin;
window.handleRegister              = handleRegister;
window.updatePaywall               = updatePaywall;
window.openAccountSheet            = openAccountSheet;
window.closeAccountSheet           = closeAccountSheet;
window.deleteProfile               = deleteProfile;
window.loadSavedProfileIntoForm    = loadSavedProfileIntoForm;
window.getPreferredMode            = getPreferredMode;
