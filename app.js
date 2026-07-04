// app.js
// Router SPA con History API + renderizado de vistas Home y About.
// La vista Chat vive en chat.js para separar responsabilidades.

import { CHARACTERS, getCharacterById } from './characters.js';
import { escapeHtml, hasAnyHistory, parseRoute } from './utils.js';
import { renderChatView } from './chat.js';

const app = document.getElementById('app');

/* ---------------------------- Router ---------------------------- */

function render() {
  const route = parseRoute(window.location.pathname);
  updateActiveNav(route.name);

  switch (route.name) {
    case 'home':
      renderHome();
      break;
    case 'about':
      renderAbout();
      break;
    case 'chat':
      renderChatView(app, route.characterId);
      break;
    default:
      renderNotFound();
  }

  window.scrollTo({ top: 0 });
}

function updateActiveNav(routeName) {
  document.querySelectorAll('[data-route]').forEach((el) => {
    el.classList.toggle('active', el.dataset.route === routeName);
  });
}

function navigate(path) {
  window.history.pushState({}, '', path);
  render();
}

// Delegación global: cualquier <a data-link> navega sin recargar
document.addEventListener('click', (e) => {
  const link = e.target.closest('[data-link]');
  if (!link) return;
  e.preventDefault();
  navigate(link.getAttribute('href'));
});

window.addEventListener('popstate', render);

/* ---------------------------- Vistas ---------------------------- */

function renderHome() {
  const savedBadge = hasAnyHistory()
    ? `<span class="char-freq"><span class="dot"></span>tienes conversaciones guardadas</span>`
    : '';

  app.innerHTML = `
    <section class="hero">
      <p class="hero-eyebrow">Comm-Link · POC</p>
      <h1>Sintoniza una frecuencia.<br />Conversa con quien quieras.</h1>
      <p>Elige un personaje y abre un canal de conversación en tiempo real,
      impulsado por IA. Cada frecuencia tiene su propia personalidad, tono y forma de hablar.</p>
      ${savedBadge}
    </section>

    <h2 class="section-label">Frecuencias disponibles</h2>
    <div class="char-grid">
      ${CHARACTERS.map(characterCard).join('')}
    </div>
  `;

  app.querySelectorAll('.char-card').forEach((card) => {
    card.addEventListener('click', () => navigate(`/chat/${card.dataset.id}`));
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        navigate(`/chat/${card.dataset.id}`);
      }
    });
  });
}

function characterCard(c) {
  return `
    <article class="char-card" style="--card-accent:${c.accent}" data-id="${c.id}" tabindex="0" role="button" aria-label="Chatear con ${escapeHtml(c.name)}">
      <div class="char-card-top">
        <div class="char-avatar">${c.avatar}</div>
        <div>
          <div class="char-name">${escapeHtml(c.name)}</div>
          <div class="char-franchise">${escapeHtml(c.franchise)}</div>
        </div>
      </div>
      <p class="char-tagline">${escapeHtml(c.tagline)}</p>
      <div class="char-freq"><span class="dot"></span>${escapeHtml(c.frequency)}</div>
      <span class="char-cta">Abrir canal →</span>
    </article>
  `;
}

function renderAbout() {
  app.innerHTML = `
    <section class="hero">
      <p class="hero-eyebrow">Sobre el proyecto</p>
      <h1>About</h1>
    </section>

    <div class="about-block">
      <h2>¿Qué es Comm-Link?</h2>
      <p>Comm-Link es una prueba de concepto desarrollada para ComicSansCon: una
      Single Page Application que permite chatear con personajes ficticios usando
      IA generativa (Google Gemini), sin exponer nunca la API key en el frontend.</p>
    </div>

    <div class="about-block">
      <h2>Personajes</h2>
      <ul>
        ${CHARACTERS.map((c) => `<li><strong>${escapeHtml(c.name)}</strong> — ${escapeHtml(c.franchise)}</li>`).join('')}
      </ul>
    </div>

    <div class="about-block">
      <h2>Stack técnico</h2>
      <ul>
        <li>Frontend: HTML/CSS/JS vanilla, routing con History API</li>
        <li>Backend: Vercel Serverless Function como proxy a Gemini</li>
        <li>Persistencia: localStorage (historial por personaje)</li>
        <li>Tests: Vitest</li>
      </ul>
    </div>
  `;
}

function renderNotFound() {
  app.innerHTML = `
    <div class="empty-state">
      <p>404 — esta frecuencia no existe.</p>
      <p><a href="/home" data-link>Volver al Home</a></p>
    </div>
  `;
}

/* ---------------------------- Tema claro/oscuro ---------------------------- */

const THEME_KEY = 'comicsanscon:theme';
const themeToggleBtn = document.getElementById('theme-toggle');
const themeIcon = document.getElementById('theme-icon');

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  themeIcon.textContent = theme === 'light' ? '☀️' : '🌙';
  localStorage.setItem(THEME_KEY, theme);
}

themeToggleBtn.addEventListener('click', () => {
  const current = document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
  applyTheme(current === 'light' ? 'dark' : 'light');
});

/* ---------------------------- Init ---------------------------- */

function init() {
  const savedTheme = localStorage.getItem(THEME_KEY);
  applyTheme(savedTheme === 'light' ? 'light' : 'dark');

  // Si el usuario entra a "/", lo mandamos a /home para reflejar la ruta en la URL
  if (window.location.pathname === '/') {
    window.history.replaceState({}, '', '/home');
  }
  render();
}

init();
