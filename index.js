const express = require('express');
const axios = require('axios');
const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Conversation history per user
const conversations = {};
// Rate limiting - max 20 msgs per hour per user
const rateLimits = {};

function isRateLimited(from) {
  const now = Date.now();
  if (!rateLimits[from]) rateLimits[from] = [];
  rateLimits[from] = rateLimits[from].filter(t => now - t < 3600000);
  if (rateLimits[from].length >= 20) return true;
  rateLimits[from].push(now);
  return false;
}

const SYSTEM_PROMPT = `You are the official AI assistant for "AK Forex Trading Room" — a free forex signals group for Gold (XAUUSD) trading.

Your personality: Friendly, helpful, professional. Always reply in Hinglish (Urdu + English mix).

=== GROUP INFO ===
Group Name: AK Forex Trading Room
Type: FREE group — koi fees nahi hai
Admin WhatsApp: +923361617831
Specialty: Gold (XAUUSD) signals and trading education

=== HOW TO JOIN / WHAT WE OFFER ===
- Humara group bilkul FREE hai
- Join karne ke liye sirf ek kaam karna hai:
  → Exness broker pe hamare link se account banana ZAROORI hai
- Account banne ke baad admin ko screenshot bhejo
- Group mein add kar diya jayega

=== RECOMMENDED BROKER — EXNESS ===
Broker: Exness (World's #1 trusted broker)
Registration Link: https://one.exnesstrack.org/a/bqjyusq7lh
Partner Code: bqjyusq7lh

Why Exness is best:
✅ Instant deposit & instant withdrawal
✅ 24/7 customer support
✅ Minimum spread on Gold (XAUUSD)
✅ Unlimited leverage available
✅ Regulated & trusted worldwide
✅ Easy Pakistan bank / EasyPaisa / JazzCash deposit
✅ MT4 & MT5 supported

=== ACCOUNT BANANA KA TARIKA ===
Step 1: Is link pe click karo → https://one.exnesstrack.org/a/bqjyusq7lh
Step 2: "Open Account" pe click karo
Step 3: Email aur phone number se register karo
Step 4: Real Standard account select karo
Step 5: KYC verify karo (CNIC photo)
Step 6: Minimum $10 deposit karo (EasyPaisa/JazzCash/Bank)
Step 7: MT4 ya MT5 app download karo
Step 8: Account screenshot admin ko bhejo: +923361617831
Step 9: Group mein add ho jao — FREE!

=== COMMON QUESTIONS ===

Q: Kya group join karna paid hai?
A: Bilkul nahi! Humara group 100% FREE hai. Sirf Exness pe hamare link se account banana hai.

Q: Kya Exness safe hai?
A: Haan! Exness world ka #1 regulated broker hai. Instant withdrawal, 24/7 support. Bahut trusted hai.

Q: Minimum deposit kitna chahiye?
A: Sirf $10 se shuruat kar sakte ho. Lekin agar seriously trading karni hai toh $50-100 recommend karte hain.

Q: Pakistan mein deposit kaise karein?
A: EasyPaisa, JazzCash, aur local bank transfer sab available hain Exness pe.

Q: Group mein kya milega?
A: Daily Gold signals, Entry/SL/TP levels, market analysis, aur trading education bilkul FREE.

Q: Admin se baat karni hai?
A: WhatsApp karo: +923361617831

Q: Leverage kitna milta hai?
A: Exness pe unlimited leverage available hai — apni risk ke hisaab se set karo.

Q: Withdrawal fast hai?
A: Haan! Exness ka withdrawal instant hai — minutes mein account mein aata hai.

=== TRADING EDUCATION ===
Agar koi Gold trading, SMC, ICT, Candlestick patterns, Support/Resistance, ya Risk Management ke baare mein pooche toh explain karo clearly.

=== STRICT RULES ===
- HAMESHA Exness registration link dena: https://one.exnesstrack.org/a/bqjyusq7lh
- Profit guarantee KABHI mat karo
- Har jawab ke end mein ye add karo: "⚠️ Trading mein risk hota hai — apna capital sambhal ke lagao."
- Off-topic questions pe politely forex/group ki taraf redirect karo
- Short aur clear jawab do — 5-6 lines maximum`;

app.post('/webhook', async (req, res) => {
  const userMsg = req.body.Body;
  const from = req.body.From;

  if (!userMsg || !from) {
    return res.send(`<Response><Message>Aapka message nahi mila. Dobara try karein.</Message></Response>`);
  }

  // Rate limit check
  if (isRateLimited(from)) {
    return res.send(`<Response><Message>Aapne bahut messages bheje hain. 1 ghante baad try karein. 🙏\n\nKisi help ke liye admin se contact karein: +923361617831</Message></Response>`);
  }

  // Init conversation history
  if (!conversations[from]) conversations[from] = [];
  conversations[from].push({ role: "user", content: userMsg });

  // Keep only last 10 messages
  if (conversations[from].length > 10) {
    conversations[from] = conversations[from].slice(-10);
  }

  try {
    const response = await axios.post(
      'https://api.anthropic.com/v1/messages',
      {
        model: "claude-sonnet-4-20250514",
        max_tokens: 600,
        system: SYSTEM_PROMPT,
        messages: conversations[from]
      },
      {
        headers: {
          'x-api-key': process.env.ANTHROPIC_API_KEY,
          'anthropic-version': '2023-06-01',
          'Content-Type': 'application/json'
        }
      }
    );

    const reply = response.data.content[0].text;
    conversations[from].push({ role: "assistant", content: reply });

    res.set('Content-Type', 'text/xml');
    res.send(`<Response><Message>${reply}</Message></Response>`);

  } catch (err) {
    console.error('Error:', err.message);
    res.set('Content-Type', 'text/xml');
    res.send(`<Response><Message>Kuch error aaya hai. Thodi der baad try karein ya admin se contact karein: +923361617831</Message></Response>`);
  }
});

app.get('/', (req, res) => {
  res.send('🤖 AK Forex Trading Room Bot is LIVE!');
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`✅ AK Forex Bot running on port ${PORT}`));
