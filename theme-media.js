// The theme stores stable IDs. Local videos and animated GIFs keep their original bytes in IndexedDB.
const ChamberArt = (() => {
  const clips = [
    ['Goku', 'goku'], ['Buu', 'buu'], ['Masenko', 'masenko'],
    ['Fei', 'fei'], ['Special Beam Cannon', 'pico'], ['Teste', 'teste'],
    ['Final Flash', 'final-flash'], ['Destructo Disc', 'destructo-disc']
  ].map(([label, name]) => [label, 'motion-art/' + name + '.webm']);
  const bundled = new Set(clips.map(([, path]) => path));
  const uploaded = id => typeof id === 'string' && id.startsWith('nx-media:');
  const isMotion = id => bundled.has(id) || uploaded(id);
  const staged = new Map(), resources = new Map();
  let db;
  async function database() {
    if (!db) db = new Promise((resolve, reject) => {
      const r = chamberDatabase('theme-motion-art', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('media');
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error);
    }).catch(error => { db = null; throw error; });
    return db;
  }
  async function record(id) {
    if (staged.has(id)) return staged.get(id);
    const store = (await database()).transaction('media').objectStore('media');
    return new Promise((resolve, reject) => {
      const r = store.get(id);
      r.onsuccess = () => r.result ? resolve(r.result) : reject(Error('This artwork is unavailable.'));
      r.onerror = () => reject(r.error);
    });
  }
  function ids(state) {
    const used = new Set();
    for (const theme of [...Object.values(state.rbThemes || {}), ...(state.nexusPresets || []).map(p => p.theme)]) {
      for (const id of [theme?.art, theme?.background?.art, ...[theme?.all, ...Object.values(theme?.cards || {})].map(s => s?.picture)]) {
        if (uploaded(id)) used.add(id);
      }
    }
    return used;
  }
  async function write(entries, remove = []) {
    if (!entries.length && !remove.length) return;
    const connection = await database();
    await new Promise((resolve, reject) => {
      const tx = connection.transaction('media', 'readwrite'), store = tx.objectStore('media');
      tx.oncomplete = resolve;
      tx.onabort = () => reject(tx.error || Error('Could not save artwork.'));
      for (const [id, value] of entries) store.put(value, id);
      for (const id of remove) store.delete(id);
    });
  }
  function kind(file) {
    if (file.type === 'image/gif' || /\.gif$/i.test(file.name)) return 'gif';
    if (file.type.startsWith('video/') || /\.(mp4|webm|mov|m4v)$/i.test(file.name)) return 'video';
    return '';
  }
  async function prepare(file, type) {
    const node = document.createElement(type === 'video' ? 'video' : 'img');
    const url = URL.createObjectURL(file);
    try {
      if (type === 'video') {
        node.muted = node.playsInline = true;
        await new Promise((resolve, reject) => {
          const timer = setTimeout(() => done(Error('Video did not load. Try an MP4 or WebM clip.')), 15000);
          function done(error) { clearTimeout(timer); node.onloadeddata = node.onerror = null; error ? reject(error) : resolve(); }
          node.onloadeddata = () => done();
          node.onerror = () => done(Error('This device cannot play that video. Try MP4 or WebM.'));
          node.src = url;
        });
      } else { node.src = url; await node.decode(); }
      const width = node.videoWidth || node.naturalWidth, height = node.videoHeight || node.naturalHeight;
      if (!width || !height) throw Error('Choose artwork with a visible picture.');
      const canvas = document.createElement('canvas');
      const scale = Math.min(1, 800 / Math.max(width, height));
      canvas.width = Math.max(1, Math.round(width * scale)); canvas.height = Math.max(1, Math.round(height * scale));
      canvas.getContext('2d').drawImage(node, 0, 0, canvas.width, canvas.height);
      const poster = await new Promise(resolve => canvas.toBlob(resolve, 'image/webp', .83));
      if (!poster) throw Error('Unable to preview this artwork.');
      const id = 'nx-media:' + type + ':' + (crypto.randomUUID?.() || Date.now().toString(36) + '-' + Math.random().toString(36).slice(2));
      staged.set(id, {file, poster});
      return id;
    } finally {
      node.removeAttribute('src'); if (type === 'video') node.load(); URL.revokeObjectURL(url);
    }
  }
  // Share object URLs across the page and its studio previews. Fetch packaged clips once as
  // blobs so seeking and looping also work in WebViews and offline caches without HTTP ranges.
  function acquire(id) {
    let entry = resources.get(id);
    if (!entry) {
      const load = async () => {
        if (bundled.has(id)) {
          const response = await fetch(id);
          if (!response.ok) throw Error('Clip unavailable.');
          return {src:URL.createObjectURL(await response.blob()), poster:id.replace(/\.webm$/, '.webp')};
        }
        const {file, poster} = await record(id);
        return {src:URL.createObjectURL(file), poster:URL.createObjectURL(poster)};
      };
      entry = {users:0, ready:load()}; resources.set(id, entry);
    }
    entry.users++;
    return entry;
  }
  function release(id, entry) {
    if (--entry.users) return;
    resources.delete(id);
    entry.ready.then(media => {
      URL.revokeObjectURL(media.src);
      if (media.poster.startsWith('blob:')) URL.revokeObjectURL(media.poster);
    }).catch(() => {});
  }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const visible = new Set();
  function sync() { for (const node of visible) node.sync(); }
  const watcher = new IntersectionObserver(rows => {
    for (const row of rows) {
      const node = row.target;
      if (!node.isConnected) continue;
      if (row.isIntersecting) visible.add(node); else visible.delete(node);
      node.sync();
    }
  });
  reduced.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  new MutationObserver(sync).observe(document.body, {attributes:true, attributeFilter:['data-hud-motion','data-hud-art']});

  class MotionArtwork extends HTMLElement {
    connectedCallback() {
      const id = this.dataset.source;
      if (!isMotion(id)) return;
      const shadow = this.shadowRoot || this.attachShadow({mode:'open'});
      const video = !id.startsWith('nx-media:gif:');
      const node = document.createElement(video ? 'video' : 'img');
      node.style.cssText = 'display:block;width:100%;height:100%;object-fit:inherit;object-position:inherit;pointer-events:none';
      if (video) {
        node.loop = node.muted = node.defaultMuted = node.playsInline = true;
        node.preload = 'none';
        if (bundled.has(id)) node.poster = id.replace(/\.webm$/, '.webp');
      } else node.alt = '';
      shadow.replaceChildren(node); this.media = node;
      this.entry = acquire(id);
      this.entry.ready.then(urls => {
        if (this.media !== node) return;
        this.urls = urls;
        if (video) { node.poster = urls.poster; node.src = urls.src; }
        this.sync();
      }).catch(() => { if (this.media === node) this.title = 'Artwork unavailable'; });
      watcher.observe(this);
    }
    disconnectedCallback() {
      watcher.unobserve(this); visible.delete(this);
      if (!this.entry) return;
      const node = this.media;
      if (node.tagName === 'VIDEO') { node.pause(); node.removeAttribute('src'); node.load(); }
      this.media = this.urls = null;
      release(this.dataset.source, this.entry); this.entry = null;
    }
    sync() {
      if (!this.urls || !this.media) return;
      const play = visible.has(this) && !document.hidden && !reduced.matches &&
        document.body.dataset.hudMotion !== 'off' && document.body.dataset.hudArt !== 'off';
      if (this.media.tagName === 'VIDEO') {
        if (play) this.media.play().catch(() => {}); else this.media.pause();
      } else {
        const src = play ? this.urls.src : this.urls.poster;
        if (this.media.src !== src) this.media.src = src;
      }
    }
    get naturalWidth() { return this.media?.videoWidth || this.media?.naturalWidth || 0; }
    get naturalHeight() { return this.media?.videoHeight || this.media?.naturalHeight || 0; }
  }
  customElements.define('chamber-motion', MotionArtwork);
  function element(id, cls) {
    const node = document.createElement(isMotion(id) ? 'chamber-motion' : 'img');
    node.className = cls;
    if (isMotion(id)) { node.dataset.source = id; node.setAttribute('aria-hidden', 'true'); }
    else { node.alt = ''; node.src = id; }
    return node;
  }
  async function withBackup(state) {
    const media = {};
    for (const id of ids(state)) {
      const {file} = await record(id);
      media[id] = await new Promise((resolve, reject) => {
        const reader = new FileReader(); reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(reader.error); reader.readAsDataURL(file);
      });
    }
    return Object.keys(media).length ? {...state, themeMediaFiles:media} : state;
  }
  async function restoreFiles(state) {
    const entries = [], originals = state.themeMediaFiles;
    if (!originals) return;
    try {
      const names = new Map();
      for (const id of ids(state)) {
        const data = originals[id];
        if (typeof data !== 'string' || !/^data:(?:video\/[\w.+-]+|image\/gif|application\/octet-stream)?;base64,/i.test(data)) throw Error('Invalid artwork in backup.');
        const type = id.startsWith('nx-media:gif:') ? 'gif' : 'video';
        const key = await prepare(await (await fetch(data)).blob(), type);
        names.set(id, key); entries.push([key, staged.get(key)]);
      }
      await write(entries);
      for (const theme of [...Object.values(state.rbThemes || {}), ...(state.nexusPresets || []).map(p => p.theme)]) {
        for (const [obj, key] of [[theme,'art'],[theme?.background,'art'],...[theme?.all,...Object.values(theme?.cards || {})].map(s => [s,'picture'])]) {
          if (obj && names.has(obj[key])) obj[key] = names.get(obj[key]);
        }
      }
      delete state.themeMediaFiles;
    } finally { for (const [key] of entries) staged.delete(key); }
  }
  return {clips, uploaded, isMotion, kind, prepare, element, ids, withBackup, restoreFiles,
    discard:key => staged.delete(key),
    store:keys => write([...keys].filter(key => staged.has(key)).map(key => [key,staged.get(key)])),
    remove:keys => write([],keys)};
})();
