import type { ModerationMetadata } from "@/types/database";

export interface ModerationResult {
  flagged: boolean;
  initialStatus: "APPROVED" | "FLAGGED";
  reasons: string[];
  metadata: ModerationMetadata;
  normalizedText: string;
}

const LEET_MAP: Record<string, string> = {
  "4": "a",
  "@": "a",
  "3": "e",
  "1": "i",
  "!": "i",
  "|": "i",
  "0": "o",
  "5": "s",
  "$": "s",
  "7": "t",
  "+": "t",
  "8": "b",
  "9": "g",
  "6": "g",
};

const PROFANITY_AND_VULGAR_TERMS = [
  "anjing",
  "anjir",
  "anjay",
  "anjrit",
  "babi",
  "bangsat",
  "bajingan",
  "brengsek",
  "kampret",
  "keparat",
  "kontol",
  "memek",
  "ngentot",
  "entot",
  "jembut",
  "pepek",
  "perek",
  "pelacur",
  "lonte",
  "sundal",
  "jablay",
  "pecun",
  "tolol",
  "goblok",
  "goblog",
  "idiot",
  "bego",
  "dongok",
  "tai",
  "taik",
  "berak",
  "asu",
  "jancok",
  "jancuk",
  "cuk",
  "cok",
  "pantek",
  "pukimak",
  "kimak",
  "ngaceng",
  "bokep",
  "porno",
  "colmek",
  "coli",
  "masturbasi",
  "fuck",
  "fucking",
  "shit",
  "bitch",
  "asshole",
  "bastard",
  "dick",
  "pussy",
  "whore",
  "slut",
  "motherfucker",
];

const HATE_AND_HARASSMENT_TERMS = [
  "kafir",
  "murtad",
  "sesat",
  "penista",
  "cina babi",
  "pribumi",
  "nigga",
  "nigger",
  "faggot",
  "bencong",
  "banci",
  "retard",
  "cacat",
  "gila lu",
  "sampah masyarakat",
  "gak berguna",
  "ga berguna",
  "gak laku",
  "muka jelek",
  "gendut banget",
  "bau badan",
];

const THREAT_PATTERNS: RegExp[] = [
  /\b(bunuh|matiin|habisi|bacok|tusuk|gebuk|hajar|siksa|culik)\b/i,
  /\b(mati\s*(aja|saja|lu|lo|kamu|kau))\b/i,
  /\b(bunuh\s*diri|kys|kill\s*yourself)\b/i,
  /\b(awas\s*(lu|lo|kamu|kau)\s*(ya|nanti|pulang))\b/i,
  /\b(ancam|teror|ledakkan|bom)\b/i,
];

const PERSONAL_ATTACK_PATTERNS: RegExp[] = [
  /\b(dasar|emang|memang)\s+(lu|lo|kamu|kau|dia)\s+(bodoh|tolol|goblok|bego|munafik|jelek|murahan|sok|sampah)\b/i,
  /\b(lu|lo|kamu|kau)\s+(tu|tuh|itu)?\s*(bodoh|tolol|goblok|bego|jelek|murahan|penjilat|munafik|sampah)\b/i,
  /\b(najis|jijik|muak)\s+(sama|lihat|liat|banget\s+sama)\s+/i,
  /\b(pelakor|pebinor|pemanfaatan|tukang\s+tikung|penipu)\b/i,
];

const SPAM_PATTERNS: Array<{ pattern: RegExp; label: string }> = [
  { pattern: /(https?:\/\/|www\.|[a-z0-9-]+\.(com|net|org|id|xyz|site|online|vip)\b)/i, label: "Mengandung tautan/URL" },
  { pattern: /\b(slot|gacor|maxwin|judol|judi\s*online|togel|sbobet|zeus|pragmatic|pinjol|dana\s*kaget)\b/i, label: "Terindikasi promosi judi/pinjol/spam" },
  { pattern: /\b(open\s*bo|vcs|bo\s*murah|jual\s*followers|joki\s*tugas)\b/i, label: "Terindikasi spam komersial/tidak pantas" },
  { pattern: /(\+?62|08)[0-9\-\s]{8,14}/, label: "Mengandung nomor telepon/WhatsApp" },
];

export function normalizeModerationText(input: string): string {
  const withoutInvisible = input
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

  const deLeeted = withoutInvisible
    .split("")
    .map((ch) => LEET_MAP[ch] ?? ch)
    .join("");

  // Collapse 3+ repeated characters to 1 (e.g., "anjingggg" -> "anjing")
  const collapsedRepeats = deLeeted.replace(/(.)\1{2,}/g, "$1");

  // Replace non-alphanumeric separators with spaces and collapse whitespace
  return collapsedRepeats.replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildCompactVersion(normalized: string): string {
  // Catch obfuscated words like "b a j i n g a n" -> "bajingan"
  return normalized.replace(/\b([a-z0-9])\s+(?=[a-z0-9]\b)/g, "$1");
}

export function evaluateMessageModeration(params: {
  senderName: string;
  recipientName: string;
  message: string;
  customBlockedWords?: string[];
  autoModerationEnabled?: boolean;
}): ModerationResult {
  const combinedRaw = `${params.senderName} ${params.recipientName} ${params.message}`;
  const normalized = normalizeModerationText(combinedRaw);
  const compact = buildCompactVersion(normalized);

  if (params.autoModerationEnabled === false) {
    return {
      flagged: false,
      initialStatus: "APPROVED",
      reasons: [],
      normalizedText: normalized,
      metadata: {
        score: 0,
        categories: [],
        matchedTerms: [],
        normalizedLength: normalized.length,
        checkedAt: new Date().toISOString(),
      },
    };
  }

  const reasons: string[] = [];
  const categories = new Set<string>();
  const matchedTerms = new Set<string>();
  let score = 0;

  const checkWordList = (
    terms: string[],
    category: string,
    reasonLabel: string,
    weight: number
  ) => {
    for (const rawTerm of terms) {
      const term = normalizeModerationText(rawTerm);
      if (!term) continue;
      const re = new RegExp(`\\b${escapeRegExp(term)}\\b`, "i");
      if (re.test(normalized) || re.test(compact)) {
        categories.add(category);
        matchedTerms.add(term);
        score += weight;
        if (!reasons.includes(reasonLabel)) {
          reasons.push(reasonLabel);
        }
      }
    }
  };

  checkWordList(
    PROFANITY_AND_VULGAR_TERMS,
    "profanity_vulgar",
    "Terdeteksi kata kasar, makian, atau vulgar",
    45
  );

  checkWordList(
    HATE_AND_HARASSMENT_TERMS,
    "hate_harassment",
    "Terindikasi ujaran kebencian, SARA, atau penghinaan",
    50
  );

  if (params.customBlockedWords && params.customBlockedWords.length > 0) {
    checkWordList(
      params.customBlockedWords,
      "custom_blocked",
      "Mengandung kata yang diblokir panitia",
      40
    );
  }

  for (const threatRe of THREAT_PATTERNS) {
    const match = normalized.match(threatRe) || compact.match(threatRe);
    if (match) {
      categories.add("threat");
      matchedTerms.add(match[0]);
      score += 65;
      if (!reasons.includes("Terindikasi ancaman atau ajakan kekerasan")) {
        reasons.push("Terindikasi ancaman atau ajakan kekerasan");
      }
    }
  }

  for (const attackRe of PERSONAL_ATTACK_PATTERNS) {
    const match = normalized.match(attackRe) || compact.match(attackRe);
    if (match) {
      categories.add("personal_attack");
      matchedTerms.add(match[0]);
      score += 50;
      if (!reasons.includes("Terindikasi pesan menyerang atau merendahkan individu")) {
        reasons.push("Terindikasi pesan menyerang atau merendahkan individu");
      }
    }
  }

  for (const spam of SPAM_PATTERNS) {
    const match = params.message.match(spam.pattern) || combinedRaw.match(spam.pattern);
    if (match) {
      categories.add("spam");
      matchedTerms.add(match[0].slice(0, 32));
      score += 40;
      if (!reasons.includes(spam.label)) {
        reasons.push(spam.label);
      }
    }
  }

  // Excessive repeated character spam e.g. "aaaaaaaaaaaa"
  if (/(.)\1{9,}/.test(params.message)) {
    categories.add("spam");
    score += 30;
    reasons.push("Terindikasi pengulangan karakter berlebihan (spam)");
  }

  // Excessive ALL CAPS shouting on long messages
  const lettersOnly = params.message.replace(/[^a-zA-Z]/g, "");
  if (lettersOnly.length >= 25) {
    const upperCount = (params.message.match(/[A-Z]/g) || []).length;
    if (upperCount / lettersOnly.length > 0.85) {
      categories.add("caps_spam");
      score += 20;
      reasons.push("Penggunaan huruf kapital berlebihan");
    }
  }

  const flagged = score >= 30 || reasons.length > 0;

  return {
    flagged,
    initialStatus: flagged ? "FLAGGED" : "APPROVED",
    reasons,
    normalizedText: normalized,
    metadata: {
      score: Math.min(100, score),
      categories: Array.from(categories),
      matchedTerms: Array.from(matchedTerms),
      normalizedLength: normalized.length,
      checkedAt: new Date().toISOString(),
    },
  };
}
