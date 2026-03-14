/* ═══════════════════════════════════════════════════════════
   LOVE MATCH MODAL — Controller
   Uses LOVE_MATCH data from love-match-data.js
   ═══════════════════════════════════════════════════════════ */

// Track current reading state for swap feature
const LM = {
    nameA: '', nameB: '', numA: 0, numB: 0,
    mode: 'me', pronoun: 'they'
};

/* ── Modal open / close / reset ─────────────────────────── */
function openLoveMatchModal() {
    const overlay = document.getElementById('lm-modal-overlay');
    overlay.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
    resetLoveMatchModal();
    // Pre-fill Name A from the app's stored first name (Mode 1)
    const stored = (App && App.userData && App.userData.firstName) ? App.userData.firstName : '';
    const inpA = document.getElementById('lm-nameA');
    if (stored && inpA) inpA.value = stored;
    setTimeout(() => { document.getElementById('lm-nameB').focus(); }, 80);
    overlay.addEventListener('click', function bd(e) {
        if (e.target === overlay) { closeLoveMatchModal(); overlay.removeEventListener('click', bd); }
    });
}

function closeLoveMatchModal() {
    document.getElementById('lm-modal-overlay').classList.add('hidden');
    document.body.style.overflow = '';
}

function resetLoveMatchModal() {
    document.getElementById('lm-step-input').classList.remove('hidden');
    document.getElementById('lm-step-results').classList.add('hidden');
    document.getElementById('lm-input-error').textContent = '';
    document.getElementById('lm-nameA').value = '';
    document.getElementById('lm-nameB').value = '';
    document.getElementById('lm-mode-me').checked = true;
    lmUpdateMode('me');
}

// (mode toggle removed — single mode only)

/* ── Main generate ──────────────────────────────────────── */
function generateLoveReading() {
    const err = document.getElementById('lm-input-error');
    err.textContent = '';

    const rawA = (document.getElementById('lm-nameA').value || '').trim().split(/[\s\-]+/)[0];
    const rawB = (document.getElementById('lm-nameB').value || '').trim().split(/[\s\-]+/)[0];

    if (!rawA || !/[A-Za-z]/.test(rawA)) { err.textContent = 'Please enter your first name.'; return; }
    if (!rawB || !/[A-Za-z]/.test(rawB)) { err.textContent = 'Please enter their first name.'; return; }

    const nameA = cap(rawA);
    const nameB = cap(rawB);
    const numA = calcFirstNameNumber(nameA);
    const numB = calcFirstNameNumber(nameB);

    if (!numA || !numB) { err.textContent = 'Could not calculate — please check the names.'; return; }

    // Store for swap
    LM.nameA = nameA; LM.nameB = nameB;
    LM.numA = numA; LM.numB = numB;

    renderLoveResult(nameA, nameB, numA, numB);
}

function renderLoveResult(nameA, nameB, numA, numB) {
    const template = LOVE_MATCH[numA][numB];
    const text = applyLoveTemplate(template, nameA, numA, nameB, numB);

    document.getElementById('lm-result-title').textContent = nameA + ' + ' + nameB;
    document.getElementById('lm-result-sub').textContent = 'Lettrology Compatibility Reading';
    document.getElementById('lm-result-text').textContent = text;

    document.getElementById('lm-step-input').classList.add('hidden');
    document.getElementById('lm-step-results').classList.remove('hidden');
}

/* ── Swap A ↔ B ─────────────────────────────────────────── */
function swapLoveMatch() {
    const { nameA, nameB, numA, numB } = LM;
    // After swap, A becomes old B and vice versa
    LM.nameA = nameB; LM.nameB = nameA;
    LM.numA = numB; LM.numB = numA;
    renderLoveResult(LM.nameA, LM.nameB, LM.numA, LM.numB);
}

/* ── Template replacement ───────────────────────────────── */
function applyLoveTemplate(text, nameA, numA, nameB, numB) {
    // Replace e.g. "1a" → nameA, "5b" → nameB regardless of position
    const rA = new RegExp('(?<![0-9])' + numA + 'a(?![0-9a-zA-Z])', 'g');
    const rB = new RegExp('(?<![0-9])' + numB + 'b(?![0-9a-zA-Z])', 'g');
    return text.replace(rA, nameA).replace(rB, nameB);
}

/* ── 2nd → 3rd person conversion ───────────────────────── */
function convertTo3rdPerson(text, nameA, pronoun) {
    const p = pronoun; // they / he / she
    const isThey = p === 'they';

    // Conjugations
    const toBe = isThey ? 'are' : 'is';
    const toHave = isThey ? 'have' : 'has';
    const sPoss = isThey ? 'their' : (p === 'he' ? 'his' : 'her');
    const sSelf = isThey ? 'themselves' : (p === 'he' ? 'himself' : 'herself');

    let t = text;

    // ── Step 1: Appositive patterns  "you, Name, are/verb" ──
    // e.g. "You, 3a, are" becomes "He, Alexander, is"
    t = t.replace(new RegExp('\\byou,\\s*' + nameA + ',\\s*are\\b', 'gi'), p + ', ' + nameA + ', ' + toBe);
    t = t.replace(new RegExp('\\byou,\\s*' + nameA + ',\\s*have\\b', 'gi'), p + ', ' + nameA + ', ' + toHave);
    // catch any remaining "you, Name, verb" patterns
    t = t.replace(new RegExp('\\byou,\\s*' + nameA + ',', 'gi'), p + ', ' + nameA + ',');

    // ── Step 2: "NameA, you are" / "NameA, you're" ───────────
    t = t.replace(new RegExp('\\b' + nameA + ", you're\\b", 'gi'), nameA + ' is');
    t = t.replace(new RegExp('\\b' + nameA + ', you are\\b', 'gi'), nameA + ' is');

    // ── Step 3: "you both" → "they both" (always, regardless of pronoun) ──
    t = t.replace(/\byou both\b/gi, 'they both');
    // "both of you" → "both of them"
    t = t.replace(/\bboth of you\b/gi, 'both of them');

    // ── Step 4: Specific contractions & compounds ─────────────
    t = t.replace(/\byou two\b/gi, 'them');
    t = t.replace(/\byourself\b/gi, sSelf);
    t = t.replace(/\byou're\b/gi, isThey ? "they're" : p + "'s");
    t = t.replace(/\byou've\b/gi, isThey ? "they've" : p + "'s");
    t = t.replace(/\byou'll\b/gi, p + "'ll");

    // ── Step 5: "you [verb]" phrase replacements ──────────────
    t = t.replace(/\byou are\b/gi, p + ' ' + toBe);
    t = t.replace(/\byou have\b/gi, p + ' ' + toHave);
    t = t.replace(/\byou will\b/gi, p + ' will');
    t = t.replace(/\byou can\b/gi, p + ' can');
    t = t.replace(/\byou may\b/gi, p + ' may');
    t = t.replace(/\byou do\b/gi, isThey ? 'they do' : p + ' does');
    t = t.replace(/\byou don't\b/gi, isThey ? "they don't" : p + " doesn't");
    t = t.replace(/\byou need\b/gi, isThey ? 'they need' : p + ' needs');
    t = t.replace(/\byou get\b/gi, isThey ? 'they get' : p + ' gets');
    t = t.replace(/\byou want\b/gi, isThey ? 'they want' : p + ' wants');
    t = t.replace(/\byou find\b/gi, isThey ? 'they find' : p + ' finds');
    t = t.replace(/\byou feel\b/gi, isThey ? 'they feel' : p + ' feels');
    t = t.replace(/\byou like\b/gi, isThey ? 'they like' : p + ' likes');
    t = t.replace(/\byou love\b/gi, isThey ? 'they love' : p + ' loves');
    t = t.replace(/\byou know\b/gi, isThey ? 'they know' : p + ' knows');
    t = t.replace(/\byou see\b/gi, isThey ? 'they see' : p + ' sees');
    t = t.replace(/\byou enjoy\b/gi, isThey ? 'they enjoy' : p + ' enjoys');

    // ── Step 6: "your" → their/his/her ────────────────────────
    t = t.replace(/\byour\b/gi, sPoss);

    // ── Step 7: remaining bare "you" → pronoun ────────────────
    t = t.replace(/\byou\b/gi, p);

    // ── Step 8: Fix he/she verb agreement after prior replacements ──
    if (!isThey) {
        t = t.replace(new RegExp('\\b' + p + " don't\\b", 'gi'), p + " doesn't");
        // appositive verb fix: "he, Name, are" → "he, Name, is"
        t = t.replace(new RegExp('\\b' + p + ',\\s*' + nameA + ',\\s*are\\b', 'gi'), p + ', ' + nameA + ', is');
        t = t.replace(new RegExp('\\b' + p + ',\\s*' + nameA + ',\\s*love\\b', 'gi'), p + ', ' + nameA + ', loves');
        t = t.replace(new RegExp('\\b' + p + ',\\s*' + nameA + ',\\s*get\\b', 'gi'), p + ', ' + nameA + ', gets');
        t = t.replace(new RegExp('\\b' + p + ',\\s*' + nameA + ',\\s*want\\b', 'gi'), p + ', ' + nameA + ', wants');
        t = t.replace(new RegExp('\\b' + p + ',\\s*' + nameA + ',\\s*know\\b', 'gi'), p + ', ' + nameA + ', knows');
        // ── Fix "he [adverb] [base verb]" where adverb sits between pronoun and verb ──
        // e.g. "he really get" → "he really gets", "he probably find" → "he probably finds"
        const adv = 'really|actually|just|still|never|always|often|probably|certainly|simply|also|already|truly|truly|soon|finally|ever|perhaps';
        const vbs = 'get|want|find|feel|like|love|know|see|need|enjoy|make|take|give|work|plan|seem|appear|look|prefer|help|hope|show|tell|think|try|go|come|say|use|keep';
        t = t.replace(
            new RegExp('\\b(' + p + ')\\s+(' + adv + ')\\s+(' + vbs + ')\\b', 'gi'),
            (m, pr, adverb, verb) => {
                const v = verb.toLowerCase();
                const conj = v === 'go' ? 'goes' : v === 'do' ? 'does' : v === 'try' ? 'tries' : v + 's';
                return pr + ' ' + adverb + ' ' + conj;
            }
        );
    }

    // ── Step 9: Fix sentence-start capitalization ─────────────
    const pLower = p;
    const pCap = p.charAt(0).toUpperCase() + p.slice(1);
    // Capitalize pronoun at string start
    t = t.replace(new RegExp('^' + pLower + '\\b'), pCap);
    // Capitalize pronoun after sentence-ending punctuation
    t = t.replace(new RegExp('([.!?]\\s+)' + pLower + '\\b', 'g'), (m, punc) => punc + pCap);
    // Also capitalize 'both' / 'they' at sentence starts (from "both of them", "they both")
    t = t.replace(/^both\b/, 'Both');
    t = t.replace(/([.!?]\s+)both\b/g, (m, punc) => punc + 'Both');
    t = t.replace(/^they\b/, 'They');
    t = t.replace(/([.!?]\s+)they\b/g, (m, punc) => punc + 'They');

    return t;
}

/* ── Utilities ───────────────────────────────────────────── */
function cap(s) {
    return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
}

/* ── Event listeners ─────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
    // Enter on name inputs
    ['lm-nameA', 'lm-nameB'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('keydown', e => { if (e.key === 'Enter') generateLoveReading(); });
    });
    // Escape closes
    document.addEventListener('keydown', e => {
        if (e.key === 'Escape') {
            const o = document.getElementById('lm-modal-overlay');
            if (o && !o.classList.contains('hidden')) closeLoveMatchModal();
        }
    });
});
