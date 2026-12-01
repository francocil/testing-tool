// ============================================================
//  SPELLCHECK SERVICE - IN-APP HUNSPELL SPANISH DICTIONARY
// ============================================================

import nspell from "nspell";

let spellerInstance = null;
let loadingPromise = null;

// Lista de palabras técnicas y de dominio permitidas en el sistema
const vocabularioTecnico = new Set([
  "api", "apis", "jwt", "token", "tokens", "json", "endpoint", "endpoints",
  "frontend", "backend", "fullstack", "postman", "insomnia", "auth", "oauth",
  "login", "logout", "get", "post", "put", "patch", "delete", "header", "headers",
  "payload", "query", "param", "params", "body", "status", "http", "https",
  "url", "urls", "uri", "sql", "db", "bd", "gui", "ui", "ux", "qa", "dev",
  "tester", "testers", "script", "scripts", "batch", "microservicio", "microservicios",
  "assert", "asserts", "assertion", "assertions", "bug", "bugs", "id", "ids",
  "test", "tests", "testing", "uuid", "cors", "cron", "crud", "modal", "modales"
]);

/**
 * Carga e inicializa el diccionario en español.
 */
export async function initSpellchecker() {
  if (spellerInstance) return spellerInstance;
  if (loadingPromise) return loadingPromise;

  loadingPromise = (async () => {
    try {
      const [affRes, dicRes] = await Promise.all([
        fetch("/dict/es/index.aff"),
        fetch("/dict/es/index.dic"),
      ]);

      if (!affRes.ok || !dicRes.ok) {
        console.warn("[Spellchecker] No se pudieron cargar los archivos de diccionario.");
        return null;
      }

      const affText = await affRes.text();
      const dicText = await dicRes.text();

      spellerInstance = nspell(affText, dicText);

      // Agregar vocabulario técnico permitido
      vocabularioTecnico.forEach((w) => {
        try {
          spellerInstance.add(w);
        } catch {
          // ignorar si no soporta
        }
      });

      return spellerInstance;
    } catch (err) {
      console.error("[Spellchecker] Error al inicializar nspell:", err);
      return null;
    }
  })();

  return loadingPromise;
}

/**
 * Verifica si una palabra individual es ortográficamente correcta.
 */
export function checkWord(word) {
  if (!word || word.length <= 1) return true;
  // Si contiene números, símbolos especiales o es una variable {{var}}
  if (/\d/.test(word) || /[{}$%&]/.test(word)) return true;

  const clean = word.toLowerCase().trim();
  if (!clean || clean.length <= 1) return true;
  if (vocabularioTecnico.has(clean)) return true;

  if (!spellerInstance) return true;

  return spellerInstance.correct(clean);
}

/**
 * Analiza un texto completo y devuelve la lista de palabras incorrectas (sin duplicados).
 */
export function findMisspelledWords(text) {
  if (!text || typeof text !== "string") return [];
  if (!spellerInstance) return [];

  // Extraer secuencias alfabéticas (incluyendo letras con tildes y ñ)
  const tokens = text.match(/[A-Za-zÁÉÍÓÚáéíóúÑñÜü]+/g) || [];
  const errors = new Set();

  for (const token of tokens) {
    if (!checkWord(token)) {
      errors.add(token);
    }
  }

  return Array.from(errors);
}

/**
 * Sugerencias para una palabra mal escrita.
 */
export function getSuggestions(word) {
  if (!spellerInstance || !word) return [];
  try {
    return spellerInstance.suggest(word).slice(0, 5);
  } catch {
    return [];
  }
}

