'use strict';

/* global sb, AIAssistant, currentUser, savedProfiles, userSettings, showAuthModal, showToast, goHomeTab */

(function () {
  const MAX_RELATED_PROFILES = 2;
  const QUICK_PROMPTS = [
    'What should I focus on this month?',
    'What is my current life season trying to teach me?',
    'Where am I likely overextending myself right now?',
    'How can I work with this year instead of against it?'
  ];

  const state = {
    listenersBound: false,
    loadingTab: false,
    threadLoading: false,
    sending: false,
    pickerMode: 'primary',
    sessionId: null,
    messages: [],
    primaryContext: null,
    snapshotCache: Object.create(null),
    mentionResults: [],
    pickerQuery: ''
  };

  function byId(id) {
    return document.getElementById(id);
  }

  function escapeHtml(value) {
    return String(value || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function currentMonthName() {
    return new Date().toLocaleDateString('en-US', { month: 'long' });
  }

  function hasOwnAIProfile() {
    return !!(currentUser && userSettings?.own_first_name && userSettings?.own_dob);
  }

  function ownProfileLabel() {
    const first = String(userSettings?.own_first_name || '').trim();
    const last = String(userSettings?.own_last_name || '').trim();
    const full = [first, last].filter(Boolean).join(' ').trim();
    return full || 'My Profile';
  }

  function getProfileDisplayLabel(profile) {
    return String(
      profile?.profile_name ||
      [profile?.first_name, profile?.middle_name, profile?.last_name].filter(Boolean).join(' ')
    ).trim();
  }

  function buildOwnContext() {
    return {
      kind: 'own_profile',
      savedProfileId: null,
      label: ownProfileLabel()
    };
  }

  function buildSavedProfileContext(profile) {
    return {
      kind: 'saved_profile',
      savedProfileId: profile.id,
      label: getProfileDisplayLabel(profile)
    };
  }

  function contextKey(context) {
    if (!context) return 'none';
    return context.kind === 'saved_profile'
      ? `saved:${context.savedProfileId}`
      : 'own';
  }

  function sameContext(a, b) {
    return contextKey(a) === contextKey(b);
  }

  function getSavedProfileOptions() {
    return Array.isArray(savedProfiles) ? savedProfiles.filter((profile) => !!profile?.id) : [];
  }

  function getAllPrimaryOptions() {
    const options = [];
    if (hasOwnAIProfile()) options.push(buildOwnContext());
    for (const profile of getSavedProfileOptions()) {
      options.push(buildSavedProfileContext(profile));
    }
    return options;
  }

  function resolveContextFromStored(raw) {
    if (!raw || typeof raw !== 'object') return null;
    if (raw.kind === 'saved_profile' && raw.savedProfileId) {
      const match = getSavedProfileOptions().find((profile) => profile.id === raw.savedProfileId);
      return match ? buildSavedProfileContext(match) : null;
    }
    if (raw.kind === 'own_profile' && hasOwnAIProfile()) {
      return buildOwnContext();
    }
    return null;
  }

  function primaryContextStorageKey() {
    return currentUser ? `vi-ai-primary-context:${currentUser.id}` : null;
  }

  function persistPrimaryContext() {
    const key = primaryContextStorageKey();
    if (!key || !state.primaryContext) return;
    try {
      localStorage.setItem(key, JSON.stringify({
        kind: state.primaryContext.kind,
        savedProfileId: state.primaryContext.savedProfileId || null
      }));
    } catch {}
  }

  function loadStoredPrimaryContext() {
    const key = primaryContextStorageKey();
    if (!key) return null;
    try {
      const raw = localStorage.getItem(key);
      return resolveContextFromStored(raw ? JSON.parse(raw) : null);
    } catch {
      return null;
    }
  }

  function resolveDefaultPrimaryContext() {
    return loadStoredPrimaryContext() || getAllPrimaryOptions()[0] || null;
  }

  function messageInput() {
    return byId('ai-message-input');
  }

  function mentionMenu() {
    return byId('ai-mention-menu');
  }

  function getMentionTokenProfiles(text) {
    const labels = [];
    const regex = /@\[(.+?)\]/g;
    let match = null;
    while ((match = regex.exec(String(text || '')))) {
      labels.push(match[1]);
    }

    const profiles = [];
    for (const label of labels) {
      const matchProfile = getSavedProfileOptions().find((profile) => getProfileDisplayLabel(profile) === label);
      if (matchProfile && !profiles.some((profile) => profile.id === matchProfile.id)) {
        profiles.push(matchProfile);
      }
    }
    return profiles.slice(0, MAX_RELATED_PROFILES);
  }

  function formatMessageHtml(text) {
    return escapeHtml(String(text || ''))
      .replace(/@\[(.+?)\]/g, '<span class="ai-inline-mention">@$1</span>')
      .replace(/\n/g, '<br>');
  }

  function normalizeChatMessage(message) {
    return {
      id: message.id || `message-${Date.now()}-${Math.random().toString(16).slice(2)}`,
      role: message.role === 'assistant' ? 'assistant' : 'user',
      content: String(message.content || ''),
      createdAt: message.createdAt || message.created_at || new Date().toISOString(),
      whyThisFits: Array.isArray(message.whyThisFits) ? message.whyThisFits : [],
      followUpQuestion: String(message.followUpQuestion || ''),
      isError: !!message.isError
    };
  }

  function renderQuickPrompts() {
    const container = byId('ai-quick-prompts');
    if (!container) return;
    container.innerHTML = QUICK_PROMPTS.map((prompt) => (
      `<button class="ai-quick-prompt-btn" type="button" onclick="fillAIQuickPrompt(${JSON.stringify(prompt)})">${escapeHtml(prompt)}</button>`
    )).join('');
  }

  function renderCurrentContext() {
    const currentName = byId('ai-current-context-name');
    const currentSub = byId('ai-current-context-sub');
    const topButton = byId('ai-primary-context-btn');
    const context = state.primaryContext;

    if (!currentName || !currentSub || !topButton) return;

    if (!currentUser) {
      currentName.textContent = 'Sign in required';
      currentSub.textContent = 'Create an account or sign in so the advisor can answer from saved charts and profile timing.';
      topButton.textContent = 'Sign in';
      return;
    }

    const label = context?.label || 'Choose a profile';
    currentName.textContent = label;
    topButton.textContent = context?.kind === 'saved_profile' ? label : 'My Profile';

    if (context?.kind === 'saved_profile') {
      currentSub.textContent = 'The advisor is centered on this saved profile. Tag another person with @ if you want a relationship read.';
    } else {
      currentSub.textContent = 'The advisor will answer from your own chart and current cycles first.';
    }
  }

  function renderRelatedContextBar(profiles) {
    const bar = byId('ai-related-context-bar');
    if (!bar) return;

    if (!profiles.length) {
      bar.innerHTML = '';
      bar.classList.remove('visible');
      return;
    }

    bar.classList.add('visible');
    bar.innerHTML = profiles.map((profile) => (
      `<span class="ai-related-pill">@${escapeHtml(getProfileDisplayLabel(profile))}</span>`
    )).join('');
  }

  function renderSignedOutState() {
    const thread = byId('ai-thread');
    if (!thread) return;

    renderCurrentContext();
    renderRelatedContextBar([]);
    thread.innerHTML = `
      <div class="ai-empty-state">
        <div class="ai-empty-icon">AI</div>
        <div class="ai-empty-title">Sign in to use the advisor</div>
        <div class="ai-empty-sub">The AI needs a saved account profile or saved people so it can answer from real chart context instead of generic advice.</div>
        <button class="profiles-empty-btn" type="button" onclick="showAuthModal('login')">Sign In / Create Account</button>
      </div>`;
  }

  function renderNoProfileState() {
    const thread = byId('ai-thread');
    if (!thread) return;

    renderCurrentContext();
    renderRelatedContextBar([]);
    thread.innerHTML = `
      <div class="ai-empty-state">
        <div class="ai-empty-icon">PY</div>
        <div class="ai-empty-title">Build a profile first</div>
        <div class="ai-empty-sub">Finish your own Home reading or save someone in Profiles so the advisor has a real chart to work from.</div>
        <div class="ai-empty-actions">
          <button class="profiles-empty-btn" type="button" onclick="goHomeTab()">Go to Home</button>
          <button class="ai-empty-secondary-btn" type="button" onclick="openAddPersonModal()">Add a Person</button>
        </div>
      </div>`;
  }

  function renderLoadingState(message) {
    const thread = byId('ai-thread');
    if (!thread) return;
    thread.innerHTML = `
      <div class="ai-empty-state ai-empty-state--loading">
        <div class="ai-loading-orb"></div>
        <div class="ai-empty-title">${escapeHtml(message || 'Loading your advisor...')}</div>
      </div>`;
  }

  function renderThread() {
    const thread = byId('ai-thread');
    if (!thread) return;

    renderCurrentContext();

    if (!currentUser) {
      renderSignedOutState();
      return;
    }

    if (!state.primaryContext) {
      renderNoProfileState();
      return;
    }

    if (state.threadLoading) {
      renderLoadingState('Loading your conversation...');
      return;
    }

    if (!state.messages.length) {
      thread.innerHTML = `
        <div class="ai-empty-state ai-empty-state--conversation">
          <div class="ai-empty-icon">✦</div>
          <div class="ai-empty-title">Ask your advisor anything</div>
          <div class="ai-empty-sub">You can ask about your current year, your month, emotional themes, or tag someone from Profiles with @ to compare both charts.</div>
          <div class="ai-empty-tip">Example: Why am I and @[Alex Olson] clashing so much lately?</div>
        </div>`;
      return;
    }

    thread.innerHTML = state.messages.map((message) => {
      const messageClass = message.role === 'assistant'
        ? `ai-message ai-message--assistant${message.isError ? ' ai-message--error' : ''}`
        : 'ai-message ai-message--user';
      const whyFits = message.role === 'assistant' && message.whyThisFits.length
        ? `<div class="ai-message-meta-block"><div class="ai-message-meta-title">Why this fits</div>${message.whyThisFits.map((item) => `<div class="ai-message-meta-line">${escapeHtml(item)}</div>`).join('')}</div>`
        : '';
      const followUp = message.role === 'assistant' && message.followUpQuestion
        ? `<div class="ai-message-follow-up">${escapeHtml(message.followUpQuestion)}</div>`
        : '';

      return `
        <div class="${messageClass}">
          <div class="ai-message-role">${message.role === 'assistant' ? 'AI Advisor' : 'You'}</div>
          <div class="ai-message-body">${formatMessageHtml(message.content)}</div>
          ${whyFits}
          ${followUp}
        </div>`;
    }).join('');

    thread.scrollTop = thread.scrollHeight;
  }

  function setComposerBusy(isBusy) {
    state.sending = isBusy;
    const input = messageInput();
    const sendBtn = byId('ai-send-btn');
    if (input) input.disabled = isBusy;
    if (sendBtn) {
      sendBtn.disabled = isBusy;
      sendBtn.innerHTML = isBusy
        ? '<span>Sending...</span>'
        : '<span>Send</span><span aria-hidden="true">✦</span>';
    }
  }

  function updateComposerContextPreview() {
    const input = messageInput();
    renderRelatedContextBar(getMentionTokenProfiles(input?.value || ''));
  }

  function getMentionQueryState() {
    const input = messageInput();
    if (!input) return null;

    const cursor = typeof input.selectionStart === 'number' ? input.selectionStart : input.value.length;
    const textBeforeCursor = input.value.slice(0, cursor);
    const match = textBeforeCursor.match(/(^|\s)@([^\s@\[\]]*)$/);
    if (!match) return null;

    return {
      query: match[2] || '',
      cursor,
      textBeforeCursor
    };
  }

  function renderMentionMenu() {
    const menu = mentionMenu();
    if (!menu) return;

    if (!state.mentionResults.length) {
      menu.classList.add('hidden');
      menu.innerHTML = '';
      return;
    }

    menu.classList.remove('hidden');
    menu.innerHTML = state.mentionResults.map((profile) => {
      const label = getProfileDisplayLabel(profile);
      const dob = profile?.dob
        ? new Date(`${profile.dob}T00:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
        : 'Saved profile';
      return `
        <button class="ai-mention-option" type="button" onclick="insertAIMention(${JSON.stringify(profile.id)})">
          <span class="ai-mention-option-name">@${escapeHtml(label)}</span>
          <span class="ai-mention-option-meta">${escapeHtml(dob)}</span>
        </button>`;
    }).join('');
  }

  function refreshMentionSuggestions() {
    const queryState = getMentionQueryState();
    if (!queryState) {
      state.mentionResults = [];
      renderMentionMenu();
      return;
    }

    const query = queryState.query.trim().toLowerCase();
    state.mentionResults = getSavedProfileOptions()
      .filter((profile) => {
        const label = getProfileDisplayLabel(profile).toLowerCase();
        return !query || label.includes(query);
      })
      .slice(0, 5);
    renderMentionMenu();
  }

  async function fetchExistingSnapshot(context) {
    if (!currentUser || !context) return null;

    let query = sb
      .from('assistant_profile_snapshots')
      .select('id,profile_label,profile_kind,profile_snapshot_json,active_cycles_json,last_rebuilt_at')
      .eq('user_id', currentUser.id);

    if (context.kind === 'saved_profile') {
      query = query.eq('profile_kind', 'saved_profile').eq('saved_profile_id', context.savedProfileId);
    } else {
      query = query.eq('profile_kind', 'own_profile');
    }

    const { data, error } = await query.maybeSingle();
    if (error) throw error;
    return data || null;
  }

  function isSnapshotStale(snapshot) {
    if (!snapshot) return true;
    const cycles = snapshot.active_cycles_json || {};
    return cycles.current_year !== new Date().getFullYear() || cycles.month_name !== currentMonthName();
  }

  async function ensureContextSnapshot(context, options = {}) {
    const { force = false, toastOnError = false } = options;
    if (!currentUser || !context) return null;

    const key = contextKey(context);
    let cached = state.snapshotCache[key] || null;

    if (!cached) {
      try {
        const existing = await fetchExistingSnapshot(context);
        if (existing) {
          cached = {
            snapshotId: existing.id,
            label: existing.profile_label || context.label,
            profileKind: existing.profile_kind || context.kind,
            profileSnapshot: existing.profile_snapshot_json || {},
            activeCycles: existing.active_cycles_json || {},
            lastRebuiltAt: existing.last_rebuilt_at || ''
          };
          state.snapshotCache[key] = cached;
        }
      } catch (error) {
        console.error('[AI Advisor] Snapshot lookup failed:', error);
      }
    }

    if (cached && !force && !isSnapshotStale({
      active_cycles_json: cached.activeCycles,
      last_rebuilt_at: cached.lastRebuiltAt
    })) {
      return cached;
    }

    if (!AIAssistant?.rebuildProfile) {
      const error = new Error('AI assistant backend is not available yet.');
      if (toastOnError && typeof showToast === 'function') showToast(error.message, 'error');
      throw error;
    }

    try {
      const payload = context.kind === 'saved_profile'
        ? { profileMode: 'saved_profile', savedProfileId: context.savedProfileId }
        : { profileMode: 'own_profile' };
      const rebuilt = await AIAssistant.rebuildProfile(payload);
      const snapshot = {
        snapshotId: rebuilt?.snapshotId || cached?.snapshotId || '',
        label: rebuilt?.profileLabel || context.label,
        profileKind: context.kind,
        profileSnapshot: rebuilt?.snapshot || cached?.profileSnapshot || {},
        activeCycles: rebuilt?.activeCycles || cached?.activeCycles || {},
        lastRebuiltAt: new Date().toISOString()
      };
      if (snapshot.snapshotId) {
        state.snapshotCache[key] = snapshot;
      }
      return snapshot;
    } catch (error) {
      console.error('[AI Advisor] Snapshot rebuild failed:', error);
      if (toastOnError && typeof showToast === 'function') {
        showToast(error?.message || 'Could not prepare the AI advisor.', 'error');
      }
      return cached;
    }
  }

  async function loadSessionForPrimaryContext(context) {
    const snapshot = await ensureContextSnapshot(context, { toastOnError: false });
    if (!snapshot?.snapshotId) {
      state.sessionId = null;
      state.messages = [];
      renderThread();
      return;
    }

    state.threadLoading = true;
    renderThread();

    const { data: sessions, error: sessionError } = await sb
      .from('assistant_sessions')
      .select('id')
      .eq('user_id', currentUser.id)
      .eq('profile_snapshot_id', snapshot.snapshotId)
      .order('updated_at', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(1);

    if (sessionError) {
      console.error('[AI Advisor] Session lookup failed:', sessionError);
      state.sessionId = null;
      state.messages = [];
      state.threadLoading = false;
      renderThread();
      return;
    }

    const session = sessions?.[0] || null;
    state.sessionId = session?.id || null;

    if (!state.sessionId) {
      state.messages = [];
      state.threadLoading = false;
      renderThread();
      return;
    }

    const { data: messages, error: messageError } = await sb
      .from('assistant_messages')
      .select('id,role,content,created_at')
      .eq('user_id', currentUser.id)
      .eq('session_id', state.sessionId)
      .order('created_at', { ascending: true })
      .limit(60);

    if (messageError) {
      console.error('[AI Advisor] Message lookup failed:', messageError);
      state.messages = [];
    } else {
      state.messages = (messages || []).map((message) => normalizeChatMessage({
        id: message.id,
        role: message.role,
        content: message.content,
        createdAt: message.created_at
      }));
    }

    state.threadLoading = false;
    renderThread();
  }

  async function initializeAIAdvisorTab(forceRefresh = false) {
    if (state.loadingTab) return;

    if (!state.listenersBound) {
      bindListeners();
    }

    renderQuickPrompts();
    state.loadingTab = true;

    try {
      if (!currentUser) {
        state.primaryContext = null;
        state.sessionId = null;
        state.messages = [];
        renderSignedOutState();
        return;
      }

      let nextContext = forceRefresh
        ? resolveDefaultPrimaryContext()
        : (resolveContextFromStored(state.primaryContext) || resolveDefaultPrimaryContext());

      if (!nextContext) {
        if (typeof loadUserSettings === 'function') {
          await loadUserSettings();
        }
        if (typeof loadSavedProfiles === 'function') {
          await loadSavedProfiles();
        }
        nextContext = resolveDefaultPrimaryContext();
      }

      state.primaryContext = nextContext;
      persistPrimaryContext();

      if (!state.primaryContext) {
        renderNoProfileState();
        return;
      }

      renderCurrentContext();
      await loadSessionForPrimaryContext(state.primaryContext);
      updateComposerContextPreview();
      renderProfilePickerList();
    } finally {
      state.loadingTab = false;
    }
  }

  function profileSearchValue() {
    return String(byId('ai-profile-picker-search')?.value || '').trim().toLowerCase();
  }

  function renderProfilePickerList() {
    const list = byId('ai-profile-picker-list');
    if (!list) return;

    const query = profileSearchValue();
    const options = state.pickerMode === 'primary'
      ? getAllPrimaryOptions()
      : getSavedProfileOptions().map(buildSavedProfileContext);

    const filtered = options.filter((context) => {
      return !query || String(context.label || '').toLowerCase().includes(query);
    });

    if (!filtered.length) {
      list.innerHTML = `
        <div class="ai-profile-picker-empty">
          ${state.pickerMode === 'mention'
            ? 'Save a person first, then you can tag them into a question.'
            : 'No matching profiles found yet.'}
        </div>`;
      return;
    }

    list.innerHTML = filtered.map((context) => {
      const active = state.pickerMode === 'primary' && sameContext(context, state.primaryContext);
      const meta = context.kind === 'own_profile' ? 'Your saved account reading' : 'Saved profile';
      return `
        <button class="ai-profile-picker-option${active ? ' active' : ''}" type="button"
          onclick="selectAIProfileChoice(${JSON.stringify(state.pickerMode)}, ${JSON.stringify(context.kind)}, ${JSON.stringify(context.savedProfileId || '')})">
          <span class="ai-profile-picker-option-name">${escapeHtml(context.label)}</span>
          <span class="ai-profile-picker-option-meta">${escapeHtml(meta)}</span>
        </button>`;
    }).join('');
  }

  function syncAIAdvisorProfiles() {
    if (!currentUser) {
      state.primaryContext = null;
      state.sessionId = null;
      state.messages = [];
      state.snapshotCache = Object.create(null);
      renderSignedOutState();
      renderProfilePickerList();
      return;
    }

    const resolvedPrimary = resolveContextFromStored(state.primaryContext) || resolveDefaultPrimaryContext();
    state.primaryContext = resolvedPrimary;
    persistPrimaryContext();
    renderCurrentContext();
    updateComposerContextPreview();
    refreshMentionSuggestions();
    renderProfilePickerList();
  }

  function openAIProfilePicker(mode) {
    if (!currentUser) {
      showAuthModal('login');
      return;
    }

    state.pickerMode = mode === 'mention' ? 'mention' : 'primary';
    const overlay = byId('ai-profile-picker-overlay');
    const title = byId('ai-profile-picker-title');
    const sub = byId('ai-profile-picker-sub');
    const search = byId('ai-profile-picker-search');

    if (title) {
      title.textContent = state.pickerMode === 'mention' ? 'Tag a saved profile' : 'Choose the main profile';
    }
    if (sub) {
      sub.textContent = state.pickerMode === 'mention'
        ? 'Pick someone from Profiles to bring their chart into the current question.'
        : 'Switch the advisor between your own profile and any saved person.';
    }

    if (search) {
      search.value = '';
    }

    renderProfilePickerList();
    overlay?.classList.add('visible');
    setTimeout(() => search?.focus(), 80);
  }

  function closeAIProfilePicker() {
    byId('ai-profile-picker-overlay')?.classList.remove('visible');
  }

  function insertMentionForProfileId(profileId) {
    const profile = getSavedProfileOptions().find((item) => item.id === profileId);
    const input = messageInput();
    if (!profile || !input) return;

    const label = getProfileDisplayLabel(profile);
    const token = `@[${label}] `;
    const cursor = typeof input.selectionStart === 'number' ? input.selectionStart : input.value.length;
    const before = input.value.slice(0, cursor);
    const after = input.value.slice(cursor);
    const replacedBefore = before.replace(/(^|\s)@([^\s@\[\]]*)$/, `$1${token}`);
    const nextBefore = replacedBefore !== before
      ? replacedBefore
      : `${before}${before && !/\s$/.test(before) ? ' ' : ''}${token}`;
    input.value = `${nextBefore}${after}`;
    input.focus();

    const nextCursor = nextBefore.length;
    input.setSelectionRange(nextCursor, nextCursor);
    state.mentionResults = [];
    renderMentionMenu();
    updateComposerContextPreview();
  }

  async function selectAIProfileChoice(mode, kind, savedProfileId) {
    if (mode === 'mention') {
      closeAIProfilePicker();
      insertMentionForProfileId(savedProfileId);
      return;
    }

    const nextContext = kind === 'saved_profile'
      ? buildSavedProfileContext(getSavedProfileOptions().find((profile) => profile.id === savedProfileId) || {})
      : buildOwnContext();

    if (!nextContext?.label) return;

    closeAIProfilePicker();
    if (sameContext(nextContext, state.primaryContext)) {
      renderCurrentContext();
      return;
    }

    state.primaryContext = nextContext;
    state.sessionId = null;
    state.messages = [];
    persistPrimaryContext();
    renderThread();
    await initializeAIAdvisorTab(true);
  }

  function fillAIQuickPrompt(prompt) {
    const input = messageInput();
    if (!input) return;
    input.value = prompt;
    input.focus();
    updateComposerContextPreview();
    refreshMentionSuggestions();
  }

  function clearAIThread() {
    state.sessionId = null;
    state.messages = [];
    renderThread();
  }

  async function sendAIMessage() {
    if (state.sending) return;
    if (!currentUser) {
      showAuthModal('login');
      return;
    }

    const input = messageInput();
    const rawMessage = String(input?.value || '').trim();
    if (!rawMessage) return;

    if (!state.primaryContext) {
      state.primaryContext = resolveDefaultPrimaryContext();
      if (!state.primaryContext) {
        showToast('Create a reading or save a profile first.', 'error');
        renderNoProfileState();
        return;
      }
    }

    setComposerBusy(true);
    state.mentionResults = [];
    renderMentionMenu();

    const relatedProfiles = getMentionTokenProfiles(rawMessage).filter((profile) => {
      return !(state.primaryContext.kind === 'saved_profile' && profile.id === state.primaryContext.savedProfileId);
    });

    try {
      const primarySnapshot = await ensureContextSnapshot(state.primaryContext, { toastOnError: true });
      if (!primarySnapshot?.snapshotId) {
        throw new Error('The advisor could not find a chart snapshot for this profile yet.');
      }

      const relatedSnapshotIds = [];
      for (const profile of relatedProfiles) {
        const snapshot = await ensureContextSnapshot(buildSavedProfileContext(profile), { toastOnError: false });
        if (snapshot?.snapshotId) relatedSnapshotIds.push(snapshot.snapshotId);
      }

      const userMessage = normalizeChatMessage({
        role: 'user',
        content: rawMessage,
        createdAt: new Date().toISOString()
      });
      state.messages.push(userMessage);
      renderThread();

      input.value = '';
      updateComposerContextPreview();

      const response = await AIAssistant.chat({
        message: rawMessage,
        sessionId: state.sessionId,
        profileSnapshotId: primarySnapshot.snapshotId,
        profileMode: state.primaryContext.kind,
        savedProfileId: state.primaryContext.savedProfileId || null,
        relatedProfileSnapshotIds: relatedSnapshotIds
      });

      state.sessionId = response?.sessionId || state.sessionId;
      if (response?.profileSnapshotId) {
        state.snapshotCache[contextKey(state.primaryContext)] = {
          snapshotId: response.profileSnapshotId,
          label: state.primaryContext.label,
          profileKind: state.primaryContext.kind,
          profileSnapshot: primarySnapshot.profileSnapshot || {},
          activeCycles: primarySnapshot.activeCycles || {},
          lastRebuiltAt: new Date().toISOString()
        };
      }

      state.messages.push(normalizeChatMessage({
        role: 'assistant',
        content: response?.answer || '',
        createdAt: new Date().toISOString(),
        whyThisFits: response?.whyThisFits || [],
        followUpQuestion: response?.followUpQuestion || ''
      }));
      renderThread();

      Promise.resolve(
        AIAssistant.reflect({
          profileSnapshotId: response?.profileSnapshotId || primarySnapshot.snapshotId,
          userMessage: rawMessage,
          assistantAnswer: response?.answer || ''
        })
      ).catch((error) => {
        console.error('[AI Advisor] Reflection failed:', error);
      });
    } catch (error) {
      console.error('[AI Advisor] Chat failed:', error);
      state.messages.push(normalizeChatMessage({
        role: 'assistant',
        content: error?.message || 'The AI advisor could not answer right now.',
        createdAt: new Date().toISOString(),
        isError: true
      }));
      renderThread();
      if (typeof showToast === 'function') {
        showToast(error?.message || 'The AI advisor could not answer right now.', 'error');
      }
    } finally {
      setComposerBusy(false);
    }
  }

  function prefetchAssistantSnapshot(profileMode, savedProfileId) {
    if (!currentUser) return Promise.resolve(null);
    const context = profileMode === 'saved_profile'
      ? buildSavedProfileContext(getSavedProfileOptions().find((profile) => profile.id === savedProfileId) || { id: savedProfileId, profile_name: 'Saved Profile' })
      : buildOwnContext();
    return ensureContextSnapshot(context, { force: true, toastOnError: false });
  }

  function handleInputEvent() {
    updateComposerContextPreview();
    refreshMentionSuggestions();
  }

  function handleKeydown(event) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      if (state.mentionResults.length) {
        insertMentionForProfileId(state.mentionResults[0].id);
        return;
      }
      sendAIMessage();
    }

    if (event.key === 'Escape') {
      state.mentionResults = [];
      renderMentionMenu();
    }
  }

  function bindListeners() {
    const input = messageInput();
    const pickerSearch = byId('ai-profile-picker-search');
    if (input) {
      input.addEventListener('input', handleInputEvent);
      input.addEventListener('keydown', handleKeydown);
    }
    if (pickerSearch) {
      pickerSearch.addEventListener('input', renderProfilePickerList);
    }
    byId('ai-profile-picker-overlay')?.addEventListener('click', (event) => {
      if (event.target?.id === 'ai-profile-picker-overlay') closeAIProfilePicker();
    });
    mentionMenu()?.addEventListener('mousedown', (event) => {
      event.preventDefault();
    });
    state.listenersBound = true;
  }

  if (sb?.auth?.onAuthStateChange) {
    sb.auth.onAuthStateChange(() => {
      state.sessionId = null;
      state.messages = [];
      state.snapshotCache = Object.create(null);
      syncAIAdvisorProfiles();
      if (byId('ai-panel')?.classList.contains('active')) {
        initializeAIAdvisorTab(true);
      }
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    renderQuickPrompts();
    bindListeners();
    syncAIAdvisorProfiles();
  });

  window.initializeAIAdvisorTab = initializeAIAdvisorTab;
  window.openAIProfilePicker = openAIProfilePicker;
  window.closeAIProfilePicker = closeAIProfilePicker;
  window.selectAIProfileChoice = selectAIProfileChoice;
  window.fillAIQuickPrompt = fillAIQuickPrompt;
  window.sendAIMessage = sendAIMessage;
  window.insertAIMention = insertMentionForProfileId;
  window.clearAIThread = clearAIThread;
  window.syncAIAdvisorProfiles = syncAIAdvisorProfiles;
  window.prefetchAssistantSnapshot = prefetchAssistantSnapshot;
})();
