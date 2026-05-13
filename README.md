# 🥑 בודק קיטו — Fullstack App

אפליקציה fullstack לבדיקת התאמה לתזונת קיטו, מופעלת על ידי Claude AI.

## מבנה הפרויקט

```
keto-app/
├── api/
│   └── server.js        # Express server + API routes
├── public/
│   ├── index.html
│   ├── css/style.css
│   └── js/app.js
├── package.json
├── vercel.json
├── .env.example
└── .gitignore
```

## התקנה מקומית

```bash
# 1. התקן dependencies
npm install

# 2. צור קובץ .env
cp .env.example .env

# 3. ערוך את .env והכנס את ה-API Key שלך
# ANTHROPIC_API_KEY=sk-ant-...

# 4. הפעל בסביבת פיתוח
npm run dev

# האפליקציה תרוץ על http://localhost:3000
```

## קבלת Anthropic API Key

1. היכנס לכתובת: https://console.anthropic.com
2. צור חשבון (יש קרדיט חינמי לניסיון)
3. עבור ל-**API Keys** → **Create Key**
4. העתק את המפתח ל-.env

## פריסה ב-Vercel

### שיטה 1 — Vercel CLI (מומלץ)

```bash
# התקן Vercel CLI
npm i -g vercel

# פרוס
vercel

# הוסף את ה-API Key כ-environment variable
vercel env add ANTHROPIC_API_KEY
```

### שיטה 2 — GitHub + Vercel Dashboard

1. העלה את הפרויקט ל-GitHub
2. היכנס ל-[vercel.com](https://vercel.com) וחבר את ה-repo
3. בהגדרות הפרויקט → **Environment Variables**:
   - `ANTHROPIC_API_KEY` = `sk-ant-...`
4. לחץ **Deploy**

## API Endpoints

| Method | Endpoint | תיאור |
|--------|----------|-------|
| POST | `/api/check` | בדיקת מזון לפי שם `{ food: "אבוקדו" }` |
| POST | `/api/ingredients` | בדיקת רשימת מרכיבים `{ text: "..." }` |
| POST | `/api/image` | בדיקת תמונת מוצר (multipart/form-data) |
| GET | `/api/health` | בדיקת תקינות השרת |

## פיצ'רים

- 🔍 חיפוש מזון לפי שם
- 📋 ניתוח רשימת מרכיבים מהאריזה
- 📷 ניתוח תמונת מוצר (AI vision)
- 🟢/🔴 תוצאה צבעונית מיידית
- 📊 ערכים תזונתיים מלאים (פחמימות, שומן, חלבון, קלוריות, סיבים)
- 💡 טיפ לאכילה בקיטו
- 📜 היסטוריה שמורה ב-localStorage
- 📱 עיצוב רספונסיבי לנייד
