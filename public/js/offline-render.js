'use strict';
/* Cartoon Studio — অফলাইন ফ্রেম-বাই-ফ্রেম রেন্ডার (WebCodecs + mp4-muxer)
   আগের রিয়েল-টাইম রেকর্ডিংয়ে ধীর ফোন ফ্রেম বাদ দিত, অডিও এগিয়ে যেত —
   মাঝখানে অডিও/সাবটাইটেল/ভিডিও আগপিছ হয়ে যেত। এখানে প্রতিটা ফ্রেম
   নির্দিষ্ট টাইমস্ট্যাম্পে (frameIndex/fps) এনকোড হয়, অডিও OfflineAudioContext-এ
   একই টাইমলাইনে মিক্স হয় — ডিভাইস যত ধীরই হোক, সিঙ্ক কখনো ভাঙে না,
   শুধু রেন্ডারে সময় বেশি লাগতে পারে। WebCodecs না থাকলে app.js আগের
   MediaRecorder পথে ফলব্যাক করে (সতর্কবার্তাসহ)। */
window.OfflineRender = (() => {
  let cancelled = false, running = false, wakeLock = null;

  const supported = () => !!(window.VideoEncoder && window.VideoFrame && window.Mp4Muxer && window.OfflineAudioContext);
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  function hasAudio() {
    return Sound.enabled() || App.audio.narr || App.audio.bgm || (window.AutoVoice && AutoVoice.hasVoice()) ||
      App.proj.shots.some(s => s.actors.some(a => a.lines.some(l => l.audio && Assets.audio[l.audio])));
  }

  async function pickVideoConfig(width, height, fps, bitrate) {
    const codecs = ['avc1.64002A', 'avc1.640028', 'avc1.4D402A', 'avc1.42002A', 'avc1.640033'];
    for (const hw of ['prefer-hardware', 'no-preference', 'prefer-software']) {
      for (const codec of codecs) {
        const cfg = { codec, width, height, bitrate, framerate: fps, bitrateMode: 'variable', latencyMode: 'quality', hardwareAcceleration: hw, avc: { format: 'avc' } };
        try { const r = await VideoEncoder.isConfigSupported(cfg); if (r && r.supported) return cfg; } catch (e) { }
      }
    }
    return null;
  }
  async function pickAudioConfig(sampleRate) {
    if (!window.AudioEncoder || !window.AudioData) return null;
    /* AAC প্রথম পছন্দ (সব প্লেয়ারে চলে); না থাকলে Opus-in-MP4 — তবু সিঙ্ক ঠিক থাকে,
       YouTube/Facebook আপলোডে সমস্যা হয় না। রিয়েল-টাইম ফলব্যাকের চেয়ে ভালো। */
    for (const [codec, muxerCodec] of [['mp4a.40.2', 'aac'], ['opus', 'opus']]) {
      const cfg = { codec, sampleRate, numberOfChannels: 2, bitrate: 160000 };
      try { const r = await AudioEncoder.isConfigSupported(cfg); if (r && r.supported) return { cfg, muxerCodec }; } catch (e) { }
    }
    return null;
  }

  /* পুরো টাইমলাইনের অডিও অফলাইনে মিক্স: বর্ণনা + মিউজিক ফাইল + সংলাপ ক্লিপ + আবহ/সুর (ডাকিংসহ) */
  async function mixAudio(total, sampleRate) {
    const octx = new OfflineAudioContext(2, Math.max(1, Math.ceil(total * sampleRate)), sampleRate);
    const master = octx.createGain(); master.connect(octx.destination);
    const A = App.audio, srcs = [];
    const src = (buf, when, gain, loop) => {
      const s = octx.createBufferSource(); s.buffer = buf; s.loop = !!loop;
      const g = octx.createGain(); g.gain.value = gain; s.connect(g); g.connect(master);
      s.start(Math.max(0, when)); srcs.push(s);
    };
    if (A.narr) src(A.narr, 0, 1);
    if (A.bgm) src(A.bgm, 0, (+document.querySelector('#bgmVol').value || 25) / 100, true);
    App.proj.shots.forEach(sh => sh.actors.forEach(a => a.lines.forEach(l => {
      const au = l.audio && Assets.audio[l.audio]; if (au) src(au.buffer, sh.start + l.start, 1);
    })));
    Sound.schedule(0, 0, octx, master, srcs);
    if (window.AutoVoice) AutoVoice.scheduleNarr(0, 0, octx, master, srcs);
    return await octx.startRendering();
  }

  function encodeAudio(buffer, muxer, cfg) {
    return new Promise((resolve, reject) => {
      const enc = new AudioEncoder({
        output: (chunk, meta) => muxer.addAudioChunk(chunk, meta),
        error: reject
      });
      enc.configure(cfg);
      const sr = buffer.sampleRate, total = buffer.length, CH = 4096;
      const chans = [buffer.getChannelData(0), buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : buffer.getChannelData(0)];
      (async () => {
        try {
          for (let off = 0; off < total; off += CH) {
            if (cancelled) { try { enc.close(); } catch (e) { } return resolve(false); }
            const n = Math.min(CH, total - off);
            const data = new Float32Array(n * 2);
            data.set(chans[0].subarray(off, off + n), 0);
            data.set(chans[1].subarray(off, off + n), n);
            const ad = new AudioData({ format: 'f32-planar', sampleRate: sr, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round(off * 1e6 / sr), data });
            enc.encode(ad); ad.close();
            while (enc.encodeQueueSize > 16 && !cancelled) await sleep(5);
          }
          await enc.flush(); enc.close(); resolve(true);
        } catch (e) { try { enc.close(); } catch (e2) { } reject(e); }
      })();
    });
  }

  function cleanup() {
    running = false; App.offlineRendering = false; App.recording = false;
    if (window.__restorePreview) window.__restorePreview(); else { App.S = 1; canvas.width = W; canvas.height = H; }
    document.querySelector('#bRender').disabled = false;
    if (wakeLock) { try { wakeLock.release(); } catch (e) { } wakeLock = null; }
    draw(); updateUI();
  }

  /* true = অফলাইন রেন্ডার হাতে নেওয়া হয়েছে; false = ফলব্যাক দরকার (শুরুই হয়নি) */
  async function start() {
    if (running || !supported()) return false;
    const proj = App.proj, total = proj.total;
    const fps = Math.min(60, Math.max(1, Math.round(proj.meta.fps || 30)));
    const S = +document.querySelector('#qSel').value;
    const width = Math.round(W * S), height = Math.round(H * S);
    const bitrate = S > 1 ? 12e6 : 8e6;
    const audioWanted = hasAudio();
    const vcfg = await pickVideoConfig(width, height, fps, bitrate);
    if (!vcfg) return false;
    const sampleRate = 48000;
    const apick = audioWanted ? await pickAudioConfig(sampleRate) : null;
    if (audioWanted && !apick) return false; // অডিওসহ MP4 বানানো যাবে না — ফলব্যাক
    const acfg = apick && apick.cfg;

    cancelled = false; running = true;
    pause(); App.offlineRendering = true; App.recording = true; App.renderCancelled = false;
    App.S = S; canvas.width = width; canvas.height = height; App.T = 0; draw();
    document.querySelector('#bRender').disabled = true;
    document.querySelector('#rOut').hidden = true;
    document.querySelector('#rBar').style.width = '0%';
    if (navigator.wakeLock) { try { wakeLock = await navigator.wakeLock.request('screen'); } catch (e) { } }
    const note = `ফ্রেম-বাই-ফ্রেম রেন্ডার চলছে (${width}×${height}, ${fps}fps) — অডিও/সাবটাইটেল/ভিডিওর সিঙ্ক ঠিক থাকবে। ধীর ফোনে ${S > 1 ? '1080p-তে ' : ''}সময় বেশি লাগতে পারে; পপ-আপ এখন বন্ধ করা যাবে না, ট্যাব/অ্যাপ সামনে রাখুন।`;
    if (window.onRenderStart) window.onRenderStart(total, note);
    const rStat = document.querySelector('#rStat'), rBar = document.querySelector('#rBar');

    let venc = null;
    try {
      const muxer = new Mp4Muxer.Muxer({
        target: new Mp4Muxer.ArrayBufferTarget(),
        video: { codec: 'avc', width, height, frameRate: fps },
        audio: acfg ? { codec: apick.muxerCodec, numberOfChannels: 2, sampleRate } : undefined,
        fastStart: 'in-memory',
        firstTimestampBehavior: 'strict'
      });

      if (acfg) {
        rStat.textContent = 'অডিও মিক্স হচ্ছে…';
        const mixed = await mixAudio(total, sampleRate);
        if (cancelled) throw { cancelled: true };
        const ok = await encodeAudio(mixed, muxer, acfg);
        if (!ok || cancelled) throw { cancelled: true };
      }

      let encErr = null;
      venc = new VideoEncoder({
        output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
        error: e => { encErr = e; }
      });
      venc.configure(vcfg);

      const totalFrames = Math.max(1, Math.round(total * fps));
      const keyEvery = fps * 2;
      for (let i = 0; i < totalFrames; i++) {
        if (cancelled) throw { cancelled: true };
        if (encErr) throw encErr;
        App.T = i / fps;
        draw();
        const frame = new VideoFrame(canvas, { timestamp: Math.round(i * 1e6 / fps), duration: Math.round(1e6 / fps) });
        venc.encode(frame, { keyFrame: i % keyEvery === 0 });
        frame.close();
        const pct = (i + 1) / totalFrames * 100;
        rBar.style.width = pct + '%';
        rStat.textContent = `রেন্ডার হচ্ছে… ${Math.round(pct)}% (ফ্রেম ${i + 1}/${totalFrames})`;
        if (window.onRenderProgress) window.onRenderProgress(pct, App.T, total);
        while (venc.encodeQueueSize > 8 && !cancelled && !encErr) await sleep(5);
        if (i % 4 === 3) await sleep(0); // UI/বাতিল বাটনকে সুযোগ দেওয়া
      }
      rStat.textContent = 'শেষ ধাপ — ফাইল তৈরি হচ্ছে…';
      await venc.flush(); venc.close(); venc = null;
      if (cancelled) throw { cancelled: true };
      muxer.finalize();
      const blob = new Blob([muxer.target.buffer], { type: 'video/mp4' });
      App.vidBlob = blob; App.vidExt = 'mp4'; App.vidRes = width + '×' + height; App.T = total;
      const v = document.querySelector('#rVideo');
      if (v.src) URL.revokeObjectURL(v.src);
      v.src = URL.createObjectURL(blob);
      document.querySelector('#rOut').hidden = false;
      document.querySelector('#rInfo').textContent = `MP4${apick && apick.muxerCodec === 'opus' ? ' (Opus অডিও)' : ''} · ${(blob.size / 1048576).toFixed(1)} MB · ${width}×${height} · ${fps}fps`;
      rStat.textContent = 'শেষ ✅'; rBar.style.width = '100%';
      cleanup();
      if (window.onRenderDone) window.onRenderDone(App.vidBlob, App.vidExt);
      if (window.autoSaveRenderedVideo) window.autoSaveRenderedVideo();
    } catch (e) {
      if (venc) { try { venc.close(); } catch (e2) { } }
      if (e && e.cancelled) {
        rStat.textContent = 'রেন্ডার বাতিল করা হয়েছে'; rBar.style.width = '0%';
        cleanup();
        if (window.onRenderCancelled) window.onRenderCancelled();
      } else {
        console.error('Offline render failed:', e);
        rStat.textContent = 'রেন্ডারে সমস্যা হয়েছে — 720p দিয়ে আবার চেষ্টা করুন, বা Chrome ব্রাউজারে রেন্ডার করুন';
        rBar.style.width = '0%';
        cleanup();
        if (window.onRenderCancelled) window.onRenderCancelled();
        if (window.csToast) csToast('রেন্ডার ব্যর্থ — 720p দিয়ে চেষ্টা করুন');
      }
    }
    return true;
  }

  function cancel() { if (running) cancelled = true; }
  return { supported, start, cancel, get running() { return running; } };
})();
