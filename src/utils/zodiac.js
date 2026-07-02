// Zodiac reference data + sign math. Mirrored in server/src/utils/zodiac.js —
// keep the two in sync so placeholder scores match the live API.

export const SIGNS = [
  { id: "aries", nome: "Áries", symbol: "♈", element: "fogo" },
  { id: "touro", nome: "Touro", symbol: "♉", element: "terra" },
  { id: "gemeos", nome: "Gêmeos", symbol: "♊", element: "ar" },
  { id: "cancer", nome: "Câncer", symbol: "♋", element: "agua" },
  { id: "leao", nome: "Leão", symbol: "♌", element: "fogo" },
  { id: "virgem", nome: "Virgem", symbol: "♍", element: "terra" },
  { id: "libra", nome: "Libra", symbol: "♎", element: "ar" },
  { id: "escorpiao", nome: "Escorpião", symbol: "♏", element: "agua" },
  { id: "sagitario", nome: "Sagitário", symbol: "♐", element: "fogo" },
  { id: "capricornio", nome: "Capricórnio", symbol: "♑", element: "terra" },
  { id: "aquario", nome: "Aquário", symbol: "♒", element: "ar" },
  { id: "peixes", nome: "Peixes", symbol: "♓", element: "agua" },
];

export const signById = (id) => SIGNS.find((s) => s.id === id) || null;

// Sign boundaries as month*100 + day, [start, end] inclusive.
const RANGES = [
  ["aries", 321, 419],
  ["touro", 420, 520],
  ["gemeos", 521, 620],
  ["cancer", 621, 722],
  ["leao", 723, 822],
  ["virgem", 823, 922],
  ["libra", 923, 1022],
  ["escorpiao", 1023, 1121],
  ["sagitario", 1122, 1221],
  ["aquario", 120, 218],
  ["peixes", 219, 320],
];

// Accepts "YYYY-MM-DD" (parsed without timezone surprises) or a Date.
export const signFromDate = (date) => {
  let month, day;
  if (typeof date === "string") {
    const [, m, d] = date.split("-").map(Number);
    month = m;
    day = d;
  } else {
    month = date.getMonth() + 1;
    day = date.getDate();
  }
  const md = month * 100 + day;
  for (const [id, start, end] of RANGES) {
    if (md >= start && md <= end) return id;
  }
  return "capricornio"; // wraps the year boundary (22/12 – 19/01)
};

// Affinity between elements, 0..1. Classic astrology: fire+air and
// earth+water feed each other; same element understands each other.
const ELEMENT_AFFINITY = {
  "fogo:ar": 0.95,
  "terra:agua": 0.95,
  "fogo:fogo": 0.85,
  "terra:terra": 0.85,
  "ar:ar": 0.85,
  "agua:agua": 0.85,
  "ar:agua": 0.65,
  "fogo:terra": 0.55,
  "ar:terra": 0.5,
  "fogo:agua": 0.45,
};

export const elementAffinity = (a, b) =>
  ELEMENT_AFFINITY[`${a}:${b}`] ?? ELEMENT_AFFINITY[`${b}:${a}`] ?? 0.5;
