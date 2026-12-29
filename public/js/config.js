/* পাবলিক কী: সবার দেখার জন্যই তৈরি; ডাটার নিরাপত্তা ডাটাবেসের নিয়মে */
window.SB = supabase.createClient('https://kvlvyrnxprxibfajcpob.supabase.co', 'sb_publishable_ZYnGjuV3ltdTAGW-LV8g5Q_7whCxnSM');
window.$id = i => document.getElementById(i);
window.el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(k => k != null && k !== false)); return e; };
window.bdDate = d => new Date(d).toLocaleDateString('bn-BD', { day: 'numeric', month: 'long', year: 'numeric' });
