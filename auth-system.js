/* ═══════════════════════════════════════════════════════════
   AUTH SYSTEM — vibrationalidentity.com
   ═══════════════════════════════════════════════════════════ */

const SUPABASE_URL  = 'https://dkcpvzwkdvicebbskeuy.supabase.co';
const SUPABASE_ANON = 'sb_publishable_ttoONHM77iBQh34xPNciqQ_bZi8LwHn';

// ── Init Supabase via CDN global ──────────────────────────
const sb = supabase.createClient(SUPABASE_URL, SUPABASE_ANON);

// ── App State ─────────────────────────────────────────────
let currentUser   = null;
let userSettings  = null;
let savedProfiles = [];
const AUTH_DISABLED = true;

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

if (AUTH_DISABLED) {
  userSettings = {
    is_unlocked: true,
    own_first_name: '',
    own_last_name: '',
    own_email: ''
  };
  savedProfiles = [];
}

// ── Helpers ───────────────────────────────────────────────
function isUnlocked() {
  return true;
}

function withTimeout(promise, ms, label = 'Request') {
  let timer = null;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error(`${label} timed out. Check your Supabase connection and table setup.`));
    }, ms);
  });
  return Promise.race([promise, timeout]).finally(() => {
    if (timer) clearTimeout(timer);
  });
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

// ── Database helpers ──────────────────────────────────────
async function loadUserSettings() {
  if (AUTH_DISABLED) {
    userSettings = userSettings || {
      is_unlocked: true,
      own_first_name: '',
      own_last_name: '',
      own_email: ''
    };
    return;
  }
  if (!currentUser) { userSettings = null; return; }
  const metadataFirst = getUserMetadataValue('first_name');
  const metadataLast = getUserMetadataValue('last_name');
  const { data, error } = await sb
    .from('user_settings').select('*').eq('id', currentUser.id).single();
  if (error) {
    // Row might not exist yet — create it
    const { data: created } = await sb
      .from('user_settings')
      .insert({
        id: currentUser.id,
        email: currentUser.email,
        is_unlocked: true,
        own_first_name: metadataFirst || null,
        own_last_name: metadataLast || null,
        own_email: currentUser.email || null
      })
      .select().single();
    userSettings = created || {
      is_unlocked: true,
      own_first_name: metadataFirst || '',
      own_last_name: metadataLast || '',
      own_email: currentUser.email || ''
    };
  } else {
    userSettings = { ...data, is_unlocked: true };
    if (!userSettings.own_first_name && metadataFirst) userSettings.own_first_name = metadataFirst;
    if (!userSettings.own_last_name && metadataLast) userSettings.own_last_name = metadataLast;
    if (!userSettings.own_email && currentUser.email) userSettings.own_email = currentUser.email;
  }
}

async function loadSavedProfiles() {
  if (AUTH_DISABLED) {
    savedProfiles = [];
    renderSavedProfiles();
    return;
  }
  if (!currentUser) { savedProfiles = []; renderSavedProfiles(); return; }
  const { data, error } = await withTimeout(
    sb
      .from('saved_profiles').select('*')
      .eq('user_id', currentUser.id)
      .order('created_at', { ascending: false }),
    12000,
    'Loading saved profiles'
  );
  if (error) {
    console.error('[loadSavedProfiles] Failed:', error);
    showToast(`Could not load saved profiles: ${error.message}`, 'error');
  }
  const localProfiles = typeof getSavedProfilesSnapshot === 'function' ? getSavedProfilesSnapshot() : [];
  savedProfiles = (data && data.length > 0) ? data : localProfiles;
  if (savedProfiles.length > 0 && typeof persistSavedProfilesSnapshot === 'function') {
    persistSavedProfilesSnapshot();
  }
  renderSavedProfiles();
}

// ── Auth state listener ───────────────────────────────────
sb.auth.onAuthStateChange(async (event, session) => {
  if (AUTH_DISABLED) {
    currentUser = null;
    userSettings = userSettings || { is_unlocked: true, own_first_name: '', own_last_name: '', own_email: '' };
    savedProfiles = [];
    updateHeaderAuthUI();
    return;
  }
  currentUser = session?.user ?? null;
  if (currentUser) {
    await loadUserSettings();
    await loadSavedProfiles();
  } else {
    userSettings = null;
    savedProfiles = [];
    renderSavedProfiles();
  }
  updateHeaderAuthUI();
  updatePaywall();
});

// ── Sign up / Sign in / Sign out ─────────────────────────
async function signUp(email, password, profile = {}) {
  if (AUTH_DISABLED) return { user: null, session: null };
  const firstName = String(profile.firstName || '').trim();
  const lastName = String(profile.lastName || '').trim();
  const { data, error } = await sb.auth.signUp({
    email,
    password,
    options: {
      data: {
        first_name: firstName,
        last_name: lastName
      }
    }
  });
  if (error) throw error;
  return data;
}
async function signIn(email, password) {
  if (AUTH_DISABLED) return { user: null, session: null };
  const { data, error } = await sb.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}
async function signOut() {
  if (AUTH_DISABLED) {
    currentUser = null; userSettings = userSettings || { is_unlocked: true }; savedProfiles = [];
    updateHeaderAuthUI(); renderSavedProfiles();
    return;
  }
  const { error } = await sb.auth.signOut();
  if (error) throw error;
  currentUser = null; userSettings = null; savedProfiles = [];
  renderSavedProfiles();
  updateHeaderAuthUI();
  updatePaywall();
  closeSidebar();
  showToast('Logged out ✦');
}

window.signOut = signOut;

async function deleteProfile(id) {
  if (AUTH_DISABLED) return;
  if (!currentUser) return;
  await sb.from('saved_profiles').delete().eq('id', id).eq('user_id', currentUser.id);
  savedProfiles = savedProfiles.filter(p => p.id !== id);
  if (typeof persistSavedProfilesSnapshot === 'function') {
    persistSavedProfilesSnapshot();
  }
  if (typeof renderProfilesPanel === 'function') {
    renderProfilesPanel();
  }
  showToast('Profile removed ✦');
}

function loadSavedProfileIntoForm(profile) {
  const fnEl = document.getElementById('firstName');
  const mnEl = document.getElementById('middleName');
  const lnEl = document.getElementById('lastName');
  const dobEl = document.getElementById('dob');
  if (fnEl) fnEl.value = profile.first_name || '';
  if (mnEl) mnEl.value = profile.middle_name || '';
  if (lnEl) lnEl.value = profile.last_name || '';
  if (dobEl) dobEl.value = profile.dob || '';
  closeSidebar();
  // Trigger form submit
  const form = document.getElementById('py-form');
  if (form) form.dispatchEvent(new Event('submit', { bubbles: true }));
}

// ── Save Prompt (on "Calculate Another" click) ────────────
let pendingRestart = false;
function handleRestartWithPrompt() {
  const pyNum = document.getElementById('py-number')?.textContent;
  const fn = document.getElementById('firstName')?.value.trim();
  const ln = document.getElementById('lastName')?.value.trim();
  const dob = document.getElementById('dob')?.value;
  const nameStr = [fn, ln].filter(Boolean).join(' ');
  const hasResults = pyNum && pyNum !== '—' && fn && dob;
  if (currentUser && hasResults) {
    const exists = savedProfiles.find(p => p.first_name === fn && p.last_name === ln && p.dob === dob);
    if (!exists) {
      document.getElementById('save-prompt-name').textContent = nameStr || 'this person';
      document.getElementById('save-prompt-overlay').classList.add('visible');
      pendingRestart = true;
      return;
    }
  }
  doActualRestart();
}
function savePromptYes() {
  document.getElementById('save-prompt-overlay').classList.remove('visible');
  saveCurrentProfile().then(() => { if (pendingRestart) { pendingRestart = false; doActualRestart(); } });
}
function savePromptNo() {
  document.getElementById('save-prompt-overlay').classList.remove('visible');
  if (pendingRestart) { pendingRestart = false; doActualRestart(); }
}
handleRestartWithPrompt = function() {
  pendingRestart = false;
  if (typeof window.startFreshChart === 'function') {
    window.startFreshChart();
    return;
  }
  doActualRestart();
};

savePromptYes = function() {
  document.getElementById('save-prompt-overlay')?.classList.remove('visible');
  pendingRestart = false;
  if (typeof window.startFreshChart === 'function') {
    window.startFreshChart();
    return;
  }
  doActualRestart();
};

savePromptNo = function() {
  document.getElementById('save-prompt-overlay')?.classList.remove('visible');
  pendingRestart = false;
  if (typeof window.startFreshChart === 'function') {
    window.startFreshChart();
    return;
  }
  doActualRestart();
};

window.handleRestartWithPrompt = handleRestartWithPrompt;
window.savePromptYes = savePromptYes;
window.savePromptNo = savePromptNo;

function doActualRestart() {
  if (typeof window.startFreshChart === 'function') {
    window.startFreshChart();
    return;
  }
  // Call the existing restart logic in script.js
  if (typeof App !== 'undefined' && typeof App.restart === 'function') {
    App.restart();
  } else if (typeof restartApp === 'function') restartApp();
  else {
    ['card-results','card-loading','monthly-accordion','sales-section','services-section'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.classList.add('hidden');
    });
    const form = document.getElementById('card-form');
    if (form) form.classList.remove('hidden');
    document.getElementById('py-form')?.reset();
  }
  // Reset save button
  const btn = document.getElementById('save-profile-btn');
  if (btn) { btn.classList.remove('saved'); btn.innerHTML = '💾 Save to Profiles'; }
}

// ── Paywall ───────────────────────────────────────────────
const LOCKED_FEATURES = [
  { id: 'monthly-accordion', title: 'Monthly Guidance', sub: 'Unlock to see personalized month-by-month guidance.' },
];

function updatePaywall() {
  document.querySelectorAll('.paywall-lock').forEach(el => el.remove());
  document.querySelectorAll('.nav-tab.nav-locked').forEach(link => {
    link.classList.remove('nav-locked');
    if (link.dataset.origHref) {
      link.setAttribute('href', link.dataset.origHref);
      delete link.dataset.origHref;
    }
  });
  ['btn-first-name-inquiry','btn-love-match-inquiry','btn-year-ess','btn-mind-mode'].forEach(btnId => {
    const btn = document.getElementById(btnId);
    if (!btn) return;
    if (btn.dataset.origOnclick) {
      btn.setAttribute('onclick', btn.dataset.origOnclick);
      delete btn.dataset.origOnclick;
    }
    btn.style.opacity = '';
  });
  const accountUnlockBtn = document.querySelector('.account-sheet-action-btn.unlock-btn');
  if (accountUnlockBtn) accountUnlockBtn.style.display = 'none';
  const unlockOverlay = document.getElementById('unlock-overlay');
  if (unlockOverlay) unlockOverlay.style.display = 'none';
  const badge = document.getElementById('as-unlocked-badge');
  if (badge) badge.style.display = 'none';
}

function paywallNavHandler(e) {
  e.preventDefault();
}

// ── UI: Auth Modal ────────────────────────────────────────
function showAuthModal(tab = 'login') {
  if (AUTH_DISABLED) return;
  document.getElementById('auth-overlay').classList.add('visible');
  switchAuthTab(tab);
  setTimeout(focusActiveAuthInput, 120);
}
function closeAuthModal() {
  if (AUTH_DISABLED) return;
  document.getElementById('auth-overlay').classList.remove('visible');
  clearAuthMessages();
}
function switchAuthTab(tab) {
  if (AUTH_DISABLED) return;
  document.querySelectorAll('.auth-tab').forEach(t => t.classList.toggle('active', t.dataset.tab === tab));
  document.getElementById('auth-login-form').style.display = tab === 'login' ? 'block' : 'none';
  document.getElementById('auth-register-form').style.display = tab === 'register' ? 'block' : 'none';
  clearAuthMessages();
  setTimeout(focusActiveAuthInput, 0);
}
function focusActiveAuthInput() {
  const activeForm = document.getElementById('auth-register-form')?.style.display !== 'none'
    ? document.getElementById('auth-register-form')
    : document.getElementById('auth-login-form');
  activeForm?.querySelector('.auth-input')?.focus();
}
function clearAuthMessages() {
  ['auth-error','auth-success'].forEach(id => {
    const el = document.getElementById(id);
    if (el) { el.textContent = ''; el.classList.remove('visible'); }
  });
}
function showAuthError(msg) {
  const el = document.getElementById('auth-error');
  if (el) { el.textContent = msg; el.classList.add('visible'); }
}
function showAuthSuccess(msg) {
  const el = document.getElementById('auth-success');
  if (el) { el.textContent = msg; el.classList.add('visible'); }
}

async function handleLogin(e) {
  if (AUTH_DISABLED) return;
  e.preventDefault();
  clearAuthMessages();
  const email = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;
  const btn = document.getElementById('login-submit-btn');
  if (!email || !password) { showAuthError('Please fill in all fields.'); return; }
  btn.disabled = true; btn.textContent = 'Signing in…';
  try {
    await signIn(email, password);
    showToast('Welcome back! ✦');
    closeAuthModal();
  } catch (err) {
    showAuthError(err.message || 'Login failed. Check your credentials.');
  } finally {
    btn.disabled = false; btn.textContent = 'Sign In';
  }
}

async function handleRegister(e) {
  if (AUTH_DISABLED) return;
  e.preventDefault();
  clearAuthMessages();
  const firstName = document.getElementById('register-first-name')?.value.trim() || '';
  const lastName = document.getElementById('register-last-name')?.value.trim() || '';
  const email = document.getElementById('register-email').value.trim();
  const password = document.getElementById('register-password').value;
  const confirm = document.getElementById('register-confirm').value;
  const btn = document.getElementById('register-submit-btn');
  if (!firstName) { showAuthError('Please enter your first name.'); return; }
  if (!email || !password || !confirm) { showAuthError('Please fill in all fields.'); return; }
  if (password.length < 6) { showAuthError('Password must be at least 6 characters.'); return; }
  if (password !== confirm) { showAuthError('Passwords do not match.'); return; }
  btn.disabled = true; btn.textContent = 'Creating account…';
  try {
    const data = await signUp(email, password, { firstName, lastName });
    if (data?.session?.user) {
      showToast(`Welcome, ${firstName}! âœ¦`);
      closeAuthModal();
    } else {
    showAuthSuccess('✅ Account created! Check your email to confirm, then sign in.');
    setTimeout(() => switchAuthTab('login'), 2500);
    }
  } catch (err) {
    showAuthError(err.message || 'Registration failed. Please try again.');
  } finally {
    btn.disabled = false; btn.textContent = 'Create Account';
  }
}

// ── UI: Unlock Modal ──────────────────────────────────────
handleRegister = async function(e) {
  if (AUTH_DISABLED) return;
  e.preventDefault();
  clearAuthMessages();

  const firstName = document.getElementById('register-first-name')?.value.trim() || '';
  const lastName = document.getElementById('register-last-name')?.value.trim() || '';
  const email = document.getElementById('register-email')?.value.trim() || '';
  const password = document.getElementById('register-password')?.value || '';
  const confirm = document.getElementById('register-confirm')?.value || '';
  const btn = document.getElementById('register-submit-btn');

  if (!firstName) { showAuthError('Please enter your first name.'); return; }
  if (!email || !password || !confirm) { showAuthError('Please fill in all fields.'); return; }
  if (password.length < 6) { showAuthError('Password must be at least 6 characters.'); return; }
  if (password !== confirm) { showAuthError('Passwords do not match.'); return; }

  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Creating account...';
  }

  try {
    const data = await signUp(email, password, { firstName, lastName });
    if (data?.session?.user) {
      showToast(`Welcome, ${firstName}!`);
      closeAuthModal();
    } else {
      showAuthSuccess('Account created! Check your email to confirm, then sign in.');
      setTimeout(() => switchAuthTab('login'), 2500);
    }
  } catch (err) {
    showAuthError(err.message || 'Registration failed. Please try again.');
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = 'Create Account';
    }
  }
};

window.handleRegister = handleRegister;

function showUnlockModal() {
  closeUnlockModal();
}
function closeUnlockModal() {
  document.getElementById('unlock-overlay')?.classList.remove('visible');
  const inp = document.getElementById('unlock-code-input');
  if (inp) inp.value = '';
  const err = document.getElementById('unlock-error');
  if (err) err.textContent = '';
  const suc = document.getElementById('unlock-success-msg');
  if (suc) { suc.style.display = 'none'; }
  const btn = document.getElementById('unlock-submit-btn');
  if (btn) { btn.style.display = ''; btn.disabled = false; btn.textContent = 'Unlock'; }
}

async function handleUnlockSubmit() {
  closeUnlockModal();
  return;
  const code = document.getElementById('unlock-code-input').value;
  const errEl = document.getElementById('unlock-error');
  const sucEl = document.getElementById('unlock-success-msg');
  const btn = document.getElementById('unlock-submit-btn');
  if (!code) return;
  errEl.textContent = '';
  btn.disabled = true; btn.textContent = 'Checking…';
  
  try {
    const ok = await attemptUnlock(code);
    if (ok) {
      if (sucEl) sucEl.style.display = 'block';
      btn.style.display = 'none';
      showToast('🔓 Full access unlocked! Everything is yours.');
      setTimeout(closeUnlockModal, 2000);
    } else {
      errEl.textContent = 'Incorrect code. Please try again.';
      btn.disabled = false; btn.textContent = 'Unlock';
    }
  } catch (err) {
    errEl.textContent = 'Error verifying code. Try again.';
    console.error(err);
    btn.disabled = false; btn.textContent = 'Unlock';
  }
}

// ── UI: Sidebar (graceful no-ops — sidebar removed in new layout) ─────
function openSidebar()  { /* sidebar replaced by bottom nav */ }
function closeSidebar() { /* no-op */  }
function toggleSidebar(){ /* no-op */  }
function toggleSidebarSection(id) { document.getElementById(id)?.classList.toggle('collapsed'); }

function updateHeaderAuthUI() {
  const area = document.getElementById('header-auth-area');
  if (area) {
    if (AUTH_DISABLED) {
      area.innerHTML = '';
    } else if (currentUser) {
      const name = getCurrentUserPreferredName();
      area.innerHTML = `<button class="header-auth-btn" onclick="openAccountSheet()">👤 ${name}</button>`;
    } else {
      area.innerHTML = `<button class="header-auth-btn" onclick="showAuthModal('login')">Sign In / Register</button>`;
    }
  }
  // Refresh home dashboard greeting if that function exists (defined in app-shell.js)
  if (typeof refreshHomeDashboard === 'function') refreshHomeDashboard();
}

function updateSidebarDashboard() { /* no-op — sidebar removed */ }

function renderSavedProfiles() {
  // app-shell.js overrides this — this stub is a fallback
  const list = document.getElementById('sidebar-profiles-list');
  if (list) list.innerHTML = '';
  // Trigger profiles panel refresh if available
  if (typeof renderProfilesPanel === 'function') renderProfilesPanel();
}

// Intercept monthly accordion clicks for paywall
document.addEventListener('DOMContentLoaded', () => {
  // Close modals on overlay click
  document.getElementById('auth-overlay')?.addEventListener('click', e => {
    if (e.target.id === 'auth-overlay') closeAuthModal();
  });
  document.getElementById('unlock-overlay')?.addEventListener('click', e => {
    if (e.target.id === 'unlock-overlay') closeUnlockModal();
  });
  document.getElementById('sidebar-backdrop')?.addEventListener('click', closeSidebar);
});
