// Release packaging selects a separate storage namespace for each edition.
const chamberEdition = "upgrade";
const chamberSeed = null;
const chamberKey = name => chamberEdition === 'upgrade' ? name : 'training-chamber:' + chamberEdition + ':' + name;
const chamberStorage = {
  getItem(name) { return localStorage.getItem(chamberKey(name)); },
  setItem(name, value) { localStorage.setItem(chamberKey(name), value); }
};
const chamberDatabase = (name, version) => indexedDB.open(chamberKey(name), version);

// Show the next scene edge to edge even while the web interface is loading.
if (!document.documentElement.hasAttribute('data-android')) {
  try {
    const ids=['goku','vegeta','gohan'];
    const selected=JSON.parse(chamberStorage.getItem('launch-options')||'{}').fighter;
    const id=ids.includes(selected)?selected:ids[Number(chamberStorage.getItem('launch-next'))%ids.length]||ids[0];
    document.documentElement.style.setProperty('--launch-first','url(motion-art/launch-'+id+'-start.webp)');
    document.documentElement.style.setProperty('--launch-still','url(motion-art/launch-'+id+'.webp)');
  } catch { /* The static Goku poster works without local storage. */ }
}

let chamberInstallPrompt;
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  chamberInstallPrompt = event;
});
window.addEventListener('appinstalled', () => {
  chamberInstallPrompt = null;
  document.querySelector('[data-chamber-install]')?.remove();
});
function chamberInstalled() {
  return document.documentElement.hasAttribute('data-android') || matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
}
async function installChamber() {
  if (chamberInstallPrompt) {
    const prompt = chamberInstallPrompt;
    chamberInstallPrompt = null;
    await prompt.prompt();
    await prompt.userChoice;
    return;
  }
  const modal = document.createElement('dialog');
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const android = /Android/.test(navigator.userAgent);
  const message = ios ? 'Open this page in Safari. Tap Share, then Add to Home Screen and Add.'
    : android ? 'Open this page in Chrome. Tap the browser menu (⋮), then Add to Home screen or Install app.'
    : 'Open the browser menu and choose Install app. On Safari for Mac, choose File → Add to Dock.';
  modal.className = 'chamber-install-sheet';
  const title = document.createElement('h2'), detail = document.createElement('p'), close = document.createElement('button');
  title.textContent = 'Install Saiyan Training Chamber';detail.textContent = message;close.textContent = 'Done';
  close.onclick = () => modal.close();
  modal.addEventListener('close', () => modal.remove(), {once:true});
  modal.append(title, detail, close);document.body.append(modal);modal.showModal();
}

window.chamberSetupSteps = (article,preview) => {
  const form=article.querySelector('form');
  const indicator=document.createElement('p');indicator.className='setup-step-indicator';indicator.setAttribute('aria-live','polite');
  form.before(indicator);
  const titles=['Your profile','Your training','Your meals'];
  const fields=titles.map(()=>{const f=document.createElement('fieldset');f.className='setup-stage';return f;});
  let group=0;
  for(const child of [...form.children]){
    if(child.querySelector('[name=experience]'))group=1;
    if(child.querySelector('[name=diet]'))group=2;
    if(child.matches('label,p:not([role])'))fields[group].append(child);
  }
  form.prepend(...fields);
  const submit=form.querySelector('button:not([type=button])');
  const back=document.createElement('button'),next=document.createElement('button');
  back.type=next.type='button';back.textContent='Back';next.textContent='Continue';
  submit.before(back,next);let step=0;
  const show=()=>{
    fields.forEach((f,i)=>f.hidden=i!==step);
    indicator.textContent=(preview?'Preview · ':'')+'Step '+(step+1)+' of 3 · '+titles[step];
    back.hidden=step===0;next.hidden=step===2;submit.hidden=step!==2;
    article.scrollTop=0;
  };
  function advance(){
    for(const control of fields[step].querySelectorAll('input,select'))if(!control.reportValidity())return;
    const status=form.querySelector('[role=status]');
    if(step===1){
      const days=form.querySelectorAll('[name=day]:checked').length;
      if(days<2||days>5){status.textContent='Choose 2–5 days.';return;}
    }
    status.textContent='';step++;show();
  }
  back.onclick=()=>{step--;show()};next.onclick=advance;
  form.addEventListener('keydown',e=>{
    if(e.key==='Enter'&&step<2&&e.target.tagName==='INPUT'){e.preventDefault();advance();}
  });
  show();
};
