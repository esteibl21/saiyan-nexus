/* The Android activity plays the same bundled films before the WebView opens. */
window.ChamberLaunch = (() => {
  const fighters = {
    goku: 'Goku · Kaioken to Super Saiyan',
    vegeta: 'Majin Vegeta · Super Saiyan',
    gohan: 'Teen Gohan · Super Saiyan to Super Saiyan 2',
    trunks: 'Future Trunks · Base to Super Saiyan'
  };
  const native = window.ChamberNative;
  const choice = value => Object.hasOwn(fighters, value) ? value : 'rotate';
  function options() {
    try {
      if (native?.launchFighter) return {fighter:choice(native.launchFighter()), sound:native.launchSound()};
      const saved = JSON.parse(chamberStorage.getItem('launch-options') || '{}');
      return {fighter:choice(saved.fighter), sound:saved.sound !== false};
    } catch { return {fighter:'rotate', sound:true}; }
  }
  function selectFighter(value, advance) {
    if (value !== 'rotate') return value;
    const ids = Object.keys(fighters);
    let next = 0;
    try {
      next = Number(chamberStorage.getItem('launch-next')) || 0;
      if (!Number.isInteger(next) || next < 0 || next >= ids.length) next = 0;
      if (advance) chamberStorage.setItem('launch-next', String((next + 1) % ids.length));
    } catch { /* A storage-restricted browser opens with Goku. */ }
    return ids[next];
  }
  let entered = false, entryAudio, tabAudio;
  const volume = () => Number(document.getElementById('power-volume')?.value ?? 45) / 100;

  function tabSound() {
    try { return chamberStorage.getItem('dock-sound') || 'transmission'; }
    catch { return 'transmission'; }
  }
  function cue(audio) {
    audio.volume = volume();
    audio.currentTime = 0;
    if (audio.volume > 0) audio.play().catch(() => {});
  }
  function silence() {
    entryAudio?.pause();
    tabAudio?.pause();
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) silence(); });
  window.addEventListener('pagehide', silence);

  function enter(animate = true) {
    if (entered || document.hidden) return;
    entered = true;
    if (options().sound && volume() > 0) {
      entryAudio = new Audio('entry-power.wav');
      cue(entryAudio);
    }
    if (!animate || matchMedia('(prefers-reduced-motion: reduce)').matches ||
        document.body.dataset.hudMotion === 'off' || document.getElementById('power-visual')?.checked === false) return;
    const arcs = document.createElement('div');
    arcs.className = 'entry-arcs';
    arcs.setAttribute('aria-hidden','true');
    document.body.append(arcs);
    arcs.addEventListener('animationend', () => arcs.remove(), {once:true});
    setTimeout(() => arcs.remove(), 1200);
  }
  function navigation(target) {
    silence();
    if (document.getElementById('power-nav')?.value === 'off') return;
    const mode = tabSound();
    if (mode === 'saved') { window.ascShortcut?.(target); return; }
    window.ascNavigationAura?.(target);
    if (mode === 'off' || volume() <= 0) return;
    tabAudio ||= new Audio('nav-transmission.wav');
    cue(tabAudio);
  }
  const movieSuffixes = ['.mp4','-hd.mp4','-lite.mp4'];
  async function preferredMovie() {
    if (!navigator.mediaCapabilities?.decodingInfo) return 1;
    const large = Math.max(innerWidth,innerHeight)*(devicePixelRatio||1)>1080;
    async function capability(width, height, codec, bitrate) {
      return navigator.mediaCapabilities.decodingInfo({type:'file',video:{
        contentType:'video/mp4; codecs="avc1.'+codec+'"', width, height, bitrate, framerate:60
      }});
    }
    try {
      const [full, hd] = await Promise.all([
        large && capability(3840,1600,'640034',6000000),
        capability(1920,800,'64002a',3200000)
      ]);
      if (full?.supported && full.smooth && full.powerEfficient) return 0;
      return hd.supported && hd.smooth ? 1 : 2;
    } catch { return 1; }
  }
  function play(id, sound, onEntry) {
    if (document.querySelector('.launch-cinema')) return;
    const sheet = document.createElement('dialog');
    sheet.className = 'launch-cinema';
    sheet.dataset.fighter = id;
    sheet.setAttribute('aria-label', fighters[id]);
    const player = document.createElement('video'), close = document.createElement('button');
    const unmute = document.createElement('button'), controls = document.createElement('div');
    close.type = unmute.type = 'button';
    close.textContent = 'Skip';
    unmute.textContent = 'Play sound';
    unmute.hidden = true;
    const prefix = 'motion-art/launch-' + id;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    player.poster = prefix + (still ? '.webp' : '-start.webp');
    player.playsInline = true;
    player.muted = !sound;
    player.preload = 'auto';
    let timer, finished = false;
    function finish() {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', visibility);
      window.removeEventListener('pagehide', finish);
      player.onerror = player.onended = null;
      player.pause();
      player.removeAttribute('src');
      player.load();
      if (sheet.open) sheet.close();
      sheet.remove();
      onEntry?.();
    }
    function visibility() { if (document.hidden) finish(); }
    close.onclick = finish;
    sheet.addEventListener('cancel', e => { e.preventDefault(); finish(); });
    player.onended = finish;
    controls.append(unmute, close);
    sheet.append(player, controls);
    document.body.append(sheet);
    sheet.showModal();
    document.addEventListener('visibilitychange', visibility);
    window.addEventListener('pagehide', finish, {once:true});
    if (still) { timer = setTimeout(finish, 800); return; }
    let tier = 1;
    function watch(){clearTimeout(timer);timer=setTimeout(finish,14500);}
    player.ontimeupdate=player.onplaying=watch;
    function fallback() {
      if (finished) return;
      if (++tier >= movieSuffixes.length) { finish(); return; }
      watch();
      startMovie();
    }
    function startMovie() {
      const file = prefix + movieSuffixes[tier];
      player.src = file;
      player.play().catch(async error => {
        if (finished || player.getAttribute('src') !== file || error.name === 'AbortError') return;
        if (error.name !== 'NotAllowedError') return; // Media errors use the fallback handler.
        player.muted = true;
        unmute.hidden = !sound;
        try { await player.play(); } catch { if (!player.error) finish(); }
      });
    }
    player.onerror = fallback;
    watch();
    Promise.race([preferredMovie(),new Promise(resolve => setTimeout(resolve,250,1))]).then(selected => {
      if (finished) return;
      tier = selected;
      startMovie();
    });
    unmute.onclick = () => { player.muted = false; unmute.hidden = true; player.play().catch(finish); };
  }
  function settings(parent) {
    const current = options();
    const label = document.createElement('label'), select = document.createElement('select');
    select.setAttribute('aria-label', 'Loading screen');
    label.append('Loading screen', select);
    select.add(new Option('Rotate all fighters', 'rotate'));
    for (const [id,title] of Object.entries(fighters)) select.add(new Option(title, id));
    select.value = current.fighter;
    const soundLabel = document.createElement('label'), sound = document.createElement('input');
    sound.type = 'checkbox'; sound.checked = current.sound;
    soundLabel.append(sound, ' Loading screen audio');
    const preview = document.createElement('button');
    preview.type = 'button'; preview.className='loading-scene-preview';
    const thumb=document.createElement('img');thumb.alt='';
    const updatePreview=()=>{thumb.src='motion-art/launch-'+selectFighter(select.value,false)+'.webp';};
    preview.append(thumb,document.createTextNode('Preview loading screen'));updatePreview();
    preview.onclick = () => play(selectFighter(select.value, false), sound.checked);
    function save() {
      if (native?.setLaunchOptions) native.setLaunchOptions(select.value, sound.checked);
      else chamberStorage.setItem('launch-options', JSON.stringify({fighter:select.value,sound:sound.checked}));
    }
    select.onchange=()=>{save();updatePreview();};
    sound.onchange=save;
    const dockLabel = document.createElement('label'), dock = document.createElement('select');
    dockLabel.append('Bottom tab sound', dock);
    for (const [key,title] of [['transmission','Instant Transmission'],['saved','Saved navigation effect'],['off','Off']]) {
      dock.add(new Option(title,key));
    }
    dock.value = tabSound();
    dock.onchange = () => chamberStorage.setItem('dock-sound',dock.value);
    parent.append(label, soundLabel, preview, dockLabel);
  }
  function startInstalled() {
    if (document.documentElement.hasAttribute('data-android') || !chamberInstalled()) return;
    const {fighter,sound} = options(), id = selectFighter(fighter,true);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) enter(false);
    else play(id,sound,enter);
  }
  return {settings, startInstalled, enter, navigation};
})();
