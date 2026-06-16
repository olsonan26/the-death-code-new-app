/**
 * ═══════════════════════════════════════════════════════
 *  LETTROLOGY CHART RENDERER — chart-renderer.js
 *  Turns ChartEngine data into DOM.
 *  Depends on: chart-engine.js  (window.ChartEngine)
 * ═══════════════════════════════════════════════════════
 */

'use strict';

const E = window.ChartEngine;

/* ─────────────────────────────────────────────────────────
   CHART FEATURE TOGGLES  (the "new stuff" the user can switch on/off)
   Persisted in localStorage. All default ON.
     power     → Power Number highlights (yellow cells + red boxes + letter pairs)
     diagonal  → Diagonal reading slashes (PY[n] + ESS[n+1])
     intensify → Intensifier amps (ESS sitting directly over PY)
   When a feature is OFF we add a class (cr-no-power / cr-no-diagonal /
   cr-no-intensify) to .cr-root and CSS neutralises that feature's styling.
   ───────────────────────────────────────────────────────── */
const CHART_SETTINGS_KEY = 'lettrologyChartSettings';
function readChartSettings() {
  const defaults = { power: true, diagonal: true, intensify: true };
  try {
    const raw = (typeof localStorage !== 'undefined') ? localStorage.getItem(CHART_SETTINGS_KEY) : null;
    const s = raw ? JSON.parse(raw) : {};
    return {
      power:     s.power     !== false,
      diagonal:  s.diagonal  !== false,
      intensify: s.intensify !== false
    };
  } catch (e) { return defaults; }
}
function saveChartSetting(feature, isOn) {
  try {
    const s = JSON.parse(localStorage.getItem(CHART_SETTINGS_KEY) || '{}');
    s[feature] = isOn;
    localStorage.setItem(CHART_SETTINGS_KEY, JSON.stringify(s));
  } catch (e) { /* ignore */ }
}

const MONTH_SHORT = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
const MONTH_LONG = ['January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'];

/* ─────────────────────────────────────────────────────────
   Tooltip / Name Description Modal singleton
   ───────────────────────────────────────────────────────── */
let _tip = null;
let _nameModal = null;

function ensureTip() {
  if (_tip) return _tip;
  _tip = document.createElement('div');
  _tip.id = 'cr-hover-tip';
  _tip.style.cssText = `
    position:fixed;z-index:9999;display:none;padding:5px 10px;border-radius:8px;
    background:rgba(0,0,0,.88);color:#fff;font-family:monospace;font-size:11px;
    line-height:1.3;box-shadow:0 8px 20px rgba(0,0,0,.3);pointer-events:none;
    white-space:nowrap;`;
  document.body.appendChild(_tip);
  return _tip;
}

function ensureNameModal() {
  if (_nameModal) return _nameModal;
  _nameModal = document.createElement('div');
  _nameModal.id = 'cr-name-modal';
  _nameModal.style.cssText = `
    position:fixed;z-index:10000;display:none;top:0;left:0;width:100vw;height:100vh;
    background:rgba(0,0,0,0.8);
    align-items:center; justify-content:center;
    backdrop-filter: blur(4px);
  `;
  document.body.appendChild(_nameModal);

  // Close modal when clicking outside the inner content
  _nameModal.addEventListener('click', (e) => {
    if (e.target === _nameModal) {
      _nameModal.style.display = 'none';
    }
  });

  return _nameModal;
}

function attachTooltips(container) {
  const tip = ensureTip();
  let visTip = false;

  const showTip = (text, e) => {
    tip.textContent = text;
    tip.style.display = 'block';
    visTip = true;
    moveTip(e);
  };
  const hideTip = () => { tip.style.display = 'none'; visTip = false; };
  const moveTip = (e) => {
    if (!visTip) return;
    const pad = 14, w = tip.offsetWidth, h = tip.offsetHeight;
    const vw = document.documentElement.clientWidth;
    const vh = document.documentElement.clientHeight;
    let x = e.clientX + pad, y = e.clientY + pad;
    if (x + w + 4 > vw) x = e.clientX - w - pad;
    if (y + h + 4 > vh) y = e.clientY - h - pad;
    tip.style.left = x + 'px';
    tip.style.top = y + 'px';
  };

  container.addEventListener('mouseover', e => {
    const td = e.target.closest('td[data-c]');
    if (td && td.dataset.c) showTip('Trail: ' + td.dataset.c, e);
  });
  
  container.addEventListener('mousemove', moveTip);
  
  container.addEventListener('mouseout', e => {
    if (e.target.closest('td[data-c]')) {
      hideTip();
    }
  });

  // Click handler for name descriptions
  container.addEventListener('click', e => {
    const descEl = e.target.closest('[data-name-desc-type]');
    if (descEl) {
      const type = descEl.dataset.nameDescType;
      const val = descEl.dataset.nameDescVal;
      if (window.NameDescriptions && window.NameDescriptions[type] && window.NameDescriptions[type][val]) {
        const modal = ensureNameModal();
        const title = type === 'firstName' ? `First Name Insight (Number ${val})` : `Full Name Blueprint (Number ${val})`;
        
        modal.innerHTML = `
          <div style="background:#111; border:1px solid rgba(135,22,217,0.4); border-radius:12px; padding:24px; max-width:600px; width:90%; max-height:85vh; display:flex; flex-direction:column; box-shadow: 0 20px 40px rgba(0,0,0,0.5);">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px; border-bottom:1px solid rgba(255,255,255,0.1); padding-bottom:16px;">
              <h3 style="margin:0; font-family:'Outfit', sans-serif; color:#c084fc; font-size:1.4rem;">${title}</h3>
              <button onclick="document.getElementById('cr-name-modal').style.display='none'" style="background:none; border:none; color:rgba(255,255,255,0.6); font-size:1.5rem; cursor:pointer; padding:0; line-height:1;">&times;</button>
            </div>
            <div style="overflow-y:auto; padding-right:12px; font-family:'Inter', sans-serif; font-size:15px; color:#e0e0e0; line-height:1.6;" class="cr-custom-scrollbar">
              ${window.NameDescriptions[type][val]}
            </div>
          </div>
        `;
        modal.style.display = 'flex';
      }
    }
  });
}

/* ─────────────────────────────────────────────────────────
   HEADER  (name display + birthday + UG)
   Printout style: vowel row / name row / all-nums row / word totals
   ───────────────────────────────────────────────────────── */
function renderHeader(hd) {
  // Use uppercase chars as the canonical slot array for ALL rows.
  // This ensures vowels, letters, and numbers all align perfectly.
  const chars = hd.fullName.toUpperCase().split('');

  // Row 1: vowel values above vowels; blank slot for consonants & spaces
  const vowelRow = chars.map(ch =>
    /[A-Z]/.test(ch) && E.isVowel(ch)
      ? `<span class="hn-v">${E.getLetterValue(ch)}</span>`
      : `<span class="hn-s"> </span>`
  ).join('');

  // Row 2: letters (lower the case to match title-case but keep same slot width)
  const letterRow = chars.map(ch =>
    /[A-Z]/.test(ch)
      ? `<span class="hn-l">${ch.toLowerCase() === ch.toLowerCase() ? hd.fullName[chars.indexOf(ch)] || ch : ch}</span>`
      : `<span class="hn-s"> </span>`
  ).join('');

  // Better approach: build letter row from original name, same slot per char
  const origChars = hd.fullName.split('');
  const letterRowFixed = origChars.map(ch =>
    /[A-Za-z]/.test(ch)
      ? `<span class="hn-l">${ch}</span>`
      : `<span class="hn-s"> </span>`
  ).join('');

  // Row 3: all letter values (blank slot for spaces)
  const numRow = chars.map(ch =>
    /[A-Z]/.test(ch) ? `<span class="hn-n">${E.getLetterValue(ch)}</span>` : `<span class="hn-s"> </span>`
  ).join('');

  // Row 4: word trailing reductions spaced beneath each word
  // Attach tooltip to the first word (First Name)
  const wordChunks = hd.wordReductions.map((w, idx) => {
    let extra = '';
    if (idx === 0 && w.totalTrail) {
      const parts = String(w.totalTrail).split('/');
      const finalDig = parts[parts.length - 1];
      extra = ` data-name-desc-type="firstName" data-name-desc-val="${finalDig}" style="cursor:pointer; border-bottom:1px dotted rgba(255,255,255,0.4);" title="Click to read description" `;
    }
    return `<span class="hn-chunk"${extra} style="width:${w.charCount * 14}px">${w.totalTrail}</span>`;
  }).join('');

  // UG — color the last segment red
  const ugParts = hd.ugTrail.split('/');
  const ugDisplay = ugParts.length > 1
    ? ugParts.slice(0, -1).join('/') + `/<span class="cr-red">${ugParts.slice(-1)}</span>`
    : `<span class="cr-red">${hd.ugTrail}</span>`;
  const ugBoxed = `<span class="cr-yellow-box">${ugDisplay}</span>`;

  // Birthday display (day/month/yearReduced)
  const bday = `(${String(hd.dayReduced).padStart(2, '0')}/${String(hd.monthReduced).padStart(2, '0')}/${hd.yearReduced})`;

  // Add tooltip to overall total reduction
  const overParts = String(hd.overallTotalReduction).split('/');
  const overFinal = overParts[overParts.length - 1];
  const numRowTotal = `<span class="cr-row-total" data-name-desc-type="fullName" data-name-desc-val="${overFinal}" style="cursor:pointer; border-bottom:1px dotted rgba(255,255,255,0.4);" title="Click to read description">= ${hd.overallTotalReduction}</span>`;

  return `
  <div class="cr-header">
    <div class="cr-name-section">
      <div class="cr-name-rows">
        <div class="cr-row-vowels">${vowelRow} <span class="cr-row-total">= ${hd.overallVowelReduction}</span></div>
        <div class="cr-row-letters">${letterRowFixed}</div>
        <div class="cr-row-nums">${numRow} ${numRowTotal}</div>
        <div class="cr-row-chunks">${wordChunks}</div>
      </div>
    </div>
    <div class="cr-details-section">
      <div class="cr-ug">UG: ${ugBoxed}</div>
      <div class="cr-bday">${bday}</div>
    </div>
  </div>`;
}

/* ─────────────────────────────────────────────────────────
   YEARLY CHART TABLE
   Rows: Age / N1 / N2 / N3 / separator / Ess / Com / PY / CY
   ───────────────────────────────────────────────────────── */
function renderYearlyChart(chartData, highlightAge, nameParts, forensicInfo = null) {
  // Helper to extract Power Numbers (11, 13, 16) from trail
  const getPower = trail => {
    if (!trail) return null;
    for (const v of String(trail).split('/').slice(0, -1)) {
      if (v === '11' || v === '13' || v === '16') return v;
    }
    return null;
  };

  // Collapse a power number to its single digit for display (11→2, 13→4, 16→7)
  const collapse = v => v === 11 ? 2 : v === 13 ? 4 : v === 16 ? 7 : v;

  // Build display value: always show single digit, yellow if power, tooltip shows compound
  const pnDisp = (val, pn) => {
    if (!pn) return val;
    const disp = collapse(typeof val === 'number' ? val : parseInt(pn));
    return `<span class="cr-power-hl" title="${pn}">${disp}</span>`;
  };

  // Check if a raw sum is a power number (returns string "11"/"13"/"16" or null)
  const rawSumPower = (a, b) => {
    if (!a || !b) return null;
    return getPower(E.compoundTrail(a + b));
  };

  // Helper to determine horizontal runs of power numbers
  const buildPowerRow = (data, getValGetter) => {
    const raw = data.map(d => {
      const { val, trail } = getValGetter(d);
      const pn = getPower(trail);
      return { val, trail, pn };
    });

    for (let i = 0; i < raw.length; i++) {
      if (!raw[i].pn) continue;
      let isFirst = i === 0 || !raw[i-1].pn;
      let isLast = i === raw.length - 1 || !raw[i+1].pn;

      let phCls = 'cr-ph';
      if (isFirst && isLast) phCls += ' cr-ph-l cr-ph-r';
      else if (isFirst) phCls += ' cr-ph-l';
      else if (isLast) phCls += ' cr-ph-r';
      else phCls += ' cr-ph-extend';

      raw[i].phCls = phCls;
    }
    return raw;
  };

  const getAgePower = age => {
    if (age < 10) return null;
    const sum = String(age).split('').reduce((a, b) => a + parseInt(b), 0);
    if (sum === 11 || sum === 13 || sum === 16) return sum;
    return null;
  };

  // Helper for applying the column highlight
  const colCls = (d) => {
    let cls = (d.age === highlightAge) ? 'cr-col-highlight' : '';
    if (forensicInfo && d.year === forensicInfo.year) {
      cls += ' cr-forensic-target';
    }
    return cls.trim();
  };

  // Age tens row (only at decades or age 0)
  const ageTensCells = chartData.map(d => {
    const isDecade = (d.age % 10 === 0 && d.age > 0);
    const tens = isDecade ? Math.floor(d.age / 10) : (d.age === 0 ? '0' : '');
    return `<td class="${colCls(d)}">${tens}</td>`;
  }).join('');

  // Age ones row
  const ageOnesCells = chartData.map(d => {
    const pn = getAgePower(d.age);
    const display = pn ? `<span class="cr-power-hl">${d.age % 10}</span>` : (d.age % 10);
    return `<td class="${colCls(d)}">${display}</td>`;
  }).join('');

  // Letter rows (ALL name parts) — with adjacent-pair power detection.
  // (Previously capped at 3, which hid middle/extra names on longer full names.)
  const maxParts = nameParts.length;

  // Pre-compute letter values per name part per age for cross-pair detection
  const letterVals = Array.from({ length: maxParts }, (_, pi) =>
    chartData.map(d => {
      const letter = (d.letters[pi] || '').toUpperCase();
      return letter ? (E.getLetterValue(letter) || 0) : 0;
    })
  );

  // For each name-part row, mark which cells are in an adjacent-pair power run
  // adjPairFlags[pi][i] = power string if letter[pi][i]+letter[pi][i+1] = power, else null
  const adjPwFlags = Array.from({ length: maxParts }, (_, pi) => {
    const flags = new Array(chartData.length).fill(null);
    for (let i = 0; i < chartData.length - 1; i++) {
      const pn = rawSumPower(letterVals[pi][i], letterVals[pi][i + 1]);
      if (pn) { flags[i] = pn; flags[i + 1] = pn; }
    }
    return flags;
  });

  const letterRowsHTML = nameParts.slice(0, maxParts).map((_, pi) => {
    const cells = chartData.map((d, i) => {
      const letter = d.letters[pi] || '';
      const up = letter.toUpperCase();
      let cls = colCls(d);
      let display = letter;

      // A / S highlight
      if (up === 'A') cls += ' cr-letter-highlight cr-letter-A';
      else if (up === 'S') cls += ' cr-letter-highlight cr-letter-S';

      // Adjacent-pair power number — yellow highlight + red box
      const adjacentPn = adjPwFlags[pi][i];
      if (adjacentPn) {
        cls += ' cr-letter-highlight cr-letter-pn';
        // Determine horizontal box position
        const prevHasPn = i > 0 && adjPwFlags[pi][i - 1] === adjacentPn;
        const nextHasPn = i < chartData.length - 1 && adjPwFlags[pi][i + 1] === adjacentPn;
        if (!prevHasPn && nextHasPn) cls += ' cr-ph cr-ph-l';
        else if (prevHasPn && !nextHasPn) cls += ' cr-ph cr-ph-r';
        else if (!prevHasPn && !nextHasPn) cls += ' cr-ph cr-ph-l cr-ph-r';
        else cls += ' cr-ph cr-ph-extend';
        display = `<span title="${letter}(${letterVals[pi][i]}) pair = ${adjacentPn}">${letter}</span>`;
      }

      return `<td class="${cls.trim()}">${display}</td>`;
    }).join('');
    return `<tr class="cr-row-name">${cells}</tr>`;
  }).join('');

  // 7 Separator Rows with colons
  const sepRowsHTML = Array(7).fill('').map(() => {
    const cells = chartData.map(d => `<td class="${colCls(d)}">:</td>`).join('');
    return `<tr class="cr-row-sep">${cells}</tr>`;
  }).join('');

  // Pre-calculate COM power numbers for vertical grouping
  const comPowerFlags = chartData.map(d => getPower(d.comCompound) !== null);

  // Pre-calculate rows with horizontal power number runs
  const essRun = buildPowerRow(chartData, d => ({ val: d.ess, trail: d.essCompound }));
  const comRun = buildPowerRow(chartData, d => ({ val: d.COM, trail: d.comCompound }));
  const pyRun  = buildPowerRow(chartData, d => ({ val: d.PY,  trail: d.pyCompound }));

  // ESS row
  const essRow = chartData.map((d, i) => {
    const bCls = colCls(d);
    if (d.age === 0) return `<td class="${bCls}" data-c="${d.essCompound}"></td>`;
    const node = essRun[i];
    const val = pnDisp(node.val, node.pn);
    const isVert = (d.ess && d.ess === d.PY);
    const pvCls = comPowerFlags[i] ? 'cr-pv cr-pv-t' : '';
    const titleAttr = d.essCompound ? `title="Essence: ${d.essCompound}"` : '';
    const cls = `cr-cell-ess ${bCls} ${node.phCls || ''} ${pvCls} ${isVert ? 'cr-amp-top' : ''}`.trim();
    return `<td class="${cls}" data-c="${d.essCompound}" ${titleAttr}>${val}</td>`;
  }).join('');

  // COM row
  const comRow = chartData.map((d, i) => {
    const bCls = colCls(d);
    if (d.COM === null) return `<td class="${bCls}" data-c="${d.comCompound}"></td>`;
    const node = comRun[i];
    const val = pnDisp(node.val, node.pn);
    const isVert = (d.ess && d.ess === d.PY);

    // Diagonal slash: fires when PY[n] + ESS[n+1] = power number, OR they match
    let hasSlash = false;
    if (i < chartData.length - 1 && d.PY) {
      const nextEss = chartData[i + 1].ess;
      if (d.PY === nextEss) {
        hasSlash = true; // same number match
      } else {
        hasSlash = rawSumPower(d.PY, nextEss) !== null;
      }
    }

    const pvCls = comPowerFlags[i] ? 'cr-pv cr-pv-m' : '';
    const titleAttr = d.comCompound ? `title="ESS (${d.ess}) + PY (${d.PY}) = ${d.comCompound}"` : '';
    const cls = `cr-cell-com ${bCls} ${node.phCls || ''} ${pvCls} ${isVert ? 'cr-amp-mid' : ''} ${hasSlash ? 'cr-slash-cell' : ''}`.trim();
    return `<td class="${cls}" data-c="${d.comCompound}" ${titleAttr}>${val}</td>`;
  }).join('');

  // PY row
  const pyRow = chartData.map((d, i) => {
    const bCls = colCls(d);
    const node = pyRun[i];
    const val = pnDisp(node.val, node.pn);
    const isVert = (d.ess && d.ess === d.PY);
    const pvCls = comPowerFlags[i] ? 'cr-pv cr-pv-b' : '';
    const titleAttr = d.pyCompound ? `title="PY: ${d.pyCompound}"` : '';
    const cls = `cr-cell-py ${bCls} ${node.phCls || ''} ${pvCls} ${isVert ? 'cr-amp-bot' : ''}`.trim();
    return `<td class="${cls}" data-c="${d.pyCompound}" ${titleAttr}>${val}</td>`;
  }).join('');

  // CY row
  const cyRow = chartData.map(d => `<td class="${colCls(d)}" data-c="${d.cyCompound}">${d.CY}</td>`).join('');

  // Asterisk for current age
  const asteriskRow = chartData.map(d => `<td class="cr-asterisk-cell ${colCls(d)}">${d.age === highlightAge ? '*' : ''}</td>`).join('');

  return `
  <div class="cr-scroll-wrap cr-screenshot-style" id="cr-yearly-scroll">
    <table class="cr-table cr-yearly-pure" id="cr-yearly-table">
      <tbody>
        <tr class="cr-row-age-tens">${ageTensCells}</tr>
        <tr class="cr-row-age-ones">${ageOnesCells}</tr>
        ${letterRowsHTML}
        ${sepRowsHTML}
        <tr class="cr-row-ess">${essRow}</tr>
        <tr class="cr-row-com">${comRow}</tr>
        <tr class="cr-row-py">${pyRow}</tr>
        <tr class="cr-row-cy">${cyRow}</tr>
        <tr class="cr-row-asterisk">${asteriskRow}</tr>
      </tbody>
    </table>
  </div>`;
}

/* ─────────────────────────────────────────────────────────
   MONTHLY CHART TABLE
   For the displayed window of years (e.g. current year ±2)
   Rows: Ess / PME / MCOM / PM / CM (months) / PY
   ───────────────────────────────────────────────────────── */
function renderMonthlyChart(chartData, focusYear, birthYear, forensicInfo = null) {
  // Helper to extract Power Numbers
  const getPower = trail => {
    if (!trail) return null;
    for (const v of String(trail).split('/').slice(0, -1)) {
      if (v === '11' || v === '13' || v === '16') return v;
    }
    return null;
  };

  const collapse = v => v === 11 ? 2 : v === 13 ? 4 : v === 16 ? 7 : v;
  const pnDisp = (val, pn) => {
    if (!pn) return val;
    const disp = collapse(typeof val === 'number' ? val : parseInt(pn));
    return `<span class="cr-power-hl" title="${pn}">${disp}</span>`;
  };
  const rawSumPower = (a, b) => {
    if (!a || !b) return null;
    return getPower(E.compoundTrail(a + b));
  };

  // Show a window of 3 years
  const halfWindow = 1;
  const startIdx = Math.max(0, focusYear - birthYear - halfWindow);
  const endIdx = Math.min(chartData.length - 1, focusYear - birthYear + halfWindow);
  const window = chartData.slice(startIdx, endIdx + 1);

  // Flatten the window's months to easily check next month for forward slashes
  const allMonths = [];
  window.forEach(d => d.months.forEach(m => allMonths.push(m)));

  // Precalculate power numbers so we can detect horizontal runs and vertical MCOM groups
  const runCache = { ESS: [], PME: [], MCOM: [], PM: [], PY: [] };
  const getValGetter = rowType => {
    if (rowType === 'ESS') return m => ({ val: m.ess, trail: m.essCompound });
    if (rowType === 'PME') return m => ({ val: m.PME, trail: m.pmeCompound });
    if (rowType === 'MCOM') return m => ({ val: m.MCOM, trail: m.mcomCompound });
    if (rowType === 'PM') return m => ({ val: m.PM, trail: m.pmCompound });
    return m => ({ val: m.PY, trail: m.pyCompound }); // PY
  };

  ['ESS', 'PME', 'MCOM', 'PM', 'PY'].forEach(rowType => {
    const getter = getValGetter(rowType);
    let rawIndex = 0;
    
    // First map all values across the flat window
    const rawRun = [];
    window.forEach(d => {
      d.months.forEach(m => {
        const { val, trail } = getter(m);
        rawRun.push({ val, trail, pn: getPower(trail) });
      });
    });

    // Determine horizontal classes
    for (let i = 0; i < rawRun.length; i++) {
      if (!rawRun[i].pn) continue;
      let isFirst = i === 0 || !rawRun[i-1].pn;
      let isLast = i === rawRun.length - 1 || !rawRun[i+1].pn;

      let phCls = 'cr-ph';
      if (isFirst && isLast) phCls += ' cr-ph-l cr-ph-r';
      else if (isFirst) phCls += ' cr-ph-l';
      else if (isLast) phCls += ' cr-ph-r';
      else phCls += ' cr-ph-extend';

      rawRun[i].phCls = phCls;
    }
    runCache[rowType] = rawRun;
  });

  // Row builder with power number run grouping and amplifiers
  // rowType determines which part of the PME / MCOM / PM stack it is
  const buildRow = (cls, rowType) => {
    let globalMonthIndex = 0;
    const cells = window.map((d, dIdx) =>
      d.months.map((m, mIdx) => {
        const node = runCache[rowType][globalMonthIndex];
        const displayVal = pnDisp(node.val, node.pn);

        const isVert = (m.PME && m.PME === m.PM); // Monthly vertical match
        let hasSlash = false;
        if (rowType === 'MCOM') { // Draw slash on the middle row
          const nextM = allMonths[globalMonthIndex + 1];
          if (nextM && m.PM) {
            if (m.PM === nextM.PME) hasSlash = true;
            else if (rawSumPower(m.PM, nextM.PME)) hasSlash = true;
          }
        }

        let ampCls = '';
        if (isVert) {
          if (rowType === 'PME') ampCls = 'cr-amp-top';
          if (rowType === 'MCOM') ampCls = 'cr-amp-mid';
          if (rowType === 'PM') ampCls = 'cr-amp-bot';
        }

        // Check if ANY MCOM is a power number to form the vertical box (PME, MCOM, PM)
        let pvCls = '';
        if (runCache['MCOM'][globalMonthIndex].pn) {
          if (rowType === 'PME') pvCls = 'cr-pv cr-pv-t';
          if (rowType === 'MCOM') pvCls = 'cr-pv cr-pv-m';
          if (rowType === 'PM') pvCls = 'cr-pv cr-pv-b';
        }

        let boxCls = '';
        if (d.year === focusYear) {
          if (mIdx === 0) boxCls += ' cr-box-left';
          if (mIdx === 11) boxCls += ' cr-box-right';
          if (rowType === 'ESS') boxCls += ' cr-box-top';
          if (rowType === 'PY') boxCls += ' cr-box-bottom';
        }
        if (forensicInfo && d.year === forensicInfo.year && (mIdx + 1) === forensicInfo.month) {
          boxCls += ' cr-forensic-target';
        }

        let titleAttr = '';
        if (node.trail) {
          if (rowType === 'ESS') titleAttr = `title="Essence: ${node.trail}"`;
          else if (rowType === 'PME') titleAttr = `title="ESS(${m.ess}) + PM(${m.PM}) = ${node.trail}"`;
          else if (rowType === 'MCOM') titleAttr = `title="PME(${m.PME}) + PM(${m.PM}) = ${node.trail}"`;
          else if (rowType === 'PM') titleAttr = `title="PY(${m.PY}) + Month(${m.monthNum}) = ${node.trail}"`;
          else if (rowType === 'PY') titleAttr = `title="PY: ${node.trail}"`;
        }

        const cellCls = `${cls}-cell ${boxCls} ${node.phCls || ''} ${pvCls} ${ampCls} ${hasSlash ? 'cr-slash-cell' : ''}`.trim();
        globalMonthIndex++;
        return `<td class="${cellCls}" data-c="${node.trail}" ${titleAttr}>${displayVal}</td>`;
      }).join('')
    ).join('<td class="cr-m-gap"></td>'); // gap between years
    return `<tr class="cr-mrow ${cls}">${cells}</tr>`;
  };

  const essRow = buildRow('cr-m-ess', 'ESS');
  const pmeRow = buildRow('cr-m-pme', 'PME');
  const mcomRow = buildRow('cr-m-mcom', 'MCOM');
  const pmRow = buildRow('cr-m-pm', 'PM');

  const cmRow = (() => {
    let globalMonthIndex = 0;
    const cells = window.map(d =>
      d.months.map((m, mi) => {
        let boxCls = '';
        if (d.year === focusYear) {
          if (mi === 0) boxCls += ' cr-box-left';
          if (mi === 11) boxCls += ' cr-box-right';
        }
        if (forensicInfo && d.year === forensicInfo.year && (mi + 1) === forensicInfo.month) {
          boxCls += ' cr-forensic-target';
        }
        const activePM = runCache['PM'][globalMonthIndex].pn || m.PM;
        const activePME = runCache['PME'][globalMonthIndex].pn || m.PME;
        const activeMCOM = runCache['MCOM'][globalMonthIndex].pn || m.MCOM;
        globalMonthIndex++;
        return `<td class="cr-m-cm-cell ${boxCls}" data-month="${m.monthNum}" data-year="${d.year}" data-ess="${m.ess}" data-py="${m.PY}" data-pm="${m.PM}" data-pme="${m.PME}" data-mcom="${m.MCOM}" data-pma="${activePM}" data-pmea="${activePME}" data-mcoma="${activeMCOM}" title="${MONTH_LONG[mi]}">${MONTH_SHORT[mi]}</td>`;
      }).join('')
    ).join('<td class="cr-m-gap"></td>');
    return `<tr class="cr-mrow cr-m-cm">${cells}</tr>`;
  })();

  const pyRow = buildRow('cr-m-py', 'PY');

  const dpRow = (() => {
    let globalMonthIndex = 0;
    const cells = window.map(d =>
      d.months.map((m, mi) => {
        const activePME = runCache['PME'][globalMonthIndex].pn || m.PME;
        const activeMCOM = runCache['MCOM'][globalMonthIndex].pn || m.MCOM;
        globalMonthIndex++;

        let badges = [];
        const monthVal = E.reduceToSingle(m.monthNum);

        const m_ess = monthVal + m.ess;
        const m_ess_trail = E.compoundTrail(m_ess);
        const m_ess_pn = getPower(m_ess_trail);
        if (m_ess_pn)
          badges.push(`<span class="cr-dp-badge cr-dp-badge--pn" title="Month(${monthVal}) + ESS(${m.ess}) = ${m_ess_pn}">${m_ess_pn}</span>`);
        else if (E.reduceToSingle(m_ess) === 9)
          badges.push(`<span class="cr-dp-badge cr-dp-badge--nine" title="Month(${monthVal}) + ESS(${m.ess}) = 9">9</span>`);

        const ess_mcom = m.ess + activeMCOM;
        const ess_mcom_trail = E.compoundTrail(ess_mcom);
        const ess_mcom_pn = getPower(ess_mcom_trail);
        if (ess_mcom_pn)
          badges.push(`<span class="cr-dp-badge cr-dp-badge--pn" title="ESS(${m.ess}) + MCOM(${activeMCOM}) = ${ess_mcom_pn}">${ess_mcom_pn}</span>`);
        else if (E.reduceToSingle(ess_mcom) === 9)
          badges.push(`<span class="cr-dp-badge cr-dp-badge--nine" title="ESS(${m.ess}) + MCOM(${activeMCOM}) = 9">9</span>`);

        const pme_mcom = activePME + activeMCOM;
        const pme_mcom_trail = E.compoundTrail(pme_mcom);
        const pme_mcom_pn = getPower(pme_mcom_trail);
        if (pme_mcom_pn)
          badges.push(`<span class="cr-dp-badge cr-dp-badge--pn" title="PME(${activePME}) + MCOM(${activeMCOM}) = ${pme_mcom_pn}">${pme_mcom_pn}</span>`);
        else if (E.reduceToSingle(pme_mcom) === 9)
          badges.push(`<span class="cr-dp-badge cr-dp-badge--nine" title="PME(${activePME}) + MCOM(${activeMCOM}) = 9">9</span>`);

        let boxCls = '';
        if (d.year === focusYear) {
          if (mi === 0) boxCls += ' cr-box-left';
          if (mi === 11) boxCls += ' cr-box-right';
        }
        if (forensicInfo && d.year === forensicInfo.year && (mi + 1) === forensicInfo.month) {
          boxCls += ' cr-forensic-target';
        }

        const innerHTML = badges.join('');
        return `<td class="cr-dp-cell ${boxCls}">${innerHTML}</td>`;
      }).join('')
    ).join('<td class="cr-m-gap"></td>');
    return `<tr class="cr-dp-row" style="display:none">${cells}</tr>`;
  })();

  // Year footer row (year numbers)
  const yearFootCells = window.map(d => {
    let trCls = '';
    if (forensicInfo && d.year === forensicInfo.year) trCls = 'cr-forensic-target';
    return `<td colspan="12" class="cr-year-lbl ${trCls}">${d.year}</td>`;
  }).join('<td class="cr-m-gap"></td>');

  // Age header (Added to the top of the columns)
  const ageHeadCells = window.map(d => {
    let trCls = '';
    if (forensicInfo && d.year === forensicInfo.year) trCls = 'cr-forensic-target';
    return `<td colspan="12" class="cr-year-lbl ${trCls}" style="padding-bottom:12px; font-size:12px; opacity:0.7;">Age ${d.year - birthYear}</td>`;
  }).join('<td class="cr-m-gap"></td>');
  const ageRow = `<tr>${ageHeadCells}</tr>`;

  // Arrow row (For forensic target month)
  let arrowRow = '';
  if (forensicInfo) {
    const arrowCells = window.map(d => {
      if (d.year === forensicInfo.year) {
        let cols = '';
        for (let m = 1; m <= 12; m++) {
          if (m === forensicInfo.month) {
            cols += `<td class="cr-forensic-arrow" style="text-align:center;">▼</td>`;
          } else {
            cols += `<td></td>`;
          }
        }
        return cols;
      } else {
         return `<td colspan="12"></td>`;
      }
    }).join('<td class="cr-m-gap"></td>');
    arrowRow = `<tr style="height:25px;">${arrowCells}</tr>`;
  }

  // Asterisk row at the very bottom
  const asteriskCells = window.map(d => {
    let trCls = '';
    if (forensicInfo && d.year === forensicInfo.year) trCls = 'cr-forensic-target';
    return `<td colspan="12" class="cr-asterisk-cell ${trCls}">${d.year === focusYear ? '*' : ''}</td>`;
  }).join('<td class="cr-m-gap"></td>');

  // Forensic summary block
  let forensicSummaryHtml = '';
  if (forensicInfo) {
    const fYearObj = window.find(d => d.year === forensicInfo.year);
    if (fYearObj) {
      const fMonthObj = fYearObj.months[forensicInfo.month - 1]; // 0 indexed
      
      const getForensicSig = (sum) => {
        const str = String(sum);
        if (['11','13','16','19','7','9'].includes(str)) return parseInt(str);
        const red = E.reduceToSingle(sum);
        if (['11','13','16','19','7','9'].includes(String(red))) return red;
        const trail = E.compoundTrail(sum);
        const match = trail.split('/').slice(0,-1).find(v => ['11','13','16','19','7','9'].includes(v));
        return match ? parseInt(match) : null;
      };

      const formatTime = (raw) => {
        if (!raw) return '';
        let [h, m] = raw.split(':').map(Number);
        const ampm = h >= 12 ? 'PM' : 'AM';
        h = h % 12 || 12;
        return `${h}:${String(m).padStart(2,'0')} ${ampm}`;
      };

      const checkNode = (lbl, formula, val, pn, targetClasses = '', extra = '') => {
        if (!pn) return '';
        return `
          <div class="cr-fsig-block" data-targets="${targetClasses}" style="background:rgba(255,255,255,0.05); padding:12px; border-radius:8px; border-left:4px solid #ef4444; transition:all 0.2s; cursor:default;">
            <div style="font-size:10px; color:rgba(255,255,255,0.5); text-transform:uppercase; letter-spacing:1px; margin-bottom:4px">${lbl}</div>
            <div style="font-family:monospace; font-size:13px">${formula} = <span style="color:#ef4444; font-weight:bold; font-size:15px; margin-left:4px">${pn}</span></div>
            ${extra ? `<div style="font-size:11px; opacity:0.7; margin-top:4px">${extra}</div>` : ''}
          </div>`;
      };

      const blocks = [];
      const rawSumPower = (a, b) => getForensicSig(a + b);
      
      // Target elements
      const activePME = runCache['PME'].find(r => r.val === fMonthObj.PME && parseInt(r.trail ? String(r.trail).split('/')[0] : 0) > 0) || {val: fMonthObj.PME};
      const PMEVal = activePME.pn ? parseInt(activePME.pn) : fMonthObj.PME;
      
      const activeMCOM = runCache['MCOM'].find(r => r.val === fMonthObj.MCOM && parseInt(r.trail ? String(r.trail).split('/')[0] : 0) > 0) || {val: fMonthObj.MCOM};
      const MCOMVal = activeMCOM.pn ? parseInt(activeMCOM.pn) : fMonthObj.MCOM;

      const activePM = runCache['PM'].find(r => r.val === fMonthObj.PM && parseInt(r.trail ? String(r.trail).split('/')[0] : 0) > 0) || {val: fMonthObj.PM};
      const PMVal = activePM.pn ? parseInt(activePM.pn) : fMonthObj.PM;

      // Naked Core Hits
      if (getForensicSig(PMEVal)) blocks.push(checkNode('Target PME', `PME Block`, null, getForensicSig(PMEVal), 'pme'));
      
      // Vertical intersections
      blocks.push(checkNode('ESS × PME', `Year ESS (${fMonthObj.ess}) + PME (${PMEVal})`, null, rawSumPower(fMonthObj.ess, PMEVal), 'ess,pme'));
      blocks.push(checkNode('ESS × PM', `Year ESS (${fMonthObj.ess}) + PM (${PMVal})`, null, rawSumPower(fMonthObj.ess, PMVal), 'ess,pm'));
      blocks.push(checkNode('PME × MCOM', `PME (${PMEVal}) + MCOM (${MCOMVal})`, null, rawSumPower(PMEVal, MCOMVal), 'pme,mcom'));
      blocks.push(checkNode('MCOM × Month', `MCOM (${MCOMVal}) + Month (${E.reduceToSingle(forensicInfo.month)})`, null, rawSumPower(MCOMVal, E.reduceToSingle(forensicInfo.month)), 'mcom'));
      blocks.push(checkNode('ESS × PY', `Year ESS (${fMonthObj.ess}) + PY (${fMonthObj.PY})`, null, rawSumPower(fMonthObj.ess, fMonthObj.PY), 'ess,py'));
      
      // End Of Month Rollover Check (27th-1st)
      if (forensicInfo.day >= 27 || forensicInfo.day === 1) {
        let nextMObj = null;
        if (forensicInfo.month < 12) {
          nextMObj = fYearObj.months[forensicInfo.month];
        } else {
          const nextYearObj = window.find(d => d.year === forensicInfo.year + 1);
          if (nextYearObj) nextMObj = nextYearObj.months[0];
        }
        if (nextMObj) {
           const nextPMEActive = runCache['PME'].find(r => r.val === nextMObj.PME && parseInt(r.trail ? String(r.trail).split('/')[0] : 0) > 0) || {val: nextMObj.PME};
           const nextPMEVal = nextPMEActive.pn ? parseInt(nextPMEActive.pn) : nextMObj.PME;
           blocks.push(checkNode('Crossover Rule (Current PM + Next PME)', `PM (${PMVal}) + Next PME (${nextPMEVal})`, null, rawSumPower(PMVal, nextPMEVal), 'pm,pme'));
        }
      }

      // Day level
      if (forensicInfo.day) {
        const envRaw = E.reduceToSingle(forensicInfo.day) + PMVal;
        const envSig = getForensicSig(envRaw);
        const feelRaw = (envSig || E.reduceToSingle(envRaw)) + PMEVal;
        
        blocks.push(checkNode('Environment Number', `Day (${E.reduceToSingle(forensicInfo.day)}) + PM (${PMVal})`, null, getForensicSig(envRaw), 'pm'));
        blocks.push(checkNode('Feeling Number', `Env (${envSig || E.reduceToSingle(envRaw)}) + PME (${PMEVal})`, null, getForensicSig(feelRaw), 'pme'));
        blocks.push(checkNode('Day × ESS', `Day (${E.reduceToSingle(forensicInfo.day)}) + Year ESS (${fMonthObj.ess})`, null, rawSumPower(E.reduceToSingle(forensicInfo.day), fMonthObj.ess), 'ess'));
        
        // Exact Day/Date Signatures (11,13,16,19,7,9)
        const dSig = getForensicSig(forensicInfo.day);
        if (dSig) blocks.push(checkNode('Day of Event', `Day (${forensicInfo.day})`, null, dSig, ''));

        const mdSumRaw = forensicInfo.month + forensicInfo.day;
        const mdSig = getForensicSig(mdSumRaw);
        if (mdSig) blocks.push(checkNode('Month + Day', `Month (${forensicInfo.month}) + Day (${forensicInfo.day})`, null, mdSig, ''));

        const mdySumRaw = forensicInfo.month + forensicInfo.day + forensicInfo.year;
        const mdySig = getForensicSig(mdySumRaw);
        if (mdySig) blocks.push(checkNode('Full Date', `Month (${forensicInfo.month}) + Day (${forensicInfo.day}) + Year (${forensicInfo.year})`, null, mdySig, ''));
      }

      // Time level
      if (forensicInfo.timeSum) {
        const timePn = [11,13,16,19,9,7].includes(forensicInfo.timeSum) ? forensicInfo.timeSum : null;
        const timeStr = formatTime(forensicInfo.timeRaw);
        if (timePn) {
          blocks.push(checkNode('Time Sum', `Time Sum`, null, timePn, '', timeStr));
        } else {
          blocks.push(`
            <div style="background:rgba(255,255,255,0.02); padding:12px; border-radius:8px; border-left:4px solid rgba(255,255,255,0.2);">
              <div style="font-size:10px; color:rgba(255,255,255,0.4); text-transform:uppercase; letter-spacing:1px; margin-bottom:4px">Time Sum</div>
              <div style="font-family:monospace; font-size:13px; color:rgba(255,255,255,0.6)">${forensicInfo.timeSum}</div>
              <div style="font-size:11px; opacity:0.5; margin-top:4px">${timeStr}</div>
            </div>`);
        }
      }

      if (blocks.filter(b => b.trim() !== '').length > 0) {
        forensicSummaryHtml = `
        <div class="cr-forensic-summary" style="margin-top:24px; max-width: 800px; margin-left:auto; margin-right:auto;">
          <h4 style="color:#ef4444; font-family:'Montserrat', sans-serif; font-size:1.1rem; margin-bottom:16px; border-bottom:1px solid rgba(239, 68, 68, 0.3); padding-bottom:8px;">Forensic Target Signatures (${forensicInfo.month}/${forensicInfo.day}/${forensicInfo.year})</h4>
          <div style="display:grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap:12px;">
            ${blocks.filter(b => b.trim() !== '').join('')}
          </div>
        </div>`;
      }
    }
  }

  return `
  <div class="cr-scroll-wrap cr-screenshot-style cr-monthly-pure" id="cr-monthly-scroll">
    <table class="cr-table cr-monthly-table">
      <tbody>
        ${ageRow}
        ${arrowRow}
        ${essRow}
        ${pmeRow}
        ${mcomRow}
        ${pmRow}
        ${cmRow}
        ${dpRow}
        ${pyRow}
        <tr>${yearFootCells}</tr>
        <tr class="cr-row-asterisk">${asteriskCells}</tr>
      </tbody>
    </table>
  </div>
  ${forensicSummaryHtml}
  `;
}

/* ─────────────────────────────────────────────────────────
   PLANES OF EXPRESSION
   ───────────────────────────────────────────────────────── */
function renderPlanes(planesData) {
  // Labels for each plane
  const initials = { physical: 'P', mental: 'M', emotional: 'E', intuitive: 'I' };

  const planeRows = planesData.planes.map(p => {
    const init = initials[p.name] || p.name[0].toUpperCase();
    // Show: INIT  vowels  consonants  = total  (% only on hover)
    return `<div class="cr-plane-row" title="${p.percent}% of letters">
      <span class="cr-plane-init">${init}</span>
      <span class="cr-plane-count">${p.vowels}</span>
      <span class="cr-plane-count">${p.consonants}</span>
      <span class="cr-plane-eq">= ${p.count}</span>
      <span class="cr-plane-pct">${p.percent}%</span>
    </div>`;
  }).join('');

  const genius = planesData.geniusFactor
    ? `<div class="cr-plane-genius">✦ ${planesData.geniusFactor}</div>` : '';

  return `
  <div class="cr-planes-block">
    <div class="cr-planes-rows">
      ${planeRows}
      ${genius}
    </div>
  </div>`;
}

/* ─────────────────────────────────────────────────────────
   SEASONS · PINNACLES · CHALLENGES panel
   Four seasons of life, each paired with its Pinnacle (opportunity)
   and Challenge (lesson). The season containing the focal age
   (today for living charts, age at death for forensic) is marked.
   ───────────────────────────────────────────────────────── */
function renderSeasonsPinnacles(seasons, pc, focalAge, isForensic) {
  const meta = {
    Spring: { emoji: '🌱', color: '#10B981' },
    Summer: { emoji: '☀️', color: '#EE4B2B' },
    Autumn: { emoji: '🍂', color: '#f97316' },
    Winter: { emoji: '❄️', color: '#1D4ED8' }
  };
  const nowLabel = isForensic ? 'at death' : 'now';

  const cards = seasons.map(s => {
    const m   = meta[s.name] || { emoji: '', color: '#111827' };
    const pin = pc.pinnacles[s.pinnacleIndex];
    const ch  = pc.challenges[s.pinnacleIndex];
    const isCurrent = focalAge >= s.startAge && focalAge <= s.endAge;
    const range = s.name === 'Winter' ? `${s.startAge}+` : `${s.startAge}–${s.endAge}`;
    return `
      <div class="cr-season-card${isCurrent ? ' cr-season-current' : ''}" style="border-top:3px solid ${m.color};">
        <div class="cr-season-name" style="color:${m.color};">${m.emoji} ${s.name}${isCurrent ? ` <span class="cr-season-now">● ${nowLabel}</span>` : ''}</div>
        <div class="cr-season-ages">Ages ${range}</div>
        <div class="cr-season-stat"><span>Pinnacle</span><b>${pin.value}</b></div>
        <div class="cr-season-stat"><span>Challenge</span><b>${ch.value}</b></div>
      </div>`;
  }).join('');

  return `
    <div class="cr-section-title" style="margin-top:18px">Seasons of Life · Pinnacles &amp; Challenges</div>
    <div class="cr-seasons-grid">${cards}</div>`;
}

/* ─────────────────────────────────────────────────────────
   IDENTITY NUMBERS panel
   Personality (consonants), Called Name + UG, Day of Birth,
   First Letter / First Vowel, Karmic Lessons (missing numbers).
   ───────────────────────────────────────────────────────── */
function renderIdentityNumbers(hd) {
  const km = (hd.missingNumbers && hd.missingNumbers.length)
    ? hd.missingNumbers.join(', ')
    : 'None — all present';
  const fl = hd.firstLetter ? `${hd.firstLetter} (${hd.firstLetterValue})` : '—';
  const fv = hd.firstVowel ? `${hd.firstVowel} (${hd.firstVowelValue})` : '—';
  return `
    <div class="cr-section-title" style="margin-top:18px">Identity Numbers</div>
    <div class="cr-identity-grid">
      <div class="cr-id-card"><div class="cr-id-label">Personality <span>consonants</span></div><div class="cr-id-val">${hd.personalityTrail}</div></div>
      <div class="cr-id-card"><div class="cr-id-label">Called Name <span>${hd.calledName}</span></div><div class="cr-id-val">${hd.calledNameTrail}</div></div>
      <div class="cr-id-card"><div class="cr-id-label">Called-Name UG</div><div class="cr-id-val">${hd.calledNameUgTrail}</div></div>
      <div class="cr-id-card"><div class="cr-id-label">Day of Birth</div><div class="cr-id-val">${hd.dayTrail}</div></div>
      <div class="cr-id-card"><div class="cr-id-label">First Letter / Vowel</div><div class="cr-id-val cr-id-val--sm">${fl} &nbsp;·&nbsp; ${fv}</div></div>
      <div class="cr-id-card"><div class="cr-id-label">Karmic Lessons <span>missing</span></div><div class="cr-id-val cr-id-val--sm">${km}</div></div>
    </div>`;
}

/* ─────────────────────────────────────────────────────────
   DIAGONAL READING list
   Written list of the diagonal patterns (intensification,
   birthday-lapse, Power-Number year, age Power Number, 9→1 reset),
   focused around the focal age so it stays readable.
   ───────────────────────────────────────────────────────── */
function renderDiagonalReading(patterns, focalAge, isForensic) {
  if (!patterns || !patterns.length) return '';
  const lo = Math.max(0, focalAge - 2), hi = focalAge + 8;
  const inWindow = patterns.filter(p => p.endAge >= lo && p.startAge <= hi);
  const shown = inWindow.length ? inWindow : patterns.slice(0, 8);
  const icon = { 'Intensification': '▣', 'Power-Number Year': '⚡', 'Age Power Number': '★',
                 'Birthday-Lapse Diagonal': '╱', 'Cycle Reset (9 → 1)': '↻' };
  const rows = shown.map(p => {
    const ages = p.startAge === p.endAge ? `Age ${p.startAge}` : `Ages ${p.startAge}–${p.endAge}`;
    const pw = p.power ? ` <span class="cr-dr-power">${p.power}</span>` : '';
    return `<div class="cr-dr-row">
      <div class="cr-dr-head"><span class="cr-dr-icon">${icon[p.type] || '•'}</span> <b>${p.type}</b>${pw} <span class="cr-dr-ages">${ages}</span></div>
      <div class="cr-dr-meaning">${p.meaning}</div></div>`;
  }).join('');
  const focusNote = isForensic ? 'around the target date' : 'around the current age';
  const more = patterns.length > shown.length
    ? ` (+${patterns.length - shown.length} more across the full lifespan)` : '';
  return `
    <div class="cr-section-title" style="margin-top:18px">Diagonal Reading <span style="font-weight:400;font-size:11px;color:#6b7280">— patterns ${focusNote}${more}</span></div>
    <div class="cr-dr-list">${rows}</div>`;
}

/* ─────────────────────────────────────────────────────────
   FULL CHART RENDER
   ───────────────────────────────────────────────────────── */
function renderFullChart(fullName, birthDay, birthMonth, birthYear, forensicInfo = null) {
  const maxAge = 100;
  const year = new Date().getFullYear();
  const age = Math.max(0, year - birthYear);
  const hd = E.buildHeaderData(fullName, birthDay, birthMonth, birthYear);
  const chartData = E.buildChartData(fullName, birthDay, birthMonth, birthYear, maxAge);
  const nameParts = fullName.trim().split(/\s+/).filter(Boolean);
  const planes = E.buildPlanesData(fullName);

  // Full birthday string and its reduced breakdown
  const bdayFull = `${String(birthMonth).padStart(2, '0')}/${String(birthDay).padStart(2, '0')}/${birthYear}`;
  const bdayReduced = `${birthMonth} &nbsp; ${birthDay} &nbsp; ${hd.yearDigitSum}/${hd.yearReduced} &nbsp; <span class="cr-yellow-box">${hd.birthdayTrail}</span>`;

  // Encode forensicInfo for in-chart re-render toggling
  const fInfoAttr = forensicInfo ? `data-forensic-info="${encodeURIComponent(JSON.stringify(forensicInfo))}"` : '';
  const isForensic = !!forensicInfo;

  // Seasons of Life + Pinnacles & Challenges (focal = today, or age at death for forensic)
  const seasons = E.calculateSeasons(birthDay, birthMonth, birthYear, maxAge);
  const pc = E.calculatePinnaclesChallenges(birthDay, birthMonth, birthYear);
  const focalAge = (isForensic && forensicInfo && forensicInfo.year)
    ? Math.max(0, forensicInfo.year - birthYear)
    : age;
  const diagPatterns = E.findDiagonalPatterns(chartData, maxAge);

  // Chart feature toggles — read saved prefs so the very first render respects them
  const cs = readChartSettings();
  const featureClasses = [
    cs.power     ? '' : 'cr-no-power',
    cs.diagonal  ? '' : 'cr-no-diagonal',
    cs.intensify ? '' : 'cr-no-intensify'
  ].filter(Boolean).join(' ');

  const featureToggleBar = `
  <div class="cr-feature-toggles" id="cr-feature-toggles" role="group" aria-label="Chart highlight toggles">
    <span class="cr-ft-label">Highlights</span>
    <button type="button" class="cr-ft-btn ${cs.power     ? 'on' : ''}" data-feature="power"     aria-pressed="${cs.power}">⚡ Power Numbers</button>
    <button type="button" class="cr-ft-btn ${cs.diagonal  ? 'on' : ''}" data-feature="diagonal"  aria-pressed="${cs.diagonal}">╱ Diagonals</button>
    <button type="button" class="cr-ft-btn ${cs.intensify ? 'on' : ''}" data-feature="intensify" aria-pressed="${cs.intensify}">▣ Intensifiers</button>
  </div>`;

  // In-chart mode toggle (only shown when a forensicInfo was provided)
  const inChartToggle = isForensic ? `
  <div id="cr-mode-toggle-bar" style="display:flex; gap:0; border:1px solid rgba(255,255,255,0.15); border-radius:10px; overflow:hidden; max-width:380px; margin: 0 auto 16px;">
    <button type="button" id="cr-toggle-all" style="flex:1; padding:10px 8px; background:transparent; border:none; color:rgba(255,255,255,0.5); font-weight:600; font-size:12px; cursor:pointer; transition:all 0.2s; border-right:1px solid rgba(255,255,255,0.1);">
      ✦ All Patterns
      <div style="font-size:10px; opacity:0.7; font-weight:400; margin-top:2px;">Show full chart</div>
    </button>
    <button type="button" id="cr-toggle-forensic" style="flex:1; padding:10px 8px; background:rgba(239,68,68,0.15); border:none; color:#ef4444; font-weight:600; font-size:12px; cursor:pointer; transition:all 0.2s;">
      💀 Forensic Focus
      <div style="font-size:10px; opacity:0.7; font-weight:400; margin-top:2px;">Target date view</div>
    </button>
  </div>` : '';

  return `
  <div class="cr-root ${isForensic ? 'cr-forensic-mode' : ''} ${featureClasses}"
    data-birth-year="${birthYear}"
    data-birth-month="${birthMonth}"
    data-birth-day="${birthDay}"
    data-full-name="${fullName.replace(/"/g, '&quot;')}"
    ${fInfoAttr}>
    <div class="cr-box">

      <!-- Top bar: Age/Year pills only (name appears in header rows below) -->
      <div class="cr-box-header">
        <div class="cr-meta-pills">
          <span class="cr-pill cr-pill-age">Age ${age}</span>
          <span class="cr-pill cr-pill-year">Year ${year}</span>
        </div>
      </div>

      <!-- Name header: vowel row / name / num row / word totals / UG -->
      ${renderHeader(hd)}

      <!-- Planes + birthday detail inline row -->
      <div class="cr-info-row" style="position: relative; display: flex;">
        ${renderPlanes(planes)}
        <div class="cr-bday-center" style="position: absolute; left: 40%; top: 10px;">
          <div class="cr-bday-full">${bdayFull}</div>
          <div class="cr-bday-reduced">${bdayReduced}</div>
        </div>
      </div>

      <!-- Identity numbers: Personality / Called Name / Day of Birth / first letter+vowel / Karmic -->
      ${renderIdentityNumbers(hd)}

      <!-- Seasons of Life + Pinnacles & Challenges -->
      ${renderSeasonsPinnacles(seasons, pc, focalAge, isForensic)}

      <!-- Diagonal Reading (written pattern list) -->
      ${renderDiagonalReading(diagPatterns, focalAge, isForensic)}

      ${inChartToggle}

      <!-- Chart highlight feature toggles -->
      ${featureToggleBar}

      <!-- Yearly chart -->
      <div class="cr-section-title" style="margin-top:16px">Yearly Overview</div>
      <div id="cr-yearly-region">
        ${renderYearlyChart(chartData, age, nameParts, forensicInfo)}
      </div>

      <!-- Monthly chart -->
      <div class="cr-section-title">Monthly Detail</div>
      <div id="cr-monthly-region">
        ${renderMonthlyChart(chartData, year, birthYear, forensicInfo)}
      </div>

      <!-- Slider + Buttons — bottom, controls both charts -->
      <div class="cr-slider-wrap">
        <label class="cr-slider-label">Focus Year</label>
        <div class="cr-slider-row">
          <span id="cr-slider-age-display">Age ${age}</span>
          <input type="range" id="cr-year-slider" class="cr-slider"
            min="${birthYear}" max="${birthYear + maxAge}" value="${year}" step="1"
            aria-label="Focus Year Slider" />
          <span id="cr-slider-year-display">${year}</span>
        </div>
        <div style="text-align:center; margin-top:16px; display:flex; justify-content:center; gap:12px; flex-wrap:wrap">
          <button id="cr-btn-deep-patterns" class="cr-btn-outline">🔍 Reveal Deep Monthly Patterns</button>
        </div>
      </div>

    </div>

    <!-- Day Modal -->
    <div id="cr-day-modal-overlay" class="cr-modal-overlay" style="display:none"></div>
    <div id="cr-day-modal" class="cr-day-modal" style="display:none"></div>

    </div>
  </div>`;
}


/* ─────────────────────────────────────────────────────────
   WIRING — slider + month-click interactions
   Call after injecting renderFullChart into the DOM.
   ───────────────────────────────────────────────────────── */
function wireChartInteractions(container) {
  attachTooltips(container);

  // ── Chart highlight feature toggles (Power Numbers / Diagonals / Intensifiers) ──
  // Toggling flips a cr-no-* class on .cr-root (CSS neutralises that feature) and
  // persists the choice to localStorage. Wired before the slider guard so it
  // always works, even on charts without a slider.
  (function wireFeatureToggles() {
    const rootEl = container.querySelector('.cr-root');
    const bar = container.querySelector('#cr-feature-toggles');
    if (!rootEl || !bar) return;
    bar.querySelectorAll('.cr-ft-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const feature = btn.dataset.feature;            // power | diagonal | intensify
        const nowHidden = rootEl.classList.toggle('cr-no-' + feature);
        const isOn = !nowHidden;
        btn.classList.toggle('on', isOn);
        btn.setAttribute('aria-pressed', String(isOn));
        saveChartSetting(feature, isOn);
      });
    });
  })();

  const slider = container.querySelector('#cr-year-slider');
  if (!slider) return;

  const root = container.querySelector('.cr-root');
  const birthYear = parseInt(root.dataset.birthYear);
  const birthMonth = parseInt(root.dataset.birthMonth);
  const birthDay = parseInt(root.dataset.birthDay);
  const fullName = root.dataset.fullName || '';
  const maxAge = 100;

  // Decode stored forensicInfo (if any)
  let storedForensicInfo = null;
  if (root.dataset.forensicInfo) {
    try { storedForensicInfo = JSON.parse(decodeURIComponent(root.dataset.forensicInfo)); }
    catch(e) { /* ignore */ }
  }
  // Active forensic context — starts as whatever was passed at render time
  let activeForensicInfo = storedForensicInfo;

  const ageDisplay = container.querySelector('#cr-slider-age-display');
  const yearDisplay = container.querySelector('#cr-slider-year-display');
  const monthRegion = container.querySelector('#cr-monthly-region');
  const yearlyRegion = container.querySelector('#cr-yearly-region');

  // Pre-compute all chart data once
  const chartData = E.buildChartData(fullName, birthDay, birthMonth, birthYear, maxAge);
  const nameParts = fullName.trim().split(/\s+/).filter(Boolean);
  const currentYear = parseInt(slider.value);

  // Scroll yearly chart to the highlighted age column
  function scrollYearlyToAge(age) {
    const scrollEl = container.querySelector('#cr-yearly-scroll');
    if (!scrollEl) return;
    const lblW = 55, colW = 39;
    const target = lblW + age * colW - (scrollEl.clientWidth / 2);
    scrollEl.scrollLeft = Math.max(0, target);
  }

  // Re-render yearly with current forensicInfo
  function refreshYearly(focusAge) {
    if (!yearlyRegion) return;
    yearlyRegion.innerHTML = renderYearlyChart(chartData, focusAge, nameParts, activeForensicInfo);
    attachTooltips(yearlyRegion);
    scrollYearlyToAge(focusAge);
  }

  // Re-render monthly with current forensicInfo
  function refreshMonthly(yr) {
    if (!monthRegion) return;
    monthRegion.innerHTML = renderMonthlyChart(chartData, yr, birthYear, activeForensicInfo);
    wireMonthClicks(container, chartData, birthYear, birthMonth, birthDay);
    if (container.classList.contains('cr-show-patterns')) {
      container.querySelectorAll('.cr-dp-row').forEach(r => r.style.display = 'table-row');
    }
  }

  // Initial scroll
  const initAge = parseInt(slider.value) - birthYear;
  requestAnimationFrame(() => scrollYearlyToAge(initAge));

  slider.addEventListener('input', () => {
    const yr = parseInt(slider.value);
    const age = yr - birthYear;
    if (ageDisplay) ageDisplay.textContent = `Age ${age}`;
    if (yearDisplay) yearDisplay.textContent = yr;
    refreshMonthly(yr);
    scrollYearlyToAge(age);
  });

  wireMonthClicks(container, chartData, birthYear, birthMonth, birthDay);

  const monthScroll = container.querySelector('#cr-monthly-scroll');
  if (monthScroll) {
    requestAnimationFrame(() => {
      const highlight = monthScroll.querySelector('.cr-cur-year');
      if (highlight) highlight.scrollIntoView({ inline: 'center', block: 'nearest' });
    });
  }

  // Deep Pattern Toggle Button
  const btnDeep = container.querySelector('#cr-btn-deep-patterns');
  if (btnDeep) {
    btnDeep.addEventListener('click', () => {
      const isShowing = container.classList.contains('cr-show-patterns');
      if (isShowing) {
        container.classList.remove('cr-show-patterns');
        btnDeep.textContent = '🔍 Reveal Deep Monthly Patterns';
        container.querySelectorAll('.cr-dp-row').forEach(r => r.style.display = 'none');
      } else {
        container.classList.add('cr-show-patterns');
        btnDeep.textContent = 'Hide Deep Patterns';
        container.querySelectorAll('.cr-dp-row').forEach(r => r.style.display = 'table-row');
      }
    });
  }

  // ── In-chart Mode Toggle (All Patterns ↔ Forensic Focus) ──
  const btnToggleAll      = container.querySelector('#cr-toggle-all');
  const btnToggleForensic = container.querySelector('#cr-toggle-forensic');

  function applyToggleStyle(forensicActive) {
    if (!btnToggleAll || !btnToggleForensic) return;
    if (forensicActive) {
      btnToggleForensic.style.background = 'rgba(239,68,68,0.15)';
      btnToggleForensic.style.color = '#ef4444';
      btnToggleAll.style.background = 'transparent';
      btnToggleAll.style.color = 'rgba(255,255,255,0.5)';
    } else {
      btnToggleAll.style.background = 'rgba(252,231,80,0.12)';
      btnToggleAll.style.color = '#fce750';
      btnToggleForensic.style.background = 'transparent';
      btnToggleForensic.style.color = 'rgba(255,255,255,0.5)';
    }
  }

  if (btnToggleAll) {
    btnToggleAll.addEventListener('click', () => {
      activeForensicInfo = null;
      root.classList.remove('cr-forensic-mode');
      applyToggleStyle(false);
      const age = parseInt(slider.value) - birthYear;
      refreshYearly(age);
      refreshMonthly(parseInt(slider.value));
      // Re-wire forensic hover (none now)
    });
  }

  if (btnToggleForensic) {
    btnToggleForensic.addEventListener('click', () => {
      activeForensicInfo = storedForensicInfo;
      root.classList.add('cr-forensic-mode');
      applyToggleStyle(true);
      const age = parseInt(slider.value) - birthYear;
      refreshYearly(age);
      // Jump slider to forensic year
      if (storedForensicInfo) {
        slider.value = storedForensicInfo.year;
        const fAge = storedForensicInfo.year - birthYear;
        if (ageDisplay) ageDisplay.textContent = `Age ${fAge}`;
        if (yearDisplay) yearDisplay.textContent = storedForensicInfo.year;
        refreshMonthly(storedForensicInfo.year);
        scrollYearlyToAge(fAge);
      }
    });
  }

  // Forensic Hover Cross-Highlighting
  const sigBlocks = container.querySelectorAll('.cr-fsig-block');
  sigBlocks.forEach(block => {
    const targets = block.dataset.targets ? block.dataset.targets.split(',').filter(Boolean) : [];
    if (targets.length === 0) return;
    
    const getTargetCells = () => {
      let cells = [];
      targets.forEach(t => {
         const yearly = container.querySelectorAll(`.cr-row-${t} td.cr-forensic-target`);
         const monthly = container.querySelectorAll(`tr.cr-m-${t} td.cr-forensic-target`);
         cells = [...cells, ...Array.from(yearly), ...Array.from(monthly)];
      });
      return cells;
    };

    block.addEventListener('mouseenter', () => {
      getTargetCells().forEach(c => c.classList.add('cr-glow-pulse'));
      block.style.background = 'rgba(239, 68, 68, 0.15)';
    });
    block.addEventListener('mouseleave', () => {
      getTargetCells().forEach(c => c.classList.remove('cr-glow-pulse'));
      block.style.background = 'rgba(255, 255, 255, 0.05)';
    });
  });

}


/* ─────────────────────────────────────────────────────────
   MONTH CLICK → DAY MODAL
   ───────────────────────────────────────────────────────── */
function wireMonthClicks(container, chartData, birthYear, birthMonth, birthDay) {
  const region = container.querySelector('#cr-monthly-region');
  if (!region) return;

  region.querySelectorAll('.cr-m-cm-cell').forEach(td => {
    td.style.cursor = 'pointer';
    td.addEventListener('click', () => {
      const monthNum = parseInt(td.dataset.month);
      const year = parseInt(td.dataset.year);
      const ess = parseInt(td.dataset.ess);
      const py = parseInt(td.dataset.py);
      const pm = parseInt(td.dataset.pm);
      const pme = parseInt(td.dataset.pme);
      const mcom = parseInt(td.dataset.mcom);
      const pma = parseInt(td.dataset.pma);
      const pmea = parseInt(td.dataset.pmea);
      const mcoma = parseInt(td.dataset.mcoma);
      showDayModal(container, year, monthNum, ess, py, pm, pme, mcom, pma, pmea, mcoma);
    });
  });
}

function showDayModal(container, year, monthNum, ess, py, pm, pme, mcom, pma, pmea, mcoma) {
  const overlay = container.querySelector('#cr-day-modal-overlay');
  const modal = container.querySelector('#cr-day-modal');

  const daysInMonth = new Date(year, monthNum, 0).getDate();
  const monthName = MONTH_LONG[monthNum - 1];

  const getDailySig = (val) => {
    const str = String(val);
    if (['11','13','16','19','7','9'].includes(str)) return parseInt(str);
    const red = E.reduceToSingle(val);
    if (['11','13','16','19','7','9'].includes(String(red))) return red;
    const trail = E.compoundTrail(val);
    const match = trail.split('/').slice(0,-1).find(v => ['11','13','16','19','7','9'].includes(v));
    return match ? parseInt(match) : null;
  };

  // Deep Pattern Analysis (Finding hidden 11/13/16/9)
  let patterns = [];
  const monthVal = E.reduceToSingle(monthNum);
  
  const m_ess = monthVal + ess;
  const m_ess_trail = E.compoundTrail(m_ess);
  const m_ess_pn = getDailySig(m_ess);
  if (m_ess_pn) patterns.push(`Month Value (${monthVal}) + ESS (${ess}) = <b class="cr-power-hl">${m_ess_pn}</b>`);

  const ess_mcom = ess + mcoma;
  const ess_mcom_pn = getDailySig(ess_mcom);
  if (ess_mcom_pn) patterns.push(`ESS (${ess}) + MCOM (${mcoma}) = <b class="cr-power-hl">${ess_mcom_pn}</b>`);

  const pme_mcom = pmea + mcoma;
  const pme_mcom_pn = getDailySig(pme_mcom);
  if (pme_mcom_pn) patterns.push(`PME (${pmea}) + MCOM (${mcoma}) = <b class="cr-power-hl">${pme_mcom_pn}</b>`);

  let patternHtml = '';
  if (patterns.length > 0) {
    patternHtml = `
      <div style="background:rgba(255,255,255,0.06); border-left:3px solid #facc15; padding:10px 14px; margin:12px 0; font-size:13px; border-radius:3px;">
        <strong style="color:#facc15;display:block;margin-bottom:6px;font-size:12px;text-transform:uppercase;letter-spacing:1px">Deep Hidden Patterns Detected:</strong>
        <ul style="margin:0;padding-left:18px;line-height:1.5;opacity:0.9">
          ${patterns.map(p => `<li>${p}</li>`).join('')}
        </ul>
      </div>
    `;
  }

  // Build day grid
  const firstDOW = new Date(Date.UTC(year, monthNum - 1, 1)).getUTCDay(); // 0=Sun
  const days = [];
  for (let d = 1; d <= daysInMonth; d++) {
    const envRaw = E.reduceToSingle(d) + pma;
    const envSig = getDailySig(envRaw);
    const envActive = envSig || E.reduceToSingle(envRaw);
    const envDisp = envSig ? `<span class="cr-power-hl">${envSig}</span>` : envActive;

    const feelRaw = envActive + pmea;
    const feelSig = getDailySig(feelRaw);
    const feelActive = feelSig || E.reduceToSingle(feelRaw);
    const feelDisp = feelSig ? `<span class="cr-power-hl">${feelSig}</span>` : feelActive;

    const cellClass = (envSig || feelSig) ? 'cr-day-cell cr-day-flagged' : 'cr-day-cell';

    days.push({ 
      d, 
      envDisp, 
      feelDisp, 
      envTrail: E.compoundTrail(envRaw), 
      feelTrail: E.compoundTrail(feelRaw),
      cellClass 
    });
  }

  // Pad grid
  const grid = Array(firstDOW).fill(null).concat(days);
  const weeks = [];
  for (let i = 0; i < grid.length; i += 7) weeks.push(grid.slice(i, i + 7));

  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const thead = `<tr>${dayNames.map(d => `<th>${d}</th>`).join('')}</tr>`;
  const tbody = weeks.map(week =>
    `<tr>${week.map(d => d
      ? `<td class="${d.cellClass}" data-c="Env: ${d.envTrail} | Feel: ${d.feelTrail}">
          <div style="display:flex; justify-content:space-between; font-size:10px; opacity:0.8;">
            <span style="color:#fce750">${d.feelDisp}</span>
            <span style="color:#38bdf8">${d.envDisp}</span>
          </div>
          <div class="cr-day-num" style="font-size:18px; font-weight:700; text-align:center; margin-top:8px;">${d.d}</div>
         </td>`
      : `<td class="cr-day-empty"></td>`
    ).join('')}</tr>`
  ).join('');

  modal.innerHTML = `
    <button class="cr-modal-close" id="cr-modal-close-btn">✕</button>
    <h3 class="cr-modal-title">Daily Chart — ${monthName} ${year}</h3>
    <p class="cr-modal-sub">PY: <b>${py}</b> · PM: <b>${pm}</b> · PME: <b>${pme}</b> · MCOM: <b>${mcom}</b> · Ess: <b>${ess}</b></p>
    ${patternHtml}
    <p class="cr-modal-hint" style="margin-top:12px">Hover a day to see compound trail. Left = Feeling | Center = Day | Right = Environment.</p>
    <div class="cr-day-info" id="cr-day-info" style="min-height:32px"></div>
    <table class="cr-day-calendar">
      <thead>${thead}</thead>
      <tbody>${tbody}</tbody>
    </table>`;

  overlay.style.display = 'block';
  modal.style.display = 'block';
  attachTooltips(modal);

  // Click a day → show detail
  modal.querySelectorAll('.cr-day-cell').forEach((td, idx) => {
    td.addEventListener('click', () => {
      const d = days[td.querySelector('.cr-day-num').textContent - 1];
      const info = modal.querySelector('#cr-day-info');
      if (info && d) {
        info.innerHTML = `
          <span style="color:rgba(255,255,255,.5)">Day ${d.d}:</span>
          Person-Day = <b>${d.pd}</b> (${d.pdTrail}) ·
          Daily Essence = <b style="color:var(--cr-sky)">${d.de}</b> (${d.deTrail})`;
      }
    });
  });

  const close = () => {
    overlay.style.display = 'none';
    modal.style.display = 'none';
  };
  overlay.onclick = close;
  modal.querySelector('#cr-modal-close-btn').onclick = close;
}

// ── Public API ────────────────────────────────────────────
window.ChartRenderer = {
  renderFullChart,
  wireChartInteractions,
  MONTH_SHORT,
  MONTH_LONG
};
