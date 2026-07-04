import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  parseGeminiReply,
  formatTimestamp,
  parseRoute,
  saveHistory,
  loadHistory,
  clearHistory,
  hasAnyHistory,
  fetchCharacterReply,
} from '../utils.js';

describe('parseRoute', () => {
  it('resuelve "/" y "/home" como la vista home', () => {
    expect(parseRoute('/')).toEqual({ name: 'home' });
    expect(parseRoute('/home')).toEqual({ name: 'home' });
  });

  it('resuelve "/about" como la vista about', () => {
    expect(parseRoute('/about')).toEqual({ name: 'about' });
  });

  it('extrae el characterId de una ruta de chat', () => {
    expect(parseRoute('/chat/yoda')).toEqual({ name: 'chat', characterId: 'yoda' });
  });

  it('devuelve characterId null si no se especifica personaje', () => {
    expect(parseRoute('/chat')).toEqual({ name: 'chat', characterId: null });
  });

  it('devuelve notfound para rutas desconocidas', () => {
    expect(parseRoute('/algo-que-no-existe')).toEqual({ name: 'notfound' });
  });
});

describe('parseGeminiReply', () => {
  it('extrae el texto de una respuesta válida', () => {
    const data = { reply: '  Hola, sujeto de pruebas.  ' };
    expect(parseGeminiReply(data)).toBe('Hola, sujeto de pruebas.');
  });

  it('lanza un error si la respuesta no trae texto', () => {
    expect(() => parseGeminiReply({})).toThrow();
    expect(() => parseGeminiReply({ reply: '   ' })).toThrow();
  });
});

describe('formatTimestamp', () => {
  it('formatea una fecha como hora:minuto', () => {
    const date = new Date('2026-01-01T14:32:00');
    const result = formatTimestamp(date);
    // No forzamos el locale exacto, solo que tenga forma de hora HH:MM
    expect(result).toMatch(/\d{1,2}:\d{2}/);
  });
});

describe('fetchCharacterReply', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('llama a /api/chat con el characterId y los mensajes, y devuelve el texto', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ reply: 'Fuerte con la Fuerza, este es.' }),
    });

    const result = await fetchCharacterReply('yoda', [{ role: 'user', text: 'Hola' }]);

    expect(global.fetch).toHaveBeenCalledWith(
      '/api/chat',
      expect.objectContaining({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ characterId: 'yoda', messages: [{ role: 'user', text: 'Hola' }] }),
      })
    );
    expect(result).toBe('Fuerte con la Fuerza, este es.');
  });

  it('lanza un error legible cuando la respuesta HTTP no es ok', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 500,
      json: async () => ({ error: 'Configuración del servidor incompleta.' }),
    });

    await expect(fetchCharacterReply('yoda', [])).rejects.toThrow(
      'Configuración del servidor incompleta.'
    );
  });
});

describe('historial en localStorage', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('guarda y carga el historial de un personaje', () => {
    const messages = [{ role: 'user', text: 'Hola Yoda', timestamp: Date.now() }];
    saveHistory('yoda', messages);
    expect(loadHistory('yoda')).toEqual(messages);
  });

  it('devuelve un array vacío si no hay historial para ese personaje', () => {
    expect(loadHistory('glados')).toEqual([]);
  });

  it('borra el historial de un personaje específico sin afectar a otros', () => {
    saveHistory('yoda', [{ role: 'user', text: 'a', timestamp: 1 }]);
    saveHistory('sherlock', [{ role: 'user', text: 'b', timestamp: 2 }]);

    clearHistory('yoda');

    expect(loadHistory('yoda')).toEqual([]);
    expect(loadHistory('sherlock')).toHaveLength(1);
  });

  it('hasAnyHistory detecta si existe al menos una conversación guardada', () => {
    expect(hasAnyHistory()).toBe(false);
    saveHistory('yoda', [{ role: 'user', text: 'hola', timestamp: 1 }]);
    expect(hasAnyHistory()).toBe(true);
  });
});
