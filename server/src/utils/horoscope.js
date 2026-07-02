// Deterministic daily horoscope generator (pt-BR). Same (sign, date) always
// produces the same message. Mirrored in src/utils/horoscope.js on the client.

import seedrandom from "seedrandom";

const ABERTURAS = [
  "Vênus cruza a sua casa dos encontros hoje —",
  "Mercúrio limpa o ar entre você e alguém especial —",
  "A Lua cresce no seu setor do romance —",
  "Marte empresta coragem ao seu coração —",
  "O Sol ilumina conversas que estavam no escuro —",
  "Júpiter abre uma porta inesperada no seu dia —",
  "Netuno deixa tudo um pouco mais poético hoje —",
  "Saturno pede calma, mas não pede silêncio —",
  "A maré astral favorece começos —",
  "Plutão remexe sentimentos guardados —",
  "As estrelas conspiram a seu favor esta noite —",
  "Um alinhamento raro toca o seu signo hoje —",
];

const CONSELHOS = [
  "aquela conversa que você vem adiando vai correr melhor do que imagina. Diga a verdade. 💜",
  "responda a mensagem que você deixou em aberto. O momento é agora. ✨",
  "um elogio sincero abre mais portas que mil indiretas. 🌙",
  "escute mais do que fala — alguém quer muito ser ouvido por você. 💫",
  "não interprete o silêncio como desinteresse. Pergunte. 🌟",
  "dê o primeiro passo. As estrelas cuidam do segundo. 💜",
  "quem é do seu passado não precisa ser do seu futuro. Olhe para frente. 🌅",
  "a honestidade desarmada vale mais que o charme ensaiado. ✨",
  "aceite o convite, mesmo sem saber onde vai dar. 🌙",
  "o seu jeito de sempre é exatamente o que alguém procura hoje. 💫",
  "escreva a primeira mensagem sem revisar dez vezes. Espontaneidade atrai. 🌟",
  "deixe alguém novo entrar na conversa — e talvez na semana. 💜",
];

export const dailyHoroscope = (signId, dateStr) => {
  const rand = seedrandom(`${signId}:${dateStr}`);
  const abertura = ABERTURAS[Math.floor(rand() * ABERTURAS.length)];
  const conselho = CONSELHOS[Math.floor(rand() * CONSELHOS.length)];
  return `${abertura} ${conselho}`;
};

// Server-local date as YYYY-MM-DD — the boundary for "a new reading".
export const todayISO = () => {
  const d = new Date();
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};
