require('dotenv').config();
const express = require('express');
const cors = require('cors');
const multer = require('multer');
const Anthropic = require('@anthropic-ai/sdk');
const path = require('path');

const app = express();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });
const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../public')));

const SYSTEM_PROMPT = `אתה מומחה לתזונת קיטו. ענה אך ורק עם JSON בפורמט הזה ללא markdown וללא טקסט נוסף:
{"name":"שם המזון בעברית","keto":true/false,"carbs":מספר,"net_carbs":מספר,"fiber":מספר,"fat":מספר,"protein":מספר,"calories":מספר,"explanation":"הסבר מפורט 2-3 משפטים בעברית","tips":"טיפ קצר לאכילה בקיטו בעברית"}
כלל קיטו: עד 5 גרם פחמימות נטו ל-100 גרם = מתאים לקיטו.
net_carbs = carbs - fiber. היה מדויק ככל האפשר בערכים התזונתיים.`;

async function askClaude(messages) {
  const response = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 800,
    system: SYSTEM_PROMPT,
    messages
  });
  const text = response.content.map(b => b.text || '').join('');
  return JSON.parse(text.replace(/```json|```/g, '').trim());
}

// POST /api/check - check food by name
app.post('/api/check', async (req, res) => {
  try {
    const { food } = req.body;
    if (!food) return res.status(400).json({ error: 'חסר שם מזון' });
    const data = await askClaude([{ role: 'user', content: `בדוק אם "${food}" מתאים לתזונת קיטו ותן ערכים תזונתיים מלאים` }]);
    res.json(data);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message });
  }
});

// POST /api/ingredients - check by ingredients text
app.post('/api/ingredients', async (req, res) => {
  try {
    const { text } = req.body;
    if (!text) return res.status(400).json({ error: 'חסר טקסט מרכיבים' });
    const data = await askClaude([{ role: 'user', content: `נתח את המרכיבים/ערכים הבאים ובדוק התאמה לקיטו:\n${text}` }]);
    res.json(data);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message });
  }
});

// POST /api/image - analyze food image
app.post('/api/image', upload.single('image'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'לא הועלתה תמונה' });
    const b64 = req.file.buffer.toString('base64');
    const mediaType = req.file.mimetype;
    const extra = req.body.text || '';
    const data = await askClaude([{
      role: 'user',
      content: [
        { type: 'image', source: { type: 'base64', media_type: mediaType, data: b64 } },
        { type: 'text', text: `נתח את המוצר בתמונה ובדוק התאמה לקיטו.${extra ? ' מידע נוסף: ' + extra : ''}` }
      ]
    }]);
    res.json(data);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message });
  }
});

// Health check
app.get('/api/health', (req, res) => res.json({ status: 'ok', time: new Date().toISOString() }));

// Fallback to index.html
app.get('*', (req, res) => res.sendFile(path.join(__dirname, '../public/index.html')));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`🥑 Keto Checker running on http://localhost:${PORT}`));

module.exports = app;
