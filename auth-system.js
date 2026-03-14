/* ═══════════════════════════════════════════════════════════
   AUTH SYSTEM — vibrationalidentity.com
   ═══════════════════════════════════════════════════════════ */

const SUPABASE_URL  = 'https://dkcpvzwkdvicebbskeuy.supabase.co';
const SUPABASE_ANON = 'sb_publishable_ttoONHM77iBQh34xPNciqQ_bZi8LwHn';
const UNLOCK_CODE   = 'kotzev';

// ── Init Supabase via CDN global ──────────────────────────
const sb = supabase.createClient(SUPABASE_URL, SUPABASE_ANON);

// ── App State ─────────────────────────────────────────────
let currentUser   = null;
let userSettings  = null;
let savedProfiles = [];

// ── Helpers ───────────────────────────────────────────────
function isUnlocked() {
  return !!(userSettings && userSettings.is_unlocked);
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
  if (!currentUser) { userSettings = null; return; }
  const { data, error } = await sb
    .from('user_settings').select('*').eq('id', currentUser.id).single();
  if (error) {
    // Row might not exist yet — create it
    const { data: created } = await sb
      .from('user_settings')
      .insert({ id: currentUser.id, email: currentUser.email, is_unlocked: false })
      .select().single();
    userSettings = created || { is_unlocked: false };
  } else {
    userSettings = data;
  }
}

async function loadSavedProfiles() {
  if (!currentUser) { savedProfiles = []; renderSavedProfiles(); return; }
  const { data } = await sb
    .from('saved_profiles').select('*')
    .eq('user_id', currentUser.id)
    .order('created_at', { ascending: false });
  savedProfiles = data || [];
  renderSavedProfiles();
}

// ── Auth state listener ───────────────────────────────────
sb.auth.onAuthStateChange(async (event, session) => {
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
async function signUp(email, password) {
  const { data, error } = await sb.auth.signUp({ email, password });
  if (error) throw error;
  return data;
}
async function signIn(email, password) {
  const { data, error } = await sb.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}
async function signOut() {
  await sb.auth.signOut();
  currentUser = null; userSettings = null; savedProfiles = [];
  renderSavedProfiles();
  updateHeaderAuthUI();
  updatePaywall();
  closeSidebar();
  showToast('Logged out ✦');
}

// ── Unlock Code ───────────────────────────────────────────
async function attemptUnlock(code) {
  if (!currentUser) { showAuthModal('login'); closeUnlockModal(); return false; }
  if (code.toLowerCase().trim() !== UNLOCK_CODE) return false;
  const { error } = await sb
    .from('user_settings')
    .update({ is_unlocked: true })
    .eq('id', currentUser.id);
  if (error) throw error;
  userSettings = { ...userSettings, is_unlocked: true };
  updatePaywall();
  updateHeaderAuthUI();
  return true;
}

// ── Save / Delete Profiles ────────────────────────────────
async function saveCurrentProfile() {
  if (!currentUser) { showAuthModal('login'); return; }
  // Grab data from the live form values / results
  const fn = document.getElementById('firstName')?.value.trim() || '';
  const mn = document.getElementById('middleName')?.value.trim() || '';
  const ln = document.getElementById('lastName')?.value.trim() || '';
  const dob = document.getElementById('dob')?.value || '';
  const pyNum = document.getElementById('py-number')?.textContent || '';
  if (!fn || !dob) { showToast('No active profile to save', 'error'); return; }
  const profileName = [fn, mn, ln].filter(Boolean).join(' ');
  // Check for duplicate
  const exists = savedProfiles.find(p =>
    p.first_name === fn && p.last_name === ln && p.dob === dob);
  if (exists) { showToast(`${profileName} is already saved!`); return; }
  const { data, error } = await sb.from('saved_profiles').insert({
    user_id: currentUser.id,
    profile_name: profileName,
    first_name: fn, middle_name: mn, last_name: ln, dob,
    profile_data: { py_number: pyNum }
  }).select().single();
  if (error) { showToast('Could not save profile', 'error'); return; }
  savedProfiles.unshift(data);
  renderSavedProfiles();
  showToast(`✦ ${profileName} saved!`);
  const btn = document.getElementById('save-profile-btn');
  if (btn) { btn.classList.add('saved'); btn.innerHTML = '✅ Saved to More Charts'; }
}

async function deleteProfile(id) {
  await sb.from('saved_profiles').delete().eq('id', id).eq('user_id', currentUser.id);
  savedProfiles = savedProfiles.filter(p => p.id !== id);
  renderSavedProfiles();
  showToast('Profile removed');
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
function doActualRestart() {
  // Call the existing restart logic in script.js
  if (typeof restartApp === 'function') restartApp();
  else {
    ['card-results','card-loading','monthly-accordion','sales-section','services-section'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.classList.add('hidden');
    });
    const form = document.getElementById('card-form');
    if (form) form.classList.remove('hidden');
  }
  // Reset save button
  const btn = document.getElementById('save-profile-btn');
  if (btn) { btn.classList.remove('saved'); btn.innerHTML = '💾 Save to More Charts'; }
}

// ── Paywall ───────────────────────────────────────────────
const LOCKED_FEATURES = [
  { id: 'monthly-accordion', title: 'Monthly Guidance', sub: 'Unlock to see personalized month-by-month guidance.' },
];

function updatePaywall() {
  const unlocked = isUnlocked();
  // Monthly accordion paywall
  const ma = document.getElementById('monthly-accordion');
  if (ma) {
    let lock = ma.querySelector('.paywall-lock');
    if (!unlocked) {
      if (!lock) {
        lock = document.createElement('div');
        lock.className = 'paywall-lock';
        lock.innerHTML = `
          <div class="paywall-lock__icon">🔒</div>
          <div class="paywall-lock__title">Premium Content</div>
          <div class="paywall-lock__sub">Monthly Guidance is locked.<br>Enter your unlock code or purchase access.</div>
          <button class="paywall-unlock-btn" onclick="showUnlockModal()">🔓 Unlock Full Access</button>`;
        ma.style.position = 'relative';
        ma.appendChild(lock);
      }
    } else {
      if (lock) lock.remove();
    }
  }

  // Nav links - forensic & case studies
  const navLinks = document.querySelectorAll('.nav-tab');
  navLinks.forEach(link => {
    const href = link.getAttribute('href') || '';
    if (href.includes('forensic') || href.includes('case-studies')) {
      if (!unlocked) {
        link.classList.add('nav-locked');
        link.dataset.origHref = link.getAttribute('href');
        link.removeAttribute('href');
        link.addEventListener('click', paywallNavHandler);
      } else {
        link.classList.remove('nav-locked');
        if (link.dataset.origHref) {
          link.setAttribute('href', link.dataset.origHref);
          delete link.dataset.origHref;
        }
        link.removeEventListener('click', paywallNavHandler);
      }
    }
  });

  // Locked service buttons
  const lockedBtns = ['btn-first-name-inquiry','btn-love-match-inquiry','btn-year-ess','btn-mind-mode'];
  lockedBtns.forEach(btnId => {
    const btn = document.getElementById(btnId);
    if (!btn) return;
    if (!unlocked) {
      btn.dataset.origOnclick = btn.getAttribute('onclick') || '';
      btn.setAttribute('onclick', 'showUnlockModal()');
      btn.style.opacity = '0.75';
    } else {
      if (btn.dataset.origOnclick) {
        btn.setAttribute('onclick', btn.dataset.origOnclick);
        delete btn.dataset.origOnclick;
      }
      btn.style.opacity = '';
    }
  });
}

function paywallNavHandler(e) {
  e.preventDefault();
  if (!currentUser) showAuthModal('login');
  else showUnlockModal();
}

// ── UI: Auth Modal ────────────────────────────────────────
function showAuthModal(tab = 'login') {
  document.getElementById('auth-overlay').classList.add('visible');
  switchAuthTab(tab);
  setTimeout(() => document.querySelector('#auth-overlay .auth-input')?.focus(), 120);
}
function closeAuthModal() {
  document.getElementById('auth-overlay').classList.remove('visible');
  clearAuthMessages();
}
function switchAuthTab(tab) {
  document.querySelectorAll('.auth-tab').forEach(t => t.classList.toggle('active', t.dataset.tab === tab));
  document.getElementById('auth-login-form').style.display = tab === 'login' ? 'block' : 'none';
  document.getElementById('auth-register-form').style.display = tab === 'register' ? 'block' : 'none';
  clearAuthMessages();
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
  e.preventDefault();
  clearAuthMessages();
  const email = document.getElementById('register-email').value.trim();
  const password = document.getElementById('register-password').value;
  const confirm = document.getElementById('register-confirm').value;
  const btn = document.getElementById('register-submit-btn');
  if (!email || !password || !confirm) { showAuthError('Please fill in all fields.'); return; }
  if (password.length < 6) { showAuthError('Password must be at least 6 characters.'); return; }
  if (password !== confirm) { showAuthError('Passwords do not match.'); return; }
  btn.disabled = true; btn.textContent = 'Creating account…';
  try {
    await signUp(email, password);
    showAuthSuccess('✅ Account created! Check your email to confirm, then sign in.');
    setTimeout(() => switchAuthTab('login'), 2500);
  } catch (err) {
    showAuthError(err.message || 'Registration failed. Please try again.');
  } finally {
    btn.disabled = false; btn.textContent = 'Create Account';
  }
}

// ── UI: Unlock Modal ──────────────────────────────────────
function showUnlockModal() {
  if (!currentUser) { showAuthModal('login'); return; }
  document.getElementById('unlock-overlay').classList.add('visible');
  setTimeout(() => document.getElementById('unlock-code-input')?.focus(), 120);
}
function closeUnlockModal() {
  document.getElementById('unlock-overlay').classList.remove('visible');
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
  const code = document.getElementById('unlock-code-input').value;
  const errEl = document.getElementById('unlock-error');
  const sucEl = document.getElementById('unlock-success-msg');
  const btn = document.getElementById('unlock-submit-btn');
  errEl.textContent = '';
  btn.disabled = true; btn.textContent = 'Checking…';
  try {
    const ok = await attemptUnlock(code);
    if (ok) {
      sucEl.style.display = 'block';
      btn.style.display = 'none';
      showToast('🔓 Full access unlocked! Everything is yours.');
      setTimeout(closeUnlockModal, 2000);
    } else {
      errEl.textContent = 'Incorrect code. Please try again.';
    }
  } catch (err) {
    errEl.textContent = 'Something went wrong. Please try again.';
  } finally {
    btn.disabled = false;
    if (!isUnlocked()) { btn.style.display = ''; btn.textContent = 'Unlock'; }
  }
}

// ── UI: Sidebar ───────────────────────────────────────────
function openSidebar() {
  document.getElementById('sidebar-panel').classList.add('open');
  document.getElementById('sidebar-backdrop').classList.add('visible');
  document.getElementById('sidebar-toggle').classList.add('open');
  updateSidebarDashboard();
}
function closeSidebar() {
  document.getElementById('sidebar-panel').classList.remove('open');
  document.getElementById('sidebar-backdrop').classList.remove('visible');
  document.getElementById('sidebar-toggle').classList.remove('open');
}
function toggleSidebar() {
  document.getElementById('sidebar-panel').classList.contains('open') ? closeSidebar() : openSidebar();
}
function toggleSidebarSection(id) {
  document.getElementById(id)?.classList.toggle('collapsed');
}

function updateHeaderAuthUI() {
  const area = document.getElementById('header-auth-area');
  if (!area) return;
  if (currentUser) {
    const name = (currentUser.email || '').split('@')[0];
    const badge = isUnlocked() ? `<span class="unlocked-badge">🔓 Full Access</span>` : '';
    area.innerHTML = `
      ${badge}
      <button class="header-auth-btn" onclick="openSidebar()">👤 ${name}</button>`;
  } else {
    area.innerHTML = `<button class="header-auth-btn" onclick="showAuthModal('login')">Sign In / Register</button>`;
  }
}

function updateSidebarDashboard() {
  const userSection = document.getElementById('sidebar-user-section');
  const guestSection = document.getElementById('sidebar-guest-section');
  if (!userSection || !guestSection) return;
  if (currentUser) {
    userSection.style.display = '';
    guestSection.style.display = 'none';
    const name = (currentUser.email || '').split('@')[0];
    const initial = name[0].toUpperCase();
    document.getElementById('sidebar-avatar').textContent = initial;
    document.getElementById('sidebar-display-name').textContent = name;
    document.getElementById('sidebar-display-email').textContent = currentUser.email;
    // Dashboard card
    const pyNum = document.getElementById('py-number')?.textContent || '—';
    const fn = document.getElementById('firstName')?.value || 'You';
    document.getElementById('sidebar-py-num').textContent = pyNum;
    document.getElementById('sidebar-py-name').textContent = fn;
  } else {
    userSection.style.display = 'none';
    guestSection.style.display = '';
  }
}

function renderSavedProfiles() {
  const list = document.getElementById('sidebar-profiles-list');
  if (!list) return;
  if (!currentUser || savedProfiles.length === 0) {
    list.innerHTML = `<div class="sidebar-empty-state"><span class="empty-icon">📂</span>No saved profiles yet.<br>Look someone up and save them here!</div>`;
    return;
  }
  list.innerHTML = savedProfiles.map(p => {
    const initial = (p.profile_name || p.first_name || '?')[0].toUpperCase();
    const pyNum = p.profile_data?.py_number || '—';
    return `
      <div class="sidebar-profile-item" onclick="loadSavedProfileIntoForm(${JSON.stringify(p).replace(/"/g, '&quot;')})">
        <div class="sidebar-profile-avatar">${initial}</div>
        <div class="sidebar-profile-info">
          <div class="sidebar-profile-name">${p.profile_name}</div>
          <div class="sidebar-profile-dob">${p.dob} · PY ${pyNum}</div>
        </div>
        <button class="sidebar-profile-delete" onclick="event.stopPropagation(); deleteProfile('${p.id}')" title="Remove">✕</button>
      </div>`;
  }).join('');
}

// Intercept monthly accordion clicks for paywall
document.addEventListener('DOMContentLoaded', () => {
  const monthlyList = document.getElementById('monthly-list');
  if (monthlyList) {
    monthlyList.addEventListener('click', e => {
      if (!isUnlocked()) {
        e.stopImmediatePropagation();
        e.preventDefault();
        showUnlockModal();
      }
    }, true); // capture phase
  }

  // Unlock input enter key
  document.getElementById('unlock-code-input')?.addEventListener('keydown', e => {
    if (e.key === 'Enter') handleUnlockSubmit();
  });

  // Close modals on overlay click
  document.getElementById('auth-overlay')?.addEventListener('click', e => {
    if (e.target.id === 'auth-overlay') closeAuthModal();
  });
  document.getElementById('unlock-overlay')?.addEventListener('click', e => {
    if (e.target.id === 'unlock-overlay') closeUnlockModal();
  });
  document.getElementById('sidebar-backdrop')?.addEventListener('click', closeSidebar);
});
