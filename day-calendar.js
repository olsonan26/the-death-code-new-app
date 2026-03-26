/* ═══════════════════════════════════════════════════════════
   DAY CALENDAR TAB — Redesigned Daily Guidance View
   Shows a month picker + redesigned daily chart with 3 lines
   per day (Feel / Environment / Advice) using I Ching-style bars
   ═══════════════════════════════════════════════════════════ */
'use strict';

const DAYCAL_MONTHS = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December'
];
const DAYCAL_READING_SYSTEM_URL = encodeURI('supabase/The Complete PME & PM & PMC Reading System.txt');

/* ─── State ─────────────────────────────────────────────── */
let _daycalCurrentMonth = new Date().getMonth(); // 0-indexed
let _daycalCurrentYear = new Date().getFullYear();
let _daycalData = null; // cached chart data
let _daycalReadingSystemPromise = null;
let _daycalReadingSystem = {
  PME: {},
  PM: {},
  combos: {}
};

/* ─── Floating Advisor Panel ─────────────────────────────── */
function toggleAdvisorPanel() {
  const panel = document.getElementById('advisor-float-panel');
  const overlay = document.getElementById('advisor-float-overlay');
  const btn = document.getElementById('advisor-floating-btn');
  if (!panel) return;
  const isOpen = panel.classList.contains('open');
  if (isOpen) {
    closeAdvisorPanel();
  } else {
    panel.classList.add('open');
    overlay.classList.add('open');
    btn.classList.add('active');
    if (typeof window.initializeAIAdvisorTab === 'function') {
      window.initializeAIAdvisorTab();
    }
  }
}

function closeAdvisorPanel() {
  const panel = document.getElementById('advisor-float-panel');
  const overlay = document.getElementById('advisor-float-overlay');
  const btn = document.getElementById('advisor-floating-btn');
  if (panel) panel.classList.remove('open');
  if (overlay) overlay.classList.remove('open');
  if (btn) btn.classList.remove('active');
}

/* ─── Color determination for lines ─────────────────────── */
function getLineColor(value) {
  // Lines are WHITE by default.
  // Only power numbers get color:
  //   Green = 11 (Caution!)
  //   Red   = 13 (Assess!)
  //   Purple = 16 (Evaluate!)
  if (value === 11) return 'green';
  if (value === 13) return 'red';
  if (value === 16) return 'purple';
  return 'white';
}

function getLineColorCSS(colorName) {
  switch(colorName) {
    case 'green':  return '#22c55e';
    case 'red':    return '#ef4444';
    case 'purple': return '#a855f7';
    default:       return '#ffffff';
  }
}

/* ─── Get daily values using existing chart engine ────────── */
function getDayData(dayNum, pm, pme, mcom) {
  const E = window.ChartEngine;
  if (!E) return { feel: 0, env: 0, advice: 0 };

  const dayReduced = E.reduceToSingle(dayNum);
  
  // Environment = day + PM
  const envRaw = dayReduced + pm;
  const envSig = getDailySigValue(envRaw);
  const envActive = envSig || E.reduceToSingle(envRaw);

  // Feel = env + PME
  const feelRaw = envActive + pme;
  const feelSig = getDailySigValue(feelRaw);
  const feelActive = feelSig || E.reduceToSingle(feelRaw);

  // Advice (DCOM) = feel + env combined → reduced
  const adviceRaw = feelActive + envActive;
  const adviceSig = getDailySigValue(adviceRaw);
  const adviceActive = adviceSig || E.reduceToSingle(adviceRaw);

  return {
    feel: feelActive,
    feelSig: feelSig,
    env: envActive,
    envSig: envSig,
    advice: adviceActive,
    adviceSig: adviceSig
  };
}

function getDailySigValue(val) {
  const E = window.ChartEngine;
  if (!E) return null;
  const str = String(val);
  // Only detect power numbers 11, 13, 16
  if (['11','13','16'].includes(str)) return parseInt(str);
  const trail = E.compoundTrail(val);
  if (trail) {
    const match = trail.split('/').slice(0, -1).find(v => ['11','13','16'].includes(v));
    if (match) return parseInt(match);
  }
  return null;
}

function escapeDaycalHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[char]));
}

function daycalSectionForType(type) {
  const normalized = String(type || '').toUpperCase();
  if (normalized === 'PME') return 'PME';
  if (normalized === 'PM') return 'PM';
  return null;
}

function parseDaycalReadingSystem(text) {
  const normalized = String(text || '').replace(/\r\n/g, '\n').replace(/\uFEFF/g, '');
  const parsed = { PME: {}, PM: {}, combos: {} };

  const parseSection = (sectionNumber, type) => {
    const sectionRegex = new RegExp(
      `Section\\s+${sectionNumber}:[\\s\\S]*?(?=\\nSection\\s+\\d+:|$)`,
      'i'
    );
    const sectionMatch = normalized.match(sectionRegex);
    if (!sectionMatch) return;

    const sectionText = sectionMatch[0];
    const itemRegex = new RegExp(
      `${type}\\s+(\\d):\\s*([^\\n]+)\\nUSE DESCRIPTION(?:\\u2192|->)\\s*([\\s\\S]*?)(?=\\n${type}\\s+\\d:|\\nSection\\s+\\d+:|$)`,
      'gi'
    );

    let itemMatch;
    while ((itemMatch = itemRegex.exec(sectionText)) !== null) {
      const value = parseInt(itemMatch[1], 10);
      if (!Number.isFinite(value)) continue;
      const title = itemMatch[2].trim();
      const description = itemMatch[3]
        .replace(/\n{3,}/g, '\n\n')
        .replace(/[ \t]+\n/g, '\n')
        .trim();
      parsed[type][value] = { title, description };
    }
  };

  parseSection(1, 'PME');
  parseSection(2, 'PM');

  const comboSectionRegex = new RegExp(
    `Section\\s+4:[\\s\\S]*?(?=\\nSection\\s+\\d+:|$)`,
    'i'
  );
  const comboSectionMatch = normalized.match(comboSectionRegex);
  if (comboSectionMatch) {
    const comboText = comboSectionMatch[0];
    const comboRegex = new RegExp(
      `PME\\s+(\\d)\\s+\\+\\s+PM\\s+(\\d)\\s+(?:\\u2192|->)\\s+PMC\\s+(\\d)\\s*\\n([\\s\\S]*?)(?=\\nPME\\s+\\d\\s+\\+\\s+PM\\s+\\d\\s+(?:\\u2192|->)\\s+PMC\\s+\\d|\\nSection\\s+\\d+:|$)`,
      'gi'
    );
    let comboMatch;
    while ((comboMatch = comboRegex.exec(comboText)) !== null) {
      const pme = parseInt(comboMatch[1], 10);
      const pm = parseInt(comboMatch[2], 10);
      const pmc = parseInt(comboMatch[3], 10);
      if (![pme, pm, pmc].every(Number.isFinite)) continue;

      const body = comboMatch[4]
        .replace(/\n{3,}/g, '\n\n')
        .replace(/[ \t]+\n/g, '\n')
        .trim();
      const summaryMatch = body.match(/Summary:\s*([\s\S]*?)(?:\n\s*\n|$)/i);

      parsed.combos[`${pme}-${pm}`] = {
        title: `PME ${pme} + PM ${pm} → PMC ${pmc}`,
        summary: summaryMatch ? summaryMatch[1].trim() : '',
        description: body
      };
    }
  }
  return parsed;
}

async function loadDaycalReadingSystem() {
  if (_daycalReadingSystemPromise) return _daycalReadingSystemPromise;

  _daycalReadingSystemPromise = fetch(DAYCAL_READING_SYSTEM_URL, { cache: 'force-cache' })
    .then(async response => {
      if (!response.ok) {
        throw new Error(`Failed to load PME/PM reading system: ${response.status}`);
      }
      const text = await response.text();
      const parsed = parseDaycalReadingSystem(text);
      _daycalReadingSystem = parsed;
      return parsed;
    })
    .catch(err => {
      console.warn('[Day Calendar] Could not load reading system file:', err);
      return _daycalReadingSystem;
    })
    .finally(() => {
      _daycalReadingSystemPromise = null;
    });

  return _daycalReadingSystemPromise;
}

function getDaycalReadingEntry(type, value) {
  const section = daycalSectionForType(type);
  if (!section) return null;
  return _daycalReadingSystem[section]?.[Number(value)] || null;
}

function getDaycalComboEntry(pme, pm) {
  const key = `${Number(pme)}-${Number(pm)}`;
  return _daycalReadingSystem.combos?.[key] || null;
}

function renderDaycalPopup(popup, { accentColor, typeLabel, subtitle, number, description }) {
  if (!popup) return;

  popup.innerHTML = `
    <div class="daycal-popup-card">
      <div class="daycal-popup-close" onclick="closeDaycalPopup()">✕</div>
      <div class="daycal-popup-header" style="border-left: 4px solid ${accentColor}">
        <div class="daycal-popup-type">${escapeDaycalHtml(typeLabel)}</div>
        ${subtitle ? `<div class="daycal-popup-day">${escapeDaycalHtml(subtitle)}</div>` : ''}
      </div>
      <div class="daycal-popup-number" style="color: ${accentColor}">${escapeDaycalHtml(number)}</div>
      <div class="daycal-popup-desc">${escapeDaycalHtml(description).replace(/\n/g, '<br>')}</div>
    </div>
  `;
}

/* ─── Init Day Calendar tab ──────────────────────────────── */
function initDayCalendarTab() {
  void loadDaycalReadingSystem();
  renderMonthPicker();
  renderDayCalendar();
}

/* ─── Month Picker ───────────────────────────────────────── */
function renderMonthPicker() {
  const container = document.getElementById('daycal-month-picker');
  if (!container) return;

  container.innerHTML = `
    <div class="daycal-month-nav">
      <button class="daycal-nav-arrow" onclick="daycalPrevMonth()" aria-label="Previous month">‹</button>
      <div class="daycal-month-label">
        <span class="daycal-month-name">${DAYCAL_MONTHS[_daycalCurrentMonth]}</span>
        <span class="daycal-year-label">${_daycalCurrentYear}</span>
      </div>
      <button class="daycal-nav-arrow" onclick="daycalNextMonth()" aria-label="Next month">›</button>
    </div>
    <div class="daycal-month-grid">
      ${DAYCAL_MONTHS.map((m, i) => `
        <button class="daycal-month-btn ${i === _daycalCurrentMonth ? 'active' : ''}" 
                onclick="daycalSelectMonth(${i})">${m.substring(0, 3)}</button>
      `).join('')}
    </div>
  `;
}

function daycalPrevMonth() {
  _daycalCurrentMonth--;
  if (_daycalCurrentMonth < 0) { _daycalCurrentMonth = 11; _daycalCurrentYear--; }
  renderMonthPicker();
  renderDayCalendar();
}

function daycalNextMonth() {
  _daycalCurrentMonth++;
  if (_daycalCurrentMonth > 11) { _daycalCurrentMonth = 0; _daycalCurrentYear++; }
  renderMonthPicker();
  renderDayCalendar();
}

function daycalSelectMonth(idx) {
  _daycalCurrentMonth = idx;
  renderMonthPicker();
  renderDayCalendar();
}

/* ─── Get user data for calculations ─────────────────────── */
function getDaycalUserData() {
  // Try to get from the form
  const dobEl = document.getElementById('dob');
  const firstNameEl = document.getElementById('firstName');
  const middleNameEl = document.getElementById('middleName');
  const lastNameEl = document.getElementById('lastName');

  let dob = dobEl?.value || '';
  let firstName = firstNameEl?.value?.trim() || '';
  let lastName = lastNameEl?.value?.trim() || '.';
  let middleName = middleNameEl?.value?.trim() || '';

  // Fallback to own profile
  if (!dob || !firstName) {
    const source = typeof getOwnProfileSource === 'function' ? getOwnProfileSource() : null;
    if (source) {
      if (!firstName) firstName = source.own_first_name || '';
      if (!middleName) middleName = source.own_middle_name || '';
      if (!lastName || lastName === '.') lastName = source.own_last_name || '.';
      if (!dob) dob = typeof normalizeDateForInput === 'function' 
        ? normalizeDateForInput(source.own_dob || '') 
        : source.own_dob || '';
    }
  }

  if (!dob || !firstName) return null;

  const [yearStr, monthStr, dayStr] = dob.split('-');
  const fullName = [firstName, middleName, lastName].filter(Boolean).join(' ');

  return {
    fullName,
    birthMonth: parseInt(monthStr),
    birthDay: parseInt(dayStr),
    birthYear: parseInt(yearStr)
  };
}

/* ─── Main Calendar Render ───────────────────────────────── */
function renderDayCalendar() {
  const area = document.getElementById('daycal-calendar-area');
  if (!area) return;

  const userData = getDaycalUserData();
  if (!userData) {
    area.innerHTML = `
      <div class="daycal-empty">
        <div class="daycal-empty-icon">📅</div>
        <div class="daycal-empty-title">Set Up Your Reading First</div>
        <div class="daycal-empty-sub">Go to the Home tab and enter your birth details to unlock your daily guidance calendar.</div>
        <button class="daycal-empty-btn" onclick="goHomeTab()">Go to Home →</button>
      </div>
    `;
    return;
  }

  const E = window.ChartEngine;
  if (!E) {
    area.innerHTML = '<div class="daycal-empty"><div class="daycal-empty-title">Chart engine not loaded</div></div>';
    return;
  }

  // Calculate chart data for this month
  const monthNum = _daycalCurrentMonth + 1;
  const year = _daycalCurrentYear;
  const chartData = E.buildChartData(userData.fullName, userData.birthDay, userData.birthMonth, userData.birthYear, 100);

  // Find the year data
  const yearData = chartData.find(d => d.year === year);
  if (!yearData) {
    area.innerHTML = `
      <div class="daycal-empty">
        <div class="daycal-empty-icon">📅</div>
        <div class="daycal-empty-title">Year ${year} not available</div>
        <div class="daycal-empty-sub">Chart data for this year is out of range.</div>
      </div>
    `;
    return;
  }

  const monthData = yearData.months[_daycalCurrentMonth];
  const pm = monthData.PM;
  const pme = monthData.PME;
  const pmc = monthData.MCOM;
  const ess = monthData.ess;
  const py = monthData.PY;

  const daysInMonth = new Date(year, monthNum, 0).getDate();
  const firstDOW = new Date(Date.UTC(year, monthNum - 1, 1)).getUTCDay();
  const monthName = DAYCAL_MONTHS[_daycalCurrentMonth];

  // Build day data
  const days = [];
  for (let d = 1; d <= daysInMonth; d++) {
    const data = getDayData(d, pm, pme, pmc);
    days.push({ d, ...data });
  }

  // Build calendar grid
  const grid = Array(firstDOW).fill(null).concat(days);
  const weeks = [];
  for (let i = 0; i < grid.length; i += 7) weeks.push(grid.slice(i, i + 7));

  // Fill last week to 7 cells
  const lastWeek = weeks[weeks.length - 1];
  while (lastWeek.length < 7) lastWeek.push(null);

  const dayHeaders = ['SUN','MON','TUE','WED','THU','FRI','SAT'];

  area.innerHTML = `
    <div class="daycal-chart-container">
      <div class="daycal-chart-header">
        <h2 class="daycal-chart-title">Daily Chart — ${monthName} ${year}</h2>
        <button class="daycal-chart-close" onclick="closeDaycalChart()" aria-label="Close">✕</button>
      </div>

      <!-- Legend -->
      <div class="daycal-legend">
        <div class="daycal-legend-left">
          <div class="daycal-legend-title">CLICK ON THE LINES ON EACH DAY :</div>
          <div class="daycal-legend-items">
            <div class="daycal-legend-item">
              <span class="daycal-legend-line" style="background: #ffffff"></span>
              <span>HOW YOU'LL LIKELY FEEL</span>
            </div>
            <div class="daycal-legend-item">
              <span class="daycal-legend-line" style="background: #ffffff"></span>
              <span>YOUR ENVIRONMENT</span>
            </div>
            <div class="daycal-legend-item">
              <span class="daycal-legend-line" style="background: #ffffff"></span>
              <span>ADVICE FOR YOUR DAY</span>
            </div>
          </div>
        </div>
        <div class="daycal-legend-right">
          <div class="daycal-legend-title">IF THESE COLORS APPEAR:</div>
          <div class="daycal-legend-items">
            <div class="daycal-legend-item">
              <span class="daycal-legend-line" style="background: #22c55e"></span>
              <span>11 — CAUTION!</span>
            </div>
            <div class="daycal-legend-item">
              <span class="daycal-legend-line" style="background: #ef4444"></span>
              <span>13 — ASSESS!</span>
            </div>
            <div class="daycal-legend-item">
              <span class="daycal-legend-line" style="background: #a855f7"></span>
              <span>16 — EVALUATE!</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Month Insight Cards -->
      <div class="daycal-cycle-summary">
        <button class="daycal-cycle-card daycal-cycle-card-pme" onclick="showDaycalNumberInfo('PME', ${pme})" aria-label="Open PME description">
          <div class="daycal-cycle-copy-wrap">
            <div class="daycal-cycle-tag">PME</div>
            <div class="daycal-cycle-copy">Click here to see how you may be feeling this month.</div>
          </div>
          <div class="daycal-cycle-value">${pme}</div>
        </button>

        <div class="daycal-cycle-row">
          <button class="daycal-cycle-card daycal-cycle-card-pm" onclick="showDaycalNumberInfo('PM', ${pm})" aria-label="Open PM description">
            <div class="daycal-cycle-copy-wrap">
              <div class="daycal-cycle-tag">PM</div>
              <div class="daycal-cycle-copy">Click here to see what your environment may be like.</div>
            </div>
            <div class="daycal-cycle-value">${pm}</div>
          </button>

          <button class="daycal-cycle-card daycal-cycle-card-pmc" onclick="showDaycalNumberInfo('PMC', ${pmc}, ${pme}, ${pm})" aria-label="Open PMC description">
            <div class="daycal-cycle-copy-wrap">
              <div class="daycal-cycle-tag">PMC</div>
              <div class="daycal-cycle-copy">Advice for your month based on how you may be feeling.</div>
            </div>
            <div class="daycal-cycle-value">${pmc}</div>
          </button>
        </div>
      </div>

      <!-- Calendar Grid -->
      <div class="daycal-grid-wrap">
        <table class="daycal-table">
          <thead>
            <tr>${dayHeaders.map(d => `<th>${d}</th>`).join('')}</tr>
          </thead>
          <tbody>
            ${weeks.map(week => `
              <tr>
                ${week.map(day => {
                  if (!day) return '<td class="daycal-cell-empty"></td>';
                  
                  const feelColor = getLineColor(day.feel);
                  const envColor = getLineColor(day.env);
                  const adviceColor = getLineColor(day.advice);
                  
                  return `
                    <td class="daycal-cell" data-day="${day.d}">
                      <div class="daycal-cell-inner">
                        <div class="daycal-lines">
                          <button class="daycal-line daycal-line-feel" 
                                  style="background: ${getLineColorCSS(feelColor)}"
                                  onclick="showDaycalLineInfo(event, 'feel', ${day.d}, ${day.feel})"
                                  title="How you'll feel: ${day.feel}"></button>
                          <button class="daycal-line daycal-line-env" 
                                  style="background: ${getLineColorCSS(envColor)}"
                                  onclick="showDaycalLineInfo(event, 'env', ${day.d}, ${day.env})"
                                  title="Your environment: ${day.env}"></button>
                          <button class="daycal-line daycal-line-advice" 
                                  style="background: ${getLineColorCSS(adviceColor)}"
                                  onclick="showDaycalLineInfo(event, 'advice', ${day.d}, ${day.advice})"
                                  title="Advice for your day: ${day.advice}"></button>
                        </div>
                        <div class="daycal-day-num">${day.d}</div>
                      </div>
                    </td>`;
                }).join('')}
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>

    </div>

    <!-- Info popup area -->
    <div id="daycal-info-popup" class="daycal-info-popup" style="display:none"></div>
  `;
}

function closeDaycalChart() {
  const area = document.getElementById('daycal-calendar-area');
  if (area) area.innerHTML = '';
}

/* ─── Click handlers for lines and numbers ───────────────── */
function showDaycalLineInfo(event, type, dayNum, value) {
  event.stopPropagation();
  const popup = document.getElementById('daycal-info-popup');
  if (!popup) return;

  const labels = {
    feel: "HOW YOU'LL LIKELY FEEL",
    env: "YOUR ENVIRONMENT", 
    advice: "ADVICE FOR YOUR DAY"
  };

  const colors = {
    feel: '#ffffff',
    env: '#ffffff',
    advice: '#ffffff'
  };

  renderDaycalPopup(popup, {
    accentColor: colors[type],
    typeLabel: labels[type],
    subtitle: `Day ${dayNum}`,
    number: value,
    description: `Description for ${type} number ${value} will appear here once descriptions are loaded.`
  });
  popup.style.display = 'block';
}

async function showDaycalNumberInfo(type, value, pme, pm) {
  const popup = document.getElementById('daycal-info-popup');
  if (!popup) return;

  popup.style.display = 'block';
  const normalizedType = String(type).toUpperCase();
  const isCombo = normalizedType === 'PMC';

  renderDaycalPopup(popup, {
    accentColor: '#fce750',
    typeLabel: isCombo ? `PMC ${value}` : `${normalizedType} NUMBER`,
    subtitle: isCombo ? 'Loading combined monthly advice...' : 'Loading description...',
    number: value,
    description: isCombo ? 'Loading the combined month reading...' : 'Loading the reading system...'
  });

  try {
    await loadDaycalReadingSystem();
  } catch (err) {
    console.warn('[Day Calendar] Reading system load failed:', err);
  }

  if (isCombo) {
    const comboEntry = getDaycalComboEntry(pme, pm);
    renderDaycalPopup(popup, {
      accentColor: '#fce750',
      typeLabel: comboEntry?.title || `PMC ${value}`,
      subtitle: comboEntry?.summary || 'Combined monthly advice',
      number: value,
      description: comboEntry?.description || 'No combined monthly reading was found for this month.'
    });
    return;
  }

  const entry = getDaycalReadingEntry(type, value);
  renderDaycalPopup(popup, {
    accentColor: '#fce750',
    typeLabel: `${String(type).toUpperCase()} ${value}`,
    subtitle: entry?.title || 'Reading not found',
    number: value,
    description: entry?.description || `No ${String(type).toUpperCase()} description was found for ${value}.`
  });
}

function closeDaycalPopup() {
  const popup = document.getElementById('daycal-info-popup');
  if (popup) popup.style.display = 'none';
}

/* ─── Hook into tab switching ────────────────────────────── */
(function() {
  const origSwitchTab = window.switchTab;
  if (origSwitchTab) {
    window.switchTab = function(tabName) {
      origSwitchTab(tabName);
      if (tabName === 'daycal') {
        initDayCalendarTab();
      }
    };
  }
})();
