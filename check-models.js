// Node-only utility. Never use a Vite client variable for a Gemini key.
import { writeFile } from 'node:fs/promises';

const apiKey = process.env.GEMINI_API_KEY?.trim();

if (!apiKey) {
  console.error('GEMINI_API_KEY tanımlı değil. İstek gönderilmedi.');
  process.exitCode = 1;
} else {
  try {
    const response = await fetch('https://generativelanguage.googleapis.com/v1beta/models', {
      headers: { 'x-goog-api-key': apiKey },
      redirect: 'error',
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) throw new Error();
    const { models } = await response.json();
    if (!Array.isArray(models)) throw new Error();
    const catalog = JSON.stringify({ models }, null, 2);
    if (catalog.includes(apiKey)) throw new Error();
    await writeFile('models.json', catalog + '\n');
    console.log('Model listesi models.json dosyasına kaydedildi.');
  } catch {
    // Avoid logging request headers, exception details or API error bodies.
    console.error('Model listesi alınamadı veya kaydedilemedi.');
    process.exitCode = 1;
  }
}
