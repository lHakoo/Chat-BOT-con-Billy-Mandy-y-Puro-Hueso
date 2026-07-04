// chat.js
// Lógica específica del chat: estado en memoria + localStorage, envío de
// mensajes al proxy serverless, y render de la conversación.

import { getCharacterById } from './characters.js';
import {
  fetchCharacterReply,
  escapeHtml,
  formatTimestamp,
  saveHistory,
  loadHistory,
  clearHistory,
} from './utils.js';

/**
 * Crea y monta la vista de chat para un personaje dado dentro de `container`.
 * @param {HTMLElement} container
 * @param {string|null} characterId
 */
export function renderChatView(container, characterId) {
  const character = characterId ? getCharacterById(characterId) : null;

  if (!character) {
    container.innerHTML = `
      <div class="empty-state">
        <p>Todavía no elegiste con quién hablar.</p>
        <p><a href="/home" data-link>Vuelve al Home</a> y elige una frecuencia.</p>
      </div>
    `;
    attachSpaLinks(container);
    return;
  }

  const state = {
    character,
    messages: loadHistory(character.id), // [{role:'user'|'character', text, timestamp}]
  };

  container.innerHTML = buildChatSkeleton(character);
  const messagesEl = container.querySelector('.messages');
  const form = container.querySelector('.composer');
  const textarea = container.querySelector('textarea');
  const sendBtn = container.querySelector('.send-btn');
  const clearBtn = container.querySelector('.clear-btn');
  const signalEl = document.querySelector('.signal');

  if (state.messages.length === 0) {
    state.messages.push({
      role: 'character',
      text: character.greeting,
      timestamp: Date.now(),
    });
  }

  renderMessages(messagesEl, state.messages);

  clearBtn.addEventListener('click', () => {
    clearHistory(character.id);
    state.messages = [{ role: 'character', text: character.greeting, timestamp: Date.now() }];
    renderMessages(messagesEl, state.messages);
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    handleSend();
  });

  textarea.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  });

  async function handleSend() {
    const text = textarea.value.trim();
    if (!text) return;

    state.messages.push({ role: 'user', text, timestamp: Date.now() });
    renderMessages(messagesEl, state.messages);
    saveHistory(character.id, state.messages);
    textarea.value = '';
    sendBtn.disabled = true;
    signalEl?.classList.add('live');

    const typingEl = renderTypingIndicator(messagesEl);

    try {
      // Solo se envían role + text a la API (transformación/parseo separado del render)
      const payload = state.messages
        .filter((m) => m.role === 'user' || m.role === 'character')
        .map((m) => ({ role: m.role === 'user' ? 'user' : 'model', text: m.text }));

      const reply = await fetchCharacterReply(character.id, payload);

      typingEl.remove();
      state.messages.push({ role: 'character', text: reply, timestamp: Date.now() });
      renderMessages(messagesEl, state.messages);
      saveHistory(character.id, state.messages);
    } catch (err) {
      typingEl.remove();
      renderErrorMessage(messagesEl, err.message || 'Algo falló al contactar a la IA.');
    } finally {
      sendBtn.disabled = false;
      signalEl?.classList.remove('live');
      textarea.focus();
    }
  }

  attachSpaLinks(container);
}

function buildChatSkeleton(character) {
  return `
    <section class="chat-view" style="--card-accent:${character.accent}">
      <div class="chat-header">
        <div class="char-avatar">${character.avatar}</div>
        <div class="chat-header-info">
          <div class="chat-header-name">${escapeHtml(character.name)}</div>
          <div class="chat-header-status connected">● Frecuencia ${escapeHtml(character.frequency)} — conectado</div>
        </div>
        <div class="chat-actions">
          <button type="button" class="text-btn clear-btn">Borrar historial</button>
        </div>
      </div>

      <div class="messages" aria-live="polite"></div>

      <form class="composer">
        <textarea rows="1" placeholder="Escribe un mensaje..." aria-label="Mensaje"></textarea>
        <button type="submit" class="send-btn">Enviar</button>
      </form>
    </section>
  `;
}

function renderMessages(messagesEl, messages) {
  messagesEl.innerHTML = messages.map(messageTemplate).join('');
  messagesEl.querySelectorAll('.copy-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      navigator.clipboard?.writeText(btn.dataset.text || '');
      btn.textContent = '✓ Copiado';
      setTimeout(() => (btn.textContent = '📋 Copiar'), 1200);
    });
  });
  scrollToBottom(messagesEl);
}

function messageTemplate(msg) {
  const isUser = msg.role === 'user';
  const time = formatTimestamp(new Date(msg.timestamp));
  const safeText = escapeHtml(msg.text);
  const copyBtn = !isUser
    ? `<button type="button" class="copy-btn" data-text="${safeText}">📋 Copiar</button>`
    : '';
  return `
    <div class="msg ${isUser ? 'user' : 'character'}">
      <div class="msg-text">${safeText}</div>
      <div class="msg-meta">
        <span>${time}</span>
        ${copyBtn}
      </div>
    </div>
  `;
}

function renderTypingIndicator(messagesEl) {
  const el = document.createElement('div');
  el.className = 'typing-indicator';
  el.innerHTML = '<span></span><span></span><span></span>';
  messagesEl.appendChild(el);
  scrollToBottom(messagesEl);
  return el;
}

function renderErrorMessage(messagesEl, text) {
  const el = document.createElement('div');
  el.className = 'msg error';
  el.textContent = `⚠ ${text}`;
  messagesEl.appendChild(el);
  scrollToBottom(messagesEl);
}

function scrollToBottom(messagesEl) {
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

// Re-declarado localmente para no crear dependencia circular con app.js
function attachSpaLinks(container) {
  container.querySelectorAll('[data-link]').forEach((a) => {
    a.addEventListener('click', (e) => {
      e.preventDefault();
      const path = a.getAttribute('href');
      window.history.pushState({}, '', path);
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
  });
}
