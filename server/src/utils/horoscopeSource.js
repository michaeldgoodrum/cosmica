// Where the daily horoscope text comes from: our own `horoscopes` collection
// first; on a miss for today, a free public API (Ohmanda), translated to
// pt-BR (MyMemory) before storing; and the local deterministic generator as
// the offline fallback. The API only publishes each day's text on the day, so
// the collection accumulates a year of distinct messages as the app runs.

import { Horoscope } from "../models/Horoscope.js";
import { dailyHoroscope, todayISO } from "./horoscope.js";

// The API expects English sign names; our ids are pt-BR.
const SIGN_EN = {
  aries: "aries",
  touro: "taurus",
  gemeos: "gemini",
  cancer: "cancer",
  leao: "leo",
  virgem: "virgo",
  libra: "libra",
  escorpiao: "scorpio",
  sagitario: "sagittarius",
  capricornio: "capricorn",
  aquario: "aquarius",
  peixes: "pisces",
};

// Env is read per call so tests can point at stub servers.
const apiUrl = () =>
  process.env.HOROSCOPE_API_URL || "https://ohmanda.com/api/horoscope";
const translateUrl = () =>
  process.env.TRANSLATE_API_URL || "https://api.mymemory.translated.net/get";
const remoteEnabled = () => process.env.HOROSCOPE_REMOTE !== "off";

const fetchJSON = async (url) => {
  const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
};

// MyMemory caps each request at 500 chars — split on sentence boundaries.
const chunkSentences = (text, max = 450) => {
  const sentences = text.match(/[^.!?]+[.!?]*\s*/g) || [text];
  const chunks = [];
  let current = "";
  for (const sentence of sentences) {
    if (current && current.length + sentence.length > max) {
      chunks.push(current);
      current = "";
    }
    current += sentence;
    while (current.length > max) {
      chunks.push(current.slice(0, max));
      current = current.slice(max);
    }
  }
  if (current.trim()) chunks.push(current);
  return chunks;
};

export const translateToPt = async (text) => {
  const email = process.env.MYMEMORY_EMAIL;
  const translated = [];
  for (const chunk of chunkSentences(text)) {
    const params = new URLSearchParams({ q: chunk, langpair: "en|pt-BR" });
    if (email) params.set("de", email); // raises the free daily quota
    const data = await fetchJSON(`${translateUrl()}?${params}`);
    const out = data?.responseData?.translatedText;
    if (String(data?.responseStatus) !== "200" || !out) {
      throw new Error("Translation failed");
    }
    translated.push(out);
  }
  return translated.join(" ").replace(/\s+/g, " ").trim();
};

const fetchRemoteHoroscope = async (signId) => {
  const data = await fetchJSON(`${apiUrl()}/${SIGN_EN[signId]}/`);
  if (!data?.horoscope) throw new Error("Empty horoscope");
  return translateToPt(data.horoscope);
};

// Returns the message of the day for a sign, creating it on first request.
// The API only serves "today", so other dates go straight to the generator.
export const getOrCreateHoroscope = async (signId, date) => {
  const existing = await Horoscope.findOne({ sign: signId, date });
  if (existing) return existing;

  let text = null;
  let source = "local";
  if (remoteEnabled() && date === todayISO()) {
    try {
      text = await fetchRemoteHoroscope(signId);
      source = "api";
    } catch {
      // API or translation down — the local generator keeps the day going.
    }
  }
  if (!text) text = dailyHoroscope(signId, date);

  try {
    return await Horoscope.create({ sign: signId, date, text, source });
  } catch (err) {
    // Unique index race (two requests at midnight) — reuse the winner's doc.
    if (err.code !== 11000) throw err;
    return Horoscope.findOne({ sign: signId, date });
  }
};
