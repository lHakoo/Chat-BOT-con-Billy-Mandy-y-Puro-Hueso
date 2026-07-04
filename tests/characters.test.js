import { describe, it, expect } from 'vitest';
import { CHARACTERS, getCharacterById } from '../characters.js';

describe('characters.js', () => {
  it('tiene al menos 3 personajes definidos (extra credit: galería)', () => {
    expect(CHARACTERS.length).toBeGreaterThanOrEqual(3);
  });

  it('cada personaje tiene un system prompt propio y no vacío', () => {
    CHARACTERS.forEach((c) => {
      expect(typeof c.systemPrompt).toBe('string');
      expect(c.systemPrompt.length).toBeGreaterThan(20);
    });
  });

  it('los system prompts son distintos entre personajes', () => {
    const prompts = new Set(CHARACTERS.map((c) => c.systemPrompt));
    expect(prompts.size).toBe(CHARACTERS.length);
  });

  it('getCharacterById devuelve el personaje correcto o null', () => {
    expect(getCharacterById('billy')?.name).toBe('Billy');
    expect(getCharacterById('no-existe')).toBeNull();
  });
});
