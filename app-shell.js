/* ═══════════════════════════════════════════════════════════
   APP SHELL — vibrationalidentity.com
   v3 — fixes splash, add-person hang, save-profile, results
        choice screen, + centering, typewriter speed
   ═══════════════════════════════════════════════════════════ */
'use strict';

const AUTH_UI_DISABLED = true;

/* ─────────────────────────────────────────────────────────────
   STUB: keep auth-system.js happy (sidebar removed in new layout)
───────────────────────────────────────────────────────────── */
window.openSidebar         = function() {};
window.closeSidebar        = function() {};
window.toggleSidebar       = function() {};
window.updateSidebarDashboard = function() {};

/* ─────────────────────────────────────────────────────────────
   TAB NAVIGATION
───────────────────────────────────────────────────────────── */
let activeTab = 'home';
let _homeRestoreInFlight = false;
let currentLookupMode = 'guest';
let pendingLookupMode = null;
const PROFILE_SAVING_ENABLED = false;

function setLookupMode(mode) {
  currentLookupMode = mode || 'guest';
}

function queueLookupMode(mode) {
  pendingLookupMode = mode || null;
}

function normalizeLookupPart(value) {
  const clean = String(value || '').trim();
  if (!clean || clean === '.') return '';
  return clean.toLowerCase();
}

function getLiveFormSnapshot() {
  return {
    firstName: normalizeLookupPart(document.getElementById('firstName')?.value),
    middleName: normalizeLookupPart(document.getElementById('middleName')?.value),
    lastName: normalizeLookupPart(document.getElementById('lastName')?.value),
    dob: normalizeDateForInput(document.getElementById('dob')?.value || ''),
    email: String(document.getElementById('email')?.value || '').trim().toLowerCase()
  };
}

function formMatchesOwnProfile(source = getOwnProfileSource()) {
  if (!source?.own_first_name || !source?.own_dob) return false;
  const live = getLiveFormSnapshot();
  return (
    live.firstName === normalizeLookupPart(source.own_first_name) &&
    live.middleName === normalizeLookupPart(source.own_middle_name) &&
    live.lastName === normalizeLookupPart(source.own_last_name) &&
    live.dob === normalizeDateForInput(source.own_dob || '')
  );
}

function inferLookupModeFromForm() {
  if (!currentUser) return 'guest';
  if (pendingLookupMode) {
    const nextMode = pendingLookupMode;
    pendingLookupMode = null;
    return nextMode;
  }
  if (!hasOwnProfileData()) return 'own';
  return formMatchesOwnProfile() ? 'own' : 'temporary';
}

function shouldPersistOwnProfileFromForm() {
  if (!currentUser) return false;
  if (currentLookupMode === 'temporary' || currentLookupMode === 'saved_profile') return false;
  if (!hasOwnProfileData()) return true;
  return formMatchesOwnProfile();
}

function switchTab(tabName) {
  if (typeof window.closeAIProfilePicker === 'function') {
    window.closeAIProfilePicker();
  }
  // Redirect old 'ai' tab calls to floating panel
  if (tabName === 'ai') {
    if (typeof toggleAdvisorPanel === 'function') toggleAdvisorPanel();
    return;
  }
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-tab-btn').forEach(b => b.classList.remove('active'));

  const panel = document.getElementById(`${tabName}-panel`);
  if (panel) panel.classList.add('active');
  const btn = document.getElementById(`nav-${tabName}`);
  if (btn) btn.classList.add('active');
  activeTab = tabName;

  if (tabName === 'profiles')  { loadSavedProfilesIfNeeded(); renderProfilesPanel(); }
  if (tabName === 'home')      ensureHomeDashboardState();
  if (tabName === 'daycal' && typeof initDayCalendarTab === 'function') {
    initDayCalendarTab();
  }
}

/* ─────────────────────────────────────────────────────────────
   AUTH SPLASH — always shows first; hides only after login or
   explicit "Continue as Guest" click.
───────────────────────────────────────────────────────────── */
function hideSplash() {
  const splash = document.getElementById('auth-splash');
  if (splash) splash.classList.add('hidden');
}
function showSplash() {
  if (AUTH_UI_DISABLED) return;
  const splash = document.getElementById('auth-splash');
  if (splash) splash.classList.remove('hidden');
}
function splashCreateAccount() { if (typeof startFreshChart === 'function') startFreshChart(); }
function splashSignIn()        { if (typeof startFreshChart === 'function') startFreshChart(); }
function splashGuestMode()     { if (typeof startFreshChart === 'function') startFreshChart(); }

async function getActiveUser() {
  if (AUTH_UI_DISABLED) return null;
  if (currentUser) return currentUser;
  const { data, error } = await sb.auth.getSession();
  if (error) {
    console.error('[getActiveUser] Session lookup failed:', error);
    return null;
  }
  const sessionUser = data?.session?.user ?? null;
  if (sessionUser) currentUser = sessionUser;
  return sessionUser;
}

async function refreshProfilesCache() {
  if (typeof loadSavedProfiles === 'function') {
    await loadSavedProfiles();
    return;
  }
  const activeUser = await getActiveUser();
  if (!activeUser) {
    savedProfiles = [];
    return;
  }
  const { data, error } = await sb
    .from('saved_profiles')
    .select('*')
    .eq('user_id', activeUser.id)
    .order('created_at', { ascending: false });
  if (error) {
    console.error('[refreshProfilesCache] Failed to reload profiles:', error);
    return;
  }
  savedProfiles = data || [];
  persistSavedProfilesSnapshot();
}

async function insertSavedProfile(profile, actionLabel = 'Saving profile') {
  return withTimeout(
    sb.from('saved_profiles').insert(profile).select().single(),
    12000,
    actionLabel
  );
}

function getSaveErrorMessage(err, fallback) {
  const base = err?.message || fallback;
  if (window.location.protocol === 'file:' && /timed out/i.test(base)) {
    return 'Saving timed out. This usually happens when the app is opened with file:// instead of a local web server.';
  }
  return base;
}

function normalizeDateForInput(value) {
  if (!value) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const match = value.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!match) return value;
  const [, month, day, year] = match;
  return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
}

function getOwnProfileStorageKey() {
  return currentUser ? `vi-own-profile:${currentUser.id}` : null;
}

function persistOwnProfileSnapshot(profile) {
  const key = getOwnProfileStorageKey();
  if (!key) return;
  try {
    localStorage.setItem(key, JSON.stringify(profile));
  } catch {}
}

function getOwnProfileSnapshot() {
  const key = getOwnProfileStorageKey();
  if (!key) return null;
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function getSavedProfilesStorageKey() {
  return currentUser ? `vi-saved-profiles:${currentUser.id}` : null;
}

function persistSavedProfilesSnapshot() {
  const key = getSavedProfilesStorageKey();
  if (!key) return;
  try {
    localStorage.setItem(key, JSON.stringify(savedProfiles || []));
  } catch {}
}

function getSavedProfilesSnapshot() {
  const key = getSavedProfilesStorageKey();
  if (!key) return [];
  try {
    const raw = localStorage.getItem(key);
    const data = raw ? JSON.parse(raw) : [];
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

function buildLocalSavedProfile(profile) {
  const localId = (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function')
    ? crypto.randomUUID()
    : `local-${Date.now()}`;
  return {
    id: `local-${localId}`,
    created_at: new Date().toISOString(),
    ...profile
  };
}

function getOwnProfileSource() {
  return { ...(getOwnProfileSnapshot() || {}), ...(userSettings || {}) };
}

function hasOwnProfileData(source = getOwnProfileSource()) {
  return !!(source?.own_first_name && normalizeDateForInput(source?.own_dob || ''));
}

function hasVisibleHomeResults() {
  const resultsCard = document.getElementById('card-results');
  return !!resultsCard && !resultsCard.classList.contains('hidden');
}

function getCurrentHomeProfileName() {
  const liveFirst = document.getElementById('firstName')?.value.trim() || '';
  if (liveFirst) return liveFirst;
  const ownProfile = getOwnProfileSource();
  if (ownProfile?.own_first_name) return ownProfile.own_first_name;
  if (typeof window.getCurrentUserPreferredName === 'function') {
    return window.getCurrentUserPreferredName();
  }
  if (currentUser?.email) return currentUser.email.split('@')[0];
  return 'Guest';
}

function getAccountDisplayName() {
  if (typeof window.getCurrentUserPreferredName === 'function') {
    return window.getCurrentUserPreferredName();
  }
  const ownProfile = getOwnProfileSource();
  return ownProfile?.own_first_name || (currentUser?.email || '').split('@')[0] || 'Account';
}

function getCurrentHomePYNumber() {
  const ownProfile = getOwnProfileSource();
  const ownDob = normalizeDateForInput(ownProfile?.own_dob || '');
  if (currentUser && ownDob) return computePY(ownDob);
  const livePy = document.getElementById('py-number')?.textContent?.trim() || '';
  if (livePy && livePy !== '—') return livePy;
  const liveDob = normalizeDateForInput(document.getElementById('dob')?.value || '');
  return liveDob ? computePY(liveDob) : '—';
}

function goHomeTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function goHomeTab() {
  closeProfileDetail();
  closeAccountSheet();
  closeResultsChoice();
  switchTab('home');
  setTimeout(goHomeTop, 80);
}

function restoreOwnProfileReading() {
  if (!currentUser || !hasOwnProfileData()) return false;
  setLookupMode('own');
  queueLookupMode('own');
  if (typeof App !== 'undefined' && typeof App.restart === 'function') {
    App.restart();
  }
  _homeRestoreInFlight = true;
  setTimeout(() => autoLoadUserProfile(), 120);
  return true;
}

function focusHomeReading() {
  const shouldWaitForRestore = currentUser && hasOwnProfileData() && (!hasVisibleHomeResults() || currentLookupMode !== 'own');
  goHomeTab();
  if (shouldWaitForRestore) {
    restoreOwnProfileReading();
  }
  setTimeout(() => {
    const target = hasVisibleHomeResults()
      ? document.getElementById('card-results')
      : document.getElementById('card-form');
    target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, shouldWaitForRestore ? 950 : 120);
}

function renderHomeExplorePanel() {
  const grid = document.getElementById('home-explore-grid');
  if (!grid) return;
  const resultsReady = hasVisibleHomeResults() || hasOwnProfileData();
  grid.innerHTML = RESULT_SECTIONS.map(section => {
    const needsReading = section.id === 'yearly' || section.id === 'monthly';
    const pendingClass = needsReading && !resultsReady ? ' home-explore-option--pending' : '';
    const description = needsReading && !resultsReady
      ? 'Set up a reading on Home to open this section'
      : section.desc;
    return `
      <button class="rc-option home-explore-option${pendingClass}" type="button" onclick="openResultSection('${section.id}')">
        <span class="rc-option-icon">${section.icon}</span>
        <div class="rc-option-text">
          <div class="rc-option-title">${section.label}</div>
          <div class="rc-option-desc">${description}</div>
        </div>
        <span class="rc-option-arrow">›</span>
      </button>`;
  }).join('');
}

function ensureHomeDashboardState() {
  refreshHomeDashboard();
  renderHomeExplorePanel();

  if (!currentUser) return;
  if (currentLookupMode === 'temporary' || currentLookupMode === 'saved_profile') return;

  const emailEl = document.getElementById('email');
  if (emailEl && !emailEl.value && currentUser.email) {
    emailEl.value = currentUser.email;
  }

  if (hasVisibleHomeResults() || !hasOwnProfileData() || _homeRestoreInFlight) return;

  _homeRestoreInFlight = true;
  autoLoadUserProfile();
}

/* ─────────────────────────────────────────────────────────────
   FORM SUBMIT — calls App.handleFormSubmit() from script.js
   Then shows the results CHOICE SCREEN instead of raw output.
───────────────────────────────────────────────────────────── */
function runCalculation() {
  setLookupMode(inferLookupModeFromForm());
  // Actually run the numerology calc (defined in script.js as App.handleFormSubmit)
  if (typeof App !== 'undefined' && typeof App.handleFormSubmit === 'function') {
    App.handleFormSubmit();
  } else {
    const form = document.getElementById('py-form');
    if (form) form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  }
}

/* ─────────────────────────────────────────────────────────────
   RESULTS CHOICE SCREEN
   After calculation, instead of jumping straight to the typewriter
   description, we show a "What do you want to explore?" menu card.
   The user picks a section; clicking opens the full result.
───────────────────────────────────────────────────────────── */
// Hook into App.showResults to intercept after the loading animation
// We patch showResults to call our choice screen after setting data.
let _resultsIntercepted = false;
let _suppressResultsChoiceOnce = false;

function hookResultsChoiceScreen() {
  if (_resultsIntercepted || typeof App === 'undefined') return;
  _resultsIntercepted = true;

  const orig = App.showResults.bind(App);
  App.showResults = function() {
    orig();
    _homeRestoreInFlight = false;
    if (_suppressResultsChoiceOnce) {
      _suppressResultsChoiceOnce = false;
    }
    closeResultsChoice();
    renderHomeExplorePanel();
    refreshHomeDashboard();
    configureResultsActionButtons();
    if (currentUser && shouldPersistOwnProfileFromForm()) {
      setTimeout(saveUserOwnProfile, 1200);
    }
  };
}

const RESULT_SECTIONS = [
  { id: 'yearly',    icon: '🌀', label: 'Yearly Cycle Description',  desc: 'Your Personal Year number & what it means' },
  { id: 'monthly',   icon: '🗓',  label: 'Monthly Guidance',           desc: 'Month-by-month breakdown for the year' },
  { id: 'yearess',   icon: '✦',   label: 'Year Essence',               desc: 'Your deeper Ess vibration this year' },
  { id: 'mind',      icon: '🧠', label: "Mind's Hidden Strategy",     desc: 'Your hidden mental default mode' },
  { id: 'firstname', icon: '🔍', label: 'Insight on Someone',         desc: 'Discover what a first name reveals' },
  { id: 'lovematch', icon: '💑', label: 'Love / Compatibility Match',  desc: 'Vibrational match between two people' },
  { id: 'weakness',  icon: '🧔', label: 'My Weakness',                 desc: 'Hidden vulnerabilities & how to flip them' },
  { id: 'stress',    icon: '🧘', label: 'Balance in Times of Stress',  desc: 'Personalised stress-relief tools' },
  { id: 'danger',    icon: '⚠️',  label: 'My Danger Windows',          desc: 'Periods to approach with extra caution' },
  { id: 'child',     icon: '👶', label: 'Helping My Child',            desc: 'Your child’s unique vibrational blueprint' },
  { id: 'spouse',    icon: '💍', label: 'About My Spouse & I',         desc: 'Deep partner compatibility report' },
  { id: 'purpose',   icon: '🌟', label: 'Who Am I / My Purpose?',     desc: 'Your full numerological soul calling' },
];

function showResultsChoiceScreen() {
  const overlay = document.getElementById('results-choice-overlay');
  if (!overlay) return;
  const fn = document.getElementById('firstName')?.value?.trim() || 'You';
  const pyNum = document.getElementById('py-number')?.textContent || '?';

  const nameEl  = document.getElementById('rc-name');
  const pynumEl = document.getElementById('rc-pynum');
  if (nameEl)  nameEl.textContent  = fn;
  if (pynumEl) pynumEl.textContent = pyNum;

  // Build grid dynamically every time so it’s always up-to-date
  const grid = document.getElementById('results-choice-grid');
  if (grid) {
    grid.innerHTML = RESULT_SECTIONS.map(s => `
      <button class="rc-option" onclick="openResultSection('${s.id}')">
        <span class="rc-option-icon">${s.icon}</span>
        <div class="rc-option-text">
          <div class="rc-option-title">${s.label}</div>
          <div class="rc-option-desc">${s.desc}</div>
        </div>
        <span class="rc-option-arrow">›</span>
      </button>`).join('');
  }

  overlay.classList.add('visible');
}

function showResultsChoiceScreen() {
  closeResultsChoice();
  renderHomeExplorePanel();
  refreshHomeDashboard();
}

function closeResultsChoice() {
  document.getElementById('results-choice-overlay')?.classList.remove('visible');
}

function configureResultsActionButtons() {
  const wrap = document.querySelector('#card-results .restart-wrap');
  if (!wrap) return;
  wrap.innerHTML = `
    <button id="restart-btn" class="btn-ghost" type="button"
      aria-label="Start a new chart"
      onclick="startFreshChart()">
      New Chart
    </button>`;
}

function upsertSavedProfileLocally(profile) {
  const list = Array.isArray(savedProfiles) ? savedProfiles.slice() : [];
  const idx = list.findIndex(p => p.id === profile.id);
  if (idx >= 0) list[idx] = profile;
  else list.unshift(profile);
  savedProfiles = list;
  persistSavedProfilesSnapshot();
  if (typeof renderSavedProfiles === 'function') renderSavedProfiles();
  if (typeof window.syncAIAdvisorProfiles === 'function') window.syncAIAdvisorProfiles();
}

async function ensureHomeResultContext() {
  if (activeTab !== 'home') {
    switchTab('home');
  }
  if (hasVisibleHomeResults()) return true;

  if (currentUser && hasOwnProfileData()) {
    ensureHomeDashboardState();
    const start = Date.now();
    while (Date.now() - start < 7000) {
      await new Promise(resolve => setTimeout(resolve, 140));
      if (hasVisibleHomeResults()) return true;
    }
  }

  document.getElementById('card-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  showToast('Enter your birth details once and Home will keep this reading ready for you.', 'error');
  return false;
}

async function openResultSection(sectionId) {
  closeResultsChoice();

  switch(sectionId) {
    case 'yearly':
      if (!await ensureHomeResultContext()) return;
      setTimeout(() => {
        document.getElementById('card-results')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
      break;

    case 'monthly':
      if (!await ensureHomeResultContext()) return;
      setTimeout(() => {
        document.getElementById('monthly-accordion')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
      break;

    case 'yearess':
      setTimeout(() => openYearEssModal(), 100);
      break;

    case 'mind':
      setTimeout(() => openMindModeModal(), 100);
      break;

    case 'firstname':
      setTimeout(() => {
        if (typeof openFirstNameModal === 'function') openFirstNameModal();
        else if (typeof openFNModal === 'function') openFNModal();
      }, 100);
      break;

    case 'lovematch':
      setTimeout(() => { if (typeof openLoveMatchModal === 'function') openLoveMatchModal(); }, 100);
      break;

    case 'weakness':  setTimeout(() => handleServiceInquiry('My Weakness'), 100); break;
    case 'stress':    setTimeout(() => handleServiceInquiry('How To Balance My Self In Times Of Stress'), 100); break;
    case 'danger':    setTimeout(() => handleServiceInquiry('Where Are My Danger Windows'), 100); break;
    case 'child':     setTimeout(() => handleServiceInquiry('Helping My Child'), 100); break;
    case 'spouse':    setTimeout(() => handleServiceInquiry('About My Spouse and I'), 100); break;
    case 'purpose':   setTimeout(() => handleServiceInquiry("Who Am I / What's My Purpose?"), 100); break;
  }
}

/* ─────────────────────────────────────────────────────────────
   USER'S OWN PROFILE — AUTO-SAVE & AUTO-LOAD
───────────────────────────────────────────────────────────── */
async function saveUserOwnProfile() {
  if (!currentUser) return;
  if (!shouldPersistOwnProfileFromForm()) return;
  const fn    = document.getElementById('firstName')?.value.trim()  || '';
  const mn    = document.getElementById('middleName')?.value.trim() || '';
  const ln    = document.getElementById('lastName')?.value.trim()   || '';
  const dob   = normalizeDateForInput(document.getElementById('dob')?.value || '');
  const email = document.getElementById('email')?.value.trim()      || '';

  if (!fn || !dob) return;

  persistOwnProfileSnapshot({
    own_first_name: fn,
    own_middle_name: mn,
    own_last_name: ln,
    own_dob: dob,
    own_email: email
  });

  try {
    const { error } = await withTimeout(sb.from('user_settings').upsert({
      id:              currentUser.id,
      email:           currentUser.email,
      own_first_name:  fn,
      own_middle_name: mn,
      own_last_name:   ln,
      own_dob:         dob,
      own_email:       email
    }, { onConflict: 'id' }), 12000, 'Saving your profile');

    if (!error && userSettings) {
      userSettings.own_first_name  = fn;
      userSettings.own_middle_name = mn;
      userSettings.own_last_name   = ln;
      userSettings.own_dob         = dob;
      userSettings.own_email       = email;
      refreshHomeDashboard();
      if (typeof window.syncAIAdvisorProfiles === 'function') window.syncAIAdvisorProfiles();
      if (typeof window.prefetchAssistantSnapshot === 'function') {
        Promise.resolve(window.prefetchAssistantSnapshot('own_profile')).catch(() => {});
      }
    }
  } catch (e) {
    console.error('[saveUserOwnProfile] Failed:', e);
  }
}

function autoLoadUserProfile() {
  const source = getOwnProfileSource();
  if (!source) return;
  const fn  = source.own_first_name  || '';
  const mn  = source.own_middle_name || '';
  const ln  = source.own_last_name   || '';
  const dob = normalizeDateForInput(source.own_dob || '');

  if (!fn || !dob) return; // first-time user — nothing saved yet

  const fnEl  = document.getElementById('firstName');
  const mnEl  = document.getElementById('middleName');
  const lnEl  = document.getElementById('lastName');
  const dobEl = document.getElementById('dob');
  const emEl  = document.getElementById('email');

  if (fnEl)  fnEl.value  = fn;
  if (mnEl)  mnEl.value  = mn;
  // lastName is required by validateForm — use saved or fall back to a space so it passes
  if (lnEl)  lnEl.value  = ln || '.';
  if (dobEl) dobEl.value = dob;
  // email is required by validateForm — always use the logged-in account email
  if (emEl)  emEl.value  = source.own_email || currentUser?.email || 'user@account.com';

  // Auto-run only if results aren't already showing
  setTimeout(() => {
    const resultsCard = document.getElementById('card-results');
    if (resultsCard && !resultsCard.classList.contains('hidden')) return;
    // Trigger calculation directly — bypasses validateForm edge cases
    if (typeof App !== 'undefined' && typeof App.handleFormSubmit === 'function') {
      _suppressResultsChoiceOnce = true;
      App.handleFormSubmit();
      setTimeout(saveUserOwnProfile, 2000);
    }
  }, 600);
}

function routeLoggedInUser() {
  const ownProfile = { ...(getOwnProfileSnapshot() || {}), ...(userSettings || {}) };
  const hasOwnProfile = !!(ownProfile?.own_first_name && ownProfile?.own_dob);
  if ((!savedProfiles || savedProfiles.length === 0) && currentUser) {
    const cachedProfiles = getSavedProfilesSnapshot();
    if (cachedProfiles.length > 0) {
      savedProfiles = cachedProfiles;
      renderSavedProfiles();
    }
  }
  switchTab('home');
  if (hasOwnProfile) autoLoadUserProfile();
}

/* ─────────────────────────────────────────────────────────────
   HOME PANEL — greeting
───────────────────────────────────────────────────────────── */
function refreshHomeDashboard() {
  const greetEl   = document.getElementById('home-greeting-name');
  const avatarBtn = document.getElementById('home-avatar-btn');
  if (!greetEl) return;

  if (currentUser) {
    const fn      = getAccountDisplayName();
    const initial = (fn[0] || '?').toUpperCase();
    greetEl.textContent = fn;
    if (avatarBtn) avatarBtn.textContent = initial;
  } else {
    greetEl.textContent = 'Guest';
    if (avatarBtn) avatarBtn.textContent = '?';
  }
}

/* ─────────────────────────────────────────────────────────────
   ADD PERSON MODAL — Fixed stuck "Adding..." bug
───────────────────────────────────────────────────────────── */
function autoLoadUserProfile() {
  const source = getOwnProfileSource();
  if (!source) return;

  const fn  = source.own_first_name  || '';
  const mn  = source.own_middle_name || '';
  const ln  = source.own_last_name   || '';
  const dob = normalizeDateForInput(source.own_dob || '');

  if (!fn || !dob) {
    _homeRestoreInFlight = false;
    return;
  }

  const fnEl  = document.getElementById('firstName');
  const mnEl  = document.getElementById('middleName');
  const lnEl  = document.getElementById('lastName');
  const dobEl = document.getElementById('dob');
  const emEl  = document.getElementById('email');

  if (fnEl)  fnEl.value  = fn;
  if (mnEl)  mnEl.value  = mn;
  if (lnEl)  lnEl.value  = ln || '.';
  if (dobEl) dobEl.value = dob;
  if (emEl)  emEl.value  = source.own_email || currentUser?.email || 'user@account.com';
  setLookupMode('own');

  setTimeout(() => {
    if (hasVisibleHomeResults()) {
      _homeRestoreInFlight = false;
      return;
    }
    if (typeof App !== 'undefined' && typeof App.handleFormSubmit === 'function') {
      _suppressResultsChoiceOnce = true;
      queueLookupMode('own');
      runCalculation();
    } else {
      _homeRestoreInFlight = false;
    }
  }, 600);
}

function routeLoggedInUser() {
  if ((!savedProfiles || savedProfiles.length === 0) && currentUser) {
    const cachedProfiles = getSavedProfilesSnapshot();
    if (cachedProfiles.length > 0) {
      savedProfiles = cachedProfiles;
      renderSavedProfiles();
    }
  }
  setLookupMode(hasOwnProfileData() ? 'own' : 'guest');
  switchTab('home');
}

function refreshHomeDashboard() {
  const greetEl = document.getElementById('home-greeting-name');
  if (!greetEl) return;

  const avatarInitialEl = document.getElementById('home-avatar-initial');
  const heroSubEl = document.getElementById('home-hero-sub');
  const pyBadgeEl = document.getElementById('profile-badge-py');
  const summaryTitleEl = document.getElementById('home-summary-title');
  const summarySubEl = document.getElementById('home-summary-sub');
  const summaryNameEl = document.getElementById('home-summary-name');
  const summaryPyEl = document.getElementById('home-summary-py');
  const summaryStatusEl = document.getElementById('home-summary-status');
  const summaryBtn = document.querySelector('.home-summary-cta');

  const source = getOwnProfileSource();
  const displayName = currentUser ? getAccountDisplayName() : 'Guest';
  const initial = (displayName[0] || '?').toUpperCase();
  const pyNum = getCurrentHomePYNumber();
  const hasSavedProfile = !!(currentUser && hasOwnProfileData(source));
  const readingReady = currentLookupMode === 'own' && hasVisibleHomeResults();
  const temporaryLookupActive = currentLookupMode === 'temporary' || currentLookupMode === 'saved_profile';

  greetEl.textContent = displayName;
  if (avatarInitialEl) avatarInitialEl.textContent = initial;

  if (heroSubEl) {
    if (!currentUser) {
      heroSubEl.textContent = 'Tap to manage account';
    } else if (temporaryLookupActive) {
      heroSubEl.textContent = 'You are viewing a separate lookup.';
    } else {
      heroSubEl.textContent = 'Your account dashboard';
    }
  }

  if (pyBadgeEl) {
    if (pyNum && pyNum !== 'â€”') {
      pyBadgeEl.textContent = `Personal Year ${pyNum}`;
      pyBadgeEl.style.display = 'inline-flex';
    } else {
      pyBadgeEl.style.display = 'none';
    }
  }

  if (summaryTitleEl) {
    summaryTitleEl.textContent = currentUser
      ? `Welcome back, ${displayName}.`
      : 'Your reading dashboard.';
  }
  if (summarySubEl) {
    summarySubEl.textContent = 'Explore your reading or start a new chart anytime.';
  }
  if (summaryNameEl) summaryNameEl.textContent = currentUser ? displayName : 'Open mode';
  if (summaryPyEl) summaryPyEl.textContent = pyNum && pyNum !== 'â€”' ? `Personal Year ${pyNum}` : 'Personal Year --';
  if (summaryStatusEl) {
    summaryStatusEl.textContent = temporaryLookupActive
      ? 'Separate lookup active'
      : (readingReady ? 'Reading is open on Home' : 'Ready when you are');
  }
  if (summaryBtn) {
    summaryBtn.textContent = readingReady ? 'Open My Reading' : 'Start My Reading';
  }
}

function openAddPersonModal() {
  // Allow anyone to open it; if guest, login wall shows on submit
  const overlay = document.getElementById('add-person-overlay');
  if (overlay) overlay.classList.add('visible');
  setTimeout(() => document.getElementById('ap-first-name')?.focus(), 150);
}

function startTemporaryLookup() {
  closeAccountSheet();
  closeProfileDetail();
  closeResultsChoice();
  switchTab('home');

  setLookupMode('temporary');
  queueLookupMode('temporary');

  if (typeof App !== 'undefined' && typeof App.restart === 'function') {
    App.restart();
  }

  setTimeout(() => {
    const fnEl  = document.getElementById('firstName');
    const mnEl  = document.getElementById('middleName');
    const lnEl  = document.getElementById('lastName');
    const dobEl = document.getElementById('dob');
    const emEl  = document.getElementById('email');
    if (fnEl) fnEl.value = '';
    if (mnEl) mnEl.value = '';
    if (lnEl) lnEl.value = '';
    if (dobEl) dobEl.value = '';
    if (emEl) emEl.value = '';
    goHomeTop();
    refreshHomeDashboard();
    fnEl?.focus();
  }, 140);
}

function startOwnProfileSetup() {
  if (AUTH_UI_DISABLED) {
    startFreshChart();
    return;
  }
  if (!currentUser) {
    showAuthModal('login');
    return;
  }

  const source = getOwnProfileSource();
  const metadata = currentUser?.user_metadata || {};

  _homeRestoreInFlight = true;
  closeAccountSheet();
  closeProfileDetail();
  closeResultsChoice();
  switchTab('home');

  setLookupMode('own');
  queueLookupMode('own');

  if (typeof App !== 'undefined' && typeof App.restart === 'function') {
    App.restart();
  }

  setTimeout(() => {
    const fnEl  = document.getElementById('firstName');
    const mnEl  = document.getElementById('middleName');
    const lnEl  = document.getElementById('lastName');
    const dobEl = document.getElementById('dob');
    const emEl  = document.getElementById('email');

    if (fnEl) fnEl.value = source?.own_first_name || metadata.first_name || '';
    if (mnEl) mnEl.value = source?.own_middle_name || '';
    if (lnEl) lnEl.value = source?.own_last_name || metadata.last_name || '';
    if (dobEl) dobEl.value = normalizeDateForInput(source?.own_dob || '');
    if (emEl) emEl.value = source?.own_email || currentUser?.email || '';

    _homeRestoreInFlight = false;
    goHomeTop();
    if (dobEl?.value) dobEl.focus();
    else fnEl?.focus();
    refreshHomeDashboard();
    showToast('Update your name or birthday, then tap Reveal My Personal Year.');
  }, 140);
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
  // Always re-enable button
  const btn = document.getElementById('ap-submit-btn');
  if (btn) { btn.disabled = false; btn.textContent = 'Add to My Profiles ✦'; }
}

async function submitAddPerson() {
  if (AUTH_UI_DISABLED) {
    closeAddPersonModal();
    startFreshChart();
    showToast('Login is turned off right now. Use Home to run a new chart.');
    return;
  }
  // Re-check login state first (before disabling button)
  const activeUser = await getActiveUser();
  if (!activeUser) { closeAddPersonModal(); showAuthModal('login'); return; }

  const fn    = document.getElementById('ap-first-name')?.value.trim() || '';
  const mn    = document.getElementById('ap-middle-name')?.value.trim() || '';
  const ln    = document.getElementById('ap-last-name')?.value.trim()  || '';
  const dob   = document.getElementById('ap-dob')?.value || '';
  const errEl = document.getElementById('add-person-error');
  const btn   = document.getElementById('ap-submit-btn');

  if (errEl) errEl.textContent = '';

  if (!fn)  {
    if (errEl) errEl.textContent = 'Please enter at least a first name.';
    return;
  }
  if (!dob) {
    if (errEl) errEl.textContent = 'Please enter a date of birth.';
    return;
  }

  if (btn) { btn.disabled = true; btn.textContent = 'Adding…'; }

  try {
    const pyNum       = computePY(dob);
    const profileName = [fn, mn, ln].filter(Boolean).join(' ');

    // Check for duplicates in local cache
    const dup = (savedProfiles || []).find(p =>
      p.first_name === fn && p.last_name === ln && p.dob === dob);
    if (dup) {
      if (errEl) errEl.textContent = `${profileName} is already in your profiles.`;
      if (btn) { btn.disabled = false; btn.textContent = 'Add to My Profiles ✦'; }
      return;
    }

    const { data, error } = await insertSavedProfile({
      user_id:      activeUser.id,
      profile_name: profileName,
      first_name:   fn,
      middle_name:  mn,
      last_name:    ln,
      dob,
      profile_data: { py_number: pyNum }
    }, 'Adding person to saved profiles');

    if (error) {
      console.error('Save profile error:', error);
      const localProfile = buildLocalSavedProfile({
        user_id: activeUser.id,
        profile_name: profileName,
        first_name: fn,
        middle_name: mn,
        last_name: ln,
        dob,
        profile_data: { py_number: pyNum },
        save_status: 'local_only'
      });
      upsertSavedProfileLocally(localProfile);
      closeAddPersonModal();
      showToast(`âœ¦ ${profileName} saved on this device. Supabase sync failed.`, 'error');
      switchTab('profiles');
      return;
      if (errEl) errEl.textContent = `Could not save: ${error.message}`;
      if (btn) { btn.disabled = false; btn.textContent = 'Add to My Profiles ✦'; }
      return;
    }

    upsertSavedProfileLocally(data);
    if (typeof window.prefetchAssistantSnapshot === 'function' && data?.id) {
      Promise.resolve(window.prefetchAssistantSnapshot('saved_profile', data.id)).catch(() => {});
    }
    closeAddPersonModal();
    showToast(`✦ ${profileName} added!`);
    switchTab('profiles');

  } catch(err) {
    console.error('submitAddPerson error:', err);
    const localProfile = buildLocalSavedProfile({
      user_id: activeUser.id,
      profile_name: [fn, mn, ln].filter(Boolean).join(' '),
      first_name: fn,
      middle_name: mn,
      last_name: ln,
      dob,
      profile_data: { py_number: computePY(dob) },
      save_status: 'local_only'
    });
    upsertSavedProfileLocally(localProfile);
    closeAddPersonModal();
    showToast(`âœ¦ ${localProfile.profile_name} saved on this device. ${getSaveErrorMessage(err, 'Supabase sync failed.')}`, 'error');
    switchTab('profiles');
    return;
    if (errEl) errEl.textContent = `Error: ${getSaveErrorMessage(err, 'Could not save. Please try again.')}`;
    if (btn) { btn.disabled = false; btn.textContent = 'Add to My Profiles ✦'; }
  }
}

function computePY(dobStr) {
  try {
    const d     = new Date(dobStr + 'T00:00:00');
    const month = d.getMonth() + 1;
    const day   = d.getDate();
    const yr    = new Date().getFullYear();
    const reduce = (n) => { let v = n; while (v > 9) v = String(v).split('').reduce((a,d)=>a+parseInt(d),0); return v; };
    return reduce(month + day + reduce(yr));
  } catch { return '—'; }
}

/* ─────────────────────────────────────────────────────────────
   SAVE CURRENT PROFILE (from home results) — hardened version
───────────────────────────────────────────────────────────── */
async function saveCurrentProfile() {
  if (AUTH_UI_DISABLED) {
    showToast('Login is turned off right now. Use New Chart to start over anytime.');
    return;
  }
  const activeUser = await getActiveUser();
  if (!activeUser) { showAuthModal('login'); return; }

  const fn    = document.getElementById('firstName')?.value.trim() || '';
  const mn    = document.getElementById('middleName')?.value.trim() || '';
  const ln    = document.getElementById('lastName')?.value.trim() || '';
  const dob   = document.getElementById('dob')?.value || '';
  const pyNum = document.getElementById('py-number')?.textContent?.trim() || '';

  if (!fn || !dob) { showToast('No active profile to save', 'error'); return; }

  const profileName = [fn, mn, ln].filter(Boolean).join(' ');
  const exists = (savedProfiles || []).find(p =>
    p.first_name === fn && p.last_name === ln && p.dob === dob);
  if (exists) { showToast(`${profileName} is already saved!`); return; }

  const btn = document.getElementById('save-profile-btn');
  if (btn) { btn.disabled = true; btn.innerHTML = '⏳ Saving…'; }

  try {
    console.log('[saveCurrentProfile] Saving:', { fn, ln, dob, pyNum, userId: activeUser?.id });
    const { data, error } = await insertSavedProfile({
      user_id:      activeUser.id,
      profile_name: profileName,
      first_name:   fn,
      middle_name:  mn || '',
      last_name:    ln || '',
      dob,
      profile_data: { py_number: pyNum }
    }, 'Saving current profile');

    if (error) {
    console.error('[saveCurrentProfile] Supabase error:', error);
      throw error;
    }
    console.log('[saveCurrentProfile] Success:', data);
    upsertSavedProfileLocally(data);
    if (typeof window.prefetchAssistantSnapshot === 'function' && data?.id) {
      Promise.resolve(window.prefetchAssistantSnapshot('saved_profile', data.id)).catch(() => {});
    }
    showToast(`✦ ${profileName} saved to Profiles!`);
    if (btn) { btn.classList.add('saved'); btn.innerHTML = '✅ Saved to Profiles'; btn.disabled = false; }
  } catch(e) {
    console.error('[saveCurrentProfile] catch:', e);
    const localProfile = buildLocalSavedProfile({
      user_id: activeUser.id,
      profile_name: profileName,
      first_name: fn,
      middle_name: mn || '',
      last_name: ln || '',
      dob,
      profile_data: { py_number: pyNum },
      save_status: 'local_only'
    });
    upsertSavedProfileLocally(localProfile);
    showToast(`âœ¦ ${profileName} saved on this device. ${getSaveErrorMessage(e, 'Supabase sync failed.')}`, 'error');
    if (btn) { btn.classList.add('saved'); btn.innerHTML = 'âœ… Saved on This Device'; btn.disabled = false; }
    return;
    showToast(`Could not save: ${getSaveErrorMessage(e, 'unknown error')}`, 'error');
    if (btn) { btn.disabled = false; btn.innerHTML = '💾 Save to Profiles'; }
  }
}

/* ─────────────────────────────────────────────────────────────
   PROFILES PANEL
───────────────────────────────────────────────────────────── */
async function loadSavedProfilesIfNeeded() {
  if (!currentUser || (savedProfiles && savedProfiles.length > 0)) return;
  await loadSavedProfiles(); // defined in auth-system.js
}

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
        <div class="profiles-empty-sub">Tap the + button to add someone and explore their numerological blueprint.</div>
        <button class="profiles-empty-btn" onclick="openAddPersonModal()">+ Add Your First Person</button>
      </div>`;
    return;
  }

  const count = `${savedProfiles.length} ${savedProfiles.length === 1 ? 'person' : 'people'}`;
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
                onclick="event.stopPropagation(); confirmDeleteProfile('${p.id}', '${(p.profile_name||'').replace(/'/g,"\\'")}')" title="Remove">✕</button>
            </div>
          </div>`;
      }).join('')}
    </div>`;
}

/* function renderProfilesPanel() {
  const container = document.getElementById('profiles-panel-content');
  if (!container) return;

  const countLabel = `${savedProfiles?.length || 0} ${(savedProfiles?.length || 0) === 1 ? 'person' : 'people'}`;
  const header = `
    <div class="panel-topbar panel-topbar--split">
      <button class="panel-back-btn" type="button" onclick="goHomeTab()" aria-label="Back to Home">‹</button>
      <div class="panel-topbar-copy">
        <div class="panel-topbar-title">My Profiles</div>
        <div class="panel-topbar-sub">Jump back into any saved reading without starting over.</div>
      </div>
      <div class="panel-topbar-meta">${countLabel}</div>
    </div>`;

  if (!currentUser) {
    container.innerHTML = `
      ${header}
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
      ${header}
      <div class="profiles-empty">
        <span class="profiles-empty-icon">👥</span>
        <div class="profiles-empty-title">No profiles saved yet</div>
        <div class="profiles-empty-sub">Tap the + button to add someone and explore their numerological blueprint.</div>
        <button class="profiles-empty-btn" onclick="openAddPersonModal()">+ Add Your First Person</button>
      </div>`;
    return;
  }

  const count = `${savedProfiles.length} ${savedProfiles.length === 1 ? 'person' : 'people'}`;
  container.innerHTML = `
    <div class="panel-topbar panel-topbar--split">
      <button class="panel-back-btn" type="button" onclick="goHomeTab()" aria-label="Back to Home">‹</button>
      <div class="panel-topbar-copy">
        <div class="panel-topbar-title">My Profiles</div>
        <div class="panel-topbar-sub">Jump back into any saved reading without starting over.</div>
      </div>
      <div class="panel-topbar-meta">${count}</div>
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
                onclick="event.stopPropagation(); confirmDeleteProfile('${p.id}', '${(p.profile_name||'').replace(/'/g,\"\\\\'\")}')" title="Remove">✕</button>
            </div>
          </div>`;
      }).join('')}
    </div>`;
}

}
*/

function renderProfilesPanel() {
  const container = document.getElementById('profiles-panel-content');
  if (!container) return;

  const profileCount = savedProfiles?.length || 0;
  const countLabel = `${profileCount} ${profileCount === 1 ? 'person' : 'people'}`;
  const header = `
    <div class="panel-topbar panel-topbar--split">
      <button class="panel-back-btn" type="button" onclick="goHomeTab()" aria-label="Back to Home">‹</button>
      <div class="panel-topbar-copy">
        <div class="panel-topbar-title">My Profiles</div>
        <div class="panel-topbar-sub">Jump back into any saved reading without starting over.</div>
      </div>
      <div class="panel-topbar-meta">${countLabel}</div>
    </div>`;

  if (!currentUser) {
    container.innerHTML = `
      ${header}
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
      ${header}
      <div class="profiles-empty">
        <span class="profiles-empty-icon">👥</span>
        <div class="profiles-empty-title">No profiles saved yet</div>
        <div class="profiles-empty-sub">Tap the + button to add someone and explore their numerological blueprint.</div>
        <button class="profiles-empty-btn" onclick="openAddPersonModal()">+ Add Your First Person</button>
      </div>`;
    return;
  }

  const count = `${savedProfiles.length} ${savedProfiles.length === 1 ? 'person' : 'people'}`;
  container.innerHTML = `
    <div class="panel-topbar panel-topbar--split">
      <button class="panel-back-btn" type="button" onclick="goHomeTab()" aria-label="Back to Home">‹</button>
      <div class="panel-topbar-copy">
        <div class="panel-topbar-title">My Profiles</div>
        <div class="panel-topbar-sub">Jump back into any saved reading without starting over.</div>
      </div>
      <div class="panel-topbar-meta">${count}</div>
    </div>
    <div class="profiles-grid">
      ${savedProfiles.map(p => {
        const initial = (p.profile_name || p.first_name || '?')[0].toUpperCase();
        const pyNum = p.profile_data?.py_number || '—';
        const dobFmt = p.dob
          ? new Date(p.dob + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
          : '';
        const pid = JSON.stringify(p).replace(/"/g, '&quot;');
        const safeName = JSON.stringify(p.profile_name || '');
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
                onclick='event.stopPropagation(); confirmDeleteProfile("${p.id}", ${safeName})' title="Remove">✕</button>
            </div>
          </div>`;
      }).join('')}
    </div>`;
}

/* Override auth-system.js's renderSavedProfiles */
function renderSavedProfiles() {
  if (activeTab === 'profiles') renderProfilesPanel();
  const list = document.getElementById('sidebar-profiles-list');
  if (list) list.innerHTML = '';
}

function confirmDeleteProfile(id, name) {
  if (confirm(`Remove "${name}" from your profiles?`)) {
    deleteProfile(id).then(() => renderProfilesPanel());
  }
}

/* ─────────────────────────────────────────────────────────────
   PROFILE DETAIL PANEL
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

  document.getElementById('pd-name').textContent   = profile.profile_name;
  document.getElementById('pd-dob').textContent    = profile.dob
    ? new Date(profile.dob + 'T00:00:00').toLocaleDateString('en-US', { year:'numeric', month:'long', day:'numeric' }) : '';
  document.getElementById('pd-avatar').textContent = (profile.profile_name || '?')[0].toUpperCase();
  document.getElementById('pd-py-num').textContent = `PY ${profile.profile_data?.py_number || '—'}`;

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
  document.getElementById('profile-detail-panel')?.classList.remove('open');
  document.body.style.overflow = '';
  currentDetailProfile = null;
}

function switchSectionTab(sectionId) {
  SECTION_TABS.forEach(t => {
    document.getElementById(`stab-${t.id}`)?.classList.toggle('active', t.id === sectionId);
    document.getElementById(`sp-${t.id}`)?.classList.toggle('active',   t.id === sectionId);
  });
}

function renderDetailSections(profile) {
  const area = document.getElementById('pd-section-content');
  if (!area) return;
  const pyNum    = profile.profile_data?.py_number || '—';
  const fn       = (profile.first_name || profile.profile_name || '').split(' ')[0];

  const loadBtn = `
    <button class="profiles-empty-btn" style="margin:24px auto;display:block;max-width:280px"
      onclick="loadProfileIntoCalculator()">Load ${fn}'s Full Reading →</button>`;

  area.innerHTML = `
    <div class="section-pane active" id="sp-year">
      <div class="section-card">
        <div class="section-card-title">Personal Year ${new Date().getFullYear()}</div>
        <div class="section-py-badge-lg">${pyNum}</div>
        <div class="section-card-text">${getPYBlurb(pyNum)}</div>
      </div>
      ${loadBtn}
    </div>
    <div class="section-pane" id="sp-months">
      <div class="section-card">
        <div class="section-card-title">Monthly Guidance</div>
        <div class="section-card-text">To view ${fn}'s full month-by-month guidance, load their reading below — it will calculate all 12 months of personalized advice.</div>
      </div>${loadBtn}
    </div>
    <div class="section-pane" id="sp-ess">
      <div class="section-card">
        <div class="section-card-title">Year Essence</div>
        <div class="section-card-text">Load ${fn}'s full reading below to calculate their Year Essence and reveal the deeper vibrational theme of their year.</div>
      </div>${loadBtn}
    </div>
    <div class="section-pane" id="sp-mind">
      <div class="section-card">
        <div class="section-card-title">Mind's Default Mode</div>
        <div class="section-card-text">Load ${fn}'s full reading to reveal their hidden mental strategy and default cognitive style.</div>
      </div>${loadBtn}
    </div>`;
}

function loadProfileIntoCalculator() {
  if (!currentDetailProfile) return;
  const p = currentDetailProfile;
  closeProfileDetail();
  switchTab('home');
  setLookupMode('saved_profile');
  queueLookupMode('saved_profile');

  const resultsCard = document.getElementById('card-results');
  if (resultsCard && !resultsCard.classList.contains('hidden')) {
    if (typeof App !== 'undefined') App.restart();
  }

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
    if (emEl) emEl.value = currentUser?.email || '';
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
  return blurbs[num] || 'A year rich with unique numerological significance and personal evolution.';
}

/* ─────────────────────────────────────────────────────────────
   ACCOUNT SHEET
───────────────────────────────────────────────────────────── */
function openAccountSheet() {
  if (AUTH_UI_DISABLED) {
    startFreshChart({ focusFirst: false });
    return;
  }
  if (!currentUser) { showAuthModal('login'); return; }
  const overlay = document.getElementById('account-sheet-overlay');
  if (!overlay) return;

  const name    = getAccountDisplayName();
  const initial = (name[0] || '?').toUpperCase();

  const asAvatar = document.getElementById('as-avatar');
  const asName   = document.getElementById('as-name');
  const asEmail  = document.getElementById('as-email');
  const asBadge  = document.getElementById('as-unlocked-badge');
  if (asAvatar) asAvatar.textContent = initial;
  if (asName)   asName.textContent   = name;
  if (asEmail)  asEmail.textContent  = currentUser.email;
  if (asBadge)  asBadge.style.display = 'none';

  overlay.classList.add('visible');
}

function closeAccountSheet() {
  document.getElementById('account-sheet-overlay')?.classList.remove('visible');
}

function signOutAndShowSplash(defaultTab = 'login') {
  if (AUTH_UI_DISABLED) {
    hideSplash();
    startFreshChart({ focusFirst: false });
    return;
  }
  closeAccountSheet();
  Promise.resolve(signOut())
    .then(() => {
      setLookupMode('guest');
      queueLookupMode(null);
      showSplash();
      showAuthModal(defaultTab);
    })
    .catch(error => {
      console.error('[signOutAndShowSplash] Failed:', error);
      showToast(`Could not sign out: ${error?.message || 'unknown error'}`, 'error');
    });
}

window.signOutAndShowSplash = signOutAndShowSplash;
window.startOwnProfileSetup = startOwnProfileSetup;
window.startTemporaryLookup = startTemporaryLookup;

/* Profiles saving is temporarily disabled so Home always starts fresh. */
function clearDisabledProfileCaches() {
  try {
    const ownKey = typeof getOwnProfileStorageKey === 'function' ? getOwnProfileStorageKey() : null;
    const savedKey = typeof getSavedProfilesStorageKey === 'function' ? getSavedProfilesStorageKey() : null;
    if (ownKey) localStorage.removeItem(ownKey);
    if (savedKey) localStorage.removeItem(savedKey);
  } catch (error) {
    console.warn('[clearDisabledProfileCaches] Skipped:', error);
  }
}

function forceVisualHomeReset() {
  if (typeof App !== 'undefined') {
    if (typeof App.cancelTypewriter === 'function') {
      App.cancelTypewriter();
    }
    App.cancelTypewriter = null;
    App.userData = null;
    App.pyResult = null;
  }

  if (typeof AppState !== 'undefined') {
    AppState.current = 'form';
  }

  document.getElementById('py-form')?.reset();

  const fieldIds = ['firstName', 'middleName', 'lastName', 'dob'];
  fieldIds.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });

  const emailEl = document.getElementById('email');
  if (emailEl) emailEl.value = currentUser?.email || '';

  const resultsGreeting = document.getElementById('results-greeting');
  if (resultsGreeting) resultsGreeting.textContent = 'Hello,';

  const pyNumber = document.getElementById('py-number');
  if (pyNumber) pyNumber.textContent = '—';

  const pyYear = document.getElementById('py-year');
  if (pyYear) pyYear.textContent = '';

  const typewriterText = document.getElementById('typewriter-text');
  if (typewriterText) typewriterText.innerHTML = '';

  const twCursor = document.getElementById('tw-cursor');
  if (twCursor) twCursor.classList.remove('hidden-cursor');

  const monthlyList = document.getElementById('monthly-list');
  if (monthlyList) monthlyList.innerHTML = '';

  ['card-loading', 'card-results', 'monthly-accordion', 'services-section', 'sales-section'].forEach(id => {
    document.getElementById(id)?.classList.add('hidden');
  });
  document.getElementById('card-form')?.classList.remove('hidden');

  document.querySelectorAll('.is-error').forEach(el => el.classList.remove('is-error'));
  ['firstName-error', 'middleName-error', 'lastName-error', 'dob-error', 'email-error'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.textContent = '';
  });

  const savePrompt = document.getElementById('save-prompt-overlay');
  if (savePrompt) savePrompt.classList.remove('visible');

  closeResultsChoice();
}

function startFreshChart(options = {}) {
  const { focusFirst = true } = options;

  closeAddPersonModal();
  closeProfileDetail();
  closeAccountSheet();
  closeResultsChoice();
  setLookupMode('guest');
  queueLookupMode(null);
  _homeRestoreInFlight = false;
  savedProfiles = [];
  clearDisabledProfileCaches();

  if (activeTab !== 'home') {
    switchTab('home');
  }

  forceVisualHomeReset();

  if (typeof App !== 'undefined' && typeof App.restart === 'function') {
    App.restart();
  } else if (typeof restartApp === 'function') {
    restartApp();
  }

  setTimeout(() => {
    forceVisualHomeReset();
    renderHomeExplorePanel();
    refreshHomeDashboard();
    configureResultsActionButtons();
    goHomeTop();

    if (focusFirst) {
      document.getElementById('firstName')?.focus();
    }
  }, 140);

  setTimeout(forceVisualHomeReset, 450);
  setTimeout(forceVisualHomeReset, 900);
}

const _originalGetOwnProfileSource = getOwnProfileSource;
const _originalHasOwnProfileData = hasOwnProfileData;

getOwnProfileSource = function() {
  if (!PROFILE_SAVING_ENABLED) return {};
  return _originalGetOwnProfileSource();
};

hasOwnProfileData = function(source = getOwnProfileSource()) {
  if (!PROFILE_SAVING_ENABLED) return false;
  return _originalHasOwnProfileData(source);
};

shouldPersistOwnProfileFromForm = function() {
  return false;
};

saveUserOwnProfile = async function() {
  return null;
};

autoLoadUserProfile = function() {
  _homeRestoreInFlight = false;
  return false;
};

restoreOwnProfileReading = function() {
  _homeRestoreInFlight = false;
  return false;
};

ensureHomeDashboardState = function() {
  renderHomeExplorePanel();
  refreshHomeDashboard();
  configureResultsActionButtons();

  if (currentUser) {
    const emailEl = document.getElementById('email');
    if (emailEl && !emailEl.value) {
      emailEl.value = currentUser.email || '';
    }
  }

  _homeRestoreInFlight = false;
};

routeLoggedInUser = function() {
  startFreshChart({ focusFirst: false });
};

openAddPersonModal = function() {
  startFreshChart();
  showToast('Profile saving is off for now. Starting a new chart instead.');
};

submitAddPerson = async function() {
  closeAddPersonModal();
  startFreshChart();
  showToast('Profile saving is off for now. Enter a new chart on Home instead.');
};

saveCurrentProfile = async function() {
  showToast('Profile saving is off for now. Use New Chart to start over anytime.');
};

loadSavedProfilesIfNeeded = async function() {
  savedProfiles = [];
  renderProfilesPanel();
};

renderProfilesPanel = function() {
  const container = document.getElementById('profiles-panel-content');
  if (!container) return;

  const header = `
    <div class="panel-topbar panel-topbar--split">
      <button class="panel-back-btn" type="button" onclick="goHomeTab()" aria-label="Back to Home">‹</button>
      <div class="panel-topbar-copy">
        <div class="panel-topbar-title">My Profiles</div>
        <div class="panel-topbar-sub">Profile saving is turned off for now while we keep charts starting fresh.</div>
      </div>
      <div class="panel-topbar-meta">Off</div>
    </div>`;

  container.innerHTML = `
    ${header}
    <div class="profiles-empty">
      <span class="profiles-empty-icon">↺</span>
      <div class="profiles-empty-title">Start a new chart anytime</div>
      <div class="profiles-empty-sub">Use Home or the center button to begin a fresh reading without saving a profile first.</div>
      <button class="profiles-empty-btn" onclick="startFreshChart()">Start New Chart</button>
    </div>`;
};

renderSavedProfiles = function() {
  if (activeTab === 'profiles') renderProfilesPanel();
  const list = document.getElementById('sidebar-profiles-list');
  if (list) list.innerHTML = '';
};

window.startFreshChart = startFreshChart;
window.openAddPersonModal = openAddPersonModal;
window.submitAddPerson = submitAddPerson;
window.saveCurrentProfile = saveCurrentProfile;
window.ensureHomeDashboardState = ensureHomeDashboardState;
window.routeLoggedInUser = routeLoggedInUser;
window.renderProfilesPanel = renderProfilesPanel;
window.renderSavedProfiles = renderSavedProfiles;

/* ─────────────────────────────────────────────────────────────
   INIT
───────────────────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  if (AUTH_UI_DISABLED) {
    hideSplash();
    document.getElementById('auth-splash')?.style.setProperty('display', 'none');
    document.getElementById('auth-overlay')?.style.setProperty('display', 'none');
  }
  switchTab('home');
  configureResultsActionButtons();

  // Hook results choice screen once App is defined
  setTimeout(hookResultsChoiceScreen, 200);

  // Auth state changes — NOTE: auth-system.js also has an onAuthStateChange
  // listener that loads userSettings + savedProfiles. We hook into it AFTER
  // those are ready by waiting for the auth-system listener to finish.
  sb.auth.onAuthStateChange(async (event, session) => {
    if (AUTH_UI_DISABLED) return;
    if (session && session.user) {
      // User just logged in or session restored → hide splash
      hideSplash();
      closeAuthModal();
      // Wait for auth-system.js to finish loading userSettings (it also has
      // an onAuthStateChange listener that runs before ours since it was
      // registered first). Poll briefly until userSettings is populated.
      let attempts = 0;
      const waitForSettings = setInterval(() => {
        attempts++;
        if (typeof userSettings !== 'undefined' && userSettings !== null) {
          clearInterval(waitForSettings);
          routeLoggedInUser();
          ensureHomeDashboardState();
          if (activeTab === 'profiles') renderProfilesPanel();
        } else if (attempts > 30) {
          // Fallback after ~3 seconds even if settings never arrive
          clearInterval(waitForSettings);
          ensureHomeDashboardState();
        }
      }, 100);
    } else if (event === 'SIGNED_OUT') {
      showSplash();
      showAuthModal('login');
      // Clear local caches
      window.savedProfiles = [];
    }
  });

  // On fresh page load — check existing session
  sb.auth.getSession().then(async ({ data }) => {
    if (AUTH_UI_DISABLED) {
      hideSplash();
      ensureHomeDashboardState();
      return;
    }
    if (data?.session) {
      // Already logged in — hide splash immediately
      hideSplash();
      closeAuthModal();
      // userSettings is loaded by auth-system.js's onAuthStateChange listener
      // which fires before this .then(). But it's async so we wait for it.
      let attempts = 0;
      const waitForSettings = setInterval(() => {
        attempts++;
        if (typeof userSettings !== 'undefined' && userSettings !== null) {
          clearInterval(waitForSettings);
          routeLoggedInUser();
          ensureHomeDashboardState();
        } else if (attempts > 40) {
          // Fallback after ~4 seconds
          clearInterval(waitForSettings);
          ensureHomeDashboardState();
        }
      }, 100);
    } else {
      showSplash();
      showAuthModal('login');
    }
  });

  // Backdrop clicks to close overlays
  document.getElementById('add-person-overlay')?.addEventListener('click', e => {
    if (e.target.id === 'add-person-overlay') closeAddPersonModal();
  });
  document.getElementById('account-sheet-overlay')?.addEventListener('click', e => {
    if (e.target.id === 'account-sheet-overlay') closeAccountSheet();
  });
  document.getElementById('results-choice-overlay')?.addEventListener('click', e => {
    if (e.target.id === 'results-choice-overlay') closeResultsChoice();
  });

  // Enter key in add-person form
  ['ap-first-name','ap-last-name','ap-dob'].forEach(id => {
    document.getElementById(id)?.addEventListener('keydown', e => {
      if (e.key === 'Enter') submitAddPerson();
    });
  });

  // Swipe-to-close on profile detail
  const detailPanel = document.getElementById('profile-detail-panel');
  if (detailPanel) {
    let startX = 0;
    detailPanel.addEventListener('touchstart', e => { startX = e.touches[0].clientX; }, { passive: true });
    detailPanel.addEventListener('touchend',   e => {
      if (e.changedTouches[0].clientX - startX > 80) closeProfileDetail();
    }, { passive: true });
  }

  /* ─────────────────────────────────────────────────────────────
     FORENSICS CHART GENERATOR LOGIC
  ───────────────────────────────────────────────────────────── */
  const csForm      = document.getElementById('cs-chart-form');
  const csErrEl     = document.getElementById('cs-form-error');
  const csResultEl  = document.getElementById('cr-chart-result');
  const csSubmitBtn = document.getElementById('cs-chart-btn');
  const csTargetSec = document.getElementById('cs-target-section');
  const modeBtnAll      = document.getElementById('mode-btn-all');
  const modeBtnForensic = document.getElementById('mode-btn-forensic');

  if (csForm) {
    let isForensicMode = false;

    function setForensicMode(forensic) {
      isForensicMode = forensic;
      if (forensic) {
        if(modeBtnForensic) {
          modeBtnForensic.style.background = 'rgba(239,68,68,0.15)';
          modeBtnForensic.style.color = '#ef4444';
        }
        if(modeBtnAll) {
          modeBtnAll.style.background = 'transparent';
          modeBtnAll.style.color = 'rgba(255,255,255,0.5)';
        }
        if(csTargetSec) csTargetSec.style.display = 'block';
        if(csSubmitBtn) {
          csSubmitBtn.style.background = 'rgba(239,68,68,0.2)';
          csSubmitBtn.style.borderColor = '#ef4444';
          csSubmitBtn.style.color = '#ef4444';
          csSubmitBtn.innerHTML = '💀 Generate Forensic Trace';
        }
      } else {
        if(modeBtnAll) {
          modeBtnAll.style.background = 'rgba(252,231,80,0.12)';
          modeBtnAll.style.color = '#fce750';
        }
        if(modeBtnForensic) {
          modeBtnForensic.style.background = 'transparent';
          modeBtnForensic.style.color = 'rgba(255,255,255,0.5)';
        }
        if(csTargetSec) csTargetSec.style.display = 'none';
        if(csSubmitBtn) {
          csSubmitBtn.style.background = 'rgba(252,231,80,0.15)';
          csSubmitBtn.style.borderColor = '#fce750';
          csSubmitBtn.style.color = '#fce750';
          csSubmitBtn.innerHTML = '✦ Generate Full Chart';
        }
      }
    }

    if(modeBtnAll) modeBtnAll.addEventListener('click', () => setForensicMode(false));
    if(modeBtnForensic) modeBtnForensic.addEventListener('click', () => setForensicMode(true));

    csForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if(csErrEl) { csErrEl.style.display = 'none'; csErrEl.textContent = ''; }

      const name  = document.getElementById('cs-name').value.trim();
      const month = parseInt(document.getElementById('cs-month').value, 10);
      const day   = parseInt(document.getElementById('cs-day').value, 10);
      const year  = parseInt(document.getElementById('cs-year').value, 10);

      if (!name || isNaN(month) || isNaN(day) || isNaN(year)) {
        if(csErrEl) { csErrEl.textContent = 'Please enter valid subject name and date of birth details.'; csErrEl.style.display = 'block'; }
        return;
      }

      let fInfo = null;
      if (isForensicMode) {
        const fMonth = parseInt(document.getElementById('f-month').value, 10);
        const fDay   = parseInt(document.getElementById('f-day').value, 10);
        const fYear  = parseInt(document.getElementById('f-year').value, 10);
        const fTime  = document.getElementById('f-time').value;

        if (isNaN(fMonth) || isNaN(fDay) || isNaN(fYear)) {
          if(csErrEl) { csErrEl.textContent = 'Please enter the exact Target Month, Day, and Year for the forensic trace.'; csErrEl.style.display = 'block'; }
          return;
        }

        let timeSum = null;
        if (fTime && typeof E !== 'undefined') {
          let [hours, minutes] = fTime.split(':').map(Number);
          let displayHours = hours % 12 || 12;
          let rawSum = String(displayHours).split('').map(Number).reduce((a, b) => a + b, 0) +
                       String(minutes).split('').map(Number).reduce((a, b) => a + b, 0);
          timeSum = E.reduceToSingle(rawSum);
          const trail = E.compoundTrail(rawSum);
          const pnMatch = trail.split('/').slice(0,-1).find(v => ['11','13','16','9','7','19'].includes(v));
          if (pnMatch) timeSum = parseInt(pnMatch);
        }
        fInfo = { month: fMonth, day: fDay, year: fYear, timeSum, timeRaw: fTime };
      }

      try {
        if (typeof window.ChartRenderer !== 'undefined') {
          csResultEl.innerHTML = window.ChartRenderer.renderFullChart(name, day, month, year, fInfo);
          const newSlider = csResultEl.querySelector('#cr-year-slider');
          if (newSlider && fInfo) newSlider.value = fInfo.year;
          window.ChartRenderer.wireChartInteractions(csResultEl);
          csResultEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else {
          throw new Error('Chart engine not loaded. Please refresh the page.');
        }
      } catch (err) {
        console.error(err);
        if(csErrEl) { csErrEl.textContent = err.message || 'Error generating chart. Please check console.'; csErrEl.style.display = 'block'; }
      }
    });
  }
});
