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
  function load(){try{return JSON.parse(chamberStorage.getItem(key))||{};}catch{return {};}}
  let local=load(), host=null, details='', statusText='', lastCheck=0, timer, chain=Promise.resolve();
  let options, edit=false, adding=false, sharedCode='', inviteText='', waitForClose=null;
  function store(next){chamberStorage.setItem(key,JSON.stringify(next));local=next;}
  function profile(settings=local){
    return {name:settings.name,icon:settings.icon,...options.summary()};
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
    lastCheck=Date.now();store({...local,roster,lastSent:{name,icon,xp,week,workouts,thisWeek},checked:lastCheck,invite});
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
    store({...local,...settings,enabled:true});return roster;
  }
  async function sync(){
    if(!local.enabled)return;
    try{record(await api('sync',{profile:profile()}));}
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
  function setPortrait(img,path){
    const icon=knownIcon(path), entry=options.characters.find(([,file])=>file===icon);
    const dedicated={'korin.jpg':'korin-header.webp','bulma.jpg':'bulma-header.webp'};
    img.src=dedicated[icon]||icon;
    img.style.objectPosition=(dedicated[icon]?50:entry?.[2]??50)+'% 25%';
  }
  function avatar(path){const img=node('img','friend-avatar');setPortrait(img,path);img.alt='';return img;}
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
    let selected=knownIcon(local.icon||options.defaultIcon()),page=0;
    const picker=node('details','friend-picker'),title=node('summary'),portrait=avatar(selected),current=node('span');
    title.append(portrait,current);picker.append(title);
    const search=node('input'),grid=node('div','friend-portraits'),pages=node('div','friend-picker-pages');
    search.type='search';search.placeholder='Search characters or forms';search.setAttribute('aria-label','Find character');
    const names=new Map(options.characters.map(([label,file])=>[file,label]));
    function choices(){
      current.textContent='Choose character · '+names.get(selected);setPortrait(portrait,selected);
      const matches=options.characters.filter(([label])=>label.toLowerCase().includes(search.value.trim().toLowerCase()));
      const count=Math.max(1,Math.ceil(matches.length/6));page=Math.min(page,count-1);
      grid.replaceChildren();
      for(const [label,file] of matches.slice(page*6,page*6+6)){
        const pick=button('',()=>{selected=file;choices();picker.open=false;});
        pick.setAttribute('aria-label',label);pick.setAttribute('aria-pressed',String(selected===file));
        pick.append(avatar(file),node('small','',label));grid.append(pick);
      }
      if(!matches.length)grid.append(node('small','','No matching characters.'));
      const prev=button('Previous',()=>{page--;choices();}),next=button('Next',()=>{page++;choices();});
      prev.disabled=page===0;next.disabled=page===count-1;
      pages.replaceChildren(prev,node('span','',(page+1)+' / '+count),next);pages.hidden=count===1;
    }
    search.oninput=()=>{page=0;choices();};picker.append(search,grid,pages);choices();
    box.append(labelField('Nickname',name),picker,
      node('p','friend-note','Accepted friends can see your Saiyan form, XP, program week and completed workout counts.'));
    const submit=node('button','friend-primary',local.enabled?'Save profile':'Enable Friends');submit.type='submit';box.append(submit);
    const choose=button('Choose owner key',()=>window.ChamberNative?.friendsOwnerKey(),'friends-key');
    choose.hidden=true;box.append(choose);
    if(local.enabled)box.append(button('Cancel',()=>{edit=false;render();}));
    box.onsubmit=async e=>{
      e.preventDefault();if(!name.value.trim())return name.focus();submit.disabled=true;
      const settings={name:name.value.trim(),icon:selected};
      try{await enqueue(async()=>{
        const roster=local.enabled?await api('sync',{profile:profile(settings)}):await enroll(settings);
        store({...local,...settings});edit=false;record(roster);render();
      });}catch(err){setStatus(err.message);}finally{submit.disabled=false;}
    };
    return box;
  }
  function row(p){
    const form=rank(p.xp), b=button('',()=>{details=p.id;renderList();},'friend-row');
    const copy=node('span','friend-name');copy.append(node('strong','',p.name),node('small','',form.name+' · Lv '+form.level));
    b.append(avatar(p.icon),copy,badge(p.xp));b.setAttribute('aria-label','View '+p.name+'’s progress');return b;
  }
  function remove(id){return actionCall(async()=>{record(await api('remove',{id}));details='';renderList();});}
  function renderList(){
    if(!host?.isConnected || edit)return;
    const area=host.querySelector('.friend-list');if(!area)return;
    area.replaceChildren();
    const roster=state(), p=roster.friends.find(f=>f.id===details);
    if(p){
      const summary=node('div','friend-profile'), form=rank(p.xp), grid=node('div','friend-stats');
      summary.append(button('Back to friends',()=>{details='';renderList();}),avatar(p.icon),node('h3','',p.name),
        badge(p.xp),node('p','',form.name+' · Level '+form.level));
      for(const [label,value] of [['Total XP',p.xp],['Completed workouts',p.workouts],['Program week',p.week],['Workouts this week',p.thisWeek]]){
        const stat=node('div');stat.append(node('strong','',value.toLocaleString()),node('small','',label));grid.append(stat);
      }
      const meter=node('progress');meter.max=500;meter.value=p.xp%500;meter.setAttribute('aria-label','XP toward next level');
      summary.append(grid,meter,node('small','',(500-p.xp%500)+' XP to level '+(form.level+1)),
        node('small','friend-note','Progress updated '+new Date(p.updated).toLocaleString()),
        button('Remove friend',e=>{if(confirm('Remove '+p.name+' and stop sharing progress?'))remove(p.id)(e);}));
      area.append(summary);return;
    }
    details='';
    function requests(people,inbound){
      if(!people.length)return;
      area.append(node('h3','',inbound?'Friend requests':'Sent requests'));
      for(const who of people){
        const line=node('div','friend-request');line.append(avatar(who.icon),node('strong','',who.name));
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
      head.append(avatar(me.icon),node('strong','',me.name),badge(me.xp),button('Edit profile',()=>{edit=true;render();}));
      host.append(head);connections();host.append(status,node('div','friend-list'));renderList();
      const manage=node('details','friend-manage');manage.append(node('summary','','Sharing settings'));
      manage.append(button('Turn off sharing',e=>{
        if(confirm('Delete your friend profile and all connections?'))actionCall(async()=>{
          await api('disable',{});closeAdd();store({});details='';edit=false;setStatus('');render();
        })(e);
      }));host.append(manage,button('Refresh',actionCall(sync)));
    }
  }
  function mount(element,{preview=false}={}){host=element;edit=false;details='';render();if(!preview)schedule(true);}
  function init(config){options=config;setInterval(()=>{if(local.enabled&&!document.hidden)schedule(true);},60000);
    window.addEventListener('chamberfriendinvite',receiveInvite);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)schedule(true);});
    window.addEventListener('online',()=>schedule(true));}
  return {rank,badge,init,mount,trainChanged};
})();
