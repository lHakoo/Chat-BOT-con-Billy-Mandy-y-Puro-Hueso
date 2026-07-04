// api/chat.js
// Vercel Serverless Function: único lugar donde vive la API key de Gemini.
// El frontend nunca la ve; solo llama a /api/chat con { characterId, messages }.

import { getCharacterById } from '../characters.js';

const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Método no permitido. Usa POST.' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error('GEMINI_API_KEY no está configurada en las variables de entorno.');
    return res.status(500).json({ error: 'Configuración del servidor incompleta.' });
  }

  const { characterId, messages } = req.body || {};

  if (!characterId || !Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: 'Se requiere characterId y un array de messages no vacío.' });
  }

  const character = getCharacterById(characterId);
  if (!character) {
    return res.status(400).json({ error: `Personaje desconocido: ${characterId}` });
  }

  try {
    const contents = messages.map((m) => ({
      role: m.role === 'user' ? 'user' : 'model',
      parts: [{ text: String(m.text ?? '').slice(0, 4000) }],
    }));

    const geminiRes = await fetch(`${GEMINI_URL}?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents,
        systemInstruction: {
          parts: [{ text: character.systemPrompt }],
        },
        generationConfig: {
          temperature: 0.9,
          maxOutputTokens: 200,
        },
      }),
    });

    if (!geminiRes.ok) {
      const errText = await geminiRes.text();
      console.error('Gemini API error:', geminiRes.status, errText);
      return res.status(502).json({ error: 'La IA no pudo responder en este momento. Intenta de nuevo.' });
    }

    const data = await geminiRes.json();
    const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!reply) {
      return res.status(502).json({ error: 'La IA devolvió una respuesta vacía.' });
    }

    return res.status(200).json({ reply: reply.trim() });
  } catch (err) {
    console.error('Error inesperado en /api/chat:', err);
    return res.status(500).json({ error: 'Error interno del servidor.' });
  }
}
