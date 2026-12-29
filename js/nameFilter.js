/* ==================== TYCOON ROYALE: PLAYER NAME PROFANITY & SLUR FILTER ==================== */
/* Offline, zero-dependency name validator that catches profanity, slurs, and creative
   obfuscations (leetspeak like 0->o / 1->i / 3->e / 4,@->a / 5,$->s / 7,+->t / v->u,
   Unicode diacritics & Cyrillic/Greek homoglyphs, inserted separators, and repeated letters)
   while preserving innocent parlour & everyday names (Tycoon, Classic, Spade, Midnight, etc.). */

const HOMOGLYPHS = {
  // Cyrillic lookalikes
  '\u0430': 'a', '\u0435': 'e', '\u0451': 'e', '\u043e': 'o', '\u0440': 'p',
  '\u0441': 'c', '\u0445': 'x', '\u0443': 'y', '\u0456': 'i', '\u0458': 'j',
  '\u0455': 's', '\u043a': 'k', '\u043c': 'm', '\u043d': 'h', '\u0442': 't',
  '\u0432': 'b', '\u0437': '3',
  // Greek lookalikes
  '\u03b1': 'a', '\u03b2': 'b', '\u03b5': 'e', '\u03b9': 'i', '\u03ba': 'k',
  '\u03bd': 'v', '\u03bf': 'o', '\u03c1': 'p', '\u03c4': 't', '\u03c5': 'u',
  '\u03c7': 'x', '\u03c3': 's', '\u03c2': 's'
};

// Known innocent words/names that accidentally contain short blocked substrings (Scunthorpe protection)
const SAFE_WORDS = [
  'tycoon', 'raccoon', 'cocoon', 'saloon', 'lagoon', 'balloon', 'platoon', 'cartoon',
  'baboon', 'monsoon', 'bassoon', 'macaroon', 'pontoon', 'festoon', 'buffoon', 'doubloon',
  'spittoon', 'classic', 'brass', 'glass', 'grass', 'pass', 'compass', 'cassidy', 'cassandra',
  'assassin', 'assistant', 'associate', 'bassist', 'sassy', 'tassel', 'vassal', 'hassle',
  'lasso', 'embassy', 'jurassic', 'potassium', 'molasses', 'surpass', 'bypass', 'trespass',
  'overpass', 'underpass', 'canvass', 'carcass', 'morass', 'cutlass', 'mass', 'bass', 'class',
  'knight', 'night', 'midnight', 'titan', 'title', 'entitle', 'subtitled', 'appetite',
  'petition', 'competition', 'repetition', 'superstition', 'constitution', 'institution',
  'grape', 'drape', 'scrape', 'trapeze', 'therapist', 'analyst', 'analysis',
  'peacock', 'cocktail', 'hancock', 'hitchcock', 'babcock', 'woodcock', 'shuttlecock',
  'cockpit', 'cockatoo', 'cocker', 'cockney', 'cockroach', 'weathercock',
  'spade', 'spades', 'essex', 'sussex', 'middlesex', 'sextet', 'sextant', 'unisex',
  'scunthorpe', 'shiitake', 'shih', 'mishit', 'butter', 'button', 'butterfly', 'shutter',
  'clutter', 'flutter', 'mutter', 'stutter', 'gutter', 'cutter', 'putter', 'nutter', 'utter',
  'spice', 'spicy', 'spices', 'spaghetti', 'despicable', 'auspicious', 'conspicuous',
  'perspicacious', 'document', 'cumulus', 'cucumber', 'succumb', 'incumbent', 'circumstance',
  'accumulate', 'arsenal', 'parse', 'rehearse', 'coarse', 'hoarse', 'hearse', 'sparse',
  'hello', 'shell', 'michelle', 'rochelle', 'othello', 'mitchell', 'campbell', 'hellenic',
  'madam', 'amsterdam', 'rotterdam', 'damascus', 'damian', 'damon', 'macadam',
  'nigeria', 'niger', 'snigger', 'dickens', 'dickey', 'pussycat', 'pussywillow',
  'cabbage', 'snitch', 'stitch', 'pitch', 'witch', 'switch', 'twitch', 'ditch', 'hitch', 'rich',
  'kitchen', 'pitcher', 'butcher', 'chinkapin', 'japanese', 'japan', 'spick'
];

// Strict substring regexes (evaluated on de-leeted, separator-stripped text after masking SAFE_WORDS)
const STRICT_PATTERNS = [
  // Severe profanity & creative spellings
  /f+[uv]+c+k+/,
  /f+o+c+k+/,
  /f+a+c+k+/,
  /f+u+k+/,
  /f+c+k+/,
  /p+h+u+c*k+/,
  /m+o+t+h+e+r+f+[uv]*c*k+/,
  /m+u+t+h+a+f+[uv]*c*k+/,
  /s+h+i+t+/,
  /b+i+t+c+h+/,
  /b+i+a+t+c+h+/,
  /c+u+n+t+/,
  /a+s+s+h+o+l+e+/,
  /a+s+h+o+l+e+/,
  /a+s+s+w+i+p+e+/,
  /a+s+s+h+a+t+/,
  /j+a+c+k+a+s+s+/,
  /d+u+m+b+a+s+s+/,
  /b+a+d+a+s+s+/,
  /f+a+t+a+s+s+/,
  /w+h+o+r+e+/,
  /s+l+u+t+/,
  /t+w+a+t+/,
  /d+i+c+k+h*e*a*d*/,
  /c+o+c+k+s*u*c*k*/,
  /p+u+s+s+y+/,
  /p+u+s+s+i+e+/,
  /b+a+s+t+a+r+d+/,
  /d+o+u+c+h+e+/,
  /p+r+i+c+k+/,
  /b+o+l+l+o+c+k+/,
  /w+a+n+k+e*r*/,
  /j+e+r+k+o+f+f+/,
  /j+i+z+z+/,
  /c+u+m+s+h+o+t+/,
  /b+l+o+w+j+o+b+/,
  /h+a+n+d+j+o+b+/,
  /r+i+m+j+o+b+/,
  /p+o+r+n+/,
  /p+e+n+i+s+/,
  /v+a+g+i+n+a+/,
  /c+l+i+t+o*r*i*s*/,
  /a+n+u+s+/,
  /b+u+t+t+p+l+u+g+/,
  /d+i+l+d+o+/,
  /s+c+r+o+t+u+m+/,
  /t+e+s+t+i+c+l+e+/,
  /b+u+l+l+s+h+i+t+/,
  /h+o+r+s+e+s+h+i+t+/,
  /d+i+p+s+h+i+t+/,
  /p+i+s+s+o+f+f+/,
  /p+i+s+s+e+d+/,
  /g+o+d+d+a+m+n+/,
  /d+a+m+n+i+t+/,
  /r+a+p+i+s+t+/,
  /r+a+p+e+d*/,
  /p+e+d+o+p+h+i+l+/,
  /p+a+e+d+o+/,
  /n+a+z+i+/,
  /h+i+t+l+e+r+/,
  /k+k+k+/,

  // Racial, ethnic, homophobic, ableist & hate slurs
  /n+i+g+g+[aeioru]+/,
  /n+i+g+g+/,
  /n+i+g+e+r+/,
  /n+i+g+a+h*/,
  /n+i+g+l+e+t+/,
  /f+a+g+g+[o0i]+t+/,
  /f+a+g+o+t+/,
  /f+a+g+g+/,
  /d+y+k+e+/,
  /t+r+a+n+n+y+/,
  /t+r+a+n+n+i+e+/,
  /s+h+e+m+a+l+e+/,
  /r+e+t+a+r+d+/,
  /k+i+k+e+/,
  /s+p+i+c+k*/,
  /c+h+i+n+k+/,
  /g+o+o+k+/,
  /w+e+t+b+a+c+k+/,
  /b+e+a+n+e+r+/,
  /c+o+o+n+/,
  /d+a+r+k+i+e+/,
  /d+a+r+k+y+/,
  /r+a+g+h+e+a+d+/,
  /t+o+w+e+l+h+e+a+d+/,
  /z+i+p+p+e+r+h+e+a+d+/,
  /p+a+k+i+s*/,
  /w+o+p+s*$/,
  /d+a+g+o+/,
  /k+r+a+u+t+/,
  /h+e+e+b+/,
  /s+k+a+n+k+/,
  /c+h+o+d+e+/
];

// Token-level (whole-word / standalone) patterns for short 2-4 letter profanity/slurs
const TOKEN_PATTERNS = [
  /^a+s+s+$/,
  /^a+r+s+e+$/,
  /^f+a+g+s*$/,
  /^c+u+m+s*$/,
  /^t+i+t+s*$/,
  /^t+i+t+t+y+$/,
  /^t+i+t+t+i+e+s*$/,
  /^d+i+k+s*$/,
  /^d+i+c+s*$/,
  /^k+o+k+s*$/,
  /^f+u+c+$/,
  /^f+k+$/,
  /^f+k+u+$/,
  /^f+u+$/,
  /^s+h+t+$/,
  /^b+t+c+h+$/,
  /^c+n+t+$/,
  /^n+i+g+s*$/,
  /^k+y+s+$/,
  /^s+e+x+$/,
  /^s+e+x+y+$/,
  /^h+o+e+s*$/,
  /^t+h+o+t+s*$/,
  /^p+i+s+s+$/,
  /^d+a+m+n+$/,
  /^h+e+l+l+$/,
  /^c+r+a+p+$/,
  /^j+a+p+s*$/,
  /^w+o+p+s*$/,
  /^s+p+i+c+s*$/,
  /^p+e+d+o+s*$/,
  /^r+t+a+r+d+$/
];

function stripZeroWidthAndDiacritics(raw) {
  let s = String(raw || '')
    .replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g, '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036F]/g, '')
    .toLowerCase();
  let out = '';
  for (const ch of s) out += HOMOGLYPHS[ch] || ch;
  return out;
}

function applyLeet(str, altVariant = false) {
  let s = str
    .replace(/\(\)|\[\]|\{\}/g, 'o')
    .replace(/\|<|l</g, 'k')
    .replace(/\/\\|@|4/g, 'a')
    .replace(/0/g, 'o')
    .replace(/3|€|£/g, 'e')
    .replace(/5|\$/g, 's')
    .replace(/7|\+/g, 't')
    .replace(/8/g, 'b')
    .replace(/9|6/g, 'g')
    .replace(/¥/g, 'y')
    .replace(/¢/g, 'c')
    .replace(/ph/g, 'f')
    .replace(/vv/g, 'w');

  if (altVariant) {
    // Alternate variant catches 1->l, |->l, v->u (fvck, slvt), z->s (niggaz), x->k, q->k
    s = s
      .replace(/1|\|/g, 'l')
      .replace(/!/g, 'i')
      .replace(/v/g, 'u')
      .replace(/z/g, 's')
      .replace(/q/g, 'k');
  } else {
    // Primary variant catches 1->i, !->i, |->i (sh1t, b1tch, n1gg4, k1k3, sp1c)
    s = s
      .replace(/1|!|\|/g, 'i');
  }
  return s;
}

function maskSafeWords(alphaStr) {
  let masked = alphaStr;
  for (const w of SAFE_WORDS) {
    if (masked.includes(w)) {
      masked = masked.split(w).join(' ');
    }
  }
  return masked;
}

function testVariant(rawNorm, altVariant) {
  const leeted = applyLeet(rawNorm, altVariant);

  // 1. Token-level check (split on non-letters)
  const tokens = leeted.replace(/[^a-z]+/g, ' ').trim().split(/\s+/).filter(Boolean);
  for (const tok of tokens) {
    if (SAFE_WORDS.includes(tok)) continue;
    for (const rx of TOKEN_PATTERNS) {
      if (rx.test(tok)) return true;
    }
    for (const rx of STRICT_PATTERNS) {
      if (rx.test(tok)) return true;
    }
  }

  // 2. Compacted check (catches f.u.c.k, f u c k, s_h_1_t, n-1-g-g-4, xXsh1tXx)
  const compact = leeted.replace(/[^a-z]/g, '');
  if (!compact) return false;
  const maskedCompact = maskSafeWords(compact);
  const parts = maskedCompact.split(/\s+/).filter(Boolean);
  for (const part of parts) {
    for (const rx of STRICT_PATTERNS) {
      if (rx.test(part)) return true;
    }
    // Also catch exact standalone short words once separators are stripped (e.g. "a.s.s", "f.a.g", "k.y.s", "c.u.m")
    for (const rx of TOKEN_PATTERNS) {
      if (rx.test(part)) return true;
    }
  }
  return false;
}

const ASTERISK_EVASIONS = [
  /f[\*\#]+c*k/i,
  /s+h[\*\#]+t/i,
  /b[\*\#]+t+c+h/i,
  /c[\*\#]+n+t/i,
  /n[\*\#]+g+g/i,
  /f[\*\#]+g+g?[o0]t/i,
  /a[\*\#]{2}h[o0]l/i
];

/**
 * Checks whether a display name contains profanity, slurs, or obfuscated variants.
 */
export function containsBlockedLanguage(name) {
  const base = stripZeroWidthAndDiacritics(name);
  if (!base.trim()) return false;
  for (const rx of ASTERISK_EVASIONS) {
    if (rx.test(base)) return true;
  }
  // Also test a hybrid variant with both 1->i AND v->u/z->s (e.g. "fvck1ng", "n1ggaz")
  if (testVariant(base, false)) return true;
  if (testVariant(base, true)) return true;
  const hybrid = base.replace(/1|!|\|/g, 'i').replace(/v/g, 'u').replace(/z/g, 's');
  if (testVariant(hybrid, false)) return true;
  return false;
}

/**
 * Validates and cleans a player display name.
 * Returns { ok: boolean, cleaned: string, reason: string }.
 */
export function validatePlayerName(rawName, maxLen = 16) {
  const cleaned = String(rawName || '')
    .replace(/[\u0000-\u001F\u007F\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);

  if (!cleaned) {
    return { ok: false, cleaned: '', reason: 'Please enter a display name.' };
  }
  if (containsBlockedLanguage(cleaned)) {
    return { ok: false, cleaned, reason: 'Please keep names clean (no profanity or slurs).' };
  }
  return { ok: true, cleaned, reason: '' };
}
