'use strict';

const energy202 = {
  gold:['Super Saiyan aura','#ffaf13','#ffe589'],
  blue:['Kamehameha wave','#18acff','#c9faff'],
  violet:['Galick Gun spiral','#ab50ff','#ffc8ff'],
  storm:['SSJ2 lightning','#497bff','#c4f5ff'],
  red:['Kaio-ken flare','#ff354a','#ffad6b']
};
const legacyEnergy202 = {'energy-0.jpg':'blue','energy-1.jpg':'violet','energy-2.jpg':'storm','energy-3.jpg':'gold'};
function energyName202(name){return legacyEnergy202[name]||name||''}
function elementEntries202(){
  const cards=cardEntries201(),entries=[...cards],roots=new Map(cards.map(([k,e])=>[e,k]));
  const counts=new Map();
  for(const el of document.querySelectorAll('.hero,.bottom button,nav button,#main .meter,#main .foodslot,#main button,#main h2,#main h3,#main .guide-row,#main .homevalue,#main label,#main input:not([type=hidden]),#main select,#main textarea')){
    const tag=el.matches('.hero')?'Header':el.matches('.meter')?'Meter':el.matches('.foodslot')?'Meal slot':el.matches('h2,h3')?'Heading':el.matches('button')?'Button':el.matches('.homevalue')?'Value':el.matches('label')?'Label':el.matches('input,select,textarea')?'Field':'Row';
    const owner=el.parentElement?.closest('section,.homecard,.exercise,.powercompact');
    const name=(el.getAttribute('aria-label')||(tag==='Field'?el.closest('label')?.firstChild?.textContent:'')||el.querySelector('b,small')?.textContent||el.textContent||tag).trim().split('\n')[0].slice(0,55);
    const base='part:'+view+'|'+(roots.get(owner)||'page')+'|'+tag+'|'+(el.dataset.view||el.dataset.group||el.id||(tag==='Meter'||tag==='Header'||tag==='Value'?'':name));
    const n=(counts.get(base)||0)+1;counts.set(base,n);
    entries.push([base+'|'+n,el,tag==='Header'?'Character header':tag==='Meter'?'Progress meter':tag+' · '+name]);
  }
  return entries;
}
const painted202=new Map();
function clearInk202(){
  for(const [el,state] of painted202){
    if(el.isConnected){for(const [k,v,priority] of state.props){el.style.removeProperty(k);if(v)el.style.setProperty(k,v,priority)}
    state.layer?.remove();el.classList.remove('aura201','ink202');delete el.dataset.energy202;delete el.dataset.edge202;}
  }
  painted202.clear();
}
function panelStyle202(el,key,t){
  const panels=t.panels||{};
  const isCard=key.startsWith('card:')||el.matches('.meter');
  return Object.assign({},isCard?panels.all:{},...['section','.exercise','.meter'].filter(s=>el.matches(s)).map(s=>panels[s]),panels[key]);
}
function inkPanel202(el,style,t){
  if(!Object.keys(style).length)return;
  const state={props:[],layer:null};
  const set=(k,v)=>{state.props.push([k,el.style.getPropertyValue(k),el.style.getPropertyPriority(k)]);el.style.setProperty(k,v,'important')};
  painted202.set(el,state);
  const kind=energyName202(style.art),palette=energy202[kind],color=style.color||palette?.[1]||t.color||'#ffbc37';
  const strength=Math.min(100,Math.max(0,style.intensity??55))/100;
  el.classList.add('ink202');el.dataset.energy202=kind;el.dataset.edge202=style.border||'original';
  set('--ki202',color);set('--light202',palette?.[2]||'#fff');set('--strength202',strength);
  if(palette||kind==='plain'){set('background',kind==='plain'?'#101925':'var(--surface202)');}
  if(['glow','animated','manga','electric','double','plain','none'].includes(style.border)){
    const border=style.border;
    set('border',border==='none'?'0':border==='double'?'4px double '+color:border==='plain'?'1px solid #697583':'2px solid '+color);
    if(border!=='none'&&border!=='plain')set('box-shadow',border==='manga'?'inset 3px 2px #fff9,inset -5px -4px #030810':'inset 0 0 9px '+color+'88,0 0 6px '+color+'66');
    if(border==='animated'||border==='electric')el.classList.add('aura201');
  }
  if(style.ink)set('color',style.ink);
  if(!el.matches('input,select,textarea')&&['bolt','beam','burst'].includes(style.fx)){
    if(getComputedStyle(el).position==='static')set('position','relative');
    const layer=document.createElement('span');layer.className='effect201 '+style.fx;layer.setAttribute('aria-hidden','true');
    layer.style.setProperty('--effect-color',color);layer.style.opacity=strength;el.append(layer);state.layer=layer;
  }
}
function paintStudio202(){
  clearInk202();
  const t=window.previewTheme201||S.themes19?.[category201()];if(!t?.panels)return;
  for(const [key,el] of elementEntries202())inkPanel202(el,panelStyle202(el,key,t),t);
}
function liveStudio202(editor,t,after,imageStyle,images,initialKey){
  window.previewTheme201=t;render();editor.hidden=true;
  const dock=document.createElement('aside');dock.className='live202';dock.setAttribute('aria-label','Live theme controls');
  dock.innerHTML='<header><strong>Live Theme Studio</strong><button data-fold aria-expanded="true">Hide controls</button></header><div data-controls><label>Selected element<select data-target></select></label><div class="livegrid202"></div><label data-strength>Energy intensity<input type="range" min="0" max="100"></label><div data-hero><label>Character<select></select></label><label>Crop zoom<input type="range" min="100" max="300"></label></div><button data-parent>Select surrounding card</button> <button data-inherit>Reset this element</button></div><footer><button data-back>Back to editor</button><button data-cancel>Cancel edits</button><button data-save>Apply theme</button></footer>';
  document.body.append(dock);document.body.classList.add('editing202');
  const q=s=>dock.querySelector(s),targets=elementEntries202().filter(([,el])=>el.getClientRects().length);
  const byEl=new Map(targets.map(e=>[e[1],e])),byKey=new Map(targets.map(e=>[e[0],e]));
  const target=q('[data-target]');for(const [key,,label] of targets)target.add(new Option(label,key));
  const controls={};
  for(const [key,title,source] of [['art','Background','energy'],['border','Border','border'],['fx','Attack effect','fx']]){
    const label=document.createElement('label');label.textContent=title;
    const input=editor.querySelector('[data-'+source+']').cloneNode(true);label.append(input);q('.livegrid202').append(label);controls[key]=input;
  }
  const color=document.createElement('input');color.type='color';const label=document.createElement('label');label.textContent='Energy color';label.append(color);q('.livegrid202').append(label);controls.color=color;const textLabel=document.createElement('label');textLabel.textContent='Text color';const ink=document.createElement('input');ink.type='color';textLabel.append(ink);q('.livegrid202').append(textLabel);controls.ink=ink;
  controls.intensity=q('[data-strength] input');const hero=q('[data-hero]'),art=hero.querySelector('select'),zoom=hero.querySelector('input');
  art.add(new Option('Original character',''));for(const a of images){const b=editor.querySelector('[data-art="'+a+'"]');art.add(new Option(b?.textContent.trim()||a,a))}
  if(t.art&&!images.includes(t.art))art.add(new Option('Custom artwork',t.art));
  let selected;
  function pick(entry,scroll=false){
    if(!entry)return;selected?.[1].classList.remove('picked202');selected=entry;
    const [key,el]=entry;el.classList.add('picked202');target.value=key;
    const s=panelStyle202(el,key,t);
    const rgb=getComputedStyle(el).color.match(/\d+/g);ink.value=s.ink||(rgb?'#'+rgb.slice(0,3).map(n=>Number(n).toString(16).padStart(2,'0')).join(''):'#ffffff');controls.art.value=energyName202(s.art);controls.border.value=s.border||'original';controls.fx.value=s.fx||'';
    color.value=s.color||energy202[controls.art.value]?.[1]||t.color;controls.intensity.value=s.intensity??55;
    q('[data-parent]').hidden=!el.parentElement?.closest('section,.homecard,.exercise,.powercompact,.hero');hero.hidden=!el.matches('.hero');art.value=t.art||'';zoom.value=t.zoom||100;
    if(scroll)el.scrollIntoView({block:'center',behavior:'instant'});
  }
  for(const [name,input] of Object.entries(controls))input.oninput=()=>{
    const key=selected[0];((t.panels??={})[key]??={})[name]=name==='intensity'?+input.value:input.value;
    paintStudio202();pick(selected);
  };
  q('[data-parent]').onclick=()=>pick(byEl.get(selected[1].parentElement.closest('section,.homecard,.exercise,.powercompact,.hero')));
  target.onchange=()=>pick(byKey.get(target.value),true);
  q('[data-inherit]').onclick=()=>{if(t.panels)delete t.panels[selected[0]];paintStudio202();pick(selected)};
  art.onchange=()=>{t.art=art.value;const image=document.querySelector('.hero .v5-art');image.src=t.art||({home:'theme-gold.jpg',training:'vegeta.jpg',progress:'chamber.jpg',nutrition:'korin.jpg',groceries:'bulma.jpg'})[category201()];imageStyle(image,t)};
  // Only the hero image needs updating while scrubbing the crop slider.
  zoom.oninput=()=>{t.zoom=+zoom.value;imageStyle(document.querySelector('.hero .v5-art'),t)};
  function intercept(ev){
    if(dock.contains(ev.target))return;
    if(ev.type==='pointerdown'&&!ev.target.matches('input,select,textarea,label'))return;
    if(ev.type==='keydown'&&ev.key==='Tab')return;
    ev.stopImmediatePropagation();ev.preventDefault();
    if(ev.type==='keydown'&&!['Enter',' ','Escape'].includes(ev.key))return;
    if(ev.key==='Escape'){close('back');return}
    for(let n=ev.target;n;n=n.parentElement)if(byEl.has(n)){pick(byEl.get(n));return}
  }
  // Disable native form activation while leaving the page available for scrolling and selection.
  for(const type of ['click','pointerdown','keydown','input','change','submit'])document.addEventListener(type,intercept,true);
  q('[data-fold]').onclick=()=>{const area=q('[data-controls]');area.hidden=!area.hidden;q('[data-fold]').textContent=area.hidden?'Show controls':'Hide controls';q('[data-fold]').setAttribute('aria-expanded',String(!area.hidden))};
  function close(action){
    for(const type of ['click','pointerdown','keydown','input','change','submit'])document.removeEventListener(type,intercept,true);
    selected?.[1].classList.remove('picked202');delete window.previewTheme201;
    document.body.classList.remove('editing202');dock.remove();editor.hidden=false;render();after();
    if(action!=='back')editor.querySelector(action==='save'?'[data-apply]':'[data-close]').click();
  }
  for(const action of ['back','cancel','save'])q('[data-'+action+']').onclick=()=>close(action);
  pick(byKey.get(initialKey)||targets.find(([,el])=>el.matches('.hero'))||targets[0],true);
  target.focus({preventScroll:true});
}

function audioLibrary202(){
  const panel=document.querySelector('.audio-panel');if(!panel)return;
  const area=document.createElement('details');area.className='audio202';
  area.innerHTML='<summary>Dragon Ball Z soundtrack &amp; scene audio</summary><label>Official recording<select></select></label><button type="button">Load online player</button><div data-player></div><a target="_blank" rel="noopener noreferrer"></a><small>Online players use the provider’s playback controls. The scene includes dialogue, music and effects.</small>';
  const records=[
    ['Vegeta – Super Saiyan','82687414'],["Vegeta’s Theme",'82687405'],['Majin Vegeta','93011218'],['SSJ Transformation','82942553'],['Goku vs. Vegeta','92991285'],
    ['Father–Son Kamehameha · Crunchyroll scene','xcz05iRlqtA','scene'],['Goku’s first Super Saiyan transformation · Crunchyroll scene','c7jvWOfwc1M','scene']
  ];
  const select=area.querySelector('select'),out=area.querySelector('[data-player]'),link=area.querySelector('a');
  records.forEach(([title],i)=>select.add(new Option(title,i)));
  function choose(){out.replaceChildren();const [,id,scene]=records[select.value];link.href=scene?'https://www.youtube.com/watch?v='+id:'https://music.apple.com/us/song/'+id;link.textContent=scene?'Watch on YouTube':'Open in Apple Music'}
  select.onchange=choose;choose();area.querySelector('button').onclick=()=>{
    const [title,id,scene]=records[select.value];const frame=document.createElement('iframe');
    frame.src=scene?'https://www.youtube-nocookie.com/embed/'+id:'https://embed.music.apple.com/us/song/'+id;
    frame.title=title;frame.allow='autoplay; encrypted-media; fullscreen';frame.referrerPolicy='strict-origin-when-cross-origin';frame.height=scene?'220':'175';
    out.replaceChildren(frame);
  };panel.querySelector('summary').after(area);
}
audioLibrary202();
