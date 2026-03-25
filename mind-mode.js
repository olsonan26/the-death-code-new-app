/* ═══════════════════════════════════════════════════════════
   MIND MODE Calculator
   Algorithm: First Name (reduced) + Day of Birth (reduced) -> Final (reduced)
   ═══════════════════════════════════════════════════════════ */

const MM_MAP = {
    A: 1, J: 1, S: 1, B: 2, K: 2, T: 2, C: 3, L: 3, U: 3, D: 4, M: 4, V: 4, E: 5, N: 5, W: 5,
    F: 6, O: 6, X: 6, G: 7, P: 7, Y: 7, H: 8, Q: 8, Z: 8, I: 9, R: 9
};

const MM_DESCRIPTIONS = {
    1: `Your mind learned early on to stand on its own. You are highly original and self-directed. You do not let other people's loud voices or confident opinions change your inner truth. When you lock onto an idea, your brain tunnels in with intense focus, cutting through the noise so you don't get stuck. It is a brilliant survival skill. But under stress, this intense focus creates a very specific "tunnel vision" that can actually block your success. There is a hidden cost to moving this fast, and a secret to how your mind perfectly resets itself.
        That hidden cost is that sometimes your brain moves so fast to make a choice that you don't give other options a fair chance. Later on, you might realize there were other tools or different viewpoints that could have made the project easier. When that happens, the frustration can feel sharp. But notice your bounce-back: you reset, you start again, and you don’t stay down for long. That resilience isn't just a personality trait; it is a core survival strategy of your mind that allows you to cut through the noise and build something incredibly solid.
        Notice when your body gets tight and you feel the sudden urge to just push through alone. That is your nervous system preparing for a fight. Pause for a moment. You do not have to fight the world to be safe anymore. Take one deep breath and ask yourself, "What if I let someone else help, or just looked at one more option?" You are strong enough to be flexible. Letting a little bit of help in will not take away your power; it will actually protect your peace.`,
     2: `Your mind does not just take the loud, obvious path; it takes the subtle one. You don't only think in cold facts. You feel the energy in the room, and your nervous system is always sensing the quiet things people are not saying out loud. Because of this, you are amazing at seeing everyone's point of view. But holding all those perspectives creates a unique trap for your brain. When it comes time to make a decision, your mind tends to freeze in a very specific way.
         This freeze happens because your brain tries to hold many different possibilities all at once. Having too many options can cloud your vision and make it hard to choose just one clear direction. But beneath this overwhelm is a massive gift. You are amazing at seeing how one small choice will ripple out and change the future. When a project involves people, your mind naturally knows how to mediate, coordinate, and plan. You know exactly how to keep people feeling connected and peaceful, without losing sight of the work that needs to get done.
         When you feel that freeze happening, notice how your body tries to shrink or disappear to keep everyone else happy. Your nervous system thinks that if you make the "wrong" choice, you will lose connection. But your voice matters just as much as theirs. Practice making tiny choices just for you, even if someone else gets a little disappointed. You do not have to hold the whole world together to be loved.`,
     3: `Your mind is like a fast-moving river. It does not flow in a straight line, and it isn't supposed to. If your thoughts seem scattered, it is not because you are unfocused or broken. Your brain is simply built to explore, constantly testing out different possibilities to find the safest or best route. You process the world in stories and patterns, not boring checklists. This makes you incredibly original. But without one crucial element, your brilliant ideas will stay scattered forever.
         Your mind needs just enough structure to land safely. What is so interesting is that your solutions might not look "logical" to others, but they usually work. You interpret the world in a way that can leave other people stunned or confused. But this is exactly where your advantage lies. You can shine a brand new light on very old problems. You unlock a fresh angle when everyone else is stuck staring at the obvious wall. You are the person who sees the hidden door, and when you allow yourself a little bit of structure, your mind produces ideas that are genuinely rare.
         When your mind starts spinning too fast, your nervous system is usually feeling unsafe, looking for an escape hatch. The next time you feel completely scattered, stop and feel your feet flat on the floor. Give yourself permission to just land on one single idea for five minutes. You are not trapping yourself or losing your freedom; you are simply giving your brilliant, wild mind a safe home to build from.`,    
     4: `Your mind loves steps, rules, and order. To your nervous system, chaos feels like danger. So, your brain brilliantly protects you by being prepared, thinking things through from start to finish. You are the steady anchor everyone else relies on when life gets messy or panicked. But what happens when this deep need for safety starts holding you back? There is a specific way your mind reacts to untested ideas, and understanding this hidden reflex is the key to unlocking your true growth.
         When faced with new, untested ideas, your nervous system can feel incredibly uncomfortable. This is not because you lack imagination; it is because your mind is designed to protect you from chaos. You avoid unnecessary risks and prefer rules that are already established. You don't want to waste time reinventing something that already works perfectly well. Once you accept that this is a brilliant protection strategy, you can use it on purpose. It gives you a steadiness that other people rely on, allowing you to be the grounding voice that brings safety and order back into the room.
         When someone suggests a new way of doing things, notice if your chest gets tight. That is just your brain trying to protect you from danger. Instead of saying "no" right away, take a breath and tell your nervous system, "We are safe, even if we do not know the exact outcome yet." Letting in a tiny bit of the unknown will not destroy you; it will actually help you grow into the leader you are meant to be.`,
     5: `Your mind was built for rapid movement. It is highly flexible, adaptable, and incredibly fast. Where other people see a dead end or a brick wall, your brain instantly finds a hidden door. You can read a room in seconds and change your plan just as fast, a brilliant survival skill for unpredictable times. But this lightning-fast mind has a hidden shadow. When the pressure is on, your brain can easily confuse "escaping" with "winning."
         To understand this trap, you have to look at your motivation. With a mind this fast, it can be tempting to just "win" the moment or escape the pressure, rather than staying aligned with the deep truth. This isn't because you are dishonest; it is because survival strategies often prioritize escaping over being accurate. When you become aware of this reflex, you can pause. At your best, you use your fast mind to create true freedom for yourself and others, not just to outsmart the things that feel threatening.
         The next time you feel the sudden, hot urge to run, pivot, or talk your way out of a tight spot, just pause. Feel your breath in your chest. Ask yourself, "Am I actually in danger right now, or is my brain just playing its favorite trick to avoid feeling trapped?" You are safe enough now to stay in the room and face the truth. True freedom isn't always running away; sometimes, it is having the courage to stay.`,
    6:  `Your mind is deeply focused on relationships and connection. Before you make a choice, your brain automatically asks: "How will this affect the people around me?" You notice the tiny emotional details and quiet shifts that everyone else misses. Your mind is perfectly built to defend, teach, and care. But because you care so deeply about making things fair, your nervous system often gets pulled into a specific, painful trap. You can easily lose the big picture.
         Sometimes, that deep sensitivity pulls you too far into the tiny details. When you are trying to solve something, you might focus so much on making it perfectly fair that the main goal gets lost. But the reason you do this is beautiful: you care. You want the world to be balanced and humane. You have a fierce protective instinct and the energy of a natural defender. Your mind is perfectly suited for anything that asks you to hold the cold hard facts and the warm human heart at the exact same time.
         When you are exhausted from trying to fix everything for everyone, remember this: your nervous system secretly thinks that if you don't heal their pain, it is your fault. But it is not. Practice looking at a messy situation and saying to yourself, "I care deeply, but this is not mine to fix." Giving yourself that boundary is actually the greatest and healthiest act of love you can offer.`,
    7: `Your mind refuses to be satisfied with simple, easy answers. Simple does not feel safe to you. Your brain needs to dig down to the absolute truth to feel secure, pulling on the thread until you understand how everything connects. You easily spot the root cause of a problem long before other people do. This deep seeking makes your mind brilliant, but it also creates a hidden perfectionism that can silently ruin your peace.
        That strong streak of perfectionism happens because you value high quality over speed, and deep integrity over cheap shortcuts. This can make it very hard for you to work with people who cut corners. It doesn't just frustrate your brain; to you, it feels like a total disrespect to the truth. Once you understand this trigger, you can manage your frustration. When you are at your best, you are the ultimate seeker, the mind that would rather be accurate than fast, and would rather truly understand than just rush to an ending.
        When you feel that hot frustration bubbling up because someone did a lazy or messy job, realize that your nervous system is reacting to a feeling of unsafety. To your brain, sloppy means dangerous. But the world is allowed to be imperfect. Practice looking at something that is just "good enough" and telling your brain, "This is safe." You do not have to be perfect to be secure.`,
    8: `Your mind lives entirely in the big picture. You are a visionary thinker who doesn't just want to fix a small problem; you want to completely change the system. You easily mix hard logic with giant dreams, seeing the final outcome with perfect clarity. But because you see the finish line so clearly, your nervous system has a massive trigger: patience. When others move slow, your mind reacts in a very specific, intense way.
        When fear or caution slows a project down, your nervous system gets highly irritated. You don't lack empathy; you just already see the clear path forward and you want to move. Your true power unlocks when you learn how to gently bring others along without shrinking your big vision. You have to learn to translate the big picture into small, safe steps so the rest of the team feels secure enough to help you build it.
        When you feel that heavy anger because people are dragging their feet, notice the heat in your body. Your brain feels like slowing down means you will fail. But those people aren't trying to trap you; they are just scared. Instead of pushing harder, try softening your voice. Ask them what they need to feel safe. When you walk with them instead of dragging them, your giant vision will finally come to life.`,
     9: `Your mind acts like a quiet, brilliant observer. When you walk into a room, your nervous system immediately reads what people expect, hope for, and fear. Because you take in so much data, you usually stay quiet at first, letting others speak. Then, you easily spot the real truth that everyone else missed. Your mind is incredibly wise. But there is a specific, hidden reason you hide your own voice when it matters most.
         Your brain protects you by holding your opinion back, relying on elimination instead of jumping in first. You strip away what is fake, remove what doesn't hold up, and let the real truth reveal itself. But the danger is staying quiet for too long. Your biggest invitation is to trust your own voice sooner. Speak up when it matters, because your clear sight is exactly what helps a group stop spinning in the noise and finally find the truth.
         The next time you are sitting quietly, knowing exactly what is wrong but feeling afraid to say it, ask yourself: "Who taught me that my voice is dangerous?" Your nervous system learned to hide to stay out of trouble. But you are not a child hiding anymore. Take a deep breath, trust your profound wisdom, and speak. The world desperately needs exactly what you are holding back.`,
    11: `Your mind does not take the stairs; it takes the elevator. You do not rely on step-by-step logic. Instead, you get answers like a sudden flash of light in a dark room. Your nervous system is absorbing patterns much faster than your conscious brain can explain. Because of this, people might misunderstand you, and you may have even been taught to doubt your own gut. But your direct, felt knowing is real.
         To other people, your sudden clarity can feel "mysterious" or even confusing. They might demand to know exactly how you got to your answer. But for you, it is a direct knowing. You sense what is true long before you have the words to explain it. This mind carries the energy of the inventor and the guide. Your task is to honor your intuition without floating away. When you stay grounded, your mind becomes a true lamp in the dark, not just a calculator.
         When people demand that you explain yourself and you feel that lonely panic set in, remember that you do not have to prove your magic to them. Your intuition is a perfectly valid survival tool and a deep intelligence. Instead of twisting yourself into knots trying to sound "logical," just take a breath and say, "I just know." Trusting your own gut, even when others don't get it, is exactly how you heal.`,
    22: `Your mind carries a very rare and powerful blend: giant vision mixed with heavy structure. You do not just imagine wild, beautiful things; you actually know how to design them and build the foundation in the dirt. You naturally hold both the grand blueprint and the heavy bricks. But carrying this kind of mental weight creates a unique tension in your nervous system. Right underneath your practical logic is a deep, hidden intuition.
         This deep current of intuition is the absolute key to your success. You likely have strong gut feelings about how things will unfold, or an ability to sense the future effects of a choice before they even arrive. When you combine this felt awareness with your practical building skills, you become unstoppable. You don’t just see what is possible; you can map out the exact sequence of actions needed to turn a dream into something you can touch.
         Because you can hold the giant dream and the heavy bricks at the same time, you often carry everything by yourself until your nervous system is completely crushed. You learned early on that if you don't build it, it will fall apart. But you do not have to carry the whole world to be worthy of taking up space. Practice letting a few bricks drop. Let someone else carry the weight for a moment so your mind can finally rest.`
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
