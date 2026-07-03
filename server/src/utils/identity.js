// Gender + orientation, Tinder-style: gender and the "show me" preference
// drive matching (mutually — each side's preference must accept the other's
// gender); sexual orientation is identity shown on the profile behind an
// opt-out toggle, never a match filter.

export const GENDERS = ["homem", "mulher", "nao_binario"];
export const SHOW_ME = ["homens", "mulheres", "todos"];
export const ORIENTATIONS = [
  "hetero",
  "gay",
  "lesbica",
  "bissexual",
  "assexual",
  "demissexual",
  "pansexual",
  "queer",
  "questionando",
];
export const MAX_ORIENTATIONS = 3;

const WANTED_GENDER = { homens: "homem", mulheres: "mulher" };

// Fail open on missing data so pre-feature profiles keep matching:
// no preference (or "todos") accepts everyone, and an unset gender is
// never filtered out.
const accepts = (viewer, other) => {
  const wanted = WANTED_GENDER[viewer.showMe];
  return !wanted || !other.gender || other.gender === wanted;
};

export const genderCompatible = (a, b) => accepts(a, b) && accepts(b, a);
