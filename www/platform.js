// Android bridge: gives the app the same `api` the desktop version gets from Electron.
(() => {
  const C = window.Capacitor, P = C.Plugins, FS = P.Filesystem, G = P.Gallery;
  const EXT = ['mp4', 'm4v', 'webm', 'mov', 'mkv', 'ogv'];
  const KEY = 'moviehouse.library';
  const L = {}, cancelled = new Set();
  const emit = (c, d) => (L[c] || []).forEach(f => f(d));
  const safe = n => n.replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').slice(0, 120) || 'video';
  const b64 = blob => new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result).split(',')[1]);
    r.onerror = rej;
    r.readAsDataURL(blob);
  });
  document.documentElement.classList.add('mobile');

  async function copyIn(f) {
    const path = `videos/${Date.now()}_${safe(f.name)}`, CH = 3 * 1024 * 1024;
    for (let o = 0; o < f.size; o += CH) {
      const data = await b64(f.slice(o, o + CH));
      if (o === 0) await FS.writeFile({ path, directory: 'DATA', data, recursive: true });
      else await FS.appendFile({ path, directory: 'DATA', data });
    }
    const { uri } = await FS.getUri({ path, directory: 'DATA' });
    return { path: uri, name: f.name, size: f.size };
  }

  window.api = {
    mobile: true,
    src: p => C.convertFileSrc(p),
    load: async () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } },
    save: async d => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { toast('Storage is full. Delete some videos.'); } return true; },
    pick: () => new Promise(res => {
      const i = document.createElement('input');
      i.type = 'file'; i.accept = 'video/*'; i.multiple = true;
      i.onchange = async () => {
        const fs = [...i.files], out = [];
        for (let n = 0; n < fs.length; n++) {
          toast(`Copying ${n + 1} of ${fs.length}: ${fs[n].name}`);
          try { out.push(await copyIn(fs[n])); } catch { toast('Could not add ' + fs[n].name); }
        }
        res(out);
      };
      i.oncancel = () => res([]);
      i.click();
    }),
    stat: async () => [], pathFor: () => '',
    exists: async p => { try { await FS.stat({ path: p }); return true; } catch { return false; } },
    reveal: async () => {}, openDir: async () => {},
    toGallery: async (src, name) => (await G.saveVideo({ path: src, name: safe(name) })).location,
    del: async p => { try { await FS.deleteFile({ path: p }); } catch {} return true; },
    storage: async () => {
      let used = 0, free = 0;
      try { used = JSON.parse(localStorage.getItem(KEY) || '[]').reduce((a, i) => a + (i.size || 0), 0); } catch {}
      try { const e = await navigator.storage.estimate(); free = Math.max(0, e.quota - e.usage); } catch {}
      return { free, used };
    },
    startDownload: async (id, u) => {
      let name = '';
      try { name = decodeURIComponent(new URL(u).pathname.split('/').pop()); } catch {}
      if (!EXT.includes(name.split('.').pop().toLowerCase())) {
        emit('dl:fail', { id, msg: 'The link must point straight to a video file ending in .mp4, .webm, .mov or .mkv.' });
        return true;
      }
      name = safe(name);
      const path = `downloads/${Date.now()}_${name}`;
      const h = await FS.addListener('progress', p => { if (p.url === u) emit('dl:progress', { id, name, received: p.bytes, total: p.contentLength }); });
      try {
        const r = await FS.downloadFile({ url: u, path, directory: 'DATA', progress: true, recursive: true });
        h.remove();
        if (cancelled.has(id)) { await FS.deleteFile({ path: r.path }).catch(() => {}); return true; }
        const st = await FS.stat({ path: r.path });
        emit('dl:done', { id, path: r.path, name, size: st.size });
      } catch {
        h.remove();
        emit('dl:fail', { id, msg: 'The download failed. Check the link (https works best) and your connection.' });
      }
      return true;
    },
    cancelDownload: async id => { cancelled.add(id); },
    on: (ch, cb) => { (L[ch] = L[ch] || []).push(cb); }
  };

  // Android back button closes the player instead of leaving the app.
  const pl = document.getElementById('player');
  new MutationObserver(() => { if (pl.classList.contains('on')) history.pushState({ pl: 1 }, ''); })
    .observe(pl, { attributes: true, attributeFilter: ['class'] });
  addEventListener('popstate', () => { if (pl.classList.contains('on')) closePlayer(); });
  const note = document.querySelector('#me .note');
  if (note) note.textContent = 'Videos you download stay inside Moviehouse. Press Save on any video to copy it to Movies/Moviehouse so it shows up in your gallery. Videos you add from your gallery are copied into the app so they keep working.';
})();
