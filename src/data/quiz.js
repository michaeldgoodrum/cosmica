// The questionnaire — the core of the matching algorithm. Answers are stored
// as option indexes; compatibility counts how many answers two people share.

export const QUIZ_QUESTIONS = [
  {
    id: "encontro",
    pergunta: "Um primeiro encontro perfeito é...",
    opcoes: [
      "Um café tranquilo e conversa longa",
      "Um rolê ao ar livre",
      "Jantar caprichado",
      "Algo inesperado e espontâneo",
    ],
  },
  {
    id: "energia",
    pergunta: "Como você recarrega as energias?",
    opcoes: [
      "No meu canto, em paz",
      "Com meus amigos",
      "Na natureza",
      "Criando algo novo",
    ],
  },
  {
    id: "relacao",
    pergunta: "O que não pode faltar numa relação?",
    opcoes: ["Confiança", "Humor", "Paixão", "Liberdade"],
  },
  {
    id: "fds",
    pergunta: "Seu fim de semana ideal tem...",
    opcoes: [
      "Preguiça e séries",
      "Festa e gente nova",
      "Trilha ou praia",
      "Um bom livro e silêncio",
    ],
  },
  {
    id: "conflito",
    pergunta: "Em um conflito, você...",
    opcoes: [
      "Conversa na hora",
      "Precisa de um tempo para pensar",
      "Evita ao máximo",
      "Resolve com humor",
    ],
  },
  {
    id: "atracao",
    pergunta: "O que mais te atrai em alguém?",
    opcoes: ["Inteligência", "Gentileza", "Senso de humor", "Mistério"],
  },
  {
    id: "planos",
    pergunta: "Planos ou improviso?",
    opcoes: [
      "Tudo planejado",
      "Um roteiro flexível",
      "Total improviso",
      "Depende da lua 😄",
    ],
  },
  {
    id: "primeira-vista",
    pergunta: "Você acredita em amor à primeira vista?",
    opcoes: [
      "Com certeza",
      "Talvez, se os astros ajudarem",
      "Prefiro construir com o tempo",
      "Acredito em conexão, não em pressa",
    ],
  },
];

// Emoji options for the profile "photo"
export const AVATARES = ["🌟", "🌙", "☀️", "🌈", "🦋", "🌻", "🌊", "🔥", "🍀", "💫", "🌸", "⚡"];
