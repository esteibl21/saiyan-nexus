'use strict';
window.ChamberFriends = (() => {
  const endpoint = 'https://training-chamber-friends.opalhake16384.chatgpt.site/v1/';
  const ranks = [
    ['Base Saiyan','power-emblem.jpg','#e7af4c'],
    ['Kaioken','portraits/goku-kaioken.webp','#ff5962'],
    ['Super Saiyan','goku-header.webp','#ffdb4e'],
    ['Super Saiyan 2','portraits/goku-super-saiyan-2.webp','#8acfff'],
    ['Super Saiyan 3','portraits/goku-super-saiyan-3.webp','#ffaa36'],
    ['Super Saiyan Blue','portraits/goku-super-saiyan-blue.webp','#35dfef'],
    ['Ultra Instinct Sign','portraits/goku-ultra-instinct-sign.webp','#9c99ff'],
    ['Ultra Instinct','portraits/goku-mastered-ultra-instinct.webp','#d6e3ff'],
    ['Mastered Ultra Instinct','portraits/goku-mastered-ultra-instinct.webp','#ffffff']
  ];
  function rank(xp) {
    const level=1+Math.floor(xp/500), tier=Math.min(level,ranks.length);
    const [name,image,color]=ranks[tier-1];
    return {level,tier,name,image,color};
  }
  function node(tag,cls,text){
    const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;
  }
  function button(label,fn,cls=''){
    const b=node('button',cls,label);b.type='button';b.onclick=fn;return b;
  }
  function badge(xp){
    const form=rank(xp), frame=node('span','saiyan-badge'), pic=node('img'), number=node('b','',String(form.level));
    frame.dataset.tier=form.tier;frame.style.setProperty('--aura',form.color);
    frame.setAttribute('role','img');frame.setAttribute('aria-label',form.name+' · Level '+form.level);
    pic.src=form.image;pic.alt='';number.setAttribute('aria-hidden','true');frame.append(pic,number);return frame;
  }
  const key='friends-v1';
  const myProfile=Symbol('my profile');
  function load(){try{return JSON.parse(chamberStorage.getItem(key))||{};}catch{return {};}}
  let local=load(), host=null, details='', statusText='', lastCheck=0, timer, chain=Promise.resolve();
  let options, edit=false, adding=false, sharedCode='', inviteText='', waitForClose=null;
  function store(next){chamberStorage.setItem(key,JSON.stringify(next));local=next;}
  function profile(settings=local){
    return {name:settings.name,icon:settings.icon,...options.summary(),...(settings.crop?{crop:settings.crop}:{})};
  }
  function state(){return local.roster||{friends:[],incoming:[],outgoing:[]};}
  function apiError(message,status){return Object.assign(new Error(message),{status});}
  async function api(action,body,token=local.token){
    const abort=new AbortController(),timeout=setTimeout(()=>abort.abort(),15000);
    try{
      const response=await fetch(endpoint+action,{method:'POST',cache:'no-store',credentials:'omit',
        headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},
        body:JSON.stringify(body),signal:abort.signal});
      const data=await response.json();
      if(!response.ok)throw apiError(data.error||'Friends service unavailable.',response.status);
      return data;
    }catch(e){if(e.status)throw e;throw Error('Could not reach Friends. Check your connection and try again.');}
    finally{clearTimeout(timeout);}
  }
  function enqueue(fn){const run=chain.then(fn,fn);chain=run.catch(()=>{});return run;}
  function setStatus(text){statusText=text;const n=host?.querySelector('.friends-status');if(n)n.textContent=text;}
  function record(roster){
    const invite=roster.invite||null;delete roster.invite;
    const box=host?.querySelector('.friend-invite');
    if(box){box.hidden=!invite;box.querySelector('input').value=invite?.code||'';}
    const {name,icon,xp,week,workouts,thisWeek}=roster.self;
    lastCheck=Date.now();store({...local,roster,lastSent:{name,icon,xp,week,workouts,thisWeek,...(local.crop?{crop:local.crop}:{})},checked:lastCheck,invite});
    setStatus('');renderList();
  }
  function token(){return Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('');}
  async function enroll(settings){
    const secret=local.token||token();
    // Persist the credential before sending it so an interrupted first enrollment can be retried.
    store({...local,token:secret});
    const proof=window.ChamberNative?.friendsProof(secret);
    if(proof==='KEY_REQUIRED'){
      const controls=host?.querySelector('.friends-key');
      if(controls)controls.hidden=false;
      throw Error('Choose your existing owner key, then tap Enable Friends again.');
    }
    if(!proof)throw Error('Open the updated, activated Android app to enable Friends.');
    const roster=await api('enroll',{profile:profile(settings),proof:JSON.parse(proof)},secret);
    store({...local,...settings,enabled:true,xpChecked50:true});return roster;
  }
  function recoverCachedXp(){
    if(!Number.isSafeInteger(local.xpBaseline50))store({...local,xpBaseline50:options.earnedXp()});
    for(const previous of [local.roster?.self?.xp,local.lastSent?.xp])options.recoverXp(previous,local.xpBaseline50);
  }
  async function sendProfile(settings=local){
    // Read the last authenticated profile before the first upgraded client can overwrite it.
    if(!local.xpChecked50){
      recoverCachedXp();
      const roster=await api('list',{});
      options.recoverXp(roster.self?.xp,local.xpBaseline50);
      store({...local,xpChecked50:true});
    }
    return api('sync',{profile:profile(settings)});
  }
  async function sync(){
    if(!local.enabled)return;
    try{record(await sendProfile());}
    catch(e){if(e.status===401)record(await enroll(local));else throw e;}
  }
  function schedule(force=false){
    clearTimeout(timer);
    if(!local.enabled||document.visibilityState==='hidden'||!options)return;
    timer=setTimeout(()=>{enqueue(sync).catch(e=>setStatus(e.message));},force?0:900);
  }
  function trainChanged(){
    if(!local.enabled||!options)return;
    if(Date.now()-lastCheck>60000 || JSON.stringify(profile())!==JSON.stringify(local.lastSent))schedule();
  }
  function knownIcon(path){return options.characters.some(([,file])=>file===path)?path:'goku.jpg';}
  function portraitDefault(path){
    const poses={'majin-vegeta-lightning-stance':[.61,.255,1.65],'majin-vegeta-arms-crossed':[.50,.405,1.34],'majin-vegeta-close-up':[.5,.47,1]};
    const key=path?.split('/').pop().replace(/\.webp$/,'');
    const point=poses[key];
    return point?{x:point[0],y:point[1],zoom:point[2]}:null;
  }
  function setPortrait(img,path,crop){
    crop=crop||portraitDefault(path);
    const icon=knownIcon(path), entry=options.characters.find(([,file])=>file===icon);
    const dedicated={'korin.jpg':'korin-header.webp','bulma.jpg':'bulma-header.webp'};
    img.onload=null;
    img.style.removeProperty('object-view-box');
    function frame(){
      if(!crop||!img.naturalWidth)return;
      const w=img.naturalWidth,h=img.naturalHeight,side=Math.min(w,h)/crop.zoom;
      const left=Math.max(0,Math.min(w-side,w*crop.x-side/2)),top=Math.max(0,Math.min(h-side,h*crop.y-side/2));
      if(CSS.supports('object-view-box','inset(0%)')){
        img.style.objectViewBox='inset('+[top/h,(w-left-side)/w,(h-top-side)/h,left/w].map(n=>(Math.max(0,n)*100)+'%').join(' ')+')';
      }else{
        const thumb=document.createElement('canvas');thumb.width=thumb.height=192;
        thumb.getContext('2d').drawImage(img,left,top,side,side,0,0,192,192);
        img.onload=null;img.src=thumb.toDataURL('image/png');
      }
    }
    img.dataset.fullSource=dedicated[icon]||icon;img.onload=frame;img.src=img.dataset.fullSource;if(img.complete)frame();
    img.style.objectPosition=(dedicated[icon]?50:entry?.[2]??50)+'% 25%';
  }
  function avatar(path,crop){const img=node('img','friend-avatar');setPortrait(img,path,crop);img.alt='';return img;}
  function characterFamilies(characters){
   const groups=new Map();
   const namedForms=['Goku Black','Master Roshi','Gotenks','Goten','Goku','Vegeta','Trunks','Vegito','Gogeta','Gohan','Piccolo','Buu','Broly','Frieza','Cell','Cooler','Zamasu','Jiren','Caulifla','Kale','Kefla','Cabba'];
   for(const entry of characters){
     const name=entry[0],group=ChamberCharacterArt.isFight(entry[1])?'Fights':name.startsWith('Buu')?'Buu':namedForms.find(f=>new RegExp('\\b'+f+'\\b').test(name))||name.split(' · ')[0];
     if(!groups.has(group))groups.set(group,[]);
     groups.get(group).push(entry);
   }
   const front=['Fights','Goku','Vegeta','Trunks','Buu','Gohan','Master Roshi'];
   const families=[...groups.keys()].sort((a,b)=>(front.includes(a)?front.indexOf(a):99)-(front.includes(b)?front.indexOf(b):99)||a.localeCompare(b));
   return new Map(families.map(name=>[name,groups.get(name)]));
  }
  function viewArt(source, label, editor) {
    const previous=document.activeElement, dialog=node('dialog','friend-art-viewer');
    const top=node('header'), title=node('h2','',label), close=button('Close',()=>dialog.close());
    title.id='friend-art-title';dialog.setAttribute('aria-labelledby',title.id);
    close.setAttribute('aria-label','Close');top.append(title,close);
    if(editor)editor.crop=editor.crop||portraitDefault(source);
    if(editor)dialog.dataset.crop='true';
    const stage=node('div','friend-art-stage'), img=node('img'), controls=node('div','friend-zoom-controls');
    img.alt=label;img.draggable=false;stage.append(img);
    let scale=editor?.crop?.zoom||1, x=0, y=0, initial=true, framing;
    const pct=node('output'), points=new Map(), limit=(v,min,max)=>Math.max(min,Math.min(max,v));
    const out=button('−',()=>zoom(scale-.5)), into=button('+',()=>zoom(scale+.5)), fit=button('Fit',()=>{x=y=0;zoom(1)});
    out.setAttribute('aria-label','Zoom out');into.setAttribute('aria-label','Zoom in');pct.setAttribute('aria-label','Zoom level');
    controls.append(out,pct,into,fit);
    if(editor){
      const done=button('Done',()=>{
        if(!framing)return;
        try{editor.done(framing);dialog.close();}
        catch{title.textContent='Could not save the crop. Check device storage and retry.';}
      },'friend-crop-done');
      controls.append(done);
    }
    function draw() {
      pct.value=Math.round(scale*100)+'%';out.disabled=scale<=1;into.disabled=scale>=4;
      if(!img.naturalWidth||!stage.clientWidth)return;
      const fitScale=(editor?Math.max:Math.min)(stage.clientWidth/img.naturalWidth,stage.clientHeight/img.naturalHeight);
      const w=img.naturalWidth*fitScale*scale,h=img.naturalHeight*fitScale*scale;
      const maxX=Math.max(0,(w-stage.clientWidth)/2),maxY=Math.max(0,(h-stage.clientHeight)/2);
      if(editor&&initial){
        if(editor.crop){x=(.5-editor.crop.x)*w;y=(.5-editor.crop.y)*h;}
        else {x=maxX*(1-2*(editor.focalX??.5));y=maxY*.5;}
        initial=false;
      }
      x=limit(x,-maxX,maxX);y=limit(y,-maxY,maxY);
      framing={zoom:+scale.toFixed(3),x:+(.5-x/w).toFixed(5),y:+(.5-y/h).toFixed(5)};
      Object.assign(img.style,{width:w+'px',height:h+'px',left:((stage.clientWidth-w)/2+x)+'px',top:((stage.clientHeight-h)/2+y)+'px'});
    }
    function zoom(to,fromX=0,fromY=0,toX=fromX,toY=fromY) {
      const next=limit(to,1,4),factor=next/scale;
      x=toX-(fromX-x)*factor;y=toY-(fromY-y)*factor;scale=next;draw();
    }
    function position(event) {
      const r=stage.getBoundingClientRect();
      return {x:event.clientX-r.left-r.width/2,y:event.clientY-r.top-r.height/2};
    }
    function gesture() {
      const [a,b]=points.values();
      return b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)}:{...a,d:0};
    }
    stage.onpointerdown=e=>{if(points.size<2){points.set(e.pointerId,position(e));stage.setPointerCapture(e.pointerId)}};
    stage.onpointermove=e=>{
      if(!points.has(e.pointerId))return;
      const old=gesture();points.set(e.pointerId,position(e));const now=gesture();
      zoom(old.d&&now.d?scale*now.d/old.d:scale,old.x,old.y,now.x,now.y);
    };
    stage.onpointerup=stage.onpointercancel=stage.onlostpointercapture=e=>points.delete(e.pointerId);
    stage.ondblclick=e=>{const p=position(e);zoom(scale===1?2:1,p.x,p.y)};
    const resize=new ResizeObserver(draw);
    const leave=()=>dialog.close();
    dialog.onclose=()=>{
      resize.disconnect();window.removeEventListener('hashchange',leave);dialog.remove();
      if(previous?.isConnected)previous.focus({preventScroll:true});
    };
    dialog.append(top,stage,controls);document.body.append(dialog);
    img.onload=draw;img.src=source;dialog.showModal();resize.observe(stage);draw();
    window.addEventListener('hashchange',leave);
  }
  function portraitButton(path,person,crop,onCrop) {
    const img=avatar(path,crop),label=options.characters.find(([,file])=>file===knownIcon(path))?.[0]||'Character';
    const open=button('',()=>viewArt(img.dataset.fullSource,label,onCrop?{crop,focalX:parseFloat(img.style.objectPosition)/100,done:onCrop}:null),'friend-portrait-button');
    open.setAttribute('aria-label','Zoom '+person+'’s portrait · '+label);open.append(img);return open;
  }
  function labelField(label,field){const wrap=node('label','friend-field',label);wrap.append(field);return wrap;}
  function actionCall(fn){
    return async event=>{
      const b=event?.currentTarget;if(b)b.disabled=true;
      try{await enqueue(fn);}catch(e){setStatus(e.message);}finally{if(b)b.disabled=false;}
    };
  }
  function editProfile(){
    const box=node('form','friend-editor'),name=node('input');
    name.required=true;name.maxLength=30;name.value=local.name||'';name.autocomplete='off';
    let selected=knownIcon(local.icon||options.defaultIcon()),page=0,family='',familyPage=0;
    const picker=node('details','friend-picker'),title=node('summary'),portrait=avatar(selected),current=node('span');
    title.append(portrait,current);picker.append(title);
    const search=node('input'),grid=node('div','friend-portraits'),pages=node('div','friend-picker-pages');
    search.type='search';search.placeholder='Search characters or forms';search.setAttribute('aria-label','Find character');
    const names=new Map(options.characters.map(([label,file])=>[file,label]));
    const groups=characterFamilies(options.characters),path=node('div','friend-picker-path');
    let crop=local.crop||null;
    function cropPortrait(file, image){
      viewArt(image.dataset.fullSource,names.get(file),{
        crop:selected===file?crop:null,focalX:parseFloat(image.style.objectPosition)/100,
        done:value=>{
          store({...local,icon:file,crop:value});
          selected=file;crop=value;choices();picker.open=false;setStatus('Portrait crop saved.');schedule(true);
        }
      });
    }
    const preview=button('Crop selected portrait',()=>cropPortrait(selected,portrait),'friend-enlarge');
    const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/maji+in/g,'majin').replace(/ssjb/g,'super saiyan blue').replace(/ssj(?:\s*(\d))?/g,(_,n)=>'super saiyan '+(n||'')).trim();
    function choices(){
      current.textContent='Choose character · '+names.get(selected);setPortrait(portrait,selected,crop);
      const query=normalize(search.value), terms=query.split(/\s+/);
      const match=label=>terms.every(word=>normalize(label).includes(word));
      const families=[...groups].filter(([name,forms])=>match(name)||forms.some(([label])=>match(label)));
      const exact=query && families.find(([,forms])=>forms.some(([label])=>normalize(label)===query));
      const specific=exact && !match(exact[0]) ? exact[0] :
        query && families.length===1 && !match(families[0][0]) ? families[0][0] : '';
      const versions=family||specific;
      const rows=versions?groups.get(versions).filter(([name])=>family||match(name)):families.map(([name,forms])=>[name,forms[0][1]]);
      const count=Math.max(1,Math.ceil(rows.length/6));page=Math.max(0,Math.min(page,count-1));
      path.replaceChildren();
      if(versions){
        const back=button('‹ All characters',()=>{family='';if(specific)search.value='';page=familyPage;choices()});
        path.append(back,node('strong','',versions==='Fights'?'Fight scenes':versions+' versions'));
      }
      grid.replaceChildren();
      for(const [label,file] of rows.slice(page*6,page*6+6)){
        const pick=button('',()=>{
          if(!versions){familyPage=page;family=label;page=0;choices();path.querySelector('button').focus({preventScroll:true});return}
          if(selected!==file)crop=null;selected=file;choices();picker.open=false;title.focus({preventScroll:true});
        });
        pick.setAttribute('aria-label',label);
        if(versions)pick.setAttribute('aria-pressed',String(selected===file));
        const pic=avatar(file);pick.append(pic,node('small','',label));
        if(versions){
          const tile=node('div','friend-form'),enlarge=button('⛶',()=>cropPortrait(file,pic),'form-zoom');
          enlarge.setAttribute('aria-label','Preview '+label+' portrait');
          tile.append(pick,enlarge);grid.append(tile);
        }else grid.append(pick);
      }
      if(!rows.length)grid.append(node('small','','No matching characters.'));
      const prev=button('Previous',()=>{page--;choices();}),next=button('Next',()=>{page++;choices();});
      prev.disabled=page===0;next.disabled=page===count-1;
      pages.replaceChildren(prev,node('span','',(page+1)+' / '+count),next);pages.hidden=count===1;
    }
    search.oninput=()=>{family='';page=familyPage=0;choices()};picker.append(search,path,grid,pages);choices();
    box.append(labelField('Nickname',name),picker,preview,
      node('p','friend-note','Accepted friends can see your Saiyan form, XP, program week and completed workout counts.'));
    const submit=node('button','friend-primary',local.enabled?'Save profile':'Enable Friends');submit.type='submit';box.append(submit);
    const choose=button('Choose owner key',()=>window.ChamberNative?.friendsOwnerKey(),'friends-key');
    choose.hidden=true;box.append(choose);
    if(local.enabled)box.append(button('Cancel',()=>{edit=false;render();}));
    box.append(button('Training goals',options.openTrainingGoals),button('Workout history',options.workoutHistory));
    box.onsubmit=async e=>{
      e.preventDefault();if(!name.value.trim())return name.focus();submit.disabled=true;
      const settings={name:name.value.trim(),icon:selected,crop};
      try{await enqueue(async()=>{
        const roster=local.enabled?await sendProfile(settings):await enroll(settings);
        store({...local,...settings});edit=false;record(roster);render();
      });}catch(err){setStatus(err.message);}finally{submit.disabled=false;}
    };
    return box;
  }
  function row(p){
    const form=rank(p.xp), line=node('div','friend-row'),b=button('',()=>{details=p.id;renderList();},'friend-open');
    const copy=node('span','friend-name');copy.append(node('strong','',p.name),node('small','',form.name+' · Lv '+form.level));
    b.append(copy,badge(p.xp));b.setAttribute('aria-label','View '+p.name+'’s progress');line.append(portraitButton(p.icon,p.name,p.crop),b);return line;
  }
  function remove(id){return actionCall(async()=>{record(await api('remove',{id}));details='';renderList();});}
  function renderList(){
    if(!host?.isConnected || edit)return;
    const area=host.querySelector('.friend-list');if(!area)return;
    area.replaceChildren();
    const roster=state(), mine=details===myProfile, p=mine?profile():roster.friends.find(f=>f.id===details);
    if(p){
      const summary=node('div','friend-profile'), form=rank(p.xp), grid=node('div','friend-stats');
      const saveCrop=mine?crop=>{store({...local,crop});render();schedule(true);}:undefined;
      summary.append(button('Back to friends',()=>{details='';renderList();if(mine)host.querySelector('.friend-self .friend-open')?.focus();}),portraitButton(p.icon,p.name,p.crop,saveCrop),node('h3','',p.name),
        badge(p.xp),node('p','',form.name+' · Level '+form.level));
      for(const [label,value] of [['Total XP',p.xp],['Completed workouts',p.workouts],['Program week',p.week],['Workouts this week',p.thisWeek]]){
        const stat=node('div');stat.append(node('strong','',value.toLocaleString()),node('small','',label));grid.append(stat);
      }
      const meter=node('progress');meter.max=500;meter.value=p.xp%500;meter.setAttribute('aria-label','XP toward next level');
      summary.append(grid,meter,node('small','',(500-p.xp%500)+' XP to level '+(form.level+1)));
      if(mine)summary.append(button('Workout history',options.workoutHistory));
      if(!mine)summary.append(
        node('small','friend-note','Progress updated '+new Date(p.updated).toLocaleString()),
        button('Remove friend',e=>{if(confirm('Remove '+p.name+' and stop sharing progress?'))remove(p.id)(e);}));
      area.append(summary);return;
    }
    details='';
    function requests(people,inbound){
      if(!people.length)return;
      area.append(node('h3','',inbound?'Friend requests':'Sent requests'));
      for(const who of people){
        const line=node('div','friend-request');line.append(portraitButton(who.icon,who.name,who.crop),node('strong','',who.name));
        if(inbound)line.append(button('Accept',actionCall(async()=>record(await api('accept',{id:who.id})))));
        line.append(button(inbound?'Decline':'Cancel request',remove(who.id)));area.append(line);
      }
    }
    requests(roster.incoming,true);
    area.append(node('h3','',roster.friends.length?'Friends · '+roster.friends.length:'Your friends'));
    if(!roster.friends.length && !roster.incoming.length && !roster.outgoing.length)
      area.append(node('p','friend-note','Invite your first training partner.'));
    for(const f of roster.friends)area.append(row(f));
    requests(roster.outgoing,false);
    if(local.checked)area.append(node('small','friend-note','Last checked '+new Date(local.checked).toLocaleString()));
  }
  function parseInvite(text){
    if(typeof text!=='string'||text.length>8192)return '';
    const matches=new Set((text.toUpperCase().match(/\bTCF-[0-9A-F]{24}\b/g)||[]));
    return matches.size===1?[...matches][0]:'';
  }
  function closeAdd(){
    if(sharedCode)window.ChamberNative?.clearFriendInvite?.(sharedCode);
    adding=false;sharedCode='';inviteText='';
  }
  function receiveInvite(){
    const code=parseInvite(window.ChamberNative?.pendingFriendInvite?.());
    if(!code)return;
    // Let onboarding, active workouts and unsaved theme edits finish normally.
    if(document.querySelector('#rb-dialog,.asc11-dialog,dialog[open]')){
      if(!waitForClose){
        waitForClose=new MutationObserver(receiveInvite);
        waitForClose.observe(document.body,{childList:true,subtree:true});
      }
      return;
    }
    waitForClose?.disconnect();waitForClose=null;
    sharedCode=code;inviteText=code;adding=true;edit=false;details='';
    statusText=local.enabled?'Invitation ready. Send a request to connect.':'Enable Friends below to use your invitation.';
    options.openFriends();
  }
  function addForm(){
    const form=node('form','friend-add'),input=node('textarea'),row=node('div','friend-add-controls');
    input.rows=2;input.maxLength=8192;input.autocomplete='off';input.spellcheck=false;
    input.placeholder='Paste the message or TCF- code';input.value=inviteText;
    input.oninput=()=>{inviteText=input.value;};
    const submit=node('button','friend-primary','Send request');submit.type='submit';
    if(window.ChamberNative?.pasteFriendInvite)row.append(button('Paste',()=>{
      const code=parseInvite(window.ChamberNative.pasteFriendInvite());
      if(code){input.value=inviteText=code;setStatus('Invitation ready. Tap Send request.');}
      else{input.focus();setStatus('Copy a friend invitation, or paste it into the field.');}
    }));
    row.append(submit,button('Cancel',()=>{closeAdd();setStatus('');render();}));
    form.append(labelField('Invitation',input),row);
    form.onsubmit=async e=>{
      e.preventDefault();const code=parseInvite(input.value);
      if(!code){setStatus('Paste one complete friend invitation.');input.focus();return;}
      submit.disabled=true;
      try{
        await enqueue(async()=>record(await api('request',{code})));
        if(parseInvite(inviteText)===code){closeAdd();render();}
        setStatus('Request sent. Your friend can accept it in Friends.');
      }catch(err){setStatus(err.message);}finally{submit.disabled=false;}
    };
    return form;
  }
  function connections(){
    const actions=node('div','friend-actions');
    const invite=button('Invite a friend',actionCall(async()=>{
      if(local.invite?.expires>Date.now())await sync();
      if(!local.invite || local.invite.expires<=Date.now())record(await api('invite',{}));
      window.ChamberNative.shareFriendInvite(local.invite.code);
    }),'friend-primary');
    const add=button('Add friend',()=>{
      adding=true;details='';render();host.querySelector('.friend-add textarea')?.focus();
    });
    add.setAttribute('aria-expanded',String(adding));actions.append(invite,add);host.append(actions);
    if(adding)host.append(addForm());
    const box=node('details','friend-invite');box.hidden=!(local.invite?.expires>Date.now());
    const code=node('input');code.readOnly=true;code.setAttribute('aria-label','Your invite code');code.value=local.invite?.code||'';
    box.append(node('summary','','View my invite code'),code);host.append(box);
  }
  function render(){
    if(!host)return;
    host.replaceChildren();host.classList.add('friends-panel');
    const heading=edit?'Edit friend profile':local.enabled?'Training partners':'Your friend profile';
    host.append(node('h2','plate-title',heading));
    if(!window.ChamberNative?.friendsProof){host.append(node('p','','Open your Android edition to connect with friends.'));return;}
    const status=node('p','friends-status',statusText);status.setAttribute('role','status');
    if(!local.enabled||edit){host.append(status,editProfile());}
    else{
      const me=profile(),head=node('div','friend-self');
      const open=button('',()=>{
        details=myProfile;renderList();host.querySelector('.friend-profile button')?.focus();
      },'friend-open');
      open.setAttribute('aria-label','View my stats');
      const name=node('span','friend-name');name.append(node('strong','',me.name),node('small','','View my stats ›'));
      open.append(avatar(me.icon,me.crop),name,badge(me.xp));
      head.append(open,button('Edit profile',()=>{edit=true;render();}));
      host.append(head);connections();host.append(status,node('div','friend-list'));renderList();
      const manage=node('details','friend-manage');manage.append(node('summary','','Sharing settings'));
      manage.append(button('Turn off sharing',e=>{
        if(confirm('Delete your friend profile and all connections?'))actionCall(async()=>{
          await api('disable',{});closeAdd();store({});details='';edit=false;setStatus('');render();
        })(e);
      }));host.append(manage,button('Refresh',actionCall(sync)));
    }
  }
  function editSelf(){
    edit=!!local.enabled;render();
    host?.scrollIntoView({block:'start'});
  }
  function mount(element,{preview=false}={}){host=element;edit=false;details='';render();if(!preview)schedule(true);}
  function init(config){options=config;
    if(local.enabled && !local.xpChecked50){
      try{recoverCachedXp();}catch{setStatus('Unable to save recovered XP.');}
    }
    setInterval(()=>{if(local.enabled&&!document.hidden)schedule(true);},60000);
    window.addEventListener('chamberfriendinvite',receiveInvite);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)schedule(true);});
    window.addEventListener('online',()=>schedule(true));}
  return {rank,badge,init,mount,editSelf,trainChanged,refreshProfile:render,characterFamilies,viewArt};
})();
