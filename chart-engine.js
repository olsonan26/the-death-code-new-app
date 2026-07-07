/**
 * ═══════════════════════════════════════════════════════
 *  LETTROLOGY CHART ENGINE — chart-engine.js
 *  Pure calculation logic. No DOM, no framework.
 *  All the formulas from the Advanced Timeline Chart system.
 * ═══════════════════════════════════════════════════════
 */

'use strict';

/* ─────────────────────────────────────────────────────────
   LETTER → NUMBER MAPPING (Pythagorean)
   A=1  B=2  C=3  D=4  E=5  F=6  G=7  H=8  I=9
   J=1  K=2  L=3  M=4  N=5  O=6  P=7  Q=8  R=9
   S=1  T=2  U=3  V=4  W=5  X=6  Y=7  Z=8
   ───────────────────────────────────────────────────────── */
const LETTER_VALUES = {
  A:1,B:2,C:3,D:4,E:5,F:6,G:7,H:8,I:9,
  J:1,K:2,L:3,M:4,N:5,O:6,P:7,Q:8,R:9,
  S:1,T:2,U:3,V:4,W:5,X:6,Y:7,Z:8
};

function getLetterValue(ch) {
  return LETTER_VALUES[ch.toUpperCase()] || 0;
}

/* Full positional value: A=1, B=2, … Z=26.
   Used for ESSENCE *sums* so the compound trail can reveal Power Numbers
   (11/13/16) that the single-digit value would hide. The single-digit
   getLetterValue is still used for how LONG a letter stays active (duration). */
function getLetterPosition(ch) {
  const code = ch.toUpperCase().charCodeAt(0);
  return (code >= 65 && code <= 90) ? (code - 64) : 0;
}

const VOWELS = new Set(['A','E','I','O','U']);
function isVowel(ch) { return VOWELS.has(ch.toUpperCase()); }

/* ─────────────────────────────────────────────────────────
   DIGIT REDUCTION HELPERS
   ───────────────────────────────────────────────────────── */

/**
 * Reduce a number down to a single digit (1–9).
 * 0 maps to 9 by convention.
 */
function reduceToSingle(n) {
  let num = Math.abs(Number(n) || 0);
  while (num > 9) {
    num = String(num).split('').reduce((a, d) => a + parseInt(d, 10), 0);
  }
  return num === 0 ? 9 : num;
}

/**
 * Build the full compound trail, e.g. 29 → "29/11/2".
 * Stops at master numbers 11, 22, 33 and appends their
 * single-digit reduction at the end.
 */
function compoundTrail(n) {
  const start = Math.abs(Number(n) || 0);
  if (start <= 9) return String(start || 9);

  const steps = [start];
  let cur = start;
  let brokeOnMaster = false;

  while (cur > 9) {
    if (cur === 11 || cur === 22 || cur === 33) {
      brokeOnMaster = true;
      break;
    }
    cur = String(cur).split('').reduce((a, d) => a + parseInt(d, 10), 0);
    steps.push(cur);
  }
  if (brokeOnMaster) {
    const final = String(cur).split('').reduce((a, d) => a + parseInt(d, 10), 0);
    steps.push(final);
  }

  // De-duplicate consecutive steps and join
  const unique = steps.filter((v, i) => i === 0 || v !== steps[i - 1]);
  return unique.join('/');
}

/* ─────────────────────────────────────────────────────────
   ESS (ESSENCE) ENGINE
   For each name part (word) we create an "expanded cycle":
     - Take each letter, repeat it `letterValue` times
     - Concatenate for the whole word
   Then at any given AGE (1-indexed from birth year):
     cycle[(age - 1) % cycle.length] gives the active letter.
   The ESS for that age = sum of active letters across all name parts.
   ───────────────────────────────────────────────────────── */

function expandNamePart(word) {
  const clean = word.toUpperCase().replace(/[^A-Z]/g, '');
  let out = '';
  for (const ch of clean) {
    const v = getLetterValue(ch);
    if (v > 0) out += ch.repeat(v);
  }
  return out; // e.g.  "JOHN" → "JOOOHHHHN" (J=1,O=6,H=8,N=5)
}

/**
 * Build the ESS row for ages 0–maxAge.
 * Returns { values: number[], compounds: string[], cycles: string[] }
 *   values[0]    = 0 (age 0 placeholder)
 *   values[age]  = reduced ESS for that age
 */
function buildEssenceRow(fullName, maxAge = 120) {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  const cycles = parts.map(expandNamePart).filter(s => s.length > 0);

  const values = [0];
  const compounds = [''];

  for (let age = 1; age <= maxAge; age++) {
    let sum = 0;
    for (const cyc of cycles) {
      const letter = cyc[(age - 1) % cyc.length];
      // Sum the FULL positional value (A=1..Z=26) so the compound trail can
      // reveal Power Numbers. reduceToSingle still yields the same single digit.
      sum += getLetterPosition(letter);
    }
    values.push(reduceToSingle(sum));
    compounds.push(compoundTrail(sum));
  }

  return { values, compounds, cycles };
}

/* ─────────────────────────────────────────────────────────
   LETTER ROWS (for the name display in the chart)
   Returns one array per name-part, each of length maxAge+1.
   letterRows[partIndex][age] = the active letter at that age.
   ───────────────────────────────────────────────────────── */
function buildLetterRows(fullName, maxAge = 120) {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  return parts.map(word => {
    const cycle = expandNamePart(word);
    const row = [''];                             // index 0 unused
    for (let age = 1; age <= maxAge; age++) {
      row.push(cycle.length ? cycle[(age - 1) % cycle.length] : '');
    }
    return row;
  });
}

/* ─────────────────────────────────────────────────────────
   PY  —  Personal Year
   Formula: reduce( birthDay + birthMonth + calendarYear )
   ───────────────────────────────────────────────────────── */
function calcPY(birthDay, birthMonth, year) {
  const raw = birthDay + birthMonth + year;
  return { value: reduceToSingle(raw), compound: compoundTrail(raw) };
}

/* ─────────────────────────────────────────────────────────
   CY  —  Calendar Year
   Formula: reduce( digit-sum of the calendar year )
   ───────────────────────────────────────────────────────── */
function calcCY(year) {
  return { value: reduceToSingle(year), compound: compoundTrail(year) };
}

/* ─────────────────────────────────────────────────────────
   COM (Yearly Combiner)
   Formula: reduce( ESS + PY )
   ───────────────────────────────────────────────────────── */
function calcYearlyCOM(ess, py) {
  const raw = ess + py;
  return { value: reduceToSingle(raw), compound: compoundTrail(raw) };
}

/* ─────────────────────────────────────────────────────────
   PM  —  Personal Month
   Formula: reduce( PY + CM ) where CM is the REDUCED calendar month:
   Jan=1 … Sep=9, Oct=1, Nov=2, Dec=3.
   (Source: Milestone 2, Module 4, Step Three — "Oct is 1, Nov is 2,
   Dec is 3". Using 10/11/12 gives the same final digit but corrupts
   the raw sum, creating FALSE Power Numbers in Oct–Dec and MISSING
   real ones, e.g. PY 9 + Nov(2) = 11 CAUTION was previously invisible.)
   ───────────────────────────────────────────────────────── */
function calcPM(py, monthNum) {
  const cm  = reduceToSingle(monthNum);
  const raw = py + cm;
  return { value: reduceToSingle(raw), compound: compoundTrail(raw) };
}

/* ─────────────────────────────────────────────────────────
   PME  —  Personal Month Essence
   Formula: reduce( ESS + PM )
   ───────────────────────────────────────────────────────── */
function calcPME(ess, pm) {
  const raw = ess + pm;
  return { value: reduceToSingle(raw), compound: compoundTrail(raw), raw };
}

/* ─────────────────────────────────────────────────────────
   MCOM  —  Monthly Combiner
   Formula: reduce( PME + PM )
   ───────────────────────────────────────────────────────── */
function calcMCOM(pme, pm, pmeRaw) {
  // MASTER-NUMBER CARRY: if the PME raw sum is exactly 11/22/33 the master
  // is retained for the MCOM sum (final digit is unchanged; the compound
  // trail changes and can reveal a Power Number).
  // Source: Module 5, Carol Royal case — "her PM is 5 and her PME 11.
  // 5+11 = 16 … a 16/7 which was her MCOM."
  const carry = (pmeRaw === 11 || pmeRaw === 22 || pmeRaw === 33) ? pmeRaw : pme;
  const raw = carry + pm;
  return { value: reduceToSingle(raw), compound: compoundTrail(raw) };
}

/* ─────────────────────────────────────────────────────────
   HEADER DATA
   Full birthday breakdown + name vowel / consonant sums
   + Ultimate Goal number
   ───────────────────────────────────────────────────────── */
function buildHeaderData(fullName, birthDay, birthMonth, birthYear) {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);

  let totalVowelSum = 0, totalSum = 0;
  const wordReductions = parts.map(word => {
    let wVowel = 0, wTotal = 0;
    for (const ch of word.toUpperCase()) {
      if (/[A-Z]/.test(ch)) {
        const v = getLetterValue(ch);
        wTotal += v;
        if (isVowel(ch)) wVowel += v;
      }
    }
    totalVowelSum += wVowel;
    totalSum += wTotal;
    return {
      word,
      total: wTotal,
      totalTrail: compoundTrail(wTotal),
      vowelSum: wVowel,
      vowelTrail: compoundTrail(wVowel),
      charCount: word.length
    };
  });

  const digitSum     = n => String(n).split('').reduce((a,d)=>a+parseInt(d,10),0);
  const monthReduced = reduceToSingle(birthMonth);
  const dayReduced   = reduceToSingle(birthDay);
  const yearDigitSum = digitSum(birthYear);
  const yearReduced  = reduceToSingle(yearDigitSum);

  // BIRTH FORCE = digit-sum of EVERY digit in the birth date (day + month + year),
  // then reduced. (e.g. 21-8-2000 → 2+1+8+2+0+0+0 = 13 → 4)
  const birthForceRaw = digitSum(birthDay) + digitSum(birthMonth) + digitSum(birthYear);
  const birthdayRaw   = birthForceRaw;
  // ULTIMATE GOAL = raw Expression total + raw Birth Force total, reduced
  // through the full compound trail. Verified against every printed chart in
  // Milestone 2 Module 5: Putin 142+25=167/14/5, Alan 74+15=89/17/8,
  // Carol 80+22=102/3, Julian 45+17=62/8. (Final digit is identical to the
  // old reduce-first method; the trail — and any Power Number in it — is not.)
  const ugRaw         = totalSum + birthForceRaw;

  // PERSONALITY = consonants only (= full total − vowels). The outer self.
  const totalConsonantSum = totalSum - totalVowelSum;

  // CALLED NAME = First + Last word only (NO middle names).
  const firstW = wordReductions[0];
  const lastW  = wordReductions.length > 1 ? wordReductions[wordReductions.length - 1] : null;
  const calledNameSum   = firstW.total + (lastW ? lastW.total : 0);
  // CALLED-NAME UG = reduced(Called-Name value) + reduced(Birth Force).
  const calledNameUgRaw = reduceToSingle(calledNameSum) + reduceToSingle(birthForceRaw);

  // FIRST LETTER / FIRST VOWEL of the first name — the key personality driver.
  const firstNameLetters = parts[0].toUpperCase().replace(/[^A-Z]/g, '');
  const firstLetter = firstNameLetters[0] || '';
  let firstVowel = '';
  for (const ch of firstNameLetters) { if (isVowel(ch)) { firstVowel = ch; break; } }

  // KARMIC LESSONS / MISSING LETTERS = single-digit values 1–9 absent from the name.
  const presentValues = new Set();
  for (const ch of fullName.toUpperCase()) {
    if (/[A-Z]/.test(ch)) presentValues.add(getLetterValue(ch));
  }
  const missingNumbers = [];
  for (let n = 1; n <= 9; n++) { if (!presentValues.has(n)) missingNumbers.push(n); }

  return {
    fullName,
    overallVowelReduction: compoundTrail(totalVowelSum),
    overallTotalReduction: compoundTrail(totalSum),
    wordReductions,
    monthReduced,
    dayReduced,
    yearDigitSum,
    yearReduced,
    birthdayTrail: compoundTrail(birthdayRaw),
    ugTrail: compoundTrail(ugRaw),
    // ── New identity numbers ──
    personalityValue: reduceToSingle(totalConsonantSum),
    personalityTrail: compoundTrail(totalConsonantSum),
    calledName: lastW ? `${firstW.word} ${lastW.word}` : firstW.word,
    calledNameValue: reduceToSingle(calledNameSum),
    calledNameTrail: compoundTrail(calledNameSum),
    calledNameUgValue: reduceToSingle(calledNameUgRaw),
    calledNameUgTrail: compoundTrail(calledNameUgRaw),
    dayValue: dayReduced,
    dayTrail: compoundTrail(birthDay),
    firstLetter, firstLetterValue: firstLetter ? getLetterValue(firstLetter) : null,
    firstVowel, firstVowelValue: firstVowel ? getLetterValue(firstVowel) : null,
    missingNumbers
  };
}

/* ─────────────────────────────────────────────────────────
   FULL CHART DATA  (yearly + monthly rows, 0 → maxAge)
   ───────────────────────────────────────────────────────── */
function buildChartData(fullName, birthDay, birthMonth, birthYear, maxAge = 120) {
  const { values: essValues, compounds: essCompounds } = buildEssenceRow(fullName, maxAge);
  const letterRows = buildLetterRows(fullName, maxAge);

  const yearly = [];
  for (let age = 0; age <= maxAge; age++) {
    const year  = birthYear + age;
    const ess   = essValues[age];
    const essC  = essCompounds[age];
    const py    = calcPY(birthDay, birthMonth, year);
    const cy    = calcCY(year);

    // NOTE: chained sums (COM/PM/PME/MCOM) use the plain single-digit reduced
    // value of the previous step, with ONE documented exception: a PME whose
    // raw sum is a master number (11/22/33) is carried unreduced into MCOM
    // (see calcMCOM — Carol Royal case, Module 5). Power Numbers (11/13/16)
    // are detected from the compound trails, never substituted back in.

    const com   = age === 0
      ? { value: null, compound: '' }
      : calcYearlyCOM(ess, py.value);

    // Monthly rows for this year
    const months = [];
    for (let m = 1; m <= 12; m++) {
      const pm   = calcPM(py.value, m);
      const pme  = calcPME(ess, pm.value);
      const mcom = calcMCOM(pme.value, pm.value, pme.raw);
      months.push({
        monthNum: m,
        ess, essCompound: essC,
        PM: pm.value,   pmCompound: pm.compound,
        PME: pme.value, pmeCompound: pme.compound,
        MCOM: mcom.value, mcomCompound: mcom.compound,
        PY: py.value,   pyCompound: py.compound,
        CY: cy.value,   cyCompound: cy.compound
      });
    }

    yearly.push({
      age, year,
      ess, essCompound: essC,
      PY: py.value,  pyCompound: py.compound,
      CY: cy.value,  cyCompound: cy.compound,
      COM: com.value, comCompound: com.compound,
      letters: letterRows.map(row => row[age] || ''),
      months
    });
  }

  return yearly;
}

/* ─────────────────────────────────────────────────────────
   CURRENT AGE CALCULATOR
   ───────────────────────────────────────────────────────── */
function currentAge(birthDay, birthMonth, birthYear) {
  const today = new Date();
  let age = today.getFullYear() - birthYear;
  const mDiff = (today.getMonth() + 1) - birthMonth;
  if (mDiff < 0 || (mDiff === 0 && today.getDate() < birthDay)) age--;
  return Math.max(0, age);
}

/* ─────────────────────────────────────────────────────────
   PLANES OF EXPRESSION
   Per PDF: letters are classified by their Pythagorean value, not by letter.
   Physical  = values 4, 5  (D,M,V = 4)  (E,N,W = 5)
   Mental    = values 1, 8  (A,J,S = 1)  (H,Q,Z = 8)
   Emotional = values 2,3,6 (B,K,T = 2)  (C,L,U = 3)  (F,O,X = 6)
   Intuitive = values 7, 9  (G,P,Y = 7)  (I,R   = 9)
   Each plane row shows: vowelCount consonantCount = total
   ───────────────────────────────────────────────────────── */
const PLANE_BY_VALUE = {
  1: 'mental', 2: 'emotional', 3: 'emotional',
  4: 'physical', 5: 'physical', 6: 'emotional',
  7: 'intuitive', 8: 'mental', 9: 'intuitive'
};
const PLANE_ORDER = ['physical','mental','emotional','intuitive'];

function buildPlanesData(fullName) {
  const letters = fullName.toUpperCase().replace(/[^A-Z]/g,'').split('');
  const buckets = {
    physical:  { vowels:0, consonants:0 },
    mental:    { vowels:0, consonants:0 },
    emotional: { vowels:0, consonants:0 },
    intuitive: { vowels:0, consonants:0 }
  };

  for (const ch of letters) {
    const val   = getLetterValue(ch);
    const plane = PLANE_BY_VALUE[val];
    if (!plane) continue; // shouldn't happen
    if (isVowel(ch)) buckets[plane].vowels++;
    else              buckets[plane].consonants++;
  }

  const total = letters.length;
  const pct   = n => total > 0 ? ((n/total)*100).toFixed(1) : '0';

  const planes = PLANE_ORDER.map(name => {
    const b     = buckets[name];
    const count = b.vowels + b.consonants;
    return { name, vowels: b.vowels, consonants: b.consonants, count, percent: pct(count) };
  });

  // Genius Factor: one plane dominates all others by ≥2
  let geniusFactor = null;
  for (const p of planes) {
    if (planes.every(o => o.name === p.name || p.count >= o.count + 2)) {
      geniusFactor = p.name;
      break;
    }
  }

  return { total, planes, geniusFactor };
}

/* ─────────────────────────────────────────────────────────
   SEASONS OF LIFE  (Spring / Summer / Autumn / Winter)
   Per PDF: reduce the whole birth date (Birth Force) to a single
   digit and subtract from 36 — that is the age Spring ends.
   Summer and Autumn are 9 years each; Winter is the rest of life.
   ───────────────────────────────────────────────────────── */
function calculateSeasons(birthDay, birthMonth, birthYear, maxAge = 100) {
  const digitSum = n => String(n).split('').reduce((a, d) => a + parseInt(d, 10), 0);
  const birthForceRaw = digitSum(birthDay) + digitSum(birthMonth) + digitSum(birthYear);
  const bf = reduceToSingle(birthForceRaw);          // 1–9
  const springEnd = 36 - bf;                         // age Spring ends
  const summerEnd = springEnd + 9;
  const autumnEnd = summerEnd + 9;
  return [
    { name: 'Spring', startAge: 0,             endAge: springEnd, pinnacleIndex: 0 },
    { name: 'Summer', startAge: springEnd + 1, endAge: summerEnd, pinnacleIndex: 1 },
    { name: 'Autumn', startAge: summerEnd + 1, endAge: autumnEnd, pinnacleIndex: 2 },
    { name: 'Winter', startAge: autumnEnd + 1,  endAge: maxAge,    pinnacleIndex: 3 }
  ];
}

/* ─────────────────────────────────────────────────────────
   PINNACLES & CHALLENGES  (one pair per season)
   Pinnacles  (reduce-then-add, keep compound for Power Numbers):
     P1 = month + day   P2 = day + year   P3 = P1 + P2   P4 = month + year
   Challenges (absolute differences of the reduced parts):
     C1 = |month−day|   C2 = |day−year|   C3 = |C1−C2|   C4 = |month−year|
   IMPORTANT: a Challenge of 0 stays 0 (never reduce 0 → 9).
   ───────────────────────────────────────────────────────── */
function calculatePinnaclesChallenges(birthDay, birthMonth, birthYear) {
  const digitSum = n => String(n).split('').reduce((a, d) => a + parseInt(d, 10), 0);
  const m = reduceToSingle(birthMonth);
  const d = reduceToSingle(birthDay);
  const y = reduceToSingle(digitSum(birthYear));

  const p1 = reduceToSingle(m + d);
  const p2 = reduceToSingle(d + y);
  const p3 = reduceToSingle(p1 + p2);
  const p4 = reduceToSingle(m + y);

  // Challenges: plain absolute differences so 0 is preserved (reduceToSingle maps 0→9).
  const c1 = Math.abs(m - d);
  const c2 = Math.abs(d - y);
  const c3 = Math.abs(c1 - c2);
  const c4 = Math.abs(m - y);

  return {
    pinnacles: [
      { n: 1, value: p1, compound: compoundTrail(m + d) },
      { n: 2, value: p2, compound: compoundTrail(d + y) },
      { n: 3, value: p3, compound: compoundTrail(p1 + p2) },
      { n: 4, value: p4, compound: compoundTrail(m + y) }
    ],
    challenges: [
      { n: 1, value: c1 }, { n: 2, value: c2 }, { n: 3, value: c3 }, { n: 4, value: c4 }
    ]
  };
}

/* ─────────────────────────────────────────────────────────
   DIAGONAL READING  (findDiagonalPatterns)
   The chart is read diagonally, not just column-by-column.
   Detects the 5 PDF patterns and returns each as
   { type, startAge, endAge, power, meaning }.
   ───────────────────────────────────────────────────────── */
const POWER_NUMBERS = new Set([11, 13, 16]);
function findDiagonalPatterns(yearly, maxAge = 100) {
  const rows = yearly.filter(r => r.age <= maxAge);
  const digitSum = n => String(Math.abs(n)).split('').reduce((a, d) => a + parseInt(d, 10), 0);
  const out = [];
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i], next = rows[i + 1];

    // 1. Intensification — ESS over the SAME PY
    if (r.age > 0 && r.ess === r.PY) {
      out.push({ type: 'Intensification', startAge: r.age, endAge: r.age, power: null,
        meaning: `ESS ${r.ess} sits over the same PY ${r.PY} — a doubled, amplified theme this year.` });
    }
    // 3. Power-Number year — ESS + PY = 11/13/16
    if (r.age > 0 && POWER_NUMBERS.has(r.ess + r.PY)) {
      out.push({ type: 'Power-Number Year', startAge: r.age, endAge: r.age, power: r.ess + r.PY,
        meaning: `ESS ${r.ess} over PY ${r.PY} totals ${r.ess + r.PY} — a Power-Number year (significant, often emotional event marker).` });
    }
    // 4. Age Power Number — the age itself reduces through 11/13/16
    const ageDS = digitSum(r.age);
    if (POWER_NUMBERS.has(ageDS)) {
      out.push({ type: 'Age Power Number', startAge: r.age, endAge: r.age, power: ageDS,
        meaning: `Age ${r.age} reduces through ${ageDS} — the age itself carries a Power Number.` });
    }
    if (next) {
      // 2. Forward-slash birthday lapse — PY[n] links into ESS[n+1] = Power Number
      if (POWER_NUMBERS.has(r.PY + next.ess)) {
        out.push({ type: 'Birthday-Lapse Diagonal', startAge: r.age, endAge: next.age, power: r.PY + next.ess,
          meaning: `PY ${r.PY} (age ${r.age}) links forward into ESS ${next.ess} (age ${next.age}) = ${r.PY + next.ess} — a Power Number forming across the birthday lapse.` });
      }
      // 5. Cycle reset 9 → 1
      if (r.PY === 9 && next.PY === 1) {
        out.push({ type: 'Cycle Reset (9 \u2192 1)', startAge: r.age, endAge: next.age, power: null,
          meaning: `PY moves 9 \u2192 1 (age ${r.age}\u2192${next.age}) — the close of one nine-year cycle and the start of a fresh one.` });
      }
    }
  }
  return out;
}

// ── Public API ────────────────────────────────────────────
window.ChartEngine = {
  getLetterValue,
  getLetterPosition,
  isVowel,
  reduceToSingle,
  compoundTrail,
  expandNamePart,
  buildEssenceRow,
  buildLetterRows,
  calcPY,
  calcCY,
  calcYearlyCOM,
  calcPM,
  calcPME,
  calcMCOM,
  buildHeaderData,
  buildChartData,
  currentAge,
  buildPlanesData,
  calculateSeasons,
  calculatePinnaclesChallenges,
  findDiagonalPatterns,
  LETTER_VALUES
};
