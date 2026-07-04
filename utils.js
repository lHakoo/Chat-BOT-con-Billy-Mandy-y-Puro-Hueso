// utils.js
// Funciones puras: fetching, transformación/parseo de datos, y helpers.
// Mantenerlas separadas de app.js/chat.js facilita testear con Vitest.

const STORAGE_KEY = 'comicsanscon:chat-history';

/**
 * Llama a nuestra Vercel Function (proxy seguro), nunca a la API de Gemini directamente.
 * @param {string} characterId
 * @param {{role: 'user'|'model', text: string}[]} messages
 * @returns {Promise<string>} texto de respuesta del personaje
 */
export async function fetchCharacterReply(characterId, messages) {
  const res = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ characterId, messages }),
  });

  if (!res.ok) {
    const errorBody = await safeParseJson(res);
    const message = errorBody?.error || `Error del servidor (status ${res.status})`;
    throw new Error(message);
  }

  const data = await res.json();
  return parseGeminiReply(data);
}

async function safeParseJson(res) {
  try {
    return await res.json();
  } catch {
    return null;
  }
}

/**
 * Transforma la respuesta cruda de nuestra función serverless (que a su vez
 * envuelve la respuesta de Gemini) en un string plano listo para renderizar.
 */
export function parseGeminiReply(data) {
  if (typeof data?.reply === 'string' && data.reply.trim().length > 0) {
    return data.reply.trim();
  }
  throw new Error('Respuesta vacía o con formato inesperado.');
}

/** Escapa HTML para evitar inyección al renderizar mensajes de usuario. */
export function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

/** Formatea una fecha a hora corta local, ej: "14:32". */
export function formatTimestamp(date = new Date()) {
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

/* ---------- Persistencia (extra credit: localStorage) ---------- */

/**
 * Guarda el historial de un personaje en localStorage.
 * Estructura: { [characterId]: [{role, text, timestamp}, ...] }
 */
export function saveHistory(characterId, messages) {
  const all = loadAllHistory();
  all[characterId] = messages;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
}

export function loadHistory(characterId) {
  const all = loadAllHistory();
  return all[characterId] || [];
}

export function loadAllHistory() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function clearHistory(characterId) {
  const all = loadAllHistory();
  delete all[characterId];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
}

export function clearAllHistory() {
  localStorage.removeItem(STORAGE_KEY);
}

export function hasAnyHistory() {
  const all = loadAllHistory();
  return Object.values(all).some((arr) => Array.isArray(arr) && arr.length > 0);
}

/* ---------- Routing (pure, testeable sin DOM) ---------- */

/**
 * Parsea un pathname a un objeto de ruta. Función pura: fácil de testear
 * sin necesidad de un DOM real.
 * @param {string} pathname ej: "/chat/yoda"
 * @returns {{name: 'home'|'about'|'chat'|'notfound', characterId?: string|null}}
 */
export function parseRoute(pathname) {
  const clean = (pathname || '/').replace(/\/+$/, '') || '/';
  if (clean === '/' || clean === '/home') return { name: 'home' };
  if (clean === '/about') return { name: 'about' };
  if (clean.startsWith('/chat')) {
    const parts = clean.split('/').filter(Boolean); // ['chat', 'yoda']
    return { name: 'chat', characterId: parts[1] || null };
  }
  return { name: 'notfound' };
}
