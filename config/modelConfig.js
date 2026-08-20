require('dotenv').config();

module.exports = {
  // Select active provider: 'gemini' | 'nemotron'
  activeProvider: process.env.ACTIVE_PROVIDER || 'gemini',
  
  // Toggle prompt compression (true = 10x faster response, false = uses full skill files)
  useCompressedPrompt: process.env.USE_COMPRESSED_PROMPT !== 'false',

  gemini: {
    apiKey: process.env.GEMINI_API_KEY,
    modelName: process.env.GEMINI_MODEL || 'gemini-3.1-flash-lite-preview',
  },

  nemotron: {
    // NVIDIA API key (NEMOTRON_API_KEY)
    apiKey: process.env.NEMOTRON_API_KEY,
    // Fast Llama model
    modelName: process.env.NEMOTRON_MODEL || 'meta/llama-3.1-8b-instruct',
    endpoint: 'https://integrate.api.nvidia.com/v1/chat/completions',
  }
};
