/* ═══════════════════════════════════════════════════════════
   YEAR ESS (Yearly Essence) Calculator
   Algorithm: Pythagorean Name Cycles → Active Letters → Sum → Reduce
   ═══════════════════════════════════════════════════════════ */

/* ── Pythagorean Map (same grid as Lettrology) ───────────── */
const YE_MAP = {
    A: 1, J: 1, S: 1, B: 2, K: 2, T: 2, C: 3, L: 3, U: 3, D: 4, M: 4, V: 4, E: 5, N: 5, W: 5,
    F: 6, O: 6, X: 6, G: 7, P: 7, Y: 7, H: 8, Q: 8, Z: 8, I: 9, R: 9
};

/* ── Descriptions (placeholder until user provides text) ─── */
const YE_DESCRIPTIONS = {
    1: `This is a period where you feel a strong need for independence, change, and the freedom to pursue your own ideas. You may feel drawn toward new opportunities, new people, and new ways of working that allow you more autonomy. Your ability to trust yourself, take initiative, and handle resistance from others may be tested, but this can also be a time of real growth if you stay focused and avoid impulsive detours.`,
    2: `You are entering a quieter period that calls for patience, care, and a more thoughtful approach to life. This is a time where cooperation with others can benefit you greatly, but rushing, pressure, or emotional strain can create setbacks. You may feel delayed, overlooked, or emotionally stretched at times, so it is important to move steadily, protect your health, and stay grounded in the process.`,
    3: `This is a more creative and expressive period for you, where your imagination, enthusiasm, and talents want room to grow. You may feel inspired to explore artistic, social, or uplifting pursuits, and this can be a very rewarding time if you channel your energy well. At the same time, your emotions may feel stronger than usual, so balance is important if you want to stay productive and avoid wasting time or energy.`,
    4: `This is a serious and practical period that asks more of you in work, structure, planning, and responsibility. You may feel pressure to get organized, manage important matters well, and build something more stable in your life. It can feel demanding, but if you stay disciplined, careful, and committed, this time can help you create lasting improvements and stronger foundations.`,
    5: `This is a time of change, movement, and a desire for more freedom in your life. You may feel restless, eager for new experiences, and ready to break out of routines that no longer fit you. Opportunities can appear quickly now, but the key is to stay honest, focused, and thoughtful so that change leads to growth instead of confusion or unnecessary loss.`,
    6: `This period places more responsibility in your hands and may call you to care for others, lead, manage, or improve what is around you. You may feel the urge to strengthen your work, home, or personal life by bringing more order, support, and guidance into it. This can be a productive and meaningful time, especially when you lead with integrity and use your efforts to lift more than just yourself.`,
    7: `This is a reflective and inward period where you may question your direction, your purpose, and what needs to change in your life. You may feel quieter, more reserved, or mentally stretched as you search for deeper understanding and growth. This can be a powerful time for learning, research, personal development, and insight, but it is important not to let isolation, discouragement, or emotional heaviness take over.`,
    8: `This is a strong period for achievement, leadership, and managing larger responsibilities. You may feel driven to take command, handle bigger projects, and move toward tangible success in business or work. There is real potential here, but it requires discipline, balance, and wise decision-making, especially in financial and professional matters where mistakes could carry weight.`,
    9: `This is a demanding but important period where you may need to clear out what no longer serves you and take on greater responsibility. You may be called to manage complex situations, make difficult decisions, and think on a broader level than usual. If you stay honest, fair, and focused on the greater good, this time can bring meaningful rewards, growth, and long-term benefit.`
};

/* ─────────────────────────────────────────────────────────────
   CORE ALGORITHM
   ───────────────────────────────────────────────────────────── */

/** Build cycle string: each letter repeats its Pythagorean value times.
 *  e.g. "TOM" → T(2)TT + O(6)OOOOOO + M(4)MMMM → "TTOOOOOOMMMM" (len 12) */
function yeGenerateCycle(namePart) {
    return namePart
        .toUpperCase()
        .replace(/[^A-Z]/g, '')
        .split('')
        .map(l => l.repeat(YE_MAP[l] || 1))
        .join('');
}

/** Active letter for a name part at a given age.
 *  Index = (age - 1) MOD cycle.length  */
function yeActiveLetter(cycleStr, age) {
    if (!cycleStr.length) return null;
    return cycleStr[(age - 1) % cycleStr.length];
}

/** Reduce sum to a single digit 1-9. If result is 0, treat as 9. */
function yeReduce(n) {
    while (n > 9) {
        n = String(n).split('').reduce((s, d) => s + parseInt(d, 10), 0);
    }
    return n === 0 ? 9 : n;
}

/**
 * Main calculation entry point.
 * @param {string} firstName
 * @param {string} middleName  (may be empty)
 * @param {string} lastName
 * @param {number} birthYear
 * @param {number} targetYear
 * @returns {{ yearEss: number, age: number, parts: Array }}
 */
function yeCalculate(firstName, middleName, lastName, birthYear, targetYear) {
    const age = targetYear - birthYear;

    const parts = [
        { label: 'First', name: firstName },
        { label: 'Middle', name: middleName },
        { label: 'Last', name: lastName }
    ]
        .filter(p => p.name && p.name.trim().replace(/[^A-Za-z]/g, '') !== '')
        .map(p => {
            const cycle = yeGenerateCycle(p.name);
            const letter = yeActiveLetter(cycle, age);
            const value = letter ? (YE_MAP[letter] || 0) : 0;
            return { ...p, cycle, cycleLen: cycle.length, letter, value };
        });

    const sum = parts.reduce((s, p) => s + p.value, 0);
    const yearEss = yeReduce(sum);

    return { yearEss, age, sum, parts };
}

/* ─────────────────────────────────────────────────────────────
   MODAL CONTROLLERS
   ───────────────────────────────────────────────────────────── */

function openYearEssModal() {
    const overlay = document.getElementById('ye-modal-overlay');
    overlay.classList.remove('hidden');
    document.body.style.overflow = 'hidden';

    // Auto-fill from main app state if available
    if (typeof App !== 'undefined' && App.userData && App.userData.firstName) {
        document.getElementById('ye-first').value = App.userData.firstName || '';
        document.getElementById('ye-middle').value = App.userData.middleName || '';
        document.getElementById('ye-last').value = App.userData.lastName || '';
        if (App.userData.dob) {
            document.getElementById('ye-birth-year').value = App.userData.dob.substring(0, 4);
        }
        document.getElementById('ye-target-year').value = new Date().getFullYear();

        // Instantly show result
        calculateYearEss();
    } else {
        // Fallback: reset and let them type
        resetYearEssModal();
        setTimeout(() => document.getElementById('ye-first').focus(), 80);
    }

    overlay.addEventListener('click', function bd(e) {
        if (e.target === overlay) { closeYearEssModal(); overlay.removeEventListener('click', bd); }
    });
}

function closeYearEssModal() {
    document.getElementById('ye-modal-overlay').classList.add('hidden');
    document.body.style.overflow = '';
}

function resetYearEssModal() {
    document.getElementById('ye-step-input').classList.remove('hidden');
    document.getElementById('ye-step-results').classList.add('hidden');
    document.getElementById('ye-input-error').textContent = '';

    // Do not clear the fields, so the user can just modify the Target Year and hit enter.
    // If the fields are completely missing (e.g. first load), set target year.
    if (!document.getElementById('ye-target-year').value) {
        document.getElementById('ye-target-year').value = new Date().getFullYear();
    }
}

function calculateYearEss() {
    const err = document.getElementById('ye-input-error');
    err.textContent = '';

    const first = (document.getElementById('ye-first').value || '').trim();
    const middle = (document.getElementById('ye-middle').value || '').trim();
    const last = (document.getElementById('ye-last').value || '').trim();
    const bYear = parseInt(document.getElementById('ye-birth-year').value, 10);
    const tYear = parseInt(document.getElementById('ye-target-year').value, 10);

    if (!first || !/[A-Za-z]/.test(first)) { err.textContent = 'Please enter your first name.'; return; }
    if (!last || !/[A-Za-z]/.test(last)) { err.textContent = 'Please enter your last name.'; return; }
    if (!bYear || bYear < 1900 || bYear > 2020) { err.textContent = 'Please enter a valid birth year (1900–2020).'; return; }
    if (!tYear || tYear < 1950 || tYear > 2099) { err.textContent = 'Please enter a valid target year.'; return; }
    if (tYear <= bYear) { err.textContent = 'Target year must be after your birth year.'; return; }

    const result = yeCalculate(first, middle, last, bYear, tYear);
    yeShowResult(result, first, tYear);
}

function yeShowResult(result, firstName, targetYear) {
    const cap = s => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();

    document.getElementById('ye-result-heading').textContent = cap(firstName) + '\'s Year Ess';
    document.getElementById('ye-result-sub').textContent =
        'Yearly Essence for ' + targetYear + '  ·  Age ' + result.age;
    document.getElementById('ye-result-number').textContent = result.yearEss;

    // Animate the number ring
    const ring = document.querySelector('.ye-number-ring');
    if (ring) {
        ring.style.setProperty('--ye-num', result.yearEss);
        ring.classList.remove('ye-pop');
        void ring.offsetWidth; // reflow
        ring.classList.add('ye-pop');
    }

    // Description
    const desc = YE_DESCRIPTIONS[result.yearEss] || '';
    const descBlock = document.getElementById('ye-desc-block');
    const descEl = document.getElementById('ye-result-desc');
    if (desc) {
        descEl.textContent = desc;
        descBlock.style.display = '';
    } else {
        // Placeholder until descriptions are provided
        descEl.textContent = 'Year Ess ' + result.yearEss + ' description coming soon — drop your text in and it will appear here instantly.';
        descBlock.style.display = '';
    }

    document.getElementById('ye-step-input').classList.add('hidden');
    document.getElementById('ye-step-results').classList.remove('hidden');
}

/* ── Keyboard shortcuts ──────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
    // Enter on any year-ess input → calculate
    ['ye-first', 'ye-middle', 'ye-last', 'ye-birth-year', 'ye-target-year'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('keydown', e => { if (e.key === 'Enter') calculateYearEss(); });
    });
    // Escape closes
    document.addEventListener('keydown', e => {
        if (e.key === 'Escape') {
            const o = document.getElementById('ye-modal-overlay');
            if (o && !o.classList.contains('hidden')) closeYearEssModal();
        }
    });
});
