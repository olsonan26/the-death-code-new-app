/* ═══════════════════════════════════════════════════════════
   APP SHELL — vibrationalidentity.com
   SPA navigation, auth splash, form auto-fill, profiles panel
   ═══════════════════════════════════════════════════════════ */
'use strict';

/* ─────────────────────────────────────────────────────────────
   STUB: keep auth-system.js happy — it references these
   Our overrides run AFTER auth-system loads (we load last)
───────────────────────────────────────────────────────────── */
// auth-system.js defines openSidebar/closeSidebar — we shadow them
// so any call to closeSidebar() after signOut is a no-op
const _realCloseSidebar = window.closeSidebar;
window.openSidebar   = function() {};
window.closeSidebar  = function() {};
window.toggleSidebar = function() {};
window.updateSidebarDashboard = function() {};

/* ─────────────────────────────────────────────────────────────
   TAB NAVIGATION
───────────────────────────────────────────────────────────── */
let activeTab = 'home';

function switchTab(tabName) {
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-tab-btn').forEach(b => b.classList.remove('active'));

  const panel = document.getElementById(`${tabName}-panel`);
  if (panel) panel.classList.add('active');

  const btn = document.getElementById(`nav-${tabName}`);
  if (btn) btn.classList.add('active');

  activeTab = tabName;

  if (tabName === 'profiles')  renderProfilesPanel();
  if (tabName === 'home')      refreshHomeDashboard();
}

/* ─────────────────────────────────────────────────────────────
   AUTH SPLASH
───────────────────────────────────────────────────────────── */
function hideSplash() {
  const splash = document.getElementById('auth-splash');
  if (splash) splash.classList.add('hidden');
}
function showSplash() {
  const splash = document.getElementById('auth-splash');
  if (splash) splash.classList.remove('hidden');
}
function splashCreateAccount() { hideSplash(); showAuthModal('register'); }
function splashSignIn()        { hideSplash(); showAuthModal('login'); }
function splashGuestMode()     { hideSplash(); }

/* ─────────────────────────────────────────────────────────────
   FORM SUBMIT — script.js handles the real calculation
   App.init() registers: DOM.form.addEventListener('submit', ...)
   We just dispatch the submit event — which App picks up.
───────────────────────────────────────────────────────────── */
function runCalculation() {
  const form = document.getElementById('py-form');
  if (!form) return;
  // Let the existing App handler run (it calls e.preventDefault internally)
  form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  // After calc runs, save user's own profile for future auto-load
  setTimeout(saveUserOwnProfile, 1800);
}

/* ─────────────────────────────────────────────────────────────
   USER'S OWN PROFILE — AUTO-SAVE & AUTO-LOAD
   We store the user's personal data in user_settings extra cols
───────────────────────────────────────────────────────────── */
async function saveUserOwnProfile() {
  if (!currentUser) return;
  const fn    = document.getElementById('firstName')?.value.trim()  || '';
  const mn    = document.getElementById('middleName')?.value.trim() || '';
  const ln    = document.getElementById('lastName')?.value.trim()   || '';
  const dob   = document.getElementById('dob')?.value               || '';
  const email = document.getElementById('email')?.value.trim()      || '';

  if (!fn || !dob) return; // nothing to save yet

  try {
    await sb.from('user_settings').upsert({
      id:              currentUser.id,
      email:           currentUser.email,
      own_first_name:  fn,
      own_middle_name: mn,
      own_last_name:   ln,
      own_dob:         dob,
      own_email:       email
    }, { onConflict: 'id' });

    // Update our local cache
    if (userSettings) {
      userSettings.own_first_name  = fn;
      userSettings.own_middle_name = mn;
      userSettings.own_last_name   = ln;
      userSettings.own_dob         = dob;
    }
    refreshHomeDashboard();
  } catch (e) {
    // Silent — persisting is best-effort
  }
}

function autoLoadUserProfile() {
  if (!userSettings) return;
  const fn  = userSettings.own_first_name  || '';
  const mn  = userSettings.own_middle_name || '';
  const ln  = userSettings.own_last_name   || '';
  const dob = userSettings.own_dob         || '';

  if (!fn || !dob) return; // first-time user, no stored data

  const fnEl  = document.getElementById('firstName');
  const mnEl  = document.getElementById('middleName');
  const lnEl  = document.getElementById('lastName');
  const dobEl = document.getElementById('dob');

  // Fill only if currently empty
  if (fnEl  && !fnEl.value)  fnEl.value  = fn;
  if (mnEl  && !mnEl.value)  mnEl.value  = mn;
  if (lnEl  && !lnEl.value)  lnEl.value  = ln;
  if (dobEl && !dobEl.value) dobEl.value = dob;

  // Auto-trigger calculation only if results card not already showing
  setTimeout(() => {
    const resultsCard = document.getElementById('card-results');
    const resultsVisible = resultsCard && !resultsCard.classList.contains('hidden');
    if (!resultsVisible) runCalculation();
  }, 400);
}

/* ─────────────────────────────────────────────────────────────
   HOME PANEL — greeting + PY summary
───────────────────────────────────────────────────────────── */
function refreshHomeDashboard() {
  const greetEl   = document.getElementById('home-greeting-name');
  const avatarBtn = document.getElementById('home-avatar-btn');
  if (!greetEl || !avatarBtn) return;

  if (currentUser) {
    const fn      = userSettings?.own_first_name || (currentUser.email || '').split('@')[0];
    const initial = (fn[0] || '?').toUpperCase();
    greetEl.textContent   = fn;
    avatarBtn.textContent = initial;
  } else {
    greetEl.textContent   = 'Guest';
    avatarBtn.textContent = '?';
  }
}

/* ─────────────────────────────────────────────────────────────
   ADD PERSON MODAL
───────────────────────────────────────────────────────────── */
function openAddPersonModal() {
  if (!currentUser) { showAuthModal('login'); return; }
  const overlay = document.getElementById('add-person-overlay');
  if (overlay) overlay.classList.add('visible');
  setTimeout(() => document.getElementById('ap-first-name')?.focus(), 150);
}

function closeAddPersonModal() {
  const overlay = document.getElementById('add-person-overlay');
  if (overlay) overlay.classList.remove('visible');
  ['ap-first-name','ap-middle-name','ap-last-name','ap-dob'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  const err = document.getElementById('add-person-error');
  if (err) err.textContent = '';
}

async function submitAddPerson() {
  const fn    = document.getElementById('ap-first-name')?.value.trim() || '';
  const mn    = document.getElementById('ap-middle-name')?.value.trim() || '';
  const ln    = document.getElementById('ap-last-name')?.value.trim()  || '';
  const dob   = document.getElementById('ap-dob')?.value || '';
  const errEl = document.getElementById('add-person-error');
  const btn   = document.getElementById('ap-submit-btn');

  if (errEl) errEl.textContent = '';
  if (!fn)  { if (errEl) errEl.textContent = 'Please enter at least a first name.'; return; }
  if (!dob) { if (errEl) errEl.textContent = 'Please enter a date of birth.'; return; }
  if (!currentUser) { closeAddPersonModal(); showAuthModal('login'); return; }

  if (btn) { btn.disabled = true; btn.textContent = 'Adding…'; }

  try {
    const pyNum       = computePY(dob);
    const profileName = [fn, mn, ln].filter(Boolean).join(' ');

    const dup = (savedProfiles || []).find(p =>
      p.first_name === fn && p.last_name === ln && p.dob === dob);
    if (dup) {
      if (errEl) errEl.textContent = `${profileName} is already in your profiles.`;
      return;
    }

    const { data, error } = await sb.from('saved_profiles').insert({
      user_id:      currentUser.id,
      profile_name: profileName,
      first_name:   fn,
      middle_name:  mn,
      last_name:    ln,
      dob,
      profile_data: { py_number: pyNum }
    }).select().single();

    if (error) throw error;
    savedProfiles.unshift(data);
    closeAddPersonModal();
    showToast(`✦ ${profileName} added!`);
    switchTab('profiles');

  } catch(err) {
    if (errEl) errEl.textContent = 'Could not save. Please try again.';
    console.error(err);
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = 'Add to My Profiles ✦'; }
  }
}

function computePY(dobStr) {
  try {
    const dob   = new Date(dobStr + 'T00:00:00');
    const month = dob.getMonth() + 1;
    const day   = dob.getDate();
    const yr    = new Date().getFullYear();
    const sumD  = (n) => {
      let v = n;
      while (v > 9) v = String(v).split('').reduce((a, d) => a + parseInt(d), 0);
      return v;
    };
    return sumD(month + day + sumD(yr));
  } catch { return '—'; }
}

/* ─────────────────────────────────────────────────────────────
   PROFILES PANEL
───────────────────────────────────────────────────────────── */
function renderProfilesPanel() {
  const container = document.getElementById('profiles-panel-content');
  if (!container) return;

  if (!currentUser) {
    container.innerHTML = `
      <div class="profiles-empty">
        <span class="profiles-empty-icon">🔐</span>
        <div class="profiles-empty-title">Sign in to see your profiles</div>
        <div class="profiles-empty-sub">Create a free account to save people and access their numerological insights anytime.</div>
        <button class="profiles-empty-btn" onclick="showAuthModal('login')">Sign In / Create Account</button>
      </div>`;
    return;
  }

  if (!savedProfiles || savedProfiles.length === 0) {
    container.innerHTML = `
      <div class="profiles-empty">
        <span class="profiles-empty-icon">👥</span>
        <div class="profiles-empty-title">No profiles saved yet</div>
        <div class="profiles-empty-sub">Tap the + in the middle of the nav bar to add someone and explore their numerological blueprint.</div>
        <button class="profiles-empty-btn" onclick="openAddPersonModal()">+ Add Your First Person</button>
      </div>`;
    return;
  }

  const count = `${savedProfiles.length} ${savedProfiles.length === 1 ? 'person' : 'people'} saved`;
  container.innerHTML = `
    <div class="profiles-header-bar">
      <div class="profiles-title">My Profiles</div>
      <div class="profiles-count">${count}</div>
    </div>
    <div class="profiles-grid">
      ${savedProfiles.map(p => {
        const initial = (p.profile_name || p.first_name || '?')[0].toUpperCase();
        const pyNum   = p.profile_data?.py_number || '—';
        const dobFmt  = p.dob
          ? new Date(p.dob + 'T00:00:00').toLocaleDateString('en-US', { month:'short', day:'numeric', year:'numeric' })
          : '';
        const pid = JSON.stringify(p).replace(/"/g, '&quot;');
        return `
          <div class="profile-card" onclick="openProfileDetail(${pid})">
            <div class="profile-card-avatar">${initial}</div>
            <div class="profile-card-info">
              <div class="profile-card-name">${p.profile_name}</div>
              <div class="profile-card-meta">${dobFmt}</div>
            </div>
            <div class="profile-card-right">
              <div class="profile-card-py">PY ${pyNum}</div>
              <button class="profile-card-delete-btn"
                onclick="event.stopPropagation(); confirmDeleteProfile('${p.id}', '${(p.profile_name||'').replace(/'/g, "\\'")}')">✕</button>
            </div>
          </div>`;
      }).join('')}
    </div>`;
}

/* Patch auth-system's renderSavedProfiles so it refreshes our panel too */
function renderSavedProfiles() {
  // Refresh the profiles panel if it's the active tab
  if (activeTab === 'profiles') renderProfilesPanel();
  // Gracefully handle the old sidebar list (it's gone, so this is a no-op)
  const list = document.getElementById('sidebar-profiles-list');
  if (list) list.innerHTML = '';
}

function confirmDeleteProfile(id, name) {
  if (confirm(`Remove "${name}" from your profiles?`)) {
    deleteProfile(id).then(() => renderProfilesPanel());
  }
}

/* ─────────────────────────────────────────────────────────────
   PROFILE DETAIL SLIDE-IN PANEL
───────────────────────────────────────────────────────────── */
let currentDetailProfile = null;
const SECTION_TABS = [
  { id: 'year',   label: 'Year',    icon: '🌀' },
  { id: 'months', label: 'Monthly', icon: '🗓' },
  { id: 'ess',    label: 'Ess',     icon: '✦'  },
  { id: 'mind',   label: 'Mind',    icon: '🧠' },
];

function openProfileDetail(profileOrJson) {
  let profile;
  if (typeof profileOrJson === 'string') {
    try { profile = JSON.parse(profileOrJson); } catch { return; }
  } else { profile = profileOrJson; }
  currentDetailProfile = profile;

  const panel = document.getElementById('profile-detail-panel');
  if (!panel) return;

  document.getElementById('pd-name').textContent = profile.profile_name;
  document.getElementById('pd-dob').textContent  = profile.dob
    ? new Date(profile.dob + 'T00:00:00').toLocaleDateString('en-US', { year:'numeric', month:'long', day:'numeric' })
    : '';
  document.getElementById('pd-avatar').textContent = (profile.profile_name || '?')[0].toUpperCase();
  document.getElementById('pd-py-num').textContent  = `PY ${profile.profile_data?.py_number || '—'}`;

  const tabsEl = document.getElementById('pd-section-tabs');
  if (tabsEl) {
    tabsEl.innerHTML = SECTION_TABS.map((t, i) =>
      `<button class="section-tab-pill ${i===0?'active':''}" id="stab-${t.id}" onclick="switchSectionTab('${t.id}')">${t.icon} ${t.label}</button>`
    ).join('');
  }

  renderDetailSections(profile);
  panel.classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeProfileDetail() {
  const panel = document.getElementById('profile-detail-panel');
  if (panel) panel.classList.remove('open');
  document.body.style.overflow = '';
  currentDetailProfile = null;
}

function switchSectionTab(sectionId) {
  SECTION_TABS.forEach(t => {
    const tabBtn = document.getElementById(`stab-${t.id}`);
    const pane   = document.getElementById(`sp-${t.id}`);
    if (tabBtn) tabBtn.classList.toggle('active', t.id === sectionId);
    if (pane)   pane.classList.toggle('active',   t.id === sectionId);
  });
}

function renderDetailSections(profile) {
  const area = document.getElementById('pd-section-content');
  if (!area) return;
  const pyNum    = profile.profile_data?.py_number || '—';
  const unlocked = isUnlocked();
  const fn       = (profile.first_name || profile.profile_name || '').split(' ')[0];

  const lockCard = (label) => `
    <div class="unlock-required-card">
      <span class="unlock-required-icon">🔒</span>
      <div class="unlock-required-title">${label} is Locked</div>
      <div class="unlock-required-sub">Enter your unlock code to access this section.</div>
      <button class="unlock-required-btn" onclick="closeProfileDetail(); showUnlockModal();">🔑 Enter Unlock Code</button>
    </div>`;

  const loadBtn = `
    <button class="profiles-empty-btn" style="margin:24px auto;display:block;max-width:260px"
      onclick="loadProfileIntoCalculator()">Load ${fn}'s Full Reading →</button>`;

  area.innerHTML = `
    <div class="section-pane active" id="sp-year">
      <div class="section-card">
        <div class="section-card-title">Personal Year ${new Date().getFullYear()}</div>
        <div class="section-py-badge">${pyNum}</div>
        <div class="section-card-text">${getPYBlurb(pyNum)}</div>
      </div>
      ${loadBtn}
    </div>
    <div class="section-pane" id="sp-months">
      ${unlocked ? `<div class="section-card">
        <div class="section-card-title">Monthly Guidance</div>
        <div class="section-card-text">Load ${fn}'s full reading below to view their month-by-month guidance with all details.</div>
      </div>${loadBtn}` : lockCard('Monthly Guidance')}
    </div>
    <div class="section-pane" id="sp-ess">
      ${unlocked ? `<div class="section-card">
        <div class="section-card-title">Year Essence</div>
        <div class="section-card-text">Load ${fn}'s full reading to calculate their Year Essence and see deeper patterns.</div>
      </div>${loadBtn}` : lockCard('Year Essence')}
    </div>
    <div class="section-pane" id="sp-mind">
      ${unlocked ? `<div class="section-card">
        <div class="section-card-title">Mind's Default Mode</div>
        <div class="section-card-text">Load ${fn}'s full reading to reveal their hidden mental strategy.</div>
      </div>${loadBtn}` : lockCard("Mind's Strategy")}
    </div>`;
}

function loadProfileIntoCalculator() {
  if (!currentDetailProfile) return;
  const p = currentDetailProfile;
  closeProfileDetail();
  switchTab('home');
  // Clear any current results first (triggers form state)
  const form = document.getElementById('py-form');
  if (document.getElementById('card-results') && !document.getElementById('card-results').classList.contains('hidden')) {
    if (typeof App !== 'undefined') App.restart();
  }
  // Populate fields
  setTimeout(() => {
    const fnEl  = document.getElementById('firstName');
    const mnEl  = document.getElementById('middleName');
    const lnEl  = document.getElementById('lastName');
    const dobEl = document.getElementById('dob');
    const emEl  = document.getElementById('email');
    if (fnEl)  fnEl.value  = p.first_name  || '';
    if (mnEl)  mnEl.value  = p.middle_name || '';
    if (lnEl)  lnEl.value  = p.last_name   || '';
    if (dobEl) dobEl.value = p.dob         || '';
    // Pre-fill email from auth if blank
    if (emEl && !emEl.value) emEl.value = currentUser?.email || '';
    // Run calculation
    setTimeout(runCalculation, 150);
  }, 300);
}

function getPYBlurb(num) {
  const blurbs = {
    1:'A powerful year of new beginnings, independence, and fresh starts. Plant seeds and take bold action.',
    2:'A year of partnerships, patience, and emotional sensitivity. Relationships deepen and details matter.',
    3:'A vibrant year of expression, creativity, and social connection. Joy and communication are the themes.',
    4:'A year of building foundations, discipline, and hard work. Structure and sustainability are key.',
    5:'A dynamic year of change, freedom, and unexpected opportunities. Adaptability is everything.',
    6:'A year of responsibility, family, and nurturing. Home life and relationships take center stage.',
    7:'A year of introspection, spiritual growth, and inner wisdom. Solitude brings profound insights.',
    8:'A year of achievement, ambition, and material success. Power and recognition come to those who persevere.',
    9:'A year of completion, release, and compassion. Endings make way for something new.',
  };
  return blurbs[num] || 'A year rich with numerological significance and personal evolution.';
}

/* ─────────────────────────────────────────────────────────────
   ACCOUNT SHEET
───────────────────────────────────────────────────────────── */
function openAccountSheet() {
  if (!currentUser) { showAuthModal('login'); return; }
  const overlay = document.getElementById('account-sheet-overlay');
  if (!overlay) return;

  const name    = userSettings?.own_first_name || (currentUser.email || '').split('@')[0];
  const initial = (name[0] || '?').toUpperCase();

  const asAvatar = document.getElementById('as-avatar');
  const asName   = document.getElementById('as-name');
  const asEmail  = document.getElementById('as-email');
  const asBadge  = document.getElementById('as-unlocked-badge');

  if (asAvatar) asAvatar.textContent = initial;
  if (asName)   asName.textContent   = name;
  if (asEmail)  asEmail.textContent  = currentUser.email;
  if (asBadge)  asBadge.style.display = isUnlocked() ? 'inline-flex' : 'none';

  overlay.classList.add('visible');
}

function closeAccountSheet() {
  document.getElementById('account-sheet-overlay')?.classList.remove('visible');
}

function signOutAndShowSplash() {
  closeAccountSheet();
  signOut().then(() => { showSplash(); });
}

/* ─────────────────────────────────────────────────────────────
   INIT
───────────────────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {

  // Switch to home by default
  switchTab('home');

  // Auth state change → auto-load profile, hide splash
  sb.auth.onAuthStateChange(async (event, session) => {
    if (session && session.user) {
      hideSplash();
      // auth-system.js also fires and loads userSettings — wait briefly
      setTimeout(() => {
        autoLoadUserProfile();
        refreshHomeDashboard();
        if (activeTab === 'profiles') renderProfilesPanel();
      }, 900);
    } else if (event === 'SIGNED_OUT') {
      showSplash();
    }
  });

  // Check if already logged in on fresh load
  sb.auth.getSession().then(({ data }) => {
    if (data?.session) {
      hideSplash();
      // auth-system.js will load userSettings via its own onAuthStateChange
      setTimeout(() => {
        autoLoadUserProfile();
        refreshHomeDashboard();
      }, 1200);
    }
  });

  // Close add-person overlay on backdrop click
  document.getElementById('add-person-overlay')?.addEventListener('click', e => {
    if (e.target.id === 'add-person-overlay') closeAddPersonModal();
  });

  // Close account sheet on overlay click
  document.getElementById('account-sheet-overlay')?.addEventListener('click', e => {
    if (e.target.id === 'account-sheet-overlay') closeAccountSheet();
  });

  // Enter key to submit add-person form
  ['ap-first-name','ap-last-name','ap-dob'].forEach(id => {
    document.getElementById(id)?.addEventListener('keydown', e => {
      if (e.key === 'Enter') submitAddPerson();
    });
  });

  // Swipe-to-close on profile detail panel
  const detailPanel = document.getElementById('profile-detail-panel');
  if (detailPanel) {
    let startX = 0;
    detailPanel.addEventListener('touchstart', e => { startX = e.touches[0].clientX; }, { passive: true });
    detailPanel.addEventListener('touchend',   e => {
      if (e.changedTouches[0].clientX - startX > 80) closeProfileDetail();
    }, { passive: true });
  }

});
