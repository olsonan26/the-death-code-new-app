/* ═══════════════════════════════════════════════════════════
   APP SHELL — vibrationalidentity.com
   SPA navigation, auth splash, add-person flow, profile detail
   ═══════════════════════════════════════════════════════════ */

/* ─────────────────────────────────────────────────────────────
   AUTH SPLASH
───────────────────────────────────────────────────────────── */
function initAuthSplash() {
  // Listen for auth state from auth-system.js
  // When user is logged in or chooses guest, hide splash
  const splash = document.getElementById('auth-splash');
  if (!splash) return;

  // Check immediately if session exists
  sb.auth.getSession().then(({ data }) => {
    if (data.session) {
      hideSplash();
    }
  });
}

function hideSplash() {
  const splash = document.getElementById('auth-splash');
  if (splash) splash.classList.add('hidden');
}

function showSplash() {
  const splash = document.getElementById('auth-splash');
  if (splash) splash.classList.remove('hidden');
}

function splashCreateAccount() {
  hideSplash();
  showAuthModal('register');
}

function splashSignIn() {
  hideSplash();
  showAuthModal('login');
}

function splashGuestMode() {
  hideSplash();
  // Guest sees limited features
}

/* ─────────────────────────────────────────────────────────────
   BOTTOM NAV — TAB SWITCHING
───────────────────────────────────────────────────────────── */
let activeTab = 'home';

function switchTab(tabName) {
  // Hide all panels
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
  // Deactivate all nav buttons
  document.querySelectorAll('.nav-tab-btn').forEach(b => b.classList.remove('active'));

  // Show target panel
  const panel = document.getElementById(`${tabName}-panel`);
  if (panel) panel.classList.add('active');

  // Activate nav button
  const btn = document.getElementById(`nav-${tabName}`);
  if (btn) btn.classList.add('active');

  activeTab = tabName;

  // Refresh profile panel when switching to it
  if (tabName === 'profiles') renderProfilesPanel();
  if (tabName === 'forensics') renderForensicsPanel();
  if (tabName === 'home') refreshHomeDashboard();
}

/* ─────────────────────────────────────────────────────────────
   HOME PANEL
───────────────────────────────────────────────────────────── */
function refreshHomeDashboard() {
  const greetEl = document.getElementById('home-greeting-name');
  const avatarBtn = document.getElementById('home-avatar-btn');
  if (!greetEl || !avatarBtn) return;

  if (currentUser) {
    const name = (currentUser.email || '').split('@')[0];
    const initial = name[0].toUpperCase();
    greetEl.textContent = name;
    avatarBtn.textContent = initial;
  } else {
    greetEl.textContent = 'Guest';
    avatarBtn.textContent = '?';
  }

  // Sync PY number if results exist
  const pyNum = document.getElementById('py-number')?.textContent || '—';
  const homePN = document.getElementById('home-py-num-display');
  if (homePN) homePN.textContent = pyNum;
}

/* ─────────────────────────────────────────────────────────────
   ADD PERSON MODAL
───────────────────────────────────────────────────────────── */
function openAddPersonModal() {
  document.getElementById('add-person-overlay').classList.add('visible');
  setTimeout(() => document.getElementById('ap-first-name')?.focus(), 150);
}

function closeAddPersonModal() {
  document.getElementById('add-person-overlay').classList.remove('visible');
  clearAddPersonForm();
}

function clearAddPersonForm() {
  ['ap-first-name','ap-middle-name','ap-last-name','ap-dob'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  const err = document.getElementById('add-person-error');
  if (err) err.textContent = '';
}

async function submitAddPerson() {
  const fn  = document.getElementById('ap-first-name')?.value.trim() || '';
  const mn  = document.getElementById('ap-middle-name')?.value.trim() || '';
  const ln  = document.getElementById('ap-last-name')?.value.trim() || '';
  const dob = document.getElementById('ap-dob')?.value || '';
  const errEl = document.getElementById('add-person-error');
  const btn   = document.getElementById('ap-submit-btn');

  errEl.textContent = '';

  if (!fn) { errEl.textContent = 'Please enter at least a first name.'; return; }
  if (!dob) { errEl.textContent = 'Please enter a date of birth.'; return; }

  if (!currentUser) {
    closeAddPersonModal();
    showAuthModal('login');
    return;
  }

  btn.disabled = true; btn.textContent = 'Adding…';

  try {
    // Calculate personal year for this person
    const pyNum = calculatePersonalYear(fn, mn, ln, dob);
    const profileName = [fn, mn, ln].filter(Boolean).join(' ');

    // Check duplicate
    const dup = savedProfiles.find(p => p.first_name === fn && p.last_name === ln && p.dob === dob);
    if (dup) {
      errEl.textContent = `${profileName} is already in your profiles.`;
      btn.disabled = false; btn.textContent = 'Add to My Profiles';
      return;
    }

    const { data, error } = await sb.from('saved_profiles').insert({
      user_id: currentUser.id,
      profile_name: profileName,
      first_name: fn, middle_name: mn, last_name: ln, dob,
      profile_data: { py_number: pyNum }
    }).select().single();

    if (error) throw error;
    savedProfiles.unshift(data);
    closeAddPersonModal();
    showToast(`✦ ${profileName} added to Profiles!`);
    if (activeTab === 'profiles') renderProfilesPanel();
    else switchTab('profiles');

  } catch (err) {
    errEl.textContent = 'Could not save. Please try again.';
  } finally {
    btn.disabled = false; btn.textContent = 'Add to My Profiles';
  }
}

// Simple PY calculation using existing engine if available
function calculatePersonalYear(fn, mn, ln, dobStr) {
  try {
    // Try to use the existing script.js calculatePY function
    if (typeof calcPersonalYear === 'function') return calcPersonalYear(fn, mn, ln, dobStr);
    // Fallback: basic calculation
    const dob = new Date(dobStr + 'T00:00:00');
    const month = dob.getMonth() + 1;
    const day   = dob.getDate();
    const year  = new Date().getFullYear();
    let sum = month + day + year;
    while (sum > 9) {
      sum = String(sum).split('').reduce((a, d) => a + parseInt(d), 0);
    }
    return sum;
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
        <div class="profiles-empty-sub">Create an account to save people and access their numerological insights anytime.</div>
        <button class="profiles-empty-btn" onclick="showAuthModal('login')">Sign In / Create Account</button>
      </div>`;
    return;
  }

  if (savedProfiles.length === 0) {
    container.innerHTML = `
      <div class="profiles-empty">
        <span class="profiles-empty-icon">👥</span>
        <div class="profiles-empty-title">No profiles saved yet</div>
        <div class="profiles-empty-sub">Tap the + button to add someone and explore their numerological blueprint.</div>
        <button class="profiles-empty-btn" onclick="openAddPersonModal()">
          + Add Your First Person
        </button>
      </div>`;
    return;
  }

  const countMsg = `${savedProfiles.length} ${savedProfiles.length === 1 ? 'person' : 'people'} saved`;
  container.innerHTML = `
    <div class="profiles-header">
      <div class="profiles-title">My Profiles</div>
      <div class="profiles-count">${countMsg}</div>
    </div>
    <div class="profiles-grid">
      ${savedProfiles.map(p => {
        const initial = (p.profile_name || p.first_name || '?')[0].toUpperCase();
        const pyNum = p.profile_data?.py_number || '—';
        const dob = p.dob ? new Date(p.dob + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '';
        return `
          <div class="profile-card" onclick="openProfileDetail('${p.id}')">
            <div class="profile-card-avatar">${initial}</div>
            <div class="profile-card-info">
              <div class="profile-card-name">${p.profile_name}</div>
              <div class="profile-card-meta">Born ${dob}</div>
            </div>
            <div class="profile-card-py">PY ${pyNum}</div>
            <div class="profile-card-actions">
              <button class="profile-card-delete-btn" onclick="event.stopPropagation(); confirmDeleteProfile('${p.id}', '${p.profile_name}')" title="Remove">✕</button>
            </div>
          </div>`;
      }).join('')}
    </div>`;
}

function confirmDeleteProfile(id, name) {
  if (confirm(`Remove "${name}" from your profiles?`)) {
    deleteProfile(id).then(() => renderProfilesPanel());
  }
}

/* ─────────────────────────────────────────────────────────────
   PROFILE DETAIL VIEW
───────────────────────────────────────────────────────────── */
let currentDetailProfile = null;
const SECTION_TABS = [
  { id: 'year',   label: 'Year Cycle',     icon: '🌀' },
  { id: 'months', label: 'Monthly',        icon: '🗓' },
  { id: 'ess',    label: 'Year Ess',       icon: '✦'  },
  { id: 'mind',   label: 'Mind Mode',      icon: '🧠' },
];

function openProfileDetail(profileId) {
  const profile = savedProfiles.find(p => p.id === profileId);
  if (!profile) return;
  currentDetailProfile = profile;

  const panel = document.getElementById('profile-detail-panel');
  if (!panel) return;

  // Populate header
  document.getElementById('pd-name').textContent = profile.profile_name;
  document.getElementById('pd-dob').textContent  = profile.dob
    ? new Date(profile.dob + 'T00:00:00').toLocaleDateString('en-US', { year:'numeric', month:'long', day:'numeric' })
    : '';
  document.getElementById('pd-avatar').textContent = (profile.profile_name || '?')[0].toUpperCase();
  document.getElementById('pd-py-num').textContent  = `PY ${profile.profile_data?.py_number || '—'}`;

  // Render section tabs
  const tabsEl = document.getElementById('pd-section-tabs');
  tabsEl.innerHTML = SECTION_TABS.map((t, i) =>
    `<button class="section-tab-pill ${i === 0 ? 'active' : ''}" onclick="switchSectionTab('${t.id}')">${t.icon} ${t.label}</button>`
  ).join('');

  // Populate section panes
  renderSectionPanes(profile);

  panel.classList.add('open');
  // Prevent background scroll
  document.body.style.overflow = 'hidden';
}

function closeProfileDetail() {
  const panel = document.getElementById('profile-detail-panel');
  if (panel) panel.classList.remove('open');
  document.body.style.overflow = '';
  currentDetailProfile = null;
}

function switchSectionTab(sectionId) {
  document.querySelectorAll('.section-tab-pill').forEach(p =>
    p.classList.toggle('active', p.textContent.toLowerCase().includes(
      SECTION_TABS.find(t => t.id === sectionId)?.label.split(' ')[0].toLowerCase() || ''
    ))
  );
  // Actually match by onclick attribute
  document.querySelectorAll('.section-tab-pill').forEach(p => {
    const matches = p.getAttribute('onclick')?.includes(`'${sectionId}'`);
    p.classList.toggle('active', !!matches);
  });
  document.querySelectorAll('.section-pane').forEach(p =>
    p.classList.toggle('active', p.id === `sp-${sectionId}`)
  );
}

function renderSectionPanes(profile) {
  const area = document.getElementById('pd-section-content');
  if (!area) return;

  const pyNum = profile.profile_data?.py_number || '—';
  const unlocked = isUnlocked();

  const lockHtml = (label) => `
    <div class="unlock-required-card">
      <span class="unlock-required-icon">🔒</span>
      <div class="unlock-required-title">${label} is Locked</div>
      <div class="unlock-required-sub">Enter your unlock code or purchase access to see this section.</div>
      <button class="unlock-required-btn" onclick="showUnlockModal()">🔑 Enter Unlock Code</button>
    </div>`;

  area.innerHTML = `
    <div class="section-pane active" id="sp-year">
      <div class="section-card">
        <div class="section-card-title">Personal Year ${new Date().getFullYear()}</div>
        <div class="section-card-text">
          ${profile.profile_name.split(' ')[0]}'s Personal Year number is <strong style="color:#a855f7;font-size:18px">${pyNum}</strong>.
          ${getPYBlurb(pyNum)}
        </div>
      </div>
    </div>
    <div class="section-pane" id="sp-months">
      ${unlocked
        ? `<div class="section-card">
            <div class="section-card-title">Monthly Guidance</div>
            <div class="section-card-text" id="pd-monthly-content">
              Load the full profile below to view month-by-month guidance for ${profile.profile_name.split(' ')[0]}.
            </div>
           </div>
           <button class="profiles-empty-btn" style="margin:0 auto;display:block;width:calc(100% - 0px)"
             onclick="loadProfileIntoCalculator()">Load Full Profile →</button>`
        : lockHtml('Monthly Guidance')
      }
    </div>
    <div class="section-pane" id="sp-ess">
      ${unlocked
        ? `<div class="section-card">
            <div class="section-card-title">Year Ess</div>
            <div class="section-card-text">Open the full profile view to calculate ${profile.profile_name.split(' ')[0]}'s Year Essence for any target year.</div>
           </div>
           <button class="profiles-empty-btn" style="margin:0 auto;display:block"
             onclick="loadProfileIntoCalculator()">Load Full Profile →</button>`
        : lockHtml('Year Ess')
      }
    </div>
    <div class="section-pane" id="sp-mind">
      ${unlocked
        ? `<div class="section-card">
            <div class="section-card-title">Mind's Default Mode</div>
            <div class="section-card-text">Open the full profile to reveal ${profile.profile_name.split(' ')[0]}'s hidden mental strategy.</div>
           </div>
           <button class="profiles-empty-btn" style="margin:0 auto;display:block"
             onclick="loadProfileIntoCalculator()">Load Full Profile →</button>`
        : lockHtml("Mind's Strategy")
      }
    </div>`;
}

function loadProfileIntoCalculator() {
  if (!currentDetailProfile) return;
  closeProfileDetail();
  switchTab('home');
  // Populate form with profile data
  const p = currentDetailProfile;
  const fnEl = document.getElementById('firstName');
  const mnEl = document.getElementById('middleName');
  const lnEl = document.getElementById('lastName');
  const dobEl = document.getElementById('dob');
  if (fnEl) fnEl.value = p.first_name || '';
  if (mnEl) mnEl.value = p.middle_name || '';
  if (lnEl) lnEl.value = p.last_name || '';
  if (dobEl) dobEl.value = p.dob || '';
  // Auto-submit
  setTimeout(() => {
    const form = document.getElementById('py-form');
    if (form) form.dispatchEvent(new Event('submit', { bubbles: true }));
  }, 200);
}

function getPYBlurb(num) {
  const blurbs = {
    1: 'A powerful year of new beginnings, independence, and fresh starts. This is a year to plant seeds and take bold action.',
    2: 'A year of partnerships, patience, and emotional sensitivity. Relationships deepen and details matter.',
    3: 'A vibrant year of expression, creativity, and social connection. Joy and communication are the themes.',
    4: 'A year of building foundations, discipline, and hard work. Structure and sustainability are key.',
    5: 'A dynamic year of change, freedom, and unexpected opportunities. Adaptability is everything.',
    6: 'A year of responsibility, family, and nurturing. Home life and relationships take center stage.',
    7: 'A year of introspection, spiritual growth, and inner wisdom. Solitude brings profound insights.',
    8: 'A year of achievement, ambition, and material success. Power and recognition come to those who persevere.',
    9: 'A year of completion, release, and compassion. Endings make way for something new.',
  };
  return blurbs[num] || 'A year rich with numerological significance and personal evolution.';
}

/* ─────────────────────────────────────────────────────────────
   FORENSICS PANEL
───────────────────────────────────────────────────────────── */
function renderForensicsPanel() {
  const panel = document.getElementById('forensics-panel');
  if (!panel || panel.dataset.rendered === 'true') return;
  panel.dataset.rendered = 'true';
  // Already rendered in HTML
}

/* ─────────────────────────────────────────────────────────────
   ACCOUNT SHEET (tap avatar)
───────────────────────────────────────────────────────────── */
function openAccountSheet() {
  if (!currentUser) { showAuthModal('login'); return; }
  const overlay = document.getElementById('account-sheet-overlay');
  if (!overlay) return;

  const name = (currentUser.email || '').split('@')[0];
  const initial = name[0].toUpperCase();
  document.getElementById('as-avatar').textContent = initial;
  document.getElementById('as-name').textContent   = name;
  document.getElementById('as-email').textContent  = currentUser.email;
  const badge = document.getElementById('as-unlocked-badge');
  if (badge) badge.style.display = isUnlocked() ? 'inline-flex' : 'none';

  overlay.classList.add('visible');
}

function closeAccountSheet() {
  document.getElementById('account-sheet-overlay')?.classList.remove('visible');
}

/* ─────────────────────────────────────────────────────────────
   OVERRIDE signOut to show splash
───────────────────────────────────────────────────────────── */
function signOutAndShowSplash() {
  signOut().then(() => {
    closeAccountSheet();
    showSplash();
  });
}

/* ─────────────────────────────────────────────────────────────
   INIT
───────────────────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  initAuthSplash();
  switchTab('home');

  // Close add-person on overlay click
  document.getElementById('add-person-overlay')?.addEventListener('click', e => {
    if (e.target.id === 'add-person-overlay') closeAddPersonModal();
  });

  // Close account sheet on overlay click
  document.getElementById('account-sheet-overlay')?.addEventListener('click', e => {
    if (e.target.id === 'account-sheet-overlay') closeAccountSheet();
  });

  // Add-person DOB enter key
  document.getElementById('ap-dob')?.addEventListener('keydown', e => {
    if (e.key === 'Enter') submitAddPerson();
  });

  // Listen for auth changes to show/hide splash & update home header
  sb.auth.onAuthStateChange((event, session) => {
    if (session) {
      hideSplash();
      refreshHomeDashboard();
    } else {
      showSplash();
    }
  });

  // Override the existing sidebar-based save profile to update profiles panel
  const origSaveProfile = window.saveCurrentProfile;
  if (origSaveProfile) {
    window.saveCurrentProfile = async function() {
      await origSaveProfile();
      if (activeTab === 'profiles') renderProfilesPanel();
    };
  }
});
