/* ═══════════════════════════════════════════════════════════
   MIND MODE Calculator
   Algorithm: First Name (reduced) + Day of Birth (reduced) -> Final (reduced)
   ═══════════════════════════════════════════════════════════ */

const MM_MAP = {
    A: 1, J: 1, S: 1, B: 2, K: 2, T: 2, C: 3, L: 3, U: 3, D: 4, M: 4, V: 4, E: 5, N: 5, W: 5,
    F: 6, O: 6, X: 6, G: 7, P: 7, Y: 7, H: 8, Q: 8, Z: 8, I: 9, R: 9
};

const MM_DESCRIPTIONS = {
    1: `Your mind learned early on to stand on its own. You are highly original and self-directed. You do not let other people's loud voices or confident opinions change your inner truth. When you lock onto an idea, your brain tunnels in with intense focus, cutting through the noise so you don't get stuck. It is a brilliant survival skill. But under stress, this intense focus creates a very specific "tunnel vision" that can actually block your success. There is a hidden cost to moving this fast, and a secret to how your mind perfectly resets itself... (Unlock to read the full profile and discover your mind's hidden trap and greatest advantage).`,
    2: `Your mind does not just take the loud, obvious path; it takes the subtle one. You don't only think in cold facts. You feel the energy in the room, and your nervous system is always sensing the quiet things people are not saying out loud. Because of this, you are amazing at seeing everyone's point of view. But holding all those perspectives creates a unique trap for your brain. When it comes time to make a decision, your mind tends to freeze in a very specific way. To understand the hidden trigger that causes this overwhelm, and the beautiful gift hiding beneath it... (Unlock to read the full profile).`,
    3: `Your mind is like a fast-moving river. It does not flow in a straight line, and it isn't supposed to. If your thoughts seem scattered, it is not because you are unfocused or broken. Your brain is simply built to explore, constantly testing out different possibilities to find the safest or best route. You process the world in stories and patterns, not boring checklists. This makes you incredibly original. But without one crucial element, your brilliant ideas will stay scattered forever. Discover the specific structure your mind needs to finally land... (Unlock to read the full profile).`,
    4: `Your mind loves steps, rules, and order. To your nervous system, chaos feels like danger. So, your brain brilliantly protects you by being prepared, thinking things through from start to finish. You are the steady anchor everyone else relies on when life gets messy or panicked. But what happens when this deep need for safety starts holding you back? There is a specific way your mind reacts to untested ideas, and understanding this hidden reflex is the key to unlocking your true growth... (Unlock to read the full profile).`,
    5: `Your mind was built for rapid movement. It is highly flexible, adaptable, and incredibly fast. Where other people see a dead end or a brick wall, your brain instantly finds a hidden door. You can read a room in seconds and change your plan just as fast—a brilliant survival skill for unpredictable times. But this lightning-fast mind has a hidden shadow. When the pressure is on, your brain can easily confuse "escaping" with "winning." To discover the exact trap your mind falls into, and how to create true freedom instead... (Unlock to read the full profile).`,
    6: `Your mind is deeply focused on relationships and connection. Before you make a choice, your brain automatically asks: "How will this affect the people around me?" You notice the tiny emotional details and quiet shifts that everyone else misses. Your mind is perfectly built to defend, teach, and care. But because you care so deeply about making things fair, your nervous system often gets pulled into a specific, painful trap. You can easily lose the big picture. Discover the one thing your mind desperately needs to stay balanced... (Unlock to read the full profile).`,
    7: `Your mind refuses to be satisfied with simple, easy answers. Simple does not feel safe to you. Your brain needs to dig down to the absolute truth to feel secure, pulling on the thread until you understand how everything connects. You easily spot the root cause of a problem long before other people do. This deep seeking makes your mind brilliant, but it also creates a hidden perfectionism that can silently ruin your peace. Discover the specific frustration that triggers your nervous system, and how to turn it into your greatest tool... (Unlock to read the full profile).`,
    8: `Your mind lives entirely in the big picture. You are a visionary thinker who doesn't just want to fix a small problem; you want to completely change the system. You easily mix hard logic with giant dreams, seeing the final outcome with perfect clarity. But because you see the finish line so clearly, your nervous system has a massive trigger: patience. When others move slow, your mind reacts in a very specific, intense way. To unlock your true power, you must learn the one secret to translating your grand vision... (Unlock to read the full profile).`,
    9: `Your mind acts like a quiet, brilliant observer. When you walk into a room, your nervous system immediately reads what people expect, hope for, and fear. Because you take in so much data, you usually stay quiet at first, letting others speak. Then, you easily spot the real truth that everyone else missed. Your mind is incredibly wise. But there is a specific, hidden reason you hide your own voice when it matters most. Discover the deep fear your brain is protecting you from, and how to finally step into your true power... (Unlock to read the full profile).`,
    11: `Your mind does not take the stairs; it takes the elevator. You do not rely on step-by-step logic. Instead, you get answers like a sudden flash of light in a dark room. Your nervous system is absorbing patterns much faster than your conscious brain can explain. Because of this, people might misunderstand you, and you may have even been taught to doubt your own gut. But your direct, felt knowing is real. Discover the specific way your brain processes the unseen, and the secret to finally trusting your first instinct... (Unlock to read the full profile).`,
    22: `Your mind carries a very rare and powerful blend: giant vision mixed with heavy structure. You do not just imagine wild, beautiful things; you actually know how to design them and build the foundation in the dirt. You naturally hold both the grand blueprint and the heavy bricks. But carrying this kind of mental weight creates a unique tension in your nervous system. Right underneath your practical logic is a deep, hidden intuition. Discover how unlocking this secret sense is the absolute key to your greatest success... (Unlock to read the full profile).`
};

/* ─────────────────────────────────────────────────────────────
   CORE ALGORITHM
   ───────────────────────────────────────────────────────────── */

function mmReduce(n) {
    let v = parseInt(n, 10);
    // reduce to single digit or 11/22
    while (v > 9 && v !== 11 && v !== 22) {
        v = String(v).split('').reduce((s, d) => s + parseInt(d, 10), 0);
    }
    return v;
}

function calcMindMode(firstName, dayOfBirth) {
    // 1. First name sum
    const nameStr = firstName.toUpperCase().replace(/[^A-Z]/g, '');
    let nameSum = 0;
    for (const char of nameStr) {
        nameSum += (MM_MAP[char] || 0);
    }

    // 2. Reduce first name sum
    const nameReduced = mmReduce(nameSum);

    // 3. Day of Birth (reduced) - e.g. 28 -> 10 -> 1. Wait, should we reduce day of birth first?
    // Often day of birth is reduced first. The example: "2nd -> 2. added to 6 -> 8". 
    // Let's just reduce the sum of nameReduced + dayOfBirth as standard.
    // "added to the Day Of Birth so if if the birthday is on the second... we would add 6+2 = 8"
    const totalSum = nameReduced + parseInt(dayOfBirth, 10);
    
    // 4. Final reduction
    const finalMode = mmReduce(totalSum);

    return { nameSum, nameReduced, totalSum, finalMode };
}

/* ─────────────────────────────────────────────────────────────
   MODAL CONTROLLERS
   ───────────────────────────────────────────────────────────── */

function openMindModeModal() {
    const overlay = document.getElementById('mm-modal-overlay');
    overlay.classList.remove('hidden');
    document.body.style.overflow = 'hidden';

    // Auto-fill from main app state if available
    if (typeof App !== 'undefined' && App.userData && App.userData.firstName) {
        document.getElementById('mm-first').value = App.userData.firstName || '';
        
        if (App.userData.dob) {
            // "yyyy-mm-dd"
            const parts = App.userData.dob.split('-');
            if (parts.length === 3) {
                document.getElementById('mm-day').value = parseInt(parts[2], 10);
            }
        }

        // Try to auto-calculate if we have valid input
        if (document.getElementById('mm-first').value && document.getElementById('mm-day').value) {
            calculateMindMode();
        } else {
            resetMindModeModal();
        }
    } else {
        resetMindModeModal();
        setTimeout(() => document.getElementById('mm-first').focus(), 80);
    }

    overlay.addEventListener('click', function bd(e) {
        if (e.target === overlay) { closeMindModeModal(); overlay.removeEventListener('click', bd); }
    });
}

function closeMindModeModal() {
    document.getElementById('mm-modal-overlay').classList.add('hidden');
    document.body.style.overflow = '';
}

function resetMindModeModal() {
    document.getElementById('mm-step-input').classList.remove('hidden');
    document.getElementById('mm-step-results').classList.add('hidden');
    document.getElementById('mm-input-error').textContent = '';
}

function calculateMindMode() {
    const err = document.getElementById('mm-input-error');
    err.textContent = '';

    const first = (document.getElementById('mm-first').value || '').trim();
    const day = parseInt(document.getElementById('mm-day').value, 10);

    if (!first || !/[A-Za-z]/.test(first)) { err.textContent = 'Please enter your first name.'; return; }
    if (!day || day < 1 || day > 31) { err.textContent = 'Please enter a valid day of birth (1-31).'; return; }

    const result = calcMindMode(first, day);
    mmShowResult(result, first);
}

function mmShowResult(result, firstName) {
    const cap = s => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();

    document.getElementById('mm-result-heading').textContent = cap(firstName) + "'s Mind's Default Mode";
    document.getElementById('mm-result-number').textContent = result.finalMode;

    // Animate the number ring
    const ring = document.querySelector('.mm-number-ring');
    if (ring) {
        ring.classList.remove('ye-pop');
        void ring.offsetWidth; // reflow
        ring.classList.add('ye-pop');
    }

    const desc = MM_DESCRIPTIONS[result.finalMode] || '';
    const descBlock = document.getElementById('mm-desc-block');
    const descEl = document.getElementById('mm-result-desc');
    
    if (desc) {
        descEl.textContent = desc;
        descBlock.style.display = '';
    } else {
        descEl.textContent = 'Description coming soon.';
        descBlock.style.display = '';
    }

    document.getElementById('mm-step-input').classList.add('hidden');
    document.getElementById('mm-step-results').classList.remove('hidden');
}

/* ── Keyboard shortcuts ──────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
    // Enter on input → calculate
    ['mm-first', 'mm-day'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('keydown', e => { if (e.key === 'Enter') calculateMindMode(); });
    });
    // Escape closes
    document.addEventListener('keydown', e => {
        if (e.key === 'Escape') {
            const o = document.getElementById('mm-modal-overlay');
            if (o && !o.classList.contains('hidden')) closeMindModeModal();
        }
    });
});
