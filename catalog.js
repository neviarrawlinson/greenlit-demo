// AI tools the app can recognize in a file. [name, kind, website, words that identify it]
// Words are matched as whole words, ignoring case and punctuation. Add a line to teach it a new tool.
export const KINDS = ['Chat assistant', 'Meeting notes', 'Writing', 'Coding', 'Images and video', 'Voice', 'Search and research', 'Customer support', 'Hiring', 'Sales', 'Automation', 'Slides and docs', 'Translation', 'Building blocks', 'Other'];
export const CATALOG = [
  ['ChatGPT', 'Chat assistant', 'openai.com', ['chatgpt', 'openai', 'openai.com']],
  ['Claude', 'Chat assistant', 'claude.ai', ['claude', 'claude.ai', 'anthropic', 'anthropic.com']],
  ['Gemini', 'Chat assistant', 'gemini.google.com', ['google gemini', 'gemini.google.com', 'google ai pro', 'google ai ultra', 'gemini']],
  ['Microsoft 365 Copilot', 'Chat assistant', 'copilot.microsoft.com', ['microsoft 365 copilot', 'm365 copilot', 'microsoft copilot', 'copilot.microsoft.com', 'copilot pro']],
  ['Mistral', 'Chat assistant', 'mistral.ai', ['mistral', 'mistral.ai', 'le chat']],
  ['DeepSeek', 'Chat assistant', 'deepseek.com', ['deepseek', 'deepseek.com']],
  ['Grok', 'Chat assistant', 'x.ai', ['grok', 'x.ai', 'xai llc']],
  ['Poe', 'Chat assistant', 'poe.com', ['poe.com', 'poe ai']],
  ['Perplexity', 'Search and research', 'perplexity.ai', ['perplexity', 'perplexity.ai']],
  ['Glean', 'Search and research', 'glean.com', ['glean', 'glean.com']],
  ['Elicit', 'Search and research', 'elicit.com', ['elicit', 'elicit.com']],
  ['NotebookLM', 'Search and research', 'notebooklm.google.com', ['notebooklm', 'notebooklm.google.com']],
  ['GitHub Copilot', 'Coding', 'github.com', ['github copilot', 'copilot business', 'copilot for business']],
  ['Cursor', 'Coding', 'cursor.com', ['cursor', 'cursor.com', 'anysphere']],
  ['Windsurf', 'Coding', 'windsurf.com', ['windsurf', 'codeium', 'windsurf.com', 'codeium.com']],
  ['Replit', 'Coding', 'replit.com', ['replit', 'replit.com']],
  ['Lovable', 'Coding', 'lovable.dev', ['lovable', 'lovable.dev']],
  ['Bolt', 'Coding', 'bolt.new', ['bolt.new', 'stackblitz']],
  ['v0', 'Coding', 'v0.app', ['v0.dev', 'v0.app', 'v0 by vercel']],
  ['Tabnine', 'Coding', 'tabnine.com', ['tabnine', 'tabnine.com']],
  ['Otter', 'Meeting notes', 'otter.ai', ['otter.ai', 'otter ai', 'otterai']],
  ['Fireflies', 'Meeting notes', 'fireflies.ai', ['fireflies', 'fireflies.ai']],
  ['Fathom', 'Meeting notes', 'fathom.ai', ['fathom', 'fathom.video', 'fathom.ai']],
  ['Read AI', 'Meeting notes', 'read.ai', ['read.ai', 'read ai']],
  ['Granola', 'Meeting notes', 'granola.ai', ['granola.ai', 'granola ai', 'granola labs']],
  ['tl;dv', 'Meeting notes', 'tldv.io', ['tldv', 'tldv.io', 'tl;dv']],
  ['Grammarly', 'Writing', 'grammarly.com', ['grammarly', 'grammarly.com']],
  ['Jasper', 'Writing', 'jasper.ai', ['jasper.ai', 'jasper ai']],
  ['Writer', 'Writing', 'writer.com', ['writer.com', 'writer inc']],
  ['Copy.ai', 'Writing', 'copy.ai', ['copy.ai', 'copyai', 'copy ai']],
  ['QuillBot', 'Writing', 'quillbot.com', ['quillbot', 'quillbot.com']],
  ['Wordtune', 'Writing', 'wordtune.com', ['wordtune', 'wordtune.com']],
  ['Notion AI', 'Slides and docs', 'notion.com', ['notion ai']],
  ['Gamma', 'Slides and docs', 'gamma.app', ['gamma.app', 'gamma app', 'gamma tech']],
  ['Beautiful.ai', 'Slides and docs', 'beautiful.ai', ['beautiful.ai', 'beautiful ai']],
  ['Midjourney', 'Images and video', 'midjourney.com', ['midjourney', 'midjourney.com']],
  ['Adobe Firefly', 'Images and video', 'firefly.adobe.com', ['adobe firefly', 'firefly.adobe.com']],
  ['Runway', 'Images and video', 'runwayml.com', ['runwayml', 'runway ai', 'runwayml.com']],
  ['Synthesia', 'Images and video', 'synthesia.io', ['synthesia', 'synthesia.io']],
  ['HeyGen', 'Images and video', 'heygen.com', ['heygen', 'heygen.com']],
  ['Descript', 'Images and video', 'descript.com', ['descript', 'descript.com']],
  ['Leonardo', 'Images and video', 'leonardo.ai', ['leonardo.ai', 'leonardo ai']],
  ['ElevenLabs', 'Voice', 'elevenlabs.io', ['elevenlabs', 'eleven labs', 'elevenlabs.io']],
  ['Intercom Fin', 'Customer support', 'fin.ai', ['fin.ai', 'intercom fin']],
  ['Ada', 'Customer support', 'ada.cx', ['ada.cx', 'ada support']],
  ['Clay', 'Sales', 'clay.com', ['clay.com', 'clay labs']],
  ['Gong', 'Sales', 'gong.io', ['gong.io', 'gong']],
  ['Zapier', 'Automation', 'zapier.com', ['zapier', 'zapier.com']],
  ['n8n', 'Automation', 'n8n.io', ['n8n', 'n8n.io']],
  ['DeepL', 'Translation', 'deepl.com', ['deepl', 'deepl.com']],
  ['Hugging Face', 'Building blocks', 'huggingface.co', ['hugging face', 'huggingface', 'huggingface.co']],
  ['Replicate', 'Building blocks', 'replicate.com', ['replicate.com', 'replicate inc']],
  ['ElevenReader', 'Voice', 'elevenreader.io', ['elevenreader', 'elevenreader.io']],
].map(([name, kind, site, words]) => ({ name, kind, site, words }));

const clean = s => ' ' + String(s).toLowerCase().replace(/[^a-z0-9.;]+/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
// Longest word wins, so "github copilot" beats a shorter overlap.
const INDEX = CATALOG.flatMap(t => t.words.map(w => [clean(w), t])).sort((a, b) => b[0].length - a[0].length);
/** The known tool named in some text, or null. */
export const recognize = text => {
  const s = clean(text), loose = clean(String(text).replace(/\./g, ' '));
  return INDEX.find(([w]) => s.includes(w) || loose.includes(w))?.[1] ?? null;
};
/** Not in the catalog, but the text hints at AI. Shown as "might be AI" for a person to judge. */
export const maybeAI = text => /(^|[^a-z0-9])(ai|gpt|llm|genai)([^a-z0-9]|$)|\.ai([^a-z]|$)/i.test(String(text));
/** Like recognize(), but also knows the names already on a company's list, so a tool isn't missed for being unusual. */
export const identify = (text, listed = []) => {
  const known = recognize(text); if (known) return known;
  const flat = s => ` ${String(s).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()} `, t = flat(text), hit = listed.find(n => flat(n) === t || (flat(n).trim().length > 3 && t.includes(flat(n))));
  return hit ? { name: hit, kind: 'Other', site: '' } : null;
};
