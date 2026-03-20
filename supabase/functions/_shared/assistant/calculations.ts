const LETTER_VALUES: Record<string, number> = {
  A: 1, B: 2, C: 3, D: 4, E: 5, F: 6, G: 7, H: 8, I: 9,
  J: 1, K: 2, L: 3, M: 4, N: 5, O: 6, P: 7, Q: 8, R: 9,
  S: 1, T: 2, U: 3, V: 4, W: 5, X: 6, Y: 7, Z: 8,
};

const VOWELS = new Set(["A", "E", "I", "O", "U"]);
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

function getLetterValue(ch: string) {
  return LETTER_VALUES[ch.toUpperCase()] || 0;
}

function isVowel(ch: string) {
  return VOWELS.has(ch.toUpperCase());
}

function reduceToSingle(value: number) {
  let num = Math.abs(Number(value) || 0);
  while (num > 9) {
    num = String(num).split("").reduce((sum, digit) => sum + Number(digit), 0);
  }
  return num === 0 ? 9 : num;
}

function compoundTrail(n: number) {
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
    cur = String(cur).split("").reduce((a, d) => a + Number(d), 0);
    steps.push(cur);
  }

  if (brokeOnMaster) {
    steps.push(String(cur).split("").reduce((a, d) => a + Number(d), 0));
  }

  return steps.filter((step, i) => i === 0 || step !== steps[i - 1]).join("/");
}

function getActiveFromCompound(value: number, compound: string) {
  const parts = String(compound || "").split("/");
  for (const part of parts.slice(0, -1)) {
    const num = Number(part);
    if (num === 11 || num === 22 || num === 33) return num;
  }
  return value;
}

function expandNamePart(word: string) {
  const clean = word.toUpperCase().replace(/[^A-Z]/g, "");
  let output = "";
  for (const ch of clean) {
    const v = getLetterValue(ch);
    if (v > 0) output += ch.repeat(v);
  }
  return output;
}

function buildEssenceRow(fullName: string, maxAge = 120) {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  const cycles = parts.map(expandNamePart).filter(Boolean);
  const values = [0];
  const compounds = [""];

  for (let age = 1; age <= maxAge; age += 1) {
    let sum = 0;
    for (const cycle of cycles) {
      const letter = cycle[(age - 1) % cycle.length];
      sum += getLetterValue(letter);
    }
    values.push(reduceToSingle(sum));
    compounds.push(compoundTrail(sum));
  }

  return { values, compounds };
}

function calcPY(day: number, month: number, year: number) {
  const raw = day + month + year;
  return { value: reduceToSingle(raw), compound: compoundTrail(raw) };
}

function calcCY(year: number) {
  return { value: reduceToSingle(year), compound: compoundTrail(year) };
}

function calcPM(pyActive: number, monthNum: number) {
  const raw = pyActive + monthNum;
  return { value: reduceToSingle(raw), compound: compoundTrail(raw) };
}

function calcPME(ess: number, pmActive: number) {
  const raw = ess + pmActive;
  return { value: reduceToSingle(raw), compound: compoundTrail(raw) };
}

function calcMCOM(pmeActive: number, pmActive: number) {
  const raw = pmeActive + pmActive;
  return { value: reduceToSingle(raw), compound: compoundTrail(raw) };
}

function calcYearlyCOM(ess: number, pyActive: number) {
  const raw = ess + pyActive;
  return { value: reduceToSingle(raw), compound: compoundTrail(raw) };
}

function currentAge(day: number, month: number, year: number, now = new Date()) {
  let age = now.getFullYear() - year;
  const monthDiff = now.getMonth() + 1 - month;
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < day)) age -= 1;
  return Math.max(0, age);
}

function buildHeaderData(fullName: string, day: number, month: number, year: number) {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  let totalVowelSum = 0;
  let totalSum = 0;

  const wordReductions = parts.map((word) => {
    let vowelSum = 0;
    let wordTotal = 0;

    for (const ch of word.toUpperCase()) {
      if (!/[A-Z]/.test(ch)) continue;
      const value = getLetterValue(ch);
      wordTotal += value;
      if (isVowel(ch)) vowelSum += value;
    }

    totalVowelSum += vowelSum;
    totalSum += wordTotal;

    return {
      word,
      totalTrail: compoundTrail(wordTotal),
      vowelTrail: compoundTrail(vowelSum),
    };
  });

  const monthReduced = reduceToSingle(month);
  const dayReduced = reduceToSingle(day);
  const yearDigitSum = String(year).split("").reduce((sum, digit) => sum + Number(digit), 0);
  const birthdayRaw = monthReduced + dayReduced + yearDigitSum;
  const ugRaw = totalSum + birthdayRaw;

  return {
    overallVowelReduction: compoundTrail(totalVowelSum),
    overallTotalReduction: compoundTrail(totalSum),
    wordReductions,
    birthdayTrail: compoundTrail(birthdayRaw),
    ugTrail: compoundTrail(ugRaw),
  };
}

function finalReduction(trail: string) {
  const parts = String(trail || "").split("/").filter(Boolean);
  return Number(parts[parts.length - 1] || 0);
}

export type SourceProfile = {
  firstName: string;
  middleName?: string;
  lastName?: string;
  dob: string;
  email?: string;
  profileLabel: string;
};

export function buildChartContext(profile: SourceProfile, now = new Date()) {
  const fullName = [profile.firstName, profile.middleName || "", profile.lastName || ""]
    .filter(Boolean)
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();

  const [year, month, day] = profile.dob.split("-").map(Number);
  if (!fullName || !year || !month || !day) {
    throw new Error("Profile is missing a valid name or date of birth.");
  }

  const age = currentAge(day, month, year, now);
  const header = buildHeaderData(fullName, day, month, year);
  const essenceRow = buildEssenceRow(fullName, Math.max(age + 2, 130));

  const essValue = essenceRow.values[age] || 0;
  const essCompound = essenceRow.compounds[age] || String(essValue);
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;

  const py = calcPY(day, month, currentYear);
  const pyActive = getActiveFromCompound(py.value, py.compound);
  const cy = calcCY(currentYear);
  const com = calcYearlyCOM(essValue, pyActive);
  const pm = calcPM(pyActive, currentMonth);
  const pmActive = getActiveFromCompound(pm.value, pm.compound);
  const pme = calcPME(essValue, pmActive);
  const pmeActive = getActiveFromCompound(pme.value, pme.compound);
  const mcom = calcMCOM(pmeActive, pmActive);

  const fullNameNumber = finalReduction(header.overallTotalReduction);
  const firstNameNumber = finalReduction(header.wordReductions[0]?.totalTrail || "0");
  const ultimateGoal = finalReduction(header.ugTrail);

  return {
    profileLabel: profile.profileLabel,
    fullName,
    birth: { day, month, year, dob: profile.dob },
    current: {
      year: currentYear,
      month: currentMonth,
      month_name: MONTHS[currentMonth - 1],
      age,
    },
    numbers: {
      personal_year: py.value,
      personal_year_compound: py.compound,
      personal_year_active: pyActive,
      calendar_year: cy.value,
      calendar_year_compound: cy.compound,
      personal_month: pm.value,
      personal_month_compound: pm.compound,
      personal_month_active: pmActive,
      essence: essValue,
      essence_compound: essCompound,
      yearly_com: com.value,
      yearly_com_compound: com.compound,
      personal_month_essence: pme.value,
      personal_month_essence_compound: pme.compound,
      monthly_com: mcom.value,
      monthly_com_compound: mcom.compound,
      full_name_number: fullNameNumber,
      first_name_number: firstNameNumber,
      ultimate_goal: ultimateGoal,
      birthday_trail: header.birthdayTrail,
    },
    reductions: {
      full_name: header.overallTotalReduction,
      full_name_vowels: header.overallVowelReduction,
      first_name: header.wordReductions[0]?.totalTrail || "",
      ultimate_goal: header.ugTrail,
    },
  };
}

export function buildMeaningKeys(chart: ReturnType<typeof buildChartContext>) {
  const keys = [
    `personal_year:${chart.numbers.personal_year}`,
    `personal_month:${chart.numbers.personal_year}:${chart.current.month_name}`,
    `name_full:${chart.numbers.full_name_number}`,
    `name_first:${chart.numbers.first_name_number}`,
    `year_essence:${chart.numbers.essence}`,
  ];
  return [...new Set(keys)];
}

export function buildDeterministicSnapshot(chart: ReturnType<typeof buildChartContext>) {
  return {
    identity_core: [
      `${chart.profileLabel} carries a Full Name ${chart.numbers.full_name_number} pattern and a First Name ${chart.numbers.first_name_number} pattern.`,
      `The broader life aim currently maps to Ultimate Goal ${chart.numbers.ultimate_goal}.`,
    ],
    strengths: [
      `Personal Year ${chart.numbers.personal_year} gives the main yearly tone.`,
      `Essence ${chart.numbers.essence} adds the deeper inner vibration active now.`,
    ],
    challenges: [
      `Monthly energy is filtered through Personal Month ${chart.numbers.personal_month} and Monthly COM ${chart.numbers.monthly_com}.`,
    ],
    emotional_patterns: [
      `The current cycle blend is PY ${chart.numbers.personal_year}, PM ${chart.numbers.personal_month}, ESS ${chart.numbers.essence}, and COM ${chart.numbers.yearly_com}.`,
    ],
    current_life_season: `The person is in Personal Year ${chart.numbers.personal_year} and Personal Month ${chart.numbers.personal_month} during ${chart.current.month_name} ${chart.current.year}.`,
    best_actions_now: [
      "Use the chart numbers plus the retrieved meanings before giving advice.",
      "Speak to current timing first, then tie it back to deeper identity.",
    ],
    communication_style: "Warm, grounded, direct, and personalized rather than generic.",
    evidence_map: {
      personal_year: chart.numbers.personal_year,
      personal_month: chart.numbers.personal_month,
      essence: chart.numbers.essence,
      yearly_com: chart.numbers.yearly_com,
      full_name_number: chart.numbers.full_name_number,
      first_name_number: chart.numbers.first_name_number,
      ultimate_goal: chart.numbers.ultimate_goal,
    },
  };
}

export function estimateTokens(text: string) {
  return Math.max(1, Math.ceil(String(text || "").length / 4));
}
