'use strict';
/* Cartoon Studio — গল্প বিশ্লেষক: গল্পের লেখা দিলেই সাইট নিজে JSON বানায়।
   বাইরের AI লাগে না — নিয়ম দেখে প্রতিটা লাইনের আলাদা সিন, সংলাপে বক্তা,
   চরিত্র (সম্পর্ক/পেশা/নাম), ব্যাকগ্রাউন্ড, এক্সপ্রেশন, প্রপস, মুড অনুযায়ী
   মিউজিক, আবহ শব্দ ও সাউন্ড ইফেক্ট বসায়। বাইরে থেকে বানানো JSON লোডও
   আগের মতোই চলবে। */
window.AutoStory = (() => {
  const SUF = '(?:টা|টি|টার|টাকে|টিতে|রা|দের|কে|রে|র|এর|তে|য়|য়|ও|ই)?';
  const wordRe = w => new RegExp('(^|[^\\p{L}\\p{M}])(' + w + ')' + SUF + '(?![\\p{L}\\p{M}])', 'u');
  const has = (t, re) => re.test(t);

  /* সম্পর্ক/পেশা → ক্যারেক্টার প্রিসেট (বেশি নির্দিষ্টটা আগে) */
  const WHO = [
    ['student_girl', 'ছাত্রী'], ['student_boy', 'ছাত্র'], ['doctor_f', 'মহিলা ডাক্তার|ডাক্তার আপা'], ['doctor', 'ডাক্তার'],
    ['nurse', 'নার্স|সেবিকা'], ['teacher_f', 'শিক্ষিকা|ম্যাডাম'], ['teacher', 'শিক্ষক|মাস্টার|স্যার|হেডস্যার'],
    ['headmaster', 'প্রধান শিক্ষক|হেডমাস্টার'], ['police', 'পুলিশ|দারোগা'], ['soldier', 'সৈনিক|সেনা'],
    ['freedom_fighter', 'মুক্তিযোদ্ধা'], ['farmer', 'কৃষক|চাষি|চাষী'], ['fisherman', 'জেলে'], ['boatman', 'মাঝি'],
    ['rickshaw_puller', 'রিকশাচালক|রিকশাওয়ালা|রিক্সাওয়ালা'], ['shopkeeper', 'দোকানদার|দোকানি'],
    ['teaseller', 'চা-ওয়ালা|চাওয়ালা'], ['chef', 'রাঁধুনি|বাবুর্চি'], ['barber', 'নাপিত'], ['tailor', 'দর্জি'],
    ['blacksmith', 'কামার'], ['potter', 'কুমার'], ['weaver', 'তাঁতি'], ['postman', 'ডাকপিয়ন|পিয়ন'],
    ['banker', 'ব্যাংকার'], ['lawyer', 'উকিল'], ['judge', 'বিচারক|জজ'], ['chairman', 'চেয়ারম্যান'],
    ['zamindar', 'জমিদার'], ['mahajan', 'মহাজন'], ['imam', 'ইমাম|হুজুর|মৌলভী'], ['baul', 'বাউল'],
    ['king', 'রাজা|বাদশা|বাদশাহ'], ['queen', 'রানি|রাণী|রানী'], ['fairy', 'পরী|পরি'],
    ['petni', 'পেতনি|পেত্নি|শাঁকচুন্নি'], ['witch', 'ডাইনি'], ['jinn', 'জিন'], ['mecho_bhoot', 'মেছো ভূত|ভূত'],
    ['skeleton_ghost', 'কঙ্কাল'], ['thief', 'চোর|ডাকাত'], ['beggar', 'ফকির|ভিক্ষুক'],
    ['groom', 'বর|দুলাভাই|নওশা'], ['bride', 'কনে|নতুন বউ'], ['new_bride', 'বউমা'],
    ['dadi', 'দাদি|দাদী|নানি|নানী|শাশুড়ি|বুড়ি|বৃদ্ধা'], ['dada', 'দাদা|দাদু|নানা'],
    ['bearded_old', 'বৃদ্ধ|বুড়া|মুরুব্বি'], ['amma_young', 'আম্মা|আম্মু|মা|মায়ে'],
    ['abba', 'আব্বা|আব্বু|বাবা|বাজান'], ['chacha', 'চাচা|কাকা|শ্বশুর'], ['aunty', 'চাচি|চাচী|খালা|ভাবি|ভাবী'],
    ['fufu', 'ফুফু|ফুপু'], ['mama', 'মামা'], ['sister', 'বড় বোন|আপা|আপু|বোন'],
    ['brother', 'বড় ভাই|ভাইয়া|ভাই'], ['wife', 'বউ|বৌ|স্ত্রী'], ['husband', 'স্বামী|জামাই'],
    ['child_boy', 'খোকা|ছোট ছেলে|শিশু|বাচ্চা'], ['child_girl', 'খুকি|ছোট মেয়ে'],
    ['girl_green', 'মেয়ে|মাইয়া'], ['ami_kid', 'ছেলে|পোলা|পুত'],
    ['youth_f', 'তরুণী|যুবতী'], ['youth', 'তরুণ|যুবক'], ['hijab_girl', 'হিজাবি'],
    ['mitu', 'মিতু'], ['ami_adult', 'আমি']
  ].map(([id, w]) => [id, wordRe(w), w.split('|')[0]]);

  const FEMALE_NAMES = /^(মিতু|রিনা|মিনা|শাহিদা|ফাতেমা|আয়েশা|রহিমা|করিমা|সালমা|নাসরিন|শারমিন|তানিয়া|রুমা|সুমা|লিমা|হালিমা|জরিনা|মর্জিনা|খাদিজা|আমেনা|রোকেয়া|শিলা|নীলা|পাখি|ফুল|চাঁদনী|সোনিয়া|রিয়া|প্রিয়া|দিয়া|মায়া|ছায়া|আলো|বৃষ্টি|নদী|কাজল|শিউলি|বকুল|গোলাপ|জবা|টুম্পা|রূপা|অনন্যা|সাদিয়া|মারিয়া|তাসনিম|নুসরাত|ফারজানা|শাকিলা|রাবেয়া|হাসিনা|খালেদা|মমতাজ|সুফিয়া|আনোয়ারা|দিলারা|শাহনাজ|রেহানা|বিলকিস|আফরোজা|সেলিনা|জেসমিন|পারভীন|শিরিন|নাজমা|রোজিনা|হেনা|মুক্তা|ঝর্ণা|স্বপ্না|কল্পনা|বাসন্তী|লক্ষ্মী|সরস্বতী|দুর্গা|কমলা|বিমলা|শেফালী|আরতি|মাধবী|কবিতা|সবিতা)$/u;

  /* জায়গা → ব্যাকগ্রাউন্ড (বেশি নির্দিষ্টটা আগে) */
  const WHERE = [
    ['operation', /অপারেশন থিয়েটার|অপারেশন/u], ['icu', /আইসিইউ|আই সি ইউ/u], ['emergency', /জরুরি বিভাগ|ইমার্জেন্সি/u],
    ['pharmacy', /ফার্মেসি|ওষুধের দোকান/u], ['ward', /হাসপাতাল|ওয়ার্ড|ক্লিনিক/u],
    ['basor', /বাসর/u], ['holud', /গায়ে হলুদ|হলুদের/u], ['wed_stage', /বিয়ের মঞ্চ|বিয়ের স্টেজ/u],
    ['pandal', /প্যান্ডেল|বিয়েবাড়ি|বিয়ের বাড়ি|বিয়ের দিন/u], ['wedding_tent', /বিয়ে|বিয়া|বিবাহ/u],
    ['shoshan', /শ্মশান/u], ['graveyard', /কবরস্থান|গোরস্থান|কবরের পাশে/u], ['haunted_house', /ভুতুড়ে বাড়ি|পোড়ো বাড়ি|পরিত্যক্ত বাড়ি/u],
    ['petni_tree', /শেওড়া গাছ|বটগাছ|গাছতলা/u], ['mosque_yard', /মসজিদ/u], ['eidgah', /ঈদগাহ/u],
    ['school', /শ্রেণিকক্ষ|ক্লাসরুম|ক্লাসে/u], ['primary_school', /স্কুল|বিদ্যালয়|পাঠশালা/u],
    ['library', /লাইব্রেরি|পাঠাগার/u], ['lab', /ল্যাব|গবেষণাগার/u], ['space', /মহাকাশ|চাঁদের দেশ|মঙ্গল গ্রহ/u],
    ['court', /আদালত|কোর্ট/u], ['police_station', /থানা/u], ['airport', /বিমানবন্দর|এয়ারপোর্ট/u],
    ['rail_station', /রেলস্টেশন|স্টেশন|ট্রেনে|ট্রেনের/u], ['bus_counter', /বাস কাউন্টার|বাসস্ট্যান্ড|বাসে/u],
    ['tea_stall', /চায়ের দোকান|চায়ের স্টল|টং দোকান/u], ['bazaar', /বাজার|হাটে|হাটের|দোকান/u],
    ['fair', /মেলায়|মেলার|নাগরদোলা/u], ['boishakhi_mela', /বৈশাখী মেলা|পহেলা বৈশাখ/u],
    ['restaurant', /রেস্তোরাঁ|হোটেলে খেতে|রেস্টুরেন্ট/u], ['shopping_mall', /শপিং মল|মার্কেট/u],
    ['city_road', /শহরের রাস্তা|ঢাকার রাস্তা|শহরে/u], ['office', /অফিস|ব্যাংক/u],
    ['kitchen', /রান্নাঘর|রান্না|চুলার পাশে|হেঁশেল/u], ['dining_room', /খাবার টেবিল|ডাইনিং|খেতে বস/u],
    ['drawing_room', /বসার ঘর|ড্রয়িং রুম|সোফা/u], ['room_day', /ঘরের ভেতর|ঘরে|রুমে|বিছানায়|খাটে|শোবার ঘর/u],
    ['cow_shed', /গোয়ালঘর|গরুর ঘর/u], ['pond_ghat', /পুকুরঘাট|পুকুরের ঘাট/u], ['pond_day', /পুকুর/u],
    ['boat_ghat', /নৌকা ঘাট|খেয়াঘাট|সাঁকো/u], ['river_bank', /নদীর|নদীতে|নদী|নৌকায়|নৌকা/u],
    ['kash_river', /কাশবন|কাশফুল/u], ['sea_beach', /সমুদ্র|সৈকত|সাগর/u], ['hills', /পাহাড়|ঝরনা/u],
    ['tea_garden', /চা বাগান/u], ['forest', /জঙ্গল|বনের|বনে|বন/u], ['mustard_field', /সরিষা|সর্ষে/u],
    ['jute_field', /পাটক্ষেত|পাটের/u], ['paddy_field', /ধানক্ষেত|ধানের ক্ষেত|ক্ষেতে|মাঠে|ধান/u],
    ['mango_yard', /আমতলা|আমগাছ|আম গাছ/u], ['gourd_yard', /লাউয়ের মাচা|মাচা/u],
    ['mud_yard', /মাটির ঘর|কুঁড়েঘর/u], ['playground', /খেলার মাঠ|মাঠে খেল/u],
    ['flood', /বন্যা|বানের পানি/u], ['winter_morning', /শীতের সকাল|কুয়াশা/u],
    ['rain_village', /বৃষ্টি/u], ['village_road', /কাঁচা রাস্তা|গ্রামের রাস্তা|রাস্তায়|পথে/u],
    ['tin_house_day', /টিনের ঘর|টিনের বাড়ি/u], ['village_day', /উঠান|উঠোন|গ্রামে|বাড়িতে|বাড়ি|বাসায়/u]
  ];

  const MOODS = [
    ['horror', /ভূত|পেতনি|পেত্নি|ভয়|আতঙ্ক|কবর|শ্মশান|কঙ্কাল|ভুতুড়ে|অন্ধকারে|চিৎকার করে উঠল/u],
    ['sad', /কান্না|কাঁদ|কান্দ|দুঃখ|কষ্ট|মন খারাপ|মারা গেল|মরে গেল|হারিয়ে|বিদায়|একা|অসুস্থ|ব্যথা|চোখে পানি|অশ্রু/u],
    ['romantic', /ভালোবাস|প্রেম|আদর|সোহাগ|বাসর|মনের মানুষ/u],
    ['tension', /রাগ|ঝগড়া|চিৎকার|হঠাৎ|চুরি|সন্দেহ|গোপন|বিপদ|ধমক|মারল|চড়|লড়াই|যুদ্ধ/u],
    ['happy', /হাসি|হাসল|হাসে|খুশি|আনন্দ|উৎসব|ঈদ|মজা|খেল/u]
  ];

  const SFX = [
    ['thunder', /বজ্র|বাজ পড়|মেঘ ডাক|বিদ্যুৎ চমক/u], ['rain_sfx', /বৃষ্টি|ঝমঝম/u],
    ['door', /দরজা খুল|দরজা বন্ধ|দরজায়|কপাট/u], ['knock', /কড়া নাড়|দরজায় টোকা|ঠক ঠক/u],
    ['phone', /ফোন বাজ|ফোন আস|মোবাইল বাজ|রিং হলো|কল আস/u], ['bell', /ঘণ্টা বাজ|স্কুলের ঘণ্টা|ঘণ্টি/u],
    ['rickshaw_bell', /রিকশার ঘণ্টি|রিক্সার ঘণ্টি/u], ['horn', /হর্ন|গাড়ির শব্দ|বাসের শব্দ/u],
    ['splash', /পানিতে পড়|ঝাঁপ দিল|ছিটা|ডুব দিল|সাঁতার/u], ['rooster', /মোরগ ডাক|মোরগের ডাক|ভোর হলো/u],
    ['cow', /গরু ডাক|হাম্বা/u], ['dog', /কুকুর ডাক|ঘেউ/u], ['cat', /বিড়াল ডাক|মিয়াঁও|ম্যাও/u],
    ['cooking', /রান্না|চুলায়|ভাজা|সাঁতল/u], ['slap', /চড় মার|থাপ্পড়|চড় দিল/u],
    ['cry_sfx', /কান্না|কাঁদতে|ফুঁপিয়ে/u], ['laugh_sfx', /হেসে উঠল|হাসতে হাসতে|খিলখিল/u],
    ['footsteps', /পায়ের শব্দ|হেঁটে আস|দৌড়ে আস/u], ['wind', /ঝড়|বাতাস বই|হাওয়া/u]
  ];

  const PROPS = [
    ['cycle', /সাইকেল/u], ['rickshaw', /রিকশা|রিক্সা/u], ['boat', /নৌকা/u], ['cow', /গরু/u],
    ['goat', /ছাগল/u], ['dog', /কুকুর/u], ['cat', /বিড়াল/u], ['hen', /মুরগি/u], ['duck', /হাঁস/u],
    ['fish', /মাছ/u], ['umbrella', /ছাতা/u], ['lamp', /হারিকেন|বাতি|প্রদীপ/u], ['book', /বই/u],
    ['letter', /চিঠি/u], ['money', /টাকা|পয়সা/u], ['gift', /উপহার/u], ['football', /ফুটবল/u],
    ['cricket', /ক্রিকেট|ব্যাট/u], ['kettle', /কেটলি/u], ['cup', /চায়ের কাপ|কাপে চা/u],
    ['plate', /থালা|প্লেটে ভাত/u], ['pot', /হাঁড়ি|পাতিল/u], ['kolshi', /কলসি/u],
    ['tubewell', /টিউবওয়েল|কলপাড়/u], ['mango_tree', /আমগাছ|আম গাছ/u], ['banana_tree', /কলা গাছ/u],
    ['car', /প্রাইভেট কার|গাড়ি/u], ['bus', /বাস/u], ['train', /ট্রেন/u], ['plane', /উড়োজাহাজ|বিমান/u],
    ['smartphone', /মোবাইল|ফোন/u], ['laptop', /ল্যাপটপ/u], ['tv', /টিভি|টেলিভিশন/u],
    ['school_bag', /স্কুল ব্যাগ|ব্যাগ কাঁধে/u], ['rain', /বৃষ্টি/u], ['lightning', /বজ্র|বিদ্যুৎ/u],
    ['moon', /চাঁদ|জোছনা|জ্যোৎস্না/u], ['sun', /সূর্য|রোদ/u], ['rainbow', /রংধনু/u],
    ['flower_pot', /ফুল/u], ['cake', /কেক/u], ['balloon', /বেলুন/u], ['ring', /আংটি/u],
    ['key', /চাবি/u], ['torch', /টর্চ/u], ['fishing_rod', /ছিপ|বড়শি/u], ['net', /জাল ফেল|মাছ ধরার জাল/u],
    ['spade', /কোদাল/u], ['sickle', /কাস্তে/u], ['axe', /কুড়াল/u], ['broom', /ঝাড়ু/u],
    ['swing', /দোলনা/u], ['kite', /ঘুড়ি/u]
  ];

  const EXPR = [
    ['cry', /কান্না|কাঁদ|কান্দ|চোখে পানি|অশ্রু|ফুঁপিয়ে/u], ['angry', /রাগ|ধমক|চিৎকার|খবরদার|ঝগড়া/u],
    ['scared', /ভয় পেল|ভয়ে|আতঙ্ক|কাঁপতে|শিউরে/u], ['surprised', /অবাক|আশ্চর্য|হতবাক|চমকে/u],
    ['laugh', /হেসে|হাসতে|খিলখিল/u], ['happy', /হাসি|খুশি|আনন্দ|মুচকি/u],
    ['sad', /দুঃখ|মন খারাপ|কষ্ট|একা|ব্যথা|অসুস্থ/u], ['shy', /লজ্জা|মুখ লুক|চোখ নামিয়ে/u],
    ['love', /ভালোবাস|প্রেম|আদর/u], ['thinking', /ভাবতে|ভাবল|চিন্তা|মনে মনে/u],
    ['sleepy', /ঘুম|ঝিম/u], ['proud', /গর্ব|বুক ফুলিয়ে/u], ['pain', /ব্যথা পেল|আঘাত|যন্ত্রণা/u]
  ];

  const SAY = /(বললেন|বললো|বলল|বললে|বলতে|বলে|কইলো|কইল|কইতাছে|জিজ্ঞেস করলেন|জিজ্ঞেস করল|জিগাইল|ডাকলেন|ডাকল|চিৎকার করল|ফিসফিস করল|উত্তর দিল|জবাব দিল|শুধালো|শুধাল|কয়)/u;
  const STOP = new Set(['তখন', 'তারপর', 'এরপর', 'হঠাৎ', 'আস্তে', 'ধীরে', 'জোরে', 'হেসে', 'কেঁদে', 'রেগে', 'ভয়ে', 'অবাক', 'হয়ে', 'দিকে', 'তাকিয়ে', 'কাছে', 'এসে', 'গিয়ে', 'বসে', 'দাঁড়িয়ে', 'শুনে', 'দেখে', 'মনে', 'মনে', 'আবার', 'তো', 'কি', 'কী', 'না', 'আর', 'কিন্তু', 'এবং', 'ও', 'সে', 'তিনি', 'তারা', 'এটা', 'ওটা', 'সেটা', 'এই', 'ওই', 'সেই', 'এক', 'দুই', 'খুব', 'অনেক', 'কিছু', 'সবাই', 'নিজে', 'আমাকে', 'তাকে', 'আমার', 'তার', 'এর', 'কথা', 'শেষে', 'প্রথমে', 'একদিন', 'একরাতে', 'সকালে', 'রাতে', 'বিকেলে', 'সন্ধ্যায়', 'দুপুরে', 'ভোরে']);

  function splitSentences(t) {
    const out = [];
    t.split(/\n+/).forEach(par => {
      par = par.trim(); if (!par) return;
      const parts = []; let cur = '', inQ = false;
      for (const ch of par) {
        cur += ch;
        if (ch === '“' || ch === '"') inQ = !inQ;
        else if (ch === '”') inQ = false;
        else if (!inQ && /[।?!…]/.test(ch)) { parts.push(cur); cur = ''; }
      }
      if (cur.trim()) parts.push(cur);
      parts.forEach(p => { p = p.trim(); if (p) out.push(p); });
    });
    return out;
  }

  /* একটা বাক্য থেকে সংলাপের টুকরো আলাদা করা */
  function unitsOf(sentence) {
    const units = [];
    const s = sentence.trim();
    /* নাম: সংলাপ */
    let m = s.match(/^([\p{L}\p{M}]{2,14}(?:\s[\p{L}\p{M}]{2,14})?)\s*[:：]\s*(.+)$/u);
    if (m && !/[।?!]/.test(m[1]) && !STOP.has(m[1].split(' ')[0])) {
      units.push({ kind: 'dlg', text: clean(m[2]), speakerName: m[1].trim(), context: s });
      return units;
    }
    /* উদ্ধৃতি */
    const q = /[“"]([^”"]{1,300})[”"]/gu;
    let last = 0, found = false;
    while ((m = q.exec(s))) {
      found = true;
      const before = s.slice(last, m.index).trim();
      const after = s.slice(m.index + m[0].length).trim();
      const speakerName = speakerFrom(before) || speakerFrom(after);
      const ctxText = (before + ' ' + after).trim();
      if (before && !SAY.test(before) && before.replace(/[,:\-—\s]/g, '').length > 12)
        units.push({ kind: 'narr', text: clean(before), context: s });
      units.push({ kind: 'dlg', text: clean(m[1]), speakerName, context: ctxText || s });
      last = m.index + m[0].length;
      if (after && SAY.test(after)) { last = s.length; break; }
    }
    if (found) {
      const tail = s.slice(last).trim();
      if (tail && !SAY.test(tail) && tail.replace(/[,:\-—\s।]/g, '').length > 12)
        units.push({ kind: 'narr', text: clean(tail), context: s });
      return units.filter(u => u.text);
    }
    /* ড্যাশ সংলাপ: — ... */
    m = s.match(/^[—\-–]\s*(.+)$/u);
    if (m) { units.push({ kind: 'dlg', text: clean(m[1]), speakerName: null, context: s }); return units; }
    /* "নাম বলল, ..." উদ্ধৃতি ছাড়া সংলাপ */
    m = s.match(/^(.{2,40}?)\s*(?:বললেন|বললো|বলল|কইলো|কইল)\s*[,:\-—]\s*(.+)$/u);
    if (m) {
      units.push({ kind: 'dlg', text: clean(m[2]), speakerName: speakerFrom(m[1]) || lastName(m[1]), context: s });
      return units;
    }
    units.push({ kind: 'narr', text: clean(s), context: s });
    return units;
  }
  const clean = t => String(t || '').replace(/\s+/g, ' ').replace(/^[,:\-—\s]+|[,:\-—\s]+$/g, '').trim();
  function lastName(t) {
    const words = clean(t).split(' ').filter(w => w && !STOP.has(w));
    return words.length ? words[words.length - 1] : null;
  }
  function speakerFrom(t) {
    if (!t) return null;
    const verbAt = t.search(SAY);
    const head = verbAt >= 0 ? t.slice(0, verbAt) : t;
    for (const [, re, label] of WHO) if (re.test(' ' + head + ' ')) return label;
    const known = head.trim().split(' ').filter(w => FEMALE_NAMES.test(w));
    if (known.length) return known[known.length - 1];
    const m = t.match(new RegExp('([\\p{L}\\p{M}]{2,14}(?:\\s[\\p{L}\\p{M}]{2,14})?)\\s*(?:কে|রে)?\\s*(?:হেসে|কেঁদে|রেগে|ভয়ে|আস্তে|ধীরে|জোরে|অবাক হয়ে)?\\s*' + SAY.source, 'u'));
    if (m) {
      const words = m[1].trim().split(' ').filter(w => !STOP.has(w));
      if (words.length) return words.join(' ');
    }
    return null;
  }

  function build(text, opts = {}) {
    const raw = String(text || '').trim();
    if (!raw) throw new Error('আগে গল্প লিখুন');
    let sentences = splitSentences(raw);
    /* প্রথম লাইন ছোট শিরোনাম হলে সেটা টাইটেল, সিন নয় */
    let title = opts.title || '';
    if (!title && sentences.length > 2 && sentences[0].length <= 42 && !/[।?!:：]/.test(sentences[0]) && !/["“]/.test(sentences[0])) {
      title = sentences[0]; sentences = sentences.slice(1);
    }
    let units = [];
    sentences.forEach(s => units.push(...unitsOf(s)));
    /* লম্বা বর্ণনা ভেঙে প্রতি লাইন আলাদা সিন */
    const splitLong = [];
    units.forEach(u => {
      if (u.kind === 'narr' && u.text.split(' ').length > 24) {
        u.text.split(/(?<=[,;])\s+|\s+(?:এবং|কিন্তু|তারপর|এরপর|তখন)\s+/u).forEach(p => {
          p = clean(p); if (p.split(' ').length >= 3) splitLong.push({ ...u, text: p });
        });
      } else splitLong.push(u);
    });
    units = splitLong.filter(u => u.text).slice(0, 200);
    if (!units.length) throw new Error('গল্প থেকে লাইন পাওয়া যায়নি');
    if (!title) title = units[0].text.replace(/[।?!].*$/, '').slice(0, 42);

    const characters = {};       // id -> preset
    const byKey = {};            // নাম/সম্পর্ক -> id
    let seq = 0;
    const presetOf = id => characters[id];
    function charFor(name, presetHint) {
      let key = (name || presetHint || 'ami').trim();
      const whoHit = WHO.find(([, re]) => re.test(' ' + key + ' '));
      if (whoHit && !presetHint) { presetHint = whoHit[0]; key = 'preset:' + presetHint; }
      else if (presetHint && WHO.some(([, , l]) => l === key)) key = 'preset:' + presetHint;
      if (byKey[key]) return byKey[key];
      let preset = presetHint;
      if (!preset) {
        const hit = WHO.find(([, re]) => re.test(' ' + key + ' '));
        preset = hit ? hit[0] : (FEMALE_NAMES.test(key.split(' ')[0]) ? 'youth_f' : 'youth');
      }
      /* একই প্রিসেটের দুজন হলে পোশাকের রং বদলে আলাদা করা */
      const same = Object.values(characters).filter(p => (typeof p === 'string' ? p : p.preset) === preset).length;
      const id = 'c' + (++seq) + '_' + preset;
      characters[id] = same ? { preset, top: ['#7a4fd0', '#2e9e6b', '#d04f6b', '#3a7bd5'][same % 4] } : preset;
      byKey[key] = id;
      return id;
    }
    function mentioned(t) {
      const hits = [];
      WHO.forEach(([preset, re, label]) => {
        const m = (' ' + t + ' ').match(re);
        if (m) hits.push({ preset, label, at: m.index });
      });
      Object.keys(byKey).forEach(name => {
        if (name.length >= 2 && t.includes(name) && !WHO.some(([, , l]) => l === name))
          hits.push({ id: byKey[name], at: t.indexOf(name) });
      });
      return hits.sort((a, b) => a.at - b.at);
    }

    let bg = 'village_day', cast = [], music = 'flute', lastSpeaker = null, time = 'day';
    const shots = units.map((u, i) => {
      const ctx = u.context || u.text;
      const narrText = u.kind === 'narr' ? u.text : ctx;
      /* সময় */
      if (/রাত|মধ্যরাত|জোছনা|পূর্ণিমা|ঘুমাতে|ঘুমিয়ে/u.test(narrText)) time = 'night';
      else if (/সন্ধ্যা|বিকেল|বিকাল|গোধূলি/u.test(narrText)) time = 'evening';
      else if (/সকাল|ভোর|দুপুর|পরদিন|পরের দিন|পরদিন সকালে/u.test(narrText)) time = 'day';
      /* ব্যাকগ্রাউন্ড: বর্ণনায় জায়গার কথা থাকলেই বদল, সংলাপের ভেতরের কথায় নয় */
      const prevBg = bg;
      if (u.kind === 'narr') {
        const w = WHERE.find(([, re]) => re.test(u.text));
        if (w) bg = w[0];
      }
      if (time === 'night') bg = { village_day: 'village_night', village_sunset: 'village_night', tin_house_day: 'home_yard_night', tin_house_sunset: 'home_yard_night', pond_day: 'moon_yard', pond_sunset: 'moon_yard', room_day: 'room_night' }[bg] || bg;
      else if (time === 'evening') bg = { village_day: 'village_sunset', tin_house_day: 'tin_house_sunset', pond_day: 'pond_sunset', village_night: 'village_sunset', room_night: 'room_day' }[bg] || bg;
      else bg = { rain_village: 'village_day', rain_city: 'city_road', village_night: 'village_day', village_sunset: 'village_day', home_yard_night: 'tin_house_day', moon_yard: 'pond_day', room_night: 'room_day', tin_house_sunset: 'tin_house_day', pond_sunset: 'pond_day' }[bg] || bg;
      const sceneChanged = bg !== prevBg;

      /* বক্তা ও কাস্ট */
      let speaker = null;
      if (u.kind === 'dlg') {
        speaker = u.speakerName ? charFor(u.speakerName) : (lastSpeaker || cast[0] || charFor('আমি', 'ami_adult'));
        lastSpeaker = speaker;
      }
      const hits = mentioned(u.kind === 'narr' ? u.text : ctx.replace(u.text, ' '));
      const hitIds = hits.map(h => h.id || charFor(h.label, h.preset));
      if (speaker) cast = [...new Set([speaker, ...hitIds, ...cast])].slice(0, 3);
      else if (hitIds.length) cast = [...new Set([...hitIds, ...cast])].slice(0, hitIds.length > 1 ? 3 : Math.min(2, cast.length + 1) || 1);
      if (/সবাই|সকলে|পরিবারের সবাই/u.test(narrText))
        cast = [...new Set([...cast, charFor('মা', 'amma_young'), charFor('বাবা', 'abba'), charFor('দাদি', 'dadi')])].slice(0, 3);
      if (!cast.length) cast = [charFor('আমি', 'ami_adult')];
      const main = speaker || hitIds[0] || cast[0];

      const exprHit = EXPR.find(([, re]) => re.test(ctx + ' ' + u.text));
      const expr = exprHit ? exprHit[0] : 'neutral';
      const moodHit = MOODS.find(([, re]) => re.test(ctx + ' ' + u.text));
      if (moodHit) music = moodHit[0];
      else if (sceneChanged) music = /wedding|pandal|holud|basor/.test(bg) ? 'romantic' : /haunted|graveyard|shoshan|petni/.test(bg) ? 'horror' : 'flute';

      const words = u.text.split(' ').length;
      const duration = Math.round(Math.min(9, Math.max(2.6, words * 0.42 + 1.1)) * 10) / 10;
      const spots = cast.length === 1 ? [0.5] : cast.length === 2 ? [0.32, 0.68] : [0.22, 0.5, 0.78];
      const actors = cast.map((id, n) => {
        const a = { char: id, x: spots[n], expression: id === main ? expr : 'neutral', gesture: id === speaker ? 'auto' : 'idle' };
        if (/বসে|বসল|বসে পড়ল/u.test(narrText) && id === main) a.pose = 'sit';
        if (/হেঁটে|হাঁটতে|এগিয়ে আস|কাছে আস|ফিরে আস|ঢুকল/u.test(narrText) && id === main && !speaker) a.walk = { to: [spots[n], 0.96], at: 0.3, dur: Math.min(2.4, duration - 0.8) };
        if (id === speaker) a.lines = [{ text: u.text, start: 0.3 }];
        return a;
      });

      const elements = [];
      if (i === 0 && title) elements.push({ type: 'pill', text: title.slice(0, 34), color: 'maroon', pos: 'top', at: 0.3, dur: Math.min(3, duration - 0.4) });
      const propHit = PROPS.find(([, re]) => re.test(u.kind === 'narr' ? u.text : ctx));
      if (propHit && !['rain', 'moon', 'sun', 'lightning', 'rainbow'].includes(propHit[0]))
        elements.push({ type: propHit[0], pos: [0.82, 0.96], size: 1, at: 0.2, dur: Math.round((duration - 0.3) * 10) / 10 });
      if (/ভালোবাস|প্রেম/u.test(u.text)) elements.push({ type: 'icon', name: 'hearts', pos: [0.5, 0.3], size: 130, at: 0.5, dur: Math.min(2.6, duration - 0.6) });
      if (expr === 'angry') elements.push({ type: 'icon', name: 'anger', pos: [spots[cast.indexOf(main)] || 0.5, 0.2], size: 90, at: 0.6, dur: Math.round(Math.min(2, duration - 0.7) * 10) / 10 });
      if (/\?|কী হলো|কেন/u.test(u.text) && u.kind === 'dlg') elements.push({ type: 'icon', name: 'question', pos: [0.5, 0.2], size: 100, at: 0.6, dur: Math.round(Math.min(2, duration - 0.7) * 10) / 10 });

      const sfx = SFX.filter(([, re]) => re.test(ctx + ' ' + u.text)).map(([id]) => ({ type: id, at: 0.25 })).slice(0, 2);
      const ambience = /বৃষ্টি/u.test(ctx) || /^rain_/.test(bg) ? 'rain'
        : /haunted|graveyard|shoshan|petni/.test(bg) ? 'haunted'
        : time === 'night' && !/room|kitchen|dining|drawing|office|school|hospital|ward|icu/.test(bg) ? 'night'
        : /bazaar|shop_row|fair|tea_stall|city_road|bus_counter|rail_station|pandal/.test(bg) ? 'market'
        : /river|pond|kash|flood|sea_beach|boat/.test(bg) ? 'river'
        : /কোকিল|বসন্ত|ফাগুন/u.test(ctx) ? 'cuckoo'
        : /room|kitchen|dining|drawing|office|school|hospital|ward|icu|library|lab|court/.test(bg) ? 'none' : 'birds';

      const shot = {
        id: i + 1, bg, duration, music, ambience,
        shot: i === 0 || sceneChanged ? 'wide' : expr === 'cry' || expr === 'scared' ? 'closeup' : speaker ? 'medium' : i % 3 === 2 ? 'closeup' : 'medium',
        camera: { zoom: [1, i % 2 ? 1.06 : 1.14] },
        actors, elements
      };
      if (sfx.length) shot.sfx = sfx;
      if (u.kind === 'narr') shot.narration = u.text;
      if (/বছর আগে|অনেক আগে|স্মৃতি|ছোটবেলায়/u.test(narrText)) shot.transition = { type: 'glitch_rewind', dur: 0.8 };
      else if (/বছর পর|অনেক বছর|বড় হয়ে/u.test(narrText)) shot.transition = { type: 'glitch_ff', dur: 0.8 };
      else if (sceneChanged) shot.transition = { type: 'fade', dur: 0.5 };
      return shot;
    });

    return {
      meta: {
        title, fps: 30, subtitles: true,
        watermark: opts.watermark || 'Cartoon Studio Bangla',
        aspect: opts.aspect || '16:9'
      },
      characters, shots
    };
  }

  return { build, splitSentences, unitsOf };
})();
