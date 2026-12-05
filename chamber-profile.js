// Release packaging selects a separate storage namespace for each edition.
const chamberEdition = "upgrade";
const chamberSeed = null;
const chamberKey = name => chamberEdition === 'upgrade' ? name : 'training-chamber:' + chamberEdition + ':' + name;
const chamberStorage = {
  getItem(name) { return localStorage.getItem(chamberKey(name)); },
  setItem(name, value) { localStorage.setItem(chamberKey(name), value); }
};
const chamberDatabase = (name, version) => indexedDB.open(chamberKey(name), version);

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
  return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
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
