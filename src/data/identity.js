// Gender + orientation options (Tinder-style). Ids mirror
// server/src/utils/identity.js — keep the two in sync.

export const GENEROS = [
  { id: "homem", label: "Homem" },
  { id: "mulher", label: "Mulher" },
  { id: "nao_binario", label: "Não-binário" },
];

export const MOSTRAR_ME = [
  { id: "homens", label: "Homens" },
  { id: "mulheres", label: "Mulheres" },
  { id: "todos", label: "Todos" },
];

export const ORIENTACOES = [
  { id: "hetero", label: "Hétero" },
  { id: "gay", label: "Gay" },
  { id: "lesbica", label: "Lésbica" },
  { id: "bissexual", label: "Bissexual" },
  { id: "assexual", label: "Assexual" },
  { id: "demissexual", label: "Demissexual" },
  { id: "pansexual", label: "Pansexual" },
  { id: "queer", label: "Queer" },
  { id: "questionando", label: "Questionando" },
];

export const MAX_ORIENTACOES = 3;

const label = (list) => (id) => list.find((o) => o.id === id)?.label ?? id;
export const generoLabel = label(GENEROS);
export const orientacaoLabel = label(ORIENTACOES);
