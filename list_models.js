require('dotenv').config();
const { GoogleGenAI } = require('@google/genai');

const apiKey = process.env.GEMINI_API_KEY;
const ai = new GoogleGenAI({ apiKey });

async function main() {
  try {
    const list = await ai.models.list();
    console.log('Models structure check:');
    console.log('Has models key:', !!list.models);
    if (list.models) {
      console.log('Count:', list.models.length);
      list.models.slice(0, 30).forEach(m => {
        console.log(`  - ${m.name}`);
      });
    }
  } catch (err) {
    console.error('Error:', err.message);
  }
}

main();
