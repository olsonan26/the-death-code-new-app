'use strict';

/* ─────────────────────────────────────────────────────────────
   LOCAL AUTH + STORAGE LAYER
   Personal Year app now runs without a backend service.
   ───────────────────────────────────────────────────────────── */

const AUTH_DISABLED = false;

const LOCAL_KEYS = {
  users: 'vi-local-users',
  session: 'vi-local-auth-session',
  userSettingsPrefix: 'vi-user-settings:',
  savedProfilesPrefix: 'vi-saved-profiles:'
};

const authListeners = new Set();

let currentUser = null;
let userSettings = null;
let savedProfiles = [];

function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

function createId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `user_${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

function getUsersStore() {
  const users = loadJson(LOCAL_KEYS.users, []);
  return Array.isArray(users) ? users : [];
}

function saveUsersStore(users) {
  saveJson(LOCAL_KEYS.users, Array.isArray(users) ? users : []);
}

function getStoredSession() {
  const session = loadJson(LOCAL_KEYS.session, null);
  if (!session?.user?.id) return null;
  return session;
}

function persistSession(user) {
  if (!user) {
    try { localStorage.removeItem(LOCAL_KEYS.session); } catch {}
    return null;
  }
  const session = { user };
  saveJson(LOCAL_KEYS.session, session);
  return session;
}

function emitAuthStateChange(event, session) {
  for (const listener of authListeners) {
    try {
      listener(event, session);
    } catch (error) {
      console.warn('[auth-state] listener failed:', error);
    }
  }
}

function buildSession(user) {
  return user ? { user, access_token: `local-${user.id}` } : null;
}

function getCurrentSession() {
  return buildSession(currentUser || getStoredSession()?.user || null);
}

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

function isUnlocked() {
  return true;
}

function withTimeout(promise, ms, label = 'Request') {
  let timer = null;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error(`${label} timed out.`));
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

function getUserSettingsKey() {
  return currentUser ? `${LOCAL_KEYS.userSettingsPrefix}${currentUser.id}` : null;
}

function getSavedProfilesStorageKey() {
  return currentUser ? `${LOCAL_KEYS.savedProfilesPrefix}${currentUser.id}` : null;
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

function readSavedProfiles() {
  const key = getSavedProfilesStorageKey();
  if (!key) return [];
  const data = getSavedProfilesSnapshot();
  return Array.isArray(data) ? data : [];
}

function writeSavedProfiles(nextProfiles) {
  savedProfiles = Array.isArray(nextProfiles) ? nextProfiles : [];
  persistSavedProfilesSnapshot();
  if (typeof renderSavedProfiles === 'function') renderSavedProfiles();
}

function readUserSettings() {
  const key = getUserSettingsKey();
  if (!key) return null;
  const data = loadJson(key, null);
  return data && typeof data === 'object' ? data : null;
}

function writeUserSettings(nextSettings) {
  const key = getUserSettingsKey();
  if (!key) return;
  saveJson(key, nextSettings);
}

function loadUserSettings() {
  if (!currentUser) {
    userSettings = null;
    return;
  }

  const metadataFirst = getUserMetadataValue('first_name');
  const metadataLast = getUserMetadataValue('last_name');
  const existing = readUserSettings();

  if (existing) {
    userSettings = {
      ...existing,
      is_unlocked: true,
      own_first_name: existing.own_first_name || metadataFirst || '',
      own_last_name: existing.own_last_name || metadataLast || '',
      own_email: existing.own_email || currentUser.email || ''
    };
  } else {
    userSettings = {
      id: currentUser.id,
      email: currentUser.email || '',
      is_unlocked: true,
      own_first_name: metadataFirst || '',
      own_middle_name: '',
      own_last_name: metadataLast || '',
      own_dob: '',
      own_email: currentUser.email || ''
    };
    writeUserSettings(userSettings);
  }
}

function loadSavedProfiles() {
  if (!currentUser) {
    savedProfiles = [];
    renderSavedProfiles();
    return;
  }
  savedProfiles = readSavedProfiles();
  renderSavedProfiles();
}

function setCurrentUser(user) {
  currentUser = user || null;
  if (currentUser) {
    persistSession(currentUser);
    loadUserSettings();
    loadSavedProfiles();
  } else {
    persistSession(null);
    userSettings = null;
    savedProfiles = [];
    renderSavedProfiles();
  }
  updateHeaderAuthUI();
  updatePaywall();
  emitAuthStateChange(currentUser ? 'SIGNED_IN' : 'SIGNED_OUT', buildSession(currentUser));
}

function findUserByEmail(email) {
  const normalized = normalizeEmail(email);
  return getUsersStore().find((user) => normalizeEmail(user.email) === normalized) || null;
}

function upsertUserRecord(record) {
  const users = getUsersStore();
  const idx = users.findIndex((user) => user.id === record.id);
  if (idx >= 0) users[idx] = record;
  else users.unshift(record);
  saveUsersStore(users);
}

function createTableResponse(data = null, error = null) {
  return { data, error };
}

function applyFilters(records, filters) {
  return filters.reduce((acc, { field, value }) => acc.filter((row) => row?.[field] === value), records);
}

function cloneRecord(record) {
  return JSON.parse(JSON.stringify(record));
}

function getTableStore(table) {
  if (table === 'user_settings') {
    return loadJson(`${table}`, []);
  }
  if (table === 'saved_profiles') {
    return loadJson(`${table}`, []);
  }
  return loadJson(`vi-table:${table}`, []);
}

function saveTableStore(table, records) {
  const key = table === 'user_settings' || table === 'saved_profiles' ? table : `vi-table:${table}`;
  saveJson(key, records);
}

function createLocalQuery(table) {
  const state = {
    table,
    mode: 'select',
    filters: [],
    orderBy: null,
    wantSingle: false,
    payload: null,
    conflict: null
  };

  const query = {
    select() {
      state.mode = 'select';
      return query;
    },
    insert(payload) {
      state.mode = 'insert';
      state.payload = payload;
      return query;
    },
    upsert(payload, options = {}) {
      state.mode = 'upsert';
      state.payload = payload;
      state.conflict = options?.onConflict || null;
      return query;
    },
    delete() {
      state.mode = 'delete';
      return query;
    },
    eq(field, value) {
      state.filters.push({ field, value });
      return query;
    },
    order(field, options = {}) {
      state.orderBy = { field, ascending: options?.ascending !== false };
      return query;
    },
    single() {
      state.wantSingle = true;
      return query;
    },
    then(resolve, reject) {
      executeLocalQuery(state).then(resolve, reject);
    }
  };

  return query;
}

async function executeLocalQuery(state) {
  try {
    const records = getTableStore(state.table).map(cloneRecord);
    let working = applyFilters(records, state.filters);

    if (state.mode === 'select') {
      if (state.orderBy) {
        const { field, ascending } = state.orderBy;
        working.sort((a, b) => {
          const av = a?.[field];
          const bv = b?.[field];
          if (av === bv) return 0;
          if (av == null) return ascending ? 1 : -1;
          if (bv == null) return ascending ? -1 : 1;
          return String(av).localeCompare(String(bv)) * (ascending ? 1 : -1);
        });
      }
      const data = state.wantSingle ? (working[0] || null) : working;
      return createTableResponse(data, state.wantSingle && !data ? new Error('No rows found') : null);
    }

    if (state.mode === 'insert') {
      const incoming = Array.isArray(state.payload) ? state.payload : [state.payload];
      const nextRecords = records.slice();
      const inserted = incoming.map((row) => {
        const next = { ...row };
        if (!next.id) next.id = createId();
        if (!next.created_at) next.created_at = new Date().toISOString();
        nextRecords.unshift(next);
        return cloneRecord(next);
      });
      saveTableStore(state.table, nextRecords);
      return createTableResponse(state.wantSingle ? inserted[0] : inserted, null);
    }

    if (state.mode === 'upsert') {
      const incoming = Array.isArray(state.payload) ? state.payload : [state.payload];
      const nextRecords = records.slice();
      const conflictField = state.conflict || 'id';
      const upserted = incoming.map((row) => {
        const next = { ...row };
        if (!next.id) next.id = createId();
        const idx = nextRecords.findIndex((item) => item?.[conflictField] === next?.[conflictField]);
        if (idx >= 0) nextRecords[idx] = { ...nextRecords[idx], ...next };
        else nextRecords.unshift(next);
        return cloneRecord(next);
      });
      saveTableStore(state.table, nextRecords);
      return createTableResponse(state.wantSingle ? upserted[0] : upserted, null);
    }

    if (state.mode === 'delete') {
      const remaining = records.filter((row) => !applyFilters([row], state.filters).length);
      saveTableStore(state.table, remaining);
      return createTableResponse([], null);
    }

    return createTableResponse(null, null);
  } catch (error) {
    return createTableResponse(null, error);
  }
}

function createLocalAppClient() {
  const auth = {
    async getSession() {
      const session = getCurrentSession();
      return { data: { session }, error: null };
    },
    onAuthStateChange(callback) {
      if (typeof callback === 'function') {
        authListeners.add(callback);
        queueMicrotask(() => callback('INITIAL_SESSION', getCurrentSession()));
      }
      return {
        data: {
          subscription: {
            unsubscribe() {
              if (typeof callback === 'function') authListeners.delete(callback);
            }
          }
        }
      };
    },
    async signUp({ email, password, options = {} }) {
      const normalized = normalizeEmail(email);
      if (!normalized || !password) throw new Error('Please enter an email and password.');
      if (findUserByEmail(normalized)) throw new Error('An account already exists for that email.');

      const user = {
        id: createId(),
        email: normalized,
        password: String(password),
        user_metadata: {
          first_name: String(options?.data?.first_name || '').trim(),
          last_name: String(options?.data?.last_name || '').trim()
        }
      };
      const users = getUsersStore();
      users.unshift(user);
      saveUsersStore(users);
      setCurrentUser(user);
      return { data: { user, session: buildSession(user) }, error: null };
    },
    async signInWithPassword({ email, password }) {
      const user = findUserByEmail(email);
      if (!user || String(user.password || '') !== String(password || '')) {
        throw new Error('Invalid email or password.');
      }
      setCurrentUser(user);
      return { data: { user, session: buildSession(user) }, error: null };
    },
    async signOut() {
      setCurrentUser(null);
      return { data: null, error: null };
    }
  };

  return {
    auth,
    from(table) {
      return createLocalQuery(table);
    }
  };
}

const sb = window.sb = createLocalAppClient();

async function signUp(email, password, profile = {}) {
  const firstName = String(profile.firstName || '').trim();
  const lastName = String(profile.lastName || '').trim();
  const { data, error } = await sb.auth.signUp({
    email,
    password,
    options: { data: { first_name: firstName, last_name: lastName } }
  });
  if (error) throw error;
  return data;
}

async function signIn(email, password) {
  const { data, error } = await sb.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}

async function signOut() {
  const { error } = await sb.auth.signOut();
  if (error) throw error;
  updateHeaderAuthUI();
  closeSidebar();
  showToast('Logged out ✦');
}

window.signOut = signOut;

async function deleteProfile(id) {
  if (!currentUser) return;
  savedProfiles = (savedProfiles || []).filter((profile) => profile.id !== id);
  saveTableStore('saved_profiles', savedProfiles);
  persistSavedProfilesSnapshot();
  if (typeof renderProfilesPanel === 'function') renderProfilesPanel();
  showToast('Profile removed ✦');
}

function loadSavedProfileIntoForm(profile) {
  const fnEl = document.getElementById('firstName');
  const mnEl = document.getElementById('middleName');
  const lnEl = document.getElementById('lastName');
  const dobEl = document.getElementById('dob');
  const emEl = document.getElementById('email');

  if (fnEl) fnEl.value = profile.first_name || '';
  if (mnEl) mnEl.value = profile.middle_name || '.';
  if (lnEl) lnEl.value = profile.last_name || '';
  if (dobEl) dobEl.value = profile.dob || '';
  if (emEl) emEl.value = currentUser?.email || '';

  if (typeof setLookupMode === 'function') setLookupMode('saved_profile');
}

function getPreferredMode() {
  return currentUser ? 'home' : 'guest';
}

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
  document.querySelectorAll('.auth-tab').forEach((t) => t.classList.toggle('active', t.dataset.tab === tab));
  const loginForm = document.getElementById('auth-login-form');
  const registerForm = document.getElementById('auth-register-form');
  if (loginForm) loginForm.style.display = tab === 'login' ? 'block' : 'none';
  if (registerForm) registerForm.style.display = tab === 'register' ? 'block' : 'none';
  clearAuthMessages();
  setTimeout(focusActiveAuthInput, 0);
}

function clearAuthMessages() {
  const err = document.getElementById('auth-error');
  const ok = document.getElementById('auth-success');
  if (err) err.textContent = '';
  if (ok) ok.textContent = '';
}

function showAuthError(message) {
  const err = document.getElementById('auth-error');
  if (err) err.textContent = message;
}

function showAuthSuccess(message) {
  const ok = document.getElementById('auth-success');
  if (ok) ok.textContent = message;
}

function focusActiveAuthInput() {}

async function handleLogin(e) {
  e.preventDefault();
  clearAuthMessages();
  const email = document.getElementById('login-email')?.value.trim() || '';
  const password = document.getElementById('login-password')?.value || '';
  const btn = document.getElementById('login-submit-btn');
  if (!email || !password) {
    showAuthError('Please fill in all fields.');
    return;
  }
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
  const lastName = document.getElementById('register-last-name')?.value.trim() || '';
  const email = document.getElementById('register-email')?.value.trim() || '';
  const password = document.getElementById('register-password')?.value || '';
  const confirm = document.getElementById('register-confirm-password')?.value || '';
  const btn = document.getElementById('register-submit-btn');
  if (!email || !password || !confirm) {
    showAuthError('Please fill in all required fields.');
    return;
  }
  if (password !== confirm) {
    showAuthError('Passwords do not match.');
    return;
  }
  if (btn) { btn.disabled = true; btn.textContent = 'Creating account…'; }
  try {
    await signUp(email, password, { firstName, lastName });
    showToast(`Welcome, ${firstName || 'friend'}! ✦`);
    closeAuthModal();
  } catch (error) {
    showAuthError(error.message || 'Could not create account.');
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = 'Create Account'; }
  }
}

function updatePaywall() {}

function openAccountSheet() {
  if (!currentUser) {
    showAuthModal('login');
    return;
  }
  const overlay = document.getElementById('account-sheet-overlay');
  if (!overlay) return;
  const name = getCurrentUserPreferredName();
  const initial = (name[0] || '?').toUpperCase();
  const asAvatar = document.getElementById('account-sheet-avatar');
  const asName = document.getElementById('account-sheet-name');
  const asEmail = document.getElementById('account-sheet-email');
  if (asAvatar) asAvatar.textContent = initial;
  if (asName) asName.textContent = name;
  if (asEmail) asEmail.textContent = currentUser.email;
  overlay.classList.add('visible');
}

function closeAccountSheet() {
  document.getElementById('account-sheet-overlay')?.classList.remove('visible');
}

function updateHomeHeroHeader() {}

function renderLocalProfilesIntoStore(records) {
  savedProfiles = Array.isArray(records) ? records : [];
  persistSavedProfilesSnapshot();
  saveTableStore('saved_profiles', savedProfiles);
  renderSavedProfiles();
}

function bootstrapLocalSession() {
  const session = getStoredSession();
  currentUser = session?.user || null;
  if (currentUser) {
    loadUserSettings();
    loadSavedProfiles();
  }
  updateHeaderAuthUI();
}

bootstrapLocalSession();

Object.defineProperty(window, 'currentUser', {
  get: () => currentUser,
  set: (value) => { currentUser = value; }
});
Object.defineProperty(window, 'userSettings', {
  get: () => userSettings,
  set: (value) => { userSettings = value; }
});
Object.defineProperty(window, 'savedProfiles', {
  get: () => savedProfiles,
  set: (value) => { savedProfiles = Array.isArray(value) ? value : []; }
});
window.loadUserSettings = loadUserSettings;
window.loadSavedProfiles = loadSavedProfiles;
window.persistOwnProfileSnapshot = persistOwnProfileSnapshot;
window.getOwnProfileSnapshot = getOwnProfileSnapshot;
window.persistSavedProfilesSnapshot = persistSavedProfilesSnapshot;
window.getSavedProfilesSnapshot = getSavedProfilesSnapshot;
window.getSavedProfilesStorageKey = getSavedProfilesStorageKey;
window.getOwnProfileStorageKey = getOwnProfileStorageKey;
window.updateHeaderAuthUI = updateHeaderAuthUI;
window.updateSidebarDashboard = updateSidebarDashboard;
window.renderSavedProfiles = renderSavedProfiles;
window.showAuthModal = showAuthModal;
window.closeAuthModal = closeAuthModal;
window.switchAuthTab = switchAuthTab;
window.handleLogin = handleLogin;
window.handleRegister = handleRegister;
window.updatePaywall = updatePaywall;
window.openAccountSheet = openAccountSheet;
window.closeAccountSheet = closeAccountSheet;
window.deleteProfile = deleteProfile;
window.loadSavedProfileIntoForm = loadSavedProfileIntoForm;
window.getPreferredMode = getPreferredMode;
