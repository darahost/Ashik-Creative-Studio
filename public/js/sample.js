'use strict';
/* Cartoon Studio — sample project + JSON schema documentation (also embedded in the Claude prompt) */

const SAMPLE_PROJECT = {
  meta: { title: 'ডেমো: দুই পরিবারের গল্প', fps: 30, watermark: 'Cartoon Studio Bangla', subtitles: false, aspect: '16:9' },
  characters: {
    ami: 'ami_adult', amma: 'amma_old', ami_kid: 'ami_kid', amma_y: 'amma_young', abba: 'abba', mama: 'mama', fufu: 'fufu',
    dadi: 'dadi', mitu: 'mitu', mitu_kid: 'mitu_kid', ami_eid: 'ami_kid_eid', abba_eid: 'abba_eid', banker: 'banker'
  },
  shots: [
    { id: 1, bg: 'village_night', shot: 'wide', duration: 4, camera: { zoom: [1, 1.2] }, narration: 'সেই রাতে আমার জীবনের সবচেয়ে বড় ঘটনাটা ঘটল।',
      actors: [{ char: 'ami', x: 0.3, y: 0.95, gesture: 'idle' }] },
    { id: 2, bg: 'room_night', shot: 'medium', duration: 4.2, narration: 'আমি আম্মাকে মনের কথাটা বলে ফেললাম।',
      actors: [{ char: 'ami', x: 0.3, expression: 'sad', gesture: 'auto', lines: [{ text: 'আম্মা, আমি মিতুকে বিয়ে করতে চাই', start: 0.3 }] },
               { char: 'amma', x: 0.72, expression: 'surprised', gesture: 'idle' }] },
    { id: 3, bg: 'room_night', shot: 'medium', duration: 3.8,
      actors: [{ char: 'ami', x: 0.3, expression: 'sad', gesture: 'idle' },
               { char: 'amma', x: 0.72, expression: 'angry', gesture: 'auto', lines: [{ text: 'খবরদার! ওই নাম মুখে আনবি না!', start: 0.2 }] }],
      elements: [{ type: 'icon', name: 'anger', pos: [0.74, 0.2], size: 90, at: 0.8, dur: 2 }] },
    { id: 4, bg: 'room_night', shot: 'medium', duration: 1.6,
      camera: { zoom: [1.05, 1.15], shake: [{ at: 0.45, dur: 0.5, amp: 14 }] },
      actors: [{ char: 'ami', x: 0.3, expression: 'surprised', gesture: 'idle' },
               { char: 'amma', x: 0.72, expression: 'angry', gesture: 'slap' }],
      elements: [{ type: 'icon', name: 'impact', pos: [0.4, 0.36], size: 160, at: 0.45, dur: 0.7 }, { type: 'flash', at: 0.45, dur: 0.18 }] },
    { id: 5, bg: 'room_night', shot: 'closeup', duration: 3.4, transition: { type: 'glitch_rewind', dur: 0.8 }, camera: { zoom: [1, 1.1] },
      actors: [{ char: 'ami', x: 0.5, expression: 'cry', gesture: 'cheek' }],
      elements: [{ type: 'pill', text: '২৭ বছরে প্রথম চড়', color: 'maroon', pos: 'bottom', at: 0.4, dur: 2.6 }] },
    { id: 6, bg: 'village_day', shot: 'wide', duration: 3.6, camera: { zoom: [1, 1.12] },
      actors: [{ char: 'ami_kid', x: 0.36, gesture: 'wave', expression: 'happy' }, { char: 'amma_y', x: 0.62, expression: 'happy', gesture: 'idle' }],
      elements: [{ type: 'pill', text: '১৭ বছর আগে', color: 'blue', pos: 'top', at: 0.3, dur: 2.6 }, { type: 'pill', text: 'আমি · ১০ বছর', color: 'brown', anchor: 'ami_kid', at: 0.9, dur: 2.2 }] },
    { id: 7, bg: 'village_day', shot: 'wide', duration: 7.5, blur: 4, narration: 'আম্মা-মামা আর আব্বা-ফুফু — দুই ভাইবোনের অদল-বদল বিয়ে।',
      actors: [],
      elements: [{ type: 'familytree', at: 0.4, dur: 7, people: { tl: { name: 'আম্মা', char: 'amma_y' }, tr: { name: 'আব্বা', char: 'abba' }, bl: { name: 'মামা', char: 'mama' }, br: { name: 'ফুফু', char: 'fufu' } }, siblingLabel: 'ভাই-বোন', marriageLabel: 'বিয়া' }] },
    { id: 8, bg: 'wedding_tent', shot: 'medium', duration: 4,
      actors: [{ char: 'mama', x: 0.35, expression: 'happy', gesture: 'idle' }, { char: 'fufu', x: 0.65, expression: 'shy', gesture: 'cheek' }],
      elements: [{ type: 'icon', name: 'hearts', pos: [0.5, 0.45], size: 150, at: 0.3, dur: 3.4 }] },
    { id: 9, bg: 'village_day', shot: 'wide', duration: 3.6,
      actors: [{ char: 'abba', x: 0.2, expression: 'happy', gesture: 'wave' }, { char: 'amma_y', x: 0.38, expression: 'happy' }, { char: 'ami_kid', x: 0.5, expression: 'happy' },
               { char: 'mama', x: 0.64, expression: 'happy', gesture: 'wave' }, { char: 'fufu', x: 0.8, expression: 'happy' }],
      elements: [{ type: 'pill', text: 'প্রতি শুক্রবার', color: 'black', pos: 'top', at: 0.3, dur: 2.8 }] },
    { id: 10, bg: 'tin_house_sunset', shot: 'medium', duration: 6.5, transition: { type: 'fade', dur: 0.5 },
      actors: [{ char: 'abba', x: 0.3, expression: 'angry', gesture: 'auto', lines: [{ text: 'আমি তোমার দুলাভাই, মনে রেখো!', start: 0.4 }] },
               { char: 'mama', x: 0.7, expression: 'angry', gesture: 'auto', lines: [{ text: 'আর আমি তোমার বউয়ের বড় ভাই!', start: 3.0 }] }],
      elements: [{ type: 'pill', text: 'দুলাভাই', color: 'blue', anchor: 'abba', at: 0.5, dur: 2.5 }, { type: 'pill', text: 'বউয়ের বড় ভাই', color: 'maroon', anchor: 'mama', at: 3.1, dur: 2.8 },
                 { type: 'icon', name: 'question', pos: [0.5, 0.2], size: 110, at: 2.2, dur: 1.6 }, { type: 'ribbons', pos: [0.45, 0.4], at: 1, dur: 4 }] },
    { id: 11, bg: 'village_sunset', shot: 'wide', duration: 3.6, transition: { type: 'cut' },
      actors: [{ char: 'abba_eid', x: 0.35 }, { char: 'ami_eid', x: 0.5 }],
      elements: [{ type: 'pill', text: 'ঈদের সকাল', color: 'green', pos: 'top', at: 0.2, dur: 2.2 }, { type: 'dust', pos: [0.55, 0.6], size: 1.4, at: 1.4, dur: 2 }] },
    { id: 12, bg: 'kitchen', shot: 'medium', duration: 3.6,
      actors: [{ char: 'dadi', x: 0.55, expression: 'sad', gesture: 'hold_bowl' }],
      elements: [{ type: 'pill', text: 'সেমাই নাই', color: 'maroon', pos: [0.72, 0.16], at: 0.3, dur: 2.8 }, { type: 'icon', name: 'cross', pos: [0.55, 0.52], size: 120, at: 1.2, dur: 1.8 }] },
    { id: 13, bg: 'dining_room', shot: 'medium', duration: 6.5, transition: { type: 'glitch_ff', dur: 0.8 },
      actors: [{ char: 'abba', x: 0.3, pose: 'sit', expression: 'sad', gesture: 'idle' },
               { char: 'amma_y', x: 0.7, pose: 'sit', expression: 'sad', gesture: 'auto', lines: [{ text: 'লবণটা দাও', start: 3.2 }] }],
      elements: [{ type: 'brickwall', pos: [0.5, 0.78], width: 170, height: 420, label: 'দেয়াল', at: 0.3, dur: 6 }, { type: 'speech', text: 'লবণটা দাও', anchor: 'amma_y', at: 3.2, dur: 2.2 }] },
    { id: 14, bg: 'office', shot: 'medium', duration: 4.2,
      actors: [{ char: 'banker', x: 0.3, gesture: 'idle' }, { char: 'ami', x: 0.68, expression: 'thinking', gesture: 'chest' }],
      elements: [{ type: 'pill', text: '১৭ বছর পর', color: 'blue', pos: 'top', at: 0.3, dur: 2 }, { type: 'pill', text: 'ঢাকা · ব্যাংক', color: 'green', pos: [0.5, 0.2], at: 1.2, dur: 2.6 }] },
    { id: 15, bg: 'pond_sunset', shot: 'medium', duration: 3.6,
      actors: [{ char: 'mitu', x: 0.5, expression: 'happy', gesture: 'idle' }],
      elements: [{ type: 'pill', text: 'মিতু', color: 'pink', anchor: 'mitu', at: 0.3, dur: 3 }, { type: 'pill', text: '৩ বছরের ছোট', color: 'maroon', pos: [0.5, 0.88], at: 1, dur: 2.4 }] },
    { id: 16, bg: 'paddy_field', shot: 'wide', duration: 4.4,
      actors: [{ char: 'ami_kid', x: 0.4, y: 0.95, expression: 'happy', gesture: 'wave' }, { char: 'mitu_kid', x: 0.6, y: 0.95, expression: 'happy', gesture: 'wave' }],
      elements: [{ type: 'kite', pos: [0.5, 0.16], at: 0, dur: 4.4 }, { type: 'speech', text: 'ভাইয়া!', anchor: 'mitu_kid', at: 0.8, dur: 2 }] },
    { id: 17, bg: 'room_night', shot: 'medium', duration: 8.5,
      actors: [{ char: 'ami', x: 0.3, expression: 'sad', gesture: 'auto', lines: [{ text: 'আম্মা, ওই দেয়ালটা আর কতদিন থাকবে?', start: 0.4 }] },
               { char: 'amma', x: 0.72, expression: 'sad', gesture: 'auto', lines: [{ text: 'আমি তো আমার ভাইকেই হারিয়েছি রে...', start: 4.2 }] }],
      elements: [{ type: 'thought', chars: ['dadi', 'fufu'], anchor: 'amma', at: 5.2, dur: 3 }] }
  ]
};

const SCHEMA_DOC = `
JSON প্রজেক্ট কাঠামো (শুধু বৈধ JSON, মন্তব্য নয়):

{
  "meta": { "title": "...", "fps": 30, "watermark": "চ্যানেলের নাম", "subtitles": false, "aspect": "16:9" },  // aspect: "16:9" (YouTube) বা "9:16" (Shorts/Reels)
  "characters": { "<id>": "<preset_id>"  অথবা  { "preset": "<preset_id>", "skin": "tan|light|brown|dark|old", "top": "#hex", "bottomColor": "#hex", "hairColor": "#hex", "beard": "short|moustache|full", "glasses": true, "headwear": "ghomta|cap|topi|none" } },
  "shots": [ {
      "id": 1,
      "duration": 4.0,                       // সেকেন্ড (না দিলে সংলাপ/এলিমেন্ট থেকে অনুমান)
      "bg": "<background_id>",  "bgColor": "#hex (শুধু bg=plain)",  "blur": 0,
      "grade": "none|night|sunset|sepia|roomnight|cool",   // না দিলে bg-র ডিফল্ট
      "shot": "wide|medium|closeup",         // ক্যারেক্টার সাইজ/ফ্রেমিং
      "camera": { "zoom": [1.0, 1.15], "focus": [0.5, 0.5], "pan": [0, 0], "shake": [ {"at":0.4,"dur":0.5,"amp":12} ] },
      "narration": "বর্ণনার লাইন (প্রিভিউ/সাবটাইটেল/ভয়েস স্ক্রিপ্টের জন্য)",
      "transition": "cut|fade|fadewhite|fadeblack|glitch_rewind|glitch_ff|wipe|zoom"  অথবা  { "type": "glitch_ff", "dur": 0.8 },   // এই শট থেকে পরের শটে যাওয়ার ট্রানজিশন
      "actors": [ {
          "char": "<character id>",
          "x": 0.5,  "y": 0.96,              // 0..1 (পায়ের অবস্থান); y না দিলে shot অনুযায়ী ঠিক হয়
          "scale": 1.0,  "flip": false,  "pose": "stand|sit",
          "expression": "neutral|happy|angry|sad|cry|surprised|thinking|shy",
          "expressions": [ {"at": 2.0, "name": "angry"} ],
          "gesture": "auto|idle|point|raise_hand|wave|hip|cheek|chest|cross|plead|fist_up|wipe_tears|shrug|hold_head|phone|slap|hold_bowl",
          "gestures": [ {"at": 1.5, "name": "point"} ],
          "look": "front|left|right|down",
          "enter": "fade|pop|left|right", "enterAt": 0, "enterDur": 0.5,
          "walk": { "to": [0.7, 0.96], "at": 0.5, "dur": 2 },
          "lines": [ { "text": "চরিত্রের সংলাপ", "start": 0.3, "dur": 2.0, "audio": "ফাইলের_নাম.mp3 (ঐচ্ছিক)" } ]
      } ],
      "elements": [ { "type": "<element_type>", "at": 0.3, "dur": 2.5, "pos": [0.5, 0.1] অথবা "top|bottom|center|topleft|topright", "anchor": "<char id>", ... } ]
  } ]
}

নিয়ম:
- "gesture":"auto" দিলে কথা বলার সময় ক্যারেক্টার নিজে মুখ, হাত, মাথা ও শরীর নাড়ে (লিপ-সিঙ্ক স্বয়ংক্রিয়)।
- সংলাপ "lines" এ লিখুন। বক্তা ছাড়া অন্যরা শ্রোতা (ব্লিঙ্ক ও শ্বাস চলে)।
- সময় (at/start) শটের শুরু থেকে সেকেন্ডে।
- elements পপ-ইন হয়ে dur পর ফেড-আউট হয়। anchor দিলে ওই ক্যারেক্টারের মাথার উপরে বসে।
- pill: {text, color: maroon|blue|green|pink|brown|black|white|purple|orange}; keyword: {text}; speech: {text, anchor}; thought: {icon|text|chars:[ids], anchor};
  icon: {name, size}; familytree: {people:{tl,tr,bl,br:{name,char}}, siblingLabel, marriageLabel}; calendar: {title, circles:[3,6,9]}; monthcounter: {from,to,label}; brickwall: {width,height,label}; title: {text, sub}.
- titlecard: {text, sub} (প্রথম শটে গল্পের নাম)। সংলাপ (lines) দিলে স্পিচ বাবল নিজে থেকে আসে; narration নিচে হলুদ-হাইলাইট ক্যাপশন হয় (meta.subtitles:true)।
- rickshaw|van|cycle এ "passengers":["id","id"]।
- অবজেক্ট (সাইকেল, গাড়ি, গরু, টেবিল ইত্যাদি): {type, pos:[x,y] (নিচের-মাঝখান), size, flip, front (ক্যারেক্টারের সামনে), color, move:{to:[x,y], at, dur}, rider:<char id> (cycle|rickshaw|van|motorbike), text (signboard|blackboard|slate)}।
`;
