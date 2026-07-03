// Demo profiles loaded by `npm run seed`. Their subs are namespaced with
// "seed|" so reseeding never touches real (Auth0) accounts. Coordinates are
// hardcoded (city centers) so seeding never hits the geocoder.

export const seedUsers = [
  { sub: "seed|maya", name: "Maya", birthDate: "1997-08-05", avatar: "🌻", city: "São Paulo, SP", location: { lat: -23.55, lng: -46.63 }, bio: "Leonina com orgulho. Procuro alguém que aguente meu brilho (e minhas playlists).", quizAnswers: [0, 1, 0, 1, 0, 2, 1, 0] },
  { sub: "seed|alex", name: "Alex", birthDate: "1994-03-12", avatar: "🌊", city: "Florianópolis, SC", location: { lat: -27.59, lng: -48.55 }, bio: "Pisciano, escritor nas horas vagas. Acredito que todo mundo tem uma constelação favorita.", quizAnswers: [0, 0, 0, 3, 1, 0, 1, 1] },
  { sub: "seed|sam", name: "Sam", birthDate: "1998-06-01", avatar: "⚡", city: "Belo Horizonte, MG", location: { lat: -19.92, lng: -43.94 }, bio: "Geminiano: sim, somos dois. Os dois querem te conhecer.", quizAnswers: [3, 1, 1, 1, 3, 2, 2, 0] },
  { sub: "seed|rio", name: "Rio", birthDate: "1995-10-10", avatar: "🌈", city: "Rio de Janeiro, RJ", location: { lat: -22.91, lng: -43.17 }, bio: "Libriano indeciso, mas de você eu ia gostar com certeza.", quizAnswers: [2, 1, 0, 2, 0, 1, 1, 3] },
  { sub: "seed|kai", name: "Kai", birthDate: "1996-12-02", avatar: "🔥", city: "Curitiba, PR", location: { lat: -25.43, lng: -49.27 }, bio: "Sagitariano. Minha mala está sempre meio pronta — vem junto?", quizAnswers: [3, 2, 3, 2, 3, 3, 2, 0] },
  { sub: "seed|nia", name: "Nia", birthDate: "1999-11-08", avatar: "🌙", city: "Salvador, BA", location: { lat: -12.97, lng: -38.5 }, bio: "Escorpiana. Intensa? Prefiro 'comprometida com o momento'.", quizAnswers: [1, 0, 2, 3, 1, 3, 0, 2] },
  { sub: "seed|zora", name: "Zora", birthDate: "1993-01-25", avatar: "💫", city: "Recife, PE", location: { lat: -8.05, lng: -34.9 }, bio: "Aquariana clássica: te amo, mas preciso do meu espaço sideral.", quizAnswers: [1, 3, 3, 3, 1, 0, 2, 3] },
  { sub: "seed|luan", name: "Luan", birthDate: "1997-04-30", avatar: "🍀", city: "Porto Alegre, RS", location: { lat: -30.03, lng: -51.23 }, bio: "Taurino: paciente, teimoso e ótimo cozinheiro. Dois desses são qualidades.", quizAnswers: [2, 0, 0, 0, 1, 1, 0, 2] },
  { sub: "seed|bia", name: "Bia", birthDate: "1998-07-08", avatar: "🌸", city: "Fortaleza, CE", location: { lat: -3.72, lng: -38.54 }, bio: "Canceriana. Sim, eu choro em comercial de margarina. Não, não vou mudar.", quizAnswers: [0, 0, 0, 0, 1, 1, 1, 0] },
  { sub: "seed|theo", name: "Théo", birthDate: "1995-09-14", avatar: "🌟", city: "Brasília, DF", location: { lat: -15.79, lng: -47.88 }, bio: "Virginiano organizando o caos desde 1995. Meu amor tem planilha.", quizAnswers: [0, 3, 0, 3, 0, 0, 0, 2] },
  { sub: "seed|iara", name: "Iara", birthDate: "1996-02-27", avatar: "🦋", city: "Manaus, AM", location: { lat: -3.1, lng: -60.02 }, bio: "Pisciana sonhadora. Se você também acha que sereia existe, dá match.", quizAnswers: [3, 2, 2, 2, 2, 3, 3, 0] },
  { sub: "seed|davi", name: "Davi", birthDate: "1994-05-19", avatar: "☀️", city: "Goiânia, GO", location: { lat: -16.68, lng: -49.25 }, bio: "Taurino raiz: churrasco no domingo e abraço apertado. Simples assim.", quizAnswers: [1, 1, 1, 1, 3, 2, 1, 1] },
  { sub: "seed|lara", name: "Lara", birthDate: "2000-04-02", avatar: "🌋", city: "Vitória, ES", location: { lat: -20.32, lng: -40.34 }, bio: "Ariana. Primeiro eu faço, depois eu penso, e no fim dá certo.", quizAnswers: [3, 1, 2, 1, 0, 3, 2, 0] },
  { sub: "seed|enzo", name: "Enzo", birthDate: "1992-12-28", avatar: "🏔", city: "Campinas, SP", location: { lat: -22.91, lng: -47.06 }, bio: "Capricorniano workaholic em recuperação. Aceito ajuda para procrastinar.", quizAnswers: [0, 0, 0, 3, 1, 0, 0, 2] },
  { sub: "seed|nina", name: "Nina", birthDate: "1999-09-30", avatar: "🎈", city: "Natal, RN", location: { lat: -5.79, lng: -35.21 }, bio: "Libriana. Meu superpoder é escolher o filme em menos de uma hora. Às vezes.", quizAnswers: [2, 1, 1, 1, 0, 2, 1, 3] },
  { sub: "seed|caio", name: "Caio", birthDate: "1996-07-29", avatar: "🎸", city: "Belém, PA", location: { lat: -1.46, lng: -48.5 }, bio: "Leonino tocando violão na praia esperando você aparecer na plateia.", quizAnswers: [1, 1, 2, 2, 3, 2, 2, 0] },
];
