// Android's document picker supports generated backups even when the link was never attached to the DOM.
(() => {
  async function exportFile(anchor){
    let started=false;
    try {
      const blob=await (await fetch(anchor.href)).blob();
      started=ChamberNative.beginExport(anchor.download||'training-chamber-backup',blob.type||'application/octet-stream');
      if(!started)throw Error('Finish the open save dialog first.');
      for(let offset=0;offset<blob.size;offset+=32768){
        const part=new Uint8Array(await blob.slice(offset,offset+32768).arrayBuffer());
        if(!ChamberNative.writeExport(btoa(String.fromCharCode(...part))))throw Error('Could not prepare this file.');
      }
      ChamberNative.finishExport(true);
    }catch(e){if(started)ChamberNative.finishExport(false);alert(e.message);}
  }
  function downloadable(a){return a?.hasAttribute('download') && /^(blob:|data:)/.test(a.href);}
  const click=HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click=function(){if(downloadable(this))exportFile(this);else click.call(this);};
  document.addEventListener('click',event=>{
    const a=event.target.closest?.('a');if(downloadable(a)){event.preventDefault();exportFile(a);}
  },true);
  window.chamberBack=()=>{
    const cardio=document.querySelector("dialog.cardio-dialog[open]");
    if(cardio){cardio.close();return true;}
    const overlays=[...document.querySelectorAll('#rb-dialog,.asc11-dialog,dialog[open]')].filter(n=>n.getClientRects().length);
    const active=overlays.at(-1);if(!active)return false;
    if(active.id==='setup13'){
      const back=active.querySelector('[data-setup-back]:not([hidden])');
      if(back){back.click();return true;}
    }
    const close=active.querySelector('[aria-label="Pause and close workout"],[aria-label="Close Theme Studio"],[aria-label="Close"],[data-close17],[data-close],[data-cancel]');
    if(close)close.click();else if(active.id==='setup13'&&chamberEdition==='shared'&&!S.setup13)return false;
    else if(active.tagName==='DIALOG')active.close();else active.remove();
    return true;
  };
})();
