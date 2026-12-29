/* Cartoon Studio Bangla — ফ্রি বাংলা ভয়েস (TTS) প্রক্সি।
   গল্প/JSON লোড হলেই স্টুডিও প্রতিটা লাইনের ভয়েস নিজে বানায়; ব্রাউজার
   থেকে সরাসরি Google Translate TTS ডাকা যায় না (CORS নেই), তাই এই
   Vercel ফ্রি serverless function মাঝখানে থেকে MP3 এনে দেয়।
   কোনো API key/বিলিং লাগে না। উত্তর ক্যাশযোগ্য — একই লেখা বারবার
   এলে ব্রাউজার/সার্ভিস-ওয়ার্কার ক্যাশ থেকেই চলবে।
   GET /api/tts?text=<বাংলা লেখা>  (সর্বোচ্চ 200 অক্ষর; লম্বা লেখা
   ক্লায়েন্ট টুকরো করে পরপর জোড়া দেয়) */
"use strict";

module.exports = async (req, res) => {
  if (req.method !== "GET") {
    res.status(405).json({ error: "GET only" });
    return;
  }
  const text = String((req.query && req.query.text) || "").trim();
  if (!text) {
    res.status(400).json({ error: "text লাগবে" });
    return;
  }
  if (text.length > 200) {
    res.status(400).json({ error: "লেখা বেশি লম্বা (সর্বোচ্চ 200 অক্ষর) — টুকরো করে পাঠান" });
    return;
  }
  const url = "https://translate.google.com/translate_tts?ie=UTF-8&tl=bn&client=tw-ob&q=" +
    encodeURIComponent(text);
  try {
    const r = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36",
        "Referer": "https://translate.google.com/"
      }
    });
    if (!r.ok) {
      res.status(502).json({ error: "ভয়েস সার্ভিস সাড়া দিচ্ছে না (" + r.status + ")" });
      return;
    }
    const buf = Buffer.from(await r.arrayBuffer());
    if (!buf.length) {
      res.status(502).json({ error: "ভয়েস খালি এসেছে" });
      return;
    }
    res.setHeader("Content-Type", "audio/mpeg");
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    res.status(200).send(buf);
  } catch (e) {
    res.status(502).json({ error: "ভয়েস আনতে সমস্যা হয়েছে" });
  }
};
