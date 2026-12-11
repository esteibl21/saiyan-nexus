'use strict';
(()=>{
const artURL=path=> typeof path==='string' && path.startsWith('nx-art:') ? S.nexusArtwork14?.[path] || '' : nexusAsset(path);
const nexus=document.documentElement.dataset.edition==='nexus',brand=nexus?'Saiyan Training Chamber':'Ascension X',q=(s,r=document)=>r.querySelector(s),qa=(s,r=document)=>[...r.querySelectorAll(s)],el=(tag,cl,txt)=>{const n=document.createElement(tag);if(cl)n.className=cl;if(txt!==undefined)n.textContent=txt;return n},btn=(txt,fn,cl='')=>{let b=el('button',cl,txt);b.type='button';b.onclick=fn;return b},num=n=>Number.isFinite(+n)?Math.round(+n*10)/10:0,fmt=n=>num(n).toLocaleString(),clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),pageMap={home:'home',training:'daily',nutrition:'nutritionlog',groceries:'shop',progress:'progress'},titles={home:'SAIYAN TRAINING',training:'GRAVITY CHAMBER',nutrition:'SENZU BEAN STATION',groceries:'CAPSULE CORP',progress:'TRAINING PROGRESS'};
const shell=el('div');shell.id='rb-screen';shell.classList.add('console');if(nexus)shell.classList.add('rb-nexus');document.body.append(shell);const dock=el('div','rb-footer');dock.id='rb-dock';document.body.append(dock);const back=el('div');back.id='rb-back';const engineAnchor=document.createComment('Fitness editor');main.before(engineAnchor);document.body.classList.add('rb-mode');
let page='home',sub={home:'Overview',training:'Today',nutrition:'Today',groceries:'Shopping List',progress:'Overview'},tools=false,draft=null,rendering=false;
if(window.ChamberNative)pageMap.friends='friends';
const prior=render;
const sections = {
 home:['Overview','Tools'], training:['Today','Week','Cardio','Exercises','Tools'], nutrition:['Today','Plan','Consumed','Tools'],
 groceries:['Shopping List','Pantry','Meal Plan','Tools'], progress:['Overview','Photos','Trends','Sleep','Tools']
};
const toolPages={
 daily:'training',weekly:'training',training:'training',guide:'training',exercises:'training',exercise:'training',
 nutritionlog:'nutrition',daymeals:'nutrition',shakes:'nutrition',snacks:'nutrition',dinners:'nutrition',routine:'nutrition',
 shop:'groceries',meals:'groceries',progress:'progress'
};
const slug=value=>value.toLowerCase().replaceAll(' ','-');
function writeRoute(route) {
 if(location.hash!=='#'+route)history.pushState(null,'','#'+route);
}
function pageRoute(p) {
 return sections[p] && sub[p]!==sections[p][0]?p+'/'+slug(sub[p]):p;
}
function go(p,push=true){
 if(!Object.hasOwn(pageMap,p))p='home';
 if(push)writeRoute(pageRoute(p));
 page=p;tools=false;document.body.classList.remove('rb-tools');
 view=pageMap[p];render();window.scrollTo(0,0);
}
function openSection(section) {
 if(section==='Today' && (page==='training'||page==='nutrition'))selectDeviceDay();
 sub[page]=section;
 if(tools){go(page);return}
 writeRoute(pageRoute(page));draw();window.scrollTo(0,0);
}
function legacy(v,selector,push=true){
 tools=true;page=toolPages[v]||page;
 if(push)writeRoute(page+'/tools/'+v);
 document.body.classList.add('rb-tools');view=v;render();window.scrollTo(0,0);
 if(selector){
   if(selector==='[data-stock]')q('[data-xkey=pantry]',main)?.click();
   const target=q(selector,main);
   if(target){if(target.tagName==='DETAILS')target.open=true;target.scrollIntoView({block:'start'})}
 }
}
function readRoute(){
 const [p,section,tool]=location.hash.slice(1).split('/');
 if(p==='progress' && section==='friends' && pageMap.friends){
   history.replaceState(null,'','#friends');
   go('friends',false);
   return;
 }
 if(section==='tools' && toolPages[tool]===p){legacy(tool,null,false);return}
 if(Object.hasOwn(sections,p))sub[p]=sections[p].find(key=>slug(key)===section)||sections[p][0];
 go(p,false);
}
function dialog(title){q('#rb-dialog')?.remove();const d=el('div');d.id='rb-dialog';const a=el('div','rb-dialogbox');a.setAttribute('role','dialog');a.setAttribute('aria-label',title);const row=el('div','rb-row rb-between chamber-dialog-head');row.append(el('h2','',title),btn('Close',()=>d.remove(),'close-dialog'));q('button',row).setAttribute('aria-label','Close');
 d.addEventListener('keydown', e => {
   if(e.key==='Escape') (q('.studio-head .gear',d)||q('button',d))?.click();
 });
 a.append(row);d.append(a);document.body.append(d);return {d,a}}
const toolGroups={
 home:[
   ...(window.ChamberNative?[['Friends',openFriends]]:[]),['Theme Studio',()=>studio()],['Personal plan setup',()=>window.nexusProfileSetup()],['Preview new-user setup',()=>window.nexusSetupPreview()],...(window.ChamberNative&&chamberEdition==='personal'?[['Approve a recipient',()=>ChamberNative.approveDevice()]]:[]),
   ['Training week & day',programDay],['Profile & settings',openProfileSettings],['Screen effects & sound',()=>effectSettings()],
   ...(chamberInstalled()?[]:[['Install app',installChamber]]),['Transfer saved plans',()=>x2Transfer()],['Export backup',()=>backup()]
 ],
 training:[
   ['Full workout tools','daily'],['Weekly routines','weekly'],['Exercise library',()=>showLibrary17('exercise')],
   ['Exercise guide','training'],['Full training plan','guide']
 ],
 nutrition:[
   ['Full nutrition tools','nutritionlog'],['Meal recommendations','daymeals'],['Food & meal library',()=>showLibrary17('food')],
   ['Shakes','shakes'],['Snack guide','snacks'],['Dinner portions','dinners'],['Nutrition timing','routine']
 ],
 groceries:[['Plan meals',planWeek],['Pantry inventory',()=>openSection('Pantry')],['Meal rotation','meals'],['Full grocery tools','shop']],
 progress:[['Body measurements',()=>measurements19()],['Progress gallery',()=>gallery19()],['Full progress tools','progress']]
};
function featureButton(name,action) {
 const b=btn(name,typeof action==='string'?()=>legacy(action):action);b.setAttribute('aria-label',name);return b;
}
function restoreField(onChoose) {
 const label=el('label','restore-field','Restore JSON backup'),input=el('input');
 input.type='file';input.accept='application/json,.json';
 input.onchange=e=>{if(input.files.length){onChoose?.();restore(e)}};label.append(input);return label;
}
function accountShortcuts(onChoose) {
 const row=el('div','account-shortcuts');
 row.setAttribute('role','group');row.setAttribute('aria-label','Account shortcuts');
 for(const [label,mark,action] of [['Profile','◎',openMyProfile],['Settings','⚙︎',openProfileSettings]]){
   const button=btn(label,()=>{onChoose?.();action()});
   const icon=el('span','',mark);icon.setAttribute('aria-hidden','true');button.prepend(icon);
   row.append(button);
 }
 if(!onChoose&&!draft){
   const simple=btn('Simplified',toggleSimplified);
   simple.setAttribute('aria-label','Switch to Simplified');row.append(simple);
 }
 return row;
}
function menu(){
 if(clubMode()){clubMenu();return}
 const {d,a}=dialog(brand+' · V1.4'),grid=el('div','rb-menu-grid');
 for(const [group,items] of Object.entries(toolGroups)){
   for(const [name,action] of items){
     const b=btn(name,()=>{
       d.remove();
       if(typeof action==='string')legacy(action);
       else {if(group==='groceries'&&page!=='groceries')go('groceries');action()}
     });
     grid.append(b);
   }
 }
 grid.prepend(btn('Customize a panel',()=>{d.remove();pickPanelByName()}));
 a.append(accountShortcuts(()=>d.remove()),grid,restoreField(()=>d.remove()));
}
function featurePage(){
 tabs(sections[page]);
 const panel=card('Tools',true);panel.classList.add('feature-directory');
 const heading={home:'My plan & settings',training:'Training tools',nutrition:'Nutrition tools',groceries:'Grocery planning',progress:'Progress tools'};
 panel.append(el('h2','plate-title',heading[page]));
 for(const [name,action] of toolGroups[page])panel.append(featureButton(name,action));
 if(page==='home')panel.append(restoreField());
 shell.append(panel);
}
function themes(){return S.rbThemes??={}}
function pageTheme(p){
 if(themes()[p])return themes()[p];
 const prior=S.themes19?.[p]||S.themes18?.[p];if(!prior)return {};
 return {art:prior.art||null,x:prior.x??prior.pos??50,y:prior.y??50,zoom:clamp((prior.zoom??100)/100,1,4),opacity:prior.opacity??100,all:{background:prior.color,end:prior.second,fill:prior.style==='solid'?'solid':'gradient'}}
}
const panelFillKeys=['fill','background','end','picture','pictureFit','pictureZoom','pictureX','pictureY','picturePanX','picturePanY','alpha'];
function isPanelStyle(id){
 // Individual controls have a saved key of the form "panel / control".
 return !id.includes(' / ');
}
function styleFor(id){
 const theme=displayTheme();
 return {...(isPanelStyle(id)?theme.all:{}),...theme.cards?.[id]};
}
function clearPanelOverrides(theme,keys){
 for(const [id,style] of Object.entries(theme.cards||{})){
   if(!isPanelStyle(id))continue;
   for(const key of keys)delete style[key];
   if(!Object.keys(style).length)delete theme.cards[id];
 }
}
const palette={final:'#ffcc35',disc:'#ff9e21',none:'transparent',gold:'#ffbf38',blue:'#46bdff',storm:'#a8d5ff',violet:'#b45aff',red:'#ff4755',green:'#7afc45'};
function card(id,frame=false){
 const c=el('div','rb-panel'+(frame?' rb-frame':''));c.dataset.card=id;applyStyle(c,styleFor(id));return c
}
function positionPanelMedia(media,style) {
 const anchor=(style.pictureX??50)+'% '+(style.pictureY??50)+'%';
 media.style.objectPosition=media.style.transformOrigin=anchor;
 media.style.objectFit=style.pictureFit==='contain'?'contain':'cover';
 media.style.transform='translate('+(style.picturePanX??0)+'%,'+(style.picturePanY??0)+'%) scale('+(style.pictureZoom??1)+')';
}
function framePanelArtwork(style,inherited,ratio,update) {
 const group=el('div','panel-framing'),stage=el('div','panel-framing-stage');
 const effective=()=>({...inherited,...style});
 const media=ChamberArt.element(artURL(effective().picture),'panel-picture');
 stage.style.aspectRatio=String(ratio||3);stage.append(media);group.append(stage);
 const fit=el('select'),zoom=el('input'),controls=el('div','panel-framing-controls');
 fit.setAttribute('aria-label','Panel artwork fit');
 fit.add(new Option('Fill panel','cover'));fit.add(new Option('Fit whole artwork','contain'));
 fit.value=effective().pictureFit||'cover';
 zoom.type='range';zoom.min=.35;zoom.max=4;zoom.step=.05;zoom.value=effective().pictureZoom??1;
 zoom.setAttribute('aria-label','Panel artwork zoom');
 function sync(){positionPanelMedia(media,effective());}
 function finish(...keys){sync();update(...keys);}
 fit.onchange=()=>{style.pictureFit=fit.value;finish('pictureFit');};
 zoom.oninput=()=>{style.pictureZoom=Number(zoom.value);sync();};zoom.onchange=()=>finish('pictureZoom');
 const center=btn('Center artwork',()=>{
   Object.assign(style,{pictureX:50,pictureY:50,picturePanX:0,picturePanY:0});finish('pictureX','pictureY','picturePanX','picturePanY');
 });
 let drag;
 stage.tabIndex=0;stage.setAttribute('role','group');stage.setAttribute('aria-label','Position artwork. Drag or use arrow keys.');
 stage.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0)return;
   const s=effective();drag={id:e.pointerId,x:e.clientX,y:e.clientY,dx:s.picturePanX||0,dy:s.picturePanY||0};stage.setPointerCapture(e.pointerId);
 };
 stage.onpointermove=e=>{
   if(e.pointerId!==drag?.id)return;
   style.picturePanX=clamp(drag.dx+(e.clientX-drag.x)*100/stage.clientWidth,-100,100);
   style.picturePanY=clamp(drag.dy+(e.clientY-drag.y)*100/stage.clientHeight,-100,100);sync();
 };
 stage.onpointerup=stage.onpointercancel=e=>{if(e.pointerId===drag?.id){drag=null;finish('picturePanX','picturePanY');}};
 stage.onkeydown=e=>{
   const move={ArrowLeft:[-2,0],ArrowRight:[2,0],ArrowUp:[0,-2],ArrowDown:[0,2]}[e.key];
   if(!move)return;e.preventDefault();const s=effective();
   style.picturePanX=clamp((s.picturePanX||0)+move[0],-100,100);
   style.picturePanY=clamp((s.picturePanY||0)+move[1],-100,100);finish('picturePanX','picturePanY');
 };
 const zl=el('label','','Zoom');zl.append(zoom);controls.append(fit,center,zl);
 group.append(controls);sync();return group;
}

// Keep built-in gradients and images on a separate layer when their opacity is edited.
customElements.define('chamber-panel-fill',class extends HTMLElement {
 connectedCallback(){
   const panel=this.parentElement;
   panel.classList.remove('has-default-fill');
   this.style.background=getComputedStyle(panel).background;
   panel.classList.add('has-default-fill');
 }
});
function panelOpacity(style){
 return style.alpha??(style.fill==='solid'||style.fill==='gradient'||(!style.fill&&style.background)?90:100);
}
function applyPanelOpacity(c,st){
 const opacity=panelOpacity(st);
 const tint=color=>'color-mix(in srgb,'+color+' '+opacity+'%,transparent)';
 const solid=st.fill==='solid'||(!st.fill&&st.background);
 if(solid)c.style.background=tint(st.background||'#101a2d');
 if(['Activity today','Cardio and steps'].includes(c.dataset.card)){
   const rgb=solid && /^#[0-9a-f]{6}$/i.test(st.background) && st.background.slice(1).match(/../g);
   const linear=rgb && rgb.map(channel=>{const v=parseInt(channel,16)/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;});
   c.classList.toggle('light-cardio-fill',!!linear && (st.alpha??90)>=90 && .2126*linear[0]+.7152*linear[1]+.0722*linear[2]>.179);
 }
 if(st.fill==='gradient')c.style.background='linear-gradient(125deg,'+tint(st.background||'#101a2d')+','+tint(st.end||'#394a68')+')';
 if(st.fill==='art'&&st.picture){
   const art=c.querySelector(':scope > .surface-art');if(art)art.style.opacity=opacity/100;
 }else if(!solid&&st.fill!=='gradient'&&st.alpha!=null){
   let layer=c.querySelector(':scope > chamber-panel-fill');
   if(!layer){layer=el('chamber-panel-fill');layer.setAttribute('aria-hidden','true');c.prepend(layer);}
   layer.style.opacity=opacity/100;
 }
}
// Artwork can contain both bright and dark regions. Sample still images once,
// and keep a text backing on photos and video even when their average is clear.
const imageLightness=new Map(),inkRevision=new WeakMap();
function luminance(channels){
 const linear=channels.map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4);
 return .2126*linear[0]+.7152*linear[1]+.0722*linear[2];
}
function colorLightness(hex){
 if(/^#[\da-f]{3}$/i.test(hex||''))hex='#'+[...hex.slice(1)].map(d=>d+d).join('');
 if(!/^#[\da-f]{6}$/i.test(hex||''))return null;
 return luminance(hex.slice(1).match(/../g).map(n=>parseInt(n,16)/255));
}
function sampleLightness(src){
 if(imageLightness.has(src))return imageLightness.get(src);
 const result=new Promise(resolve=>{
   const image=new Image();
   image.onload=()=>{
     try{
       const canvas=document.createElement('canvas');canvas.width=canvas.height=12;
       const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0,12,12);
       const values=ctx.getImageData(0,0,12,12).data;
       let total=0,weight=0;
       for(let i=0;i<values.length;i+=4){
         total+=luminance([values[i]/255,values[i+1]/255,values[i+2]/255])*values[i+3];
         weight+=values[i+3];
       }
       resolve(weight?total/weight:null);
     }catch{resolve(null)}
   };
   image.onerror=()=>resolve(null);image.src=src;
 });
 if(imageLightness.size>=24)imageLightness.delete(imageLightness.keys().next().value);
 imageLightness.set(src,result);return result;
}
function applyPanelInk(node,style){
 const manual=colorLightness(style.textColor),photo=style.fill==='art'&&style.picture;
 const start=colorLightness(style.background),end=colorLightness(style.end);
 const revision=(inkRevision.get(node)||0)+1;inkRevision.set(node,revision);
 if(manual==null&&(!clubMode()||(!photo&&start==null&&style.fill!=='gradient'&&style.alpha==null))){
   node.removeAttribute('data-ink-surface');return;
 }
 const fallback=S.clubAppearance==='light'?1:0,opacity=panelOpacity(style)/100;
 const tones=style.fill==='gradient'?[start??fallback,end??fallback]:[start??fallback];
 function apply(lightness){
   const bg=opacity*(lightness??fallback)+(1-opacity)*fallback;
   const ink=manual??(bg>.179?0:1);
   // Transparent fills can sit over any image. Test both possible brightness extremes.
   const low=opacity*Math.min(...tones),high=opacity*Math.max(...tones)+(1-opacity);
   const nearest=clamp(ink,low,high),ratio=(Math.max(nearest,ink)+.05)/(Math.min(nearest,ink)+.05);
   node.dataset.inkSurface='true';
   node.style.setProperty('--readable-ink',manual==null?(ink?'#fff':'#000'):style.textColor);
   node.style.setProperty('--readable-backing',photo||start==null||ratio<4.5?(ink>.179?'#111510f2':'#fffffff5'):'transparent');
 }
 apply(style.fill==='gradient'?((start??fallback)+(end??fallback))/2:start);
 if(photo){
   const src=artURL(photo);
   if(src&&!ChamberArt.isMotion(src))sampleLightness(src).then(lightness=>{
     if(lightness!=null&&inkRevision.get(node)===revision)apply(lightness);
   });
 }
}
function markPanelText(root){
 const surfaces=[...root.querySelectorAll('[data-ink-surface]')];
 if(root.hasAttribute('data-ink-surface'))surfaces.unshift(root);
 for(const surface of surfaces){
   const walker=document.createTreeWalker(surface,NodeFilter.SHOW_TEXT);
   for(let text=walker.nextNode();text;text=walker.nextNode()){
     if(!text.textContent.trim())continue;
     const target=text.parentElement;
     // Let controls that paint their own surface keep their own contrast.
     if(!target||target.closest('svg,style,script,option,.action-seal,.surface-art,input,textarea'))continue;
     if(target.closest('[data-ink-surface],[data-card],.zc-ring-center,.zc-water,.zc-week-day,.zc-solid,.zc-icon-only,.zc-hero-btn')!==surface)continue;
     target.dataset.panelCopy='true';
     target.toggleAttribute('data-copy-backing',surface.style.getPropertyValue('--readable-backing')!=='transparent');
   }
 }
}
function applyStyle(c,st){
 applyPanelInk(c,st);
 if(['lightning','aura','charged'].includes(st.rim)){
   c.dataset.rim=st.rim;c.dataset.rimMotion=String(st.rimAnimated!==false);
   const edge=el('span','ki-rim');
   if(st.rim!=='lightning' && auraColors.some(([id])=>id===st.rimColor))edge.dataset.aura=st.rimColor;
   edge.setAttribute('aria-hidden','true');c.append(edge);
 }
 if(st.border)c.dataset.border=st.border;
 if(st.thickness!=null){
   c.style.borderWidth=st.thickness+'px';
   c.style.setProperty('--frame-width',st.thickness*4+'px');
 }
 if(st.glow!=null)c.style.boxShadow='inset 0 0 '+st.glow+'px var(--edge)';
 if(st.fill||st.background||st.alpha!=null)c.dataset.customFill='true';
 if(st.fill==='art'&&st.picture){
   const art=el('span','surface-art');art.setAttribute('aria-hidden','true');
   const media=ChamberArt.element(artURL(st.picture),'panel-picture');
   positionPanelMedia(media,st);art.append(media);
   c.prepend(art);c.style.background='transparent';c.classList.add('with-art');
 }
 applyPanelOpacity(c,st);
 if(st.energy&&st.energy!=='none'){
   c.dataset.energy=st.energy;c.dataset.animate=String(!!st.animate);
   c.style.setProperty('--energy',palette[st.energy]||'#ffdc45');
 }
 return c
}
function bar(value,max,cls=''){const e=el('div','rb-bar '+cls),i=el('i');i.style.width=(max>0?clamp(value/max*100,0,100):0)+'%';e.append(i);return e}
function completedExercises(routine){
 const record=log();
 return routine.filter((_,i)=>record['done'+i]).length;
}
const scenes={
 home:['Training','Chamber','Saiyan','saiyan-highlands.webp','saiyan-highlands.webp','#ffc453'],
 training:['Gravity','Room','Saiyan Training','gravity-room.webp','gravity-room.webp','#ff7947'],
 nutrition:['Senzu Bean','Station','Korin’s Tower','korin-sanctuary.webp','korin-sanctuary.webp','#a0e36b'],
 groceries:['Capsule','Corp','Supply division','capsule-lab.webp','capsule-lab.webp','#66c9ff'],
 progress:['Training','Progress','The Lookout','lookout-terrace.webp','lookout-terrace.webp','#97e1ff']
};
const reunionArt='friends-reunion.webp';
if(pageMap.friends)scenes.friends=['Friends','','Z Fighters',reunionArt,reunionArt,'#edb765'];
const characters=[
 ['Broly','broly.webp',72],['Beerus','beerus.webp',72],['Whis','whis.webp',74],['Vegeta','vegeta.jpg'],
 ['Goku','goku.jpg'],['Gohan · SSJ2','gohan-ssj2.jpg'],['Piccolo','piccolo.jpg'],['Trunks','trunks.jpg'],
 ['Android 16','android-16.jpg'],['Android 17','android-17.jpg'],['Android 18','android-18.jpg'],
 ['Bulma','bulma.jpg',84],['Chi-Chi','chi-chi.jpg'],['Frieza','frieza.jpg'],['Goten','goten.jpg'],
 ['Korin','korin.jpg',83],['Krillin','krillin.jpg'],['Launch','launch.jpg'],['Majin Buu','majin-buu.jpg'],
 ['Perfect Cell','perfect-cell.jpg'],['Videl','videl.jpg'],
 ["Goku · Super Saiyan 2", "portraits/goku-super-saiyan-2.webp"],
 ["Goku · Super Saiyan 3", "portraits/goku-super-saiyan-3.webp"],
 ["Goku · Super Saiyan God", "portraits/goku-super-saiyan-god.webp"],
 ["Goku · Super Saiyan Blue", "portraits/goku-super-saiyan-blue.webp"],
 ["Goku · Mastered Ultra Instinct", "portraits/goku-mastered-ultra-instinct.webp"],
 ["Future Trunks · Super Saiyan Rage", "portraits/future-trunks-super-saiyan-rage.webp"],
 ["Vegeta · Super Saiyan", "portraits/vegeta-super-saiyan.webp"],
 ["Majin Vegeta", "portraits/majin-vegeta.webp"],
 ["Majin Vegeta · Lightning stance", "portraits/majin-vegeta-lightning-stance.webp"],
 ["Majin Vegeta · Arms crossed", "portraits/majin-vegeta-arms-crossed.webp"],
 ["Majin Vegeta · Close-up", "portraits/majin-vegeta-close-up.webp"],
 ["Goku · Kaioken charge (loading art)", "portraits/goku-loading-charge.webp"],
 ["Goku · Super Saiyan (loading art)", "portraits/goku-loading-powered.webp"],
 ["Majin Vegeta · Charging (loading art)", "portraits/vegeta-loading-charge.webp"],
 ["Majin Vegeta · Full power (loading art)", "portraits/vegeta-loading-powered.webp"],
 ["Teen Gohan · Super Saiyan (loading art)", "portraits/gohan-loading-charge.webp"],
 ["Teen Gohan · Super Saiyan 2 (loading art)", "portraits/gohan-loading-powered.webp"],
 ["Future Trunks · Base (loading art)", "portraits/trunks-loading-charge.webp"],
 ["Future Trunks · Super Saiyan (loading art)", "portraits/trunks-loading-powered.webp"],
 ["Vegeta · Super Saiyan God", "portraits/vegeta-super-saiyan-god.webp"],
 ["Vegeta · Blue Evolution", "portraits/vegeta-blue-evolution.webp"],
 ["Vegeta · Ultra Ego", "portraits/vegeta-ultra-ego.webp"],
 ["Future Trunks · Super Saiyan (Cell Saga)", "portraits/future-trunks-super-saiyan-cell-saga.webp"],
 ["Vegito · Base", "portraits/vegito-base.webp"],
 ["Super Vegito", "portraits/super-vegito.webp"],
 ["Vegito Blue", "portraits/vegito-blue.webp"],
 ["Gogeta · Base", "portraits/gogeta-base.webp"],
 ["Super Gogeta", "portraits/super-gogeta.webp"],
 ["Gogeta Blue", "portraits/gogeta-blue.webp"],
 ["Goten · Super Saiyan", "portraits/goten-super-saiyan.webp"],
 ["Teen Goten", "portraits/teen-goten.webp"],
 ["Kid Trunks · Super Saiyan", "portraits/kid-trunks-super-saiyan.webp"],
 ["Gotenks · Base", "portraits/gotenks-base.webp"],
 ["Gotenks · Super Saiyan", "portraits/gotenks-super-saiyan.webp"],
 ["Gotenks · Super Saiyan 3", "portraits/gotenks-super-saiyan-3.webp"],
 ["Good Buu", "portraits/good-buu.webp"],
 ["Super Buu", "portraits/super-buu.webp"],
 ["Kid Buu", "portraits/kid-buu.webp"],
 ["Buu · Gohan absorbed", "portraits/buu-gohan-absorbed.webp"],
 ["Master Roshi", "portraits/master-roshi.webp"],
 ["Master Roshi · Max Power", "portraits/master-roshi-max-power.webp"],
 ["Future Gohan", "portraits/future-gohan.webp"],
 ["Teen Gohan · Super Saiyan", "portraits/teen-gohan-super-saiyan.webp"],
 ["Ultimate Gohan", "portraits/ultimate-gohan.webp"],
 ["Beast Gohan", "portraits/beast-gohan.webp"],
 ["Piccolo · Potential Unleashed", "portraits/piccolo-potential-unleashed.webp"],
 ["Orange Piccolo", "portraits/orange-piccolo.webp"],
 ["Kid Goku", "portraits/kid-goku.webp"],
 ["Goku · Kaioken", "portraits/goku-kaioken.webp"],
 ["Goku · Ultra Instinct Sign", "portraits/goku-ultra-instinct-sign.webp"],
 ["Goku · Super Saiyan 4", "portraits/goku-super-saiyan-4.webp"],
 ["Vegeta · Super Saiyan 4", "portraits/vegeta-super-saiyan-4.webp"],
 ["Gogeta · Super Saiyan 4", "portraits/gogeta-super-saiyan-4.webp"],
 ["Bardock", "portraits/bardock.webp"],
 ["Raditz", "portraits/raditz.webp"],
 ["Nappa", "portraits/nappa.webp"],
 ["Broly · Wrathful", "portraits/broly-wrathful.webp"],
 ["Broly · Full Power", "portraits/broly-full-power.webp"],
 ["Broly · Legendary Super Saiyan (Z)", "portraits/broly-legendary-super-saiyan-z.webp"],
 ["First Form Frieza", "portraits/first-form-frieza.webp"],
 ["Golden Frieza", "portraits/golden-frieza.webp"],
 ["Black Frieza", "portraits/black-frieza.webp"],
 ["Cooler · Final Form", "portraits/cooler-final-form.webp"],
 ["Imperfect Cell", "portraits/imperfect-cell.webp"],
 ["Semi-Perfect Cell", "portraits/semi-perfect-cell.webp"],
 ["Goku Black", "portraits/goku-black.webp"],
 ["Goku Black · Super Saiyan Rosé", "portraits/goku-black-super-saiyan-rose.webp"],
 ["Zamasu", "portraits/zamasu.webp"],
 ["Fused Zamasu", "portraits/fused-zamasu.webp"],
 ["Hit", "portraits/hit.webp"],
 ["Jiren · Full Power", "portraits/jiren-full-power.webp"],
 ["Caulifla · Super Saiyan 2", "portraits/caulifla-super-saiyan-2.webp"],
 ["Kale · Berserk", "portraits/kale-berserk.webp"],
 ["Kefla · Super Saiyan 2", "portraits/kefla-super-saiyan-2.webp"],
 ["Cabba · Super Saiyan", "portraits/cabba-super-saiyan.webp"],
 ["Evil Buu", "portraits/evil-buu.webp"],
 ["Buu · Gotenks absorbed", "portraits/buu-gotenks-absorbed.webp"],
 ["Goku · Super Saiyan 1 debut on Namek (Frieza saga, torn gi)", "portraits/goku-namek-first-super-saiyan.webp"],
 ["Vegeta · Original Saiyan armor, scouter and tail", "portraits/vegeta-saiyan-armor-scouter-tail.webp"],
 ["Vegeta · Namek blue battle suit", "portraits/vegeta-namek-blue-armor.webp"],
 ["Vegeta · Frieza battle, black suit", "portraits/vegeta-frieza-black-armor.webp"],
 ["Vegeta · Pink BADMAN shirt", "portraits/vegeta-pink-badman-shirt.webp"],
 ["Mr. Popo", "portraits/mr-popo.webp"],
 ["Android 8 · Eighter", "portraits/android-8-eighter.webp"],
 ["Android 21 · Lab coat", "portraits/android-21-lab-coat.webp"],
 ["Android 21 · Majin form", "portraits/android-21-majin.webp"],
 ["Android 17 · Super 17 (GT)", "portraits/super-17-gt.webp"],
 ["Bulma · Pink adventure dress", "portraits/bulma-pink-adventure-dress.webp"],
 ["Bulma · Namek expedition suit", "portraits/bulma-namek-expedition.webp"],
 ["Chi-Chi · World Tournament blue gi", "portraits/chi-chi-tournament-blue.webp"],
 ["Chi-Chi · Purple dress and gold scarf", "portraits/chi-chi-purple-gold.webp"],
 ["Android 18 · Denim vest and striped sleeves", "portraits/android-18-denim.webp"],
 ["Android 18 · Pink tournament tracksuit", "portraits/android-18-pink-tracksuit.webp"],
 ["Android 18 · White vest", "portraits/android-18-white-vest.webp"],
 ["Major Metallitron", "portraits/major-metallitron.webp"],
 ["Mr. Satan · World champion", "portraits/mr-satan-champion.webp"],
 ["Mr. Satan · Victory pose", "portraits/mr-satan-victory.webp"],
 ["King Kai", "portraits/king-kai.webp"],
 ["Zarbon", "portraits/zarbon.webp"],
 ["Dodoria", "portraits/dodoria.webp"],
 ["Dende", "portraits/dende.webp"],
 ["Nail", "portraits/nail.webp"],
 ["Ginyu Force · Captain Ginyu in armor", "portraits/captain-ginyu-armor.webp"],
 ["Ginyu Force · Captain Ginyu", "portraits/captain-ginyu.webp"],
 ["Ginyu Force · Jeice", "portraits/jeice.webp"],
 ["Ginyu Force · Burter", "portraits/burter.webp"],
 ["Ginyu Force · Recoome", "portraits/recoome.webp"],
 ["Ginyu Force · Guldo", "portraits/guldo.webp"],
 ["Android 19", "portraits/android-19.webp"],
 ["Android 20 · Dr. Gero", "portraits/android-20-dr-gero.webp"],
 ["Android 13", "portraits/android-13.webp"],
 ["Android 14", "portraits/android-14.webp"],
 ["Android 15", "portraits/android-15.webp"],
 ["Android 17 · Park ranger", "portraits/android-17-ranger.webp"],
 ["Android 13 · Super Android 13", "portraits/super-android-13.webp"],
 ["Gamma 1", "portraits/gamma-1.webp"],
 ["Gamma 2", "portraits/gamma-2.webp"],
 ["Cell · Cell Jr.", "portraits/cell-jr.webp"],
 ["Cell · Cell Max", "portraits/cell-max.webp"],
 ["Bulma · Red dress and neckerchief", "portraits/bulma-red-dress.webp"],
 ["Chi-Chi · Red dress and purple sash", "portraits/chi-chi-super.webp"],
 ["Android 18 · Denim battle stance", "portraits/android-18-denim-battle.webp"],
 ["Chi-Chi · GT party outfit", "portraits/chi-chi-gt-party.webp"],
 ["Chi-Chi · Yellow top and green pants", "portraits/chi-chi-yellow-green.webp"],
 ["Bulma · Red scarf and white top", "portraits/bulma-red-scarf.webp"],
 ["Bulma · White and blue Capsule Corp outfit", "portraits/bulma-white-blue.webp"],
 ["Android 18 · Purple skirt and black shirt", "portraits/android-18-purple-skirt.webp"]
];
const defaultArt=()=>scenes[page][3];
const characterScenes={
 'saiyan-highlands.webp':['goku-header.webp','highlands-scenery.webp'],
 'gravity-room.webp':['vegeta-header.webp','chamber-interior.webp'],
 'korin-sanctuary.webp':['korin-header.webp','tower-garden.webp'],
 'capsule-lab.webp':['bulma-header.webp','capsule-hangar.webp']
};
const originalScenes=[
 ['Saiyan highlands','saiyan-highlands.webp'],['Gravity Room','gravity-room.webp'],
 ['Korin’s sanctuary','korin-sanctuary.webp'],['Capsule lab','capsule-lab.webp'],['Lookout terrace','lookout-terrace.webp'],
 ['Z Fighters reunion',reunionArt],['Highlands scenery','highlands-scenery.webp'],['Chamber interior','chamber-interior.webp'],
 ['Tower garden','tower-garden.webp'],['Capsule hangar','capsule-hangar.webp'],
 ['Battlefield','battlefield.webp'],['Super Saiyan Goku','theme-gold.jpg'],['Gravity chamber','theme-red.jpg'],
 ['Chamber portrait','chamber-vegeta.webp'],['Time Chamber','chamber.jpg'],['Capsule sunset','capsule-horizon.webp'],
 ['Original Home','hero-v3.jpg'],['Home portrait','hero-home.jpg'],['Home scene','home-scene.jpg'],
 ['Original Training','hero-training.jpg'],['Landscape','landscape.jpg'],['World','world.jpg'],['Blue chamber','theme-blue.jpg'],
 ['Original Home','nexus-home.jpg'],['Original Training','nexus-training.jpg'],['Original Progress','nexus-progress.jpg'],
 ...['home','training','nutrition','groceries','progress','world'].map(id=>['Classic '+id,'r4-'+id+'.jpg'])
];
const pagePortraits=[['Goku · Highlands','goku-header.webp'],['Vegeta · Gravity Room','vegeta-header.webp'],
 ['Korin · Tower','korin-header.webp'],['Bulma · Capsule Corp','bulma-header.webp']];
function sceneBackground(t){
 const src=artURL(t.art||defaultArt()),frame=characterScene(t);
 if(page==='friends' && src===reunionArt && !t.background?.art)return 'highlands-scenery.webp';
 return artURL(t.background?.art)||(frame?frame[1]:src);
}
function keepBackground(t){
 if(t.background)return;
 const layer=q('.environment',shell);
 t.background={art:sceneBackground(t),fit:layer?.dataset.widthFit==='true'?'width':'cover',zoom:t.zoom??1};
}
function layoutPortrait(img,t){
 const pos=(t.x??sceneX(t))+'% '+(t.y??sceneY(t))+'%';
 img.style.objectPosition=img.style.transformOrigin=pos;
 img.style.transform='scale('+(t.zoom??1)+')';
 if(t.panOrigin)img.style.translate=((t.x??50)-t.panOrigin.x)+'% '+((t.y??sceneY(t))-t.panOrigin.y)+'%';
}
function applyBackdropCrop(layer,t){
 const src=artURL(t.art||defaultArt()), bg=t.background;
 const pos=(t.x??50)+'% '+(t.y??sceneY(t))+'%';
 const standardLookout=src==='lookout-terrace.webp'&&(t.widthFit||((t.x??50)===50&&(t.y??0)===0&&(t.zoom??1)===1));
 layer.dataset.widthFit=String(bg?bg.fit!=='cover':!!standardLookout);
 if(bg){
   layer.style.backgroundPosition='center top';
   layer.style.transformOrigin='center top';
   layer.style.transform='translate('+((bg.x??50)-50)+'%, '+(bg.y??0)+'%) scale('+(bg.zoom??1)+')';
 }else{
   layer.style.backgroundPosition=layer.style.transformOrigin=pos;
   layer.style.transform='scale('+(t.zoom??1)+')';
 }
 layer.style.opacity=t.plain||t.fullPage===false?0:(t.backgroundStrength??(bg||worldArt.has(src)?100:67))/100;
}
function characterScene(theme){
 if(theme.plain||theme.pageEnergy)return null;
 // Keep the original image coordinate system for previously customized crops.
 const defaultCrop=(theme.x??50)===50&&(theme.y??0)===0&&(theme.zoom??1)===1;
 return defaultCrop||theme.portraitLayout?characterScenes[artURL(theme.art||defaultArt())]:null;
}
function backdrop(){
 const t=displayTheme(),scene=scenes[page];
 shell.style.setProperty('--accent',t.accent||scene[5]);document.body.style.setProperty('--accent',t.accent||scene[5]);
 if(plainSimplifiedBackground() || (clubMode() && !t.pageEnergy && (t.plain||(!t.art&&!t.background?.art)))){
   shell.dataset.world='false';document.body.style.setProperty('--world-art','none');return;
 }
 const src=artURL(t.art||scene[4]);
 const background=sceneBackground(t),moving=ChamberArt.isMotion(background);
 const picture=moving?'none':'url('+JSON.stringify(background)+')';
 shell.style.setProperty('--world-ratio',shell.clientWidth/Math.max(1,window.innerHeight));
 shell.dataset.world=String((worldArt.has(src)||!!t.background)&&!t.plain&&!t.pageEnergy&&t.fullPage!==false);
 document.body.style.setProperty('--world-art',t.plain||t.pageEnergy?'none':picture);
 const layer=el('div','environment');layer.style.backgroundImage=picture;
 if(moving&&!t.pageEnergy&&!t.plain&&t.fullPage!==false)layer.append(ChamberArt.element(background,'backdrop-media'));
 if(t.pageEnergy){layer.dataset.field=t.pageEnergy;layer.classList.add('energy-field');layer.style.backgroundImage='';layer.style.setProperty('--field',palette[t.pageEnergy]||'#ffd248')}
 applyBackdropCrop(layer,t);shell.append(layer)
}
function scoreInfo(rows=allStats()){
 const {xp}=lifetimeRewards(rows);
 return {xp,rank:ChamberFriends.rank(xp).name}
}
const worldArt=new Set(Object.values(scenes).map(scene=>scene[3]));
function sceneX(theme){return artURL(theme.art)==='korin.jpg'?83:artURL(theme.art)==='bulma.jpg'?84:50}
function sceneY(theme){return worldArt.has(artURL(theme.art||defaultArt()))?0:50}
const clubPages = {
 home: ['Overview', 'Today', 'home'],
 training: ['Training', 'Train', 'training'],
 nutrition: ['Food diary', 'Diary', 'nutrition'],
 groceries: ['Groceries', 'Groceries', 'groceries'],
 progress: ['Progress', 'Progress', 'progress'],
 friends: ['Friends', 'Friends', 'friends']
};
const clubPaths = {
 friends:'<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2m.5-14a3 3 0 0 1 0 6m2 2a5 5 0 0 1 4 5"/>',
 home:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
 training:'<g transform="rotate(-38 12 12)"><path d="M2 10v4m3-7v10m3-12v14m8-14v14m3-12v10m3-7v4M8 12h8"/></g>',
 nutrition:'<path d="M5 3v6m3-6v6m3-6v6c0 4-6 4-6 0m3 3v9M19 3c-3 3-4 7-4 10h4m0 8V3"/>',
 groceries:'<path d="m3 9 3 11h12l3-11zM2 9h20M8 9l4-6 4 6m-6 3v5m4-5v5"/>',
 progress:'<path d="M3 4v16h18M6 15l4-5 4 2 6-8"/>',
 sleep:'<path d="M20.5 14A8.6 8.6 0 0 1 10 3.5 9 9 0 1 0 20.5 14Z"/>',
 calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18"/>',
 settings:'<path d="M3 6h8m5 0h5M3 12h2m5 0h11M3 18h10m5 0h3"/><circle cx="13.5" cy="6" r="2.3"/><circle cx="7.5" cy="12" r="2.3"/><circle cx="15.5" cy="18" r="2.3"/>',
 studio:'<path d="m4 20 12-12 3 3L7 23zM18 2v4m-2-2h4M5 4v4M3 6h4"/>',
 water:'<path d="M12 2c-1.9 3.6-7.1 9-7.1 13a7.1 7.1 0 1 0 14.2 0c0-4-5.2-9.4-7.1-13Z"/><path d="M8 15a4 4 0 0 0 3 3.8"/>',
 scale:'<rect x="3" y="4" width="18" height="16" rx="4"/><path d="M8 9a5 5 0 0 1 8 0l-4 4z"/>',
 scan:'<path d="M3 8V4h4m10 0h4v4M3 16v4h4m10 0h4v-4M7 8v8m3-8v8m4-8v8m3-8v8"/>',
 play:'<path d="m8 4 12 8-12 8z" fill="currentColor" stroke="none"/>',
 plus:'<path d="M12 5v14M5 12h14"/>', flame:'<path d="M12 2c2 5-1 6-1 9 2-1 3-3 3-4 3 2 5 5 5 8a7 7 0 0 1-14 0c0-4 2-8 7-13Z"/>',
 bolt:'<path d="M13.5 2 4 14h7l-.7 8L21 9h-8z" fill="currentColor" stroke="none"/>',
 trophy:'<path d="M7 3h10v5a5 5 0 0 1-10 0zM7 5H3v2a4 4 0 0 0 5 4m9-6h4v2a4 4 0 0 1-5 4m-4 2v5m-4 3h8m-6-3h4"/>',
 chevron:'<path d="m9 5 7 7-7 7"/>', check:'<path d="m4 12 5 5L20 6"/>', book:'<path d="M3 4h6a4 4 0 0 1 3 2 4 4 0 0 1 3-2h6v15h-6a4 4 0 0 0-3 2 4 4 0 0 0-3-2H3zm9 2v15"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', leaf:'<path d="M20 3C12 2 4 6 4 13a6 6 0 0 0 6 6c7 0 10-9 10-16ZM3 21 15 9"/>'
};
function clubIcon(name){
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.setAttribute('class','zc-icon');svg.setAttribute('viewBox','0 0 24 24');
 svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');svg.setAttribute('stroke-width','1.8');
 svg.setAttribute('stroke-linecap','round');svg.setAttribute('stroke-linejoin','round');svg.setAttribute('aria-hidden','true');
 svg.innerHTML=clubPaths[name]||'';return svg;
}
function clubButton(label,icon,action,cls=''){
 const b=btn('',action,'zc-btn '+cls);b.append(clubIcon(icon),el('span','',label));return b;
}
function clubBrand(){
 const brand=el('div','zc-brand'),mark=el('img');mark.src='club-mark.png';mark.alt='';
 brand.append(mark,el('span','','Training Chamber'));return brand;
}
function clubDate(){
 let date=new Date((S.startDate||'')+'T12:00:00');
 if(!Number.isFinite(date.valueOf()))return days[S.day]+' · Week '+S.week;
 date.setDate(date.getDate()+(S.week-1)*7+S.day);
 return date.toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'});
}
function clubLogFood(){
 const {a,d}=dialog('Log food'),list=el('div','zc-picker');
 for(const slot of trackerSlots()){
   const row=btn('',()=>{d.remove();pickMeal(slot)},'zc-slot');
   const r=slot[3][smartIndex(slot,log())];row.append(el('strong','',slot[0]),el('small','',r?.[0]||'Choose a food'),clubIcon('chevron'));list.append(row);
 }
 a.append(list,clubButton('Search or scan food','scan',()=>{d.remove();scan19()},'zc-solid'));
}
function clubQuickLog(){
 const {a,d}=dialog('Quick log'),list=el('div','zc-picker');
 for(const [name,icon,action] of [['Log food','nutrition',clubLogFood],['Add water','water',()=>trackerEditor(5)],['Log a measurement','scale',measurements19],['Log sleep','sleep',()=>sleepUI.edit()],['Scan food','scan',()=>scan19()]]){
   list.append(clubButton(name,icon,()=>{d.remove();action()},'zc-picker-action'));
 }a.append(list);
}
function clubSession(day=S.day){
 const name=dayName(day);
 if(!dayRoutine(day).length)return 'Recovery day';
 return String(name).replace(/^Upper\s+([AB])$/i,'Upper body $1').replace(/^Lower\s+([AB])$/i,'Lower body $1');
}
function clubOpen(p,section=sections[p][0]){sub[p]=section;go(p)}
function clubStart(){
 if(dayRoutine(S.day).length)guidedWorkout();
 else clubOpen('training','Week');
}
function clubTop(){
 const top=el('div','zc-top');const mobile=clubBrand();mobile.classList.add('zc-mobile-brand');
 const ribbon=el('div','zc-mobile-head');ribbon.append(mobile,clubButton('Settings','settings',clubMenu,'zc-icon-only'));shell.append(ribbon);
 const title=el('div','zc-page-title'),date=clubButton(clubDate(),'calendar',programDay,'zc-date');
 date.setAttribute('aria-label','Change training day, '+clubDate());
 title.append(date,el('h1','',clubPages[page][0]));
 top.append(title,clubButton('Quick log','plus',clubQuickLog,'zc-solid'));shell.append(top);
}
function clubMenu(){
 const {a,d}=dialog('Settings & tools');
 a.append(clubButton('Switch to Training Chamber','home',()=>{if(toggleSimplified())d.remove()},'zc-picker-action'),appearanceSetting());
 for(const [group,items] of Object.entries(toolGroups)){
   if(!items.length || group==='friends')continue;
   const details=el('details','zc-menu-group');details.open=group==='home';
   details.append(el('summary','',group==='home'?'App & personal plan':clubPages[group][0]));
   const grid=el('div','rb-menu-grid');for(const [label,action] of items){
     grid.append(btn(label,()=>{d.remove();if(typeof action==='string')legacy(action);else {if(group==='groceries'&&page!==group)go(group);action()}}));
   }
   if(group==='home'){
     const icons=el('label','zc-art-switch'),toggle=el('input');toggle.type='checkbox';toggle.checked=!!S.clubArtNav;
     toggle.onchange=()=>{S.clubArtNav=toggle.checked;save();drawDock()};
     icons.append(toggle,document.createTextNode('Dragon Ball navigation icons'));grid.append(icons,restoreField(()=>d.remove()));
   }details.append(grid);a.append(details);
 }
}
function clubHeader(){
 clubTop();
 if(page==='home'&&sub.home==='Overview'&&!tools)shell.append(sleepShortcuts());
 if(page==='friends')return;
 const t=displayTheme(),routine=dayRoutine(S.day);
 const scene=el('header','scene zc-hero');
 const defaults={home:'battlefield.webp',training:'gravity-room.webp',nutrition:'korin.jpg',groceries:'bulma.jpg',progress:'lookout-terrace.webp'};
 const art=ChamberArt.element(t.art?artURL(t.art):defaults[page],'scene-art');art.alt='';art.draggable=false;layoutPortrait(art,t);
 if(!t.art)art.style.objectPosition=({home:'74% 34%',training:'77% 17%',nutrition:'75% center',groceries:'82% center',progress:'58% 25%'})[page];
 if(t.plain||t.pageEnergy){art.hidden=true;scene.classList.add('zc-no-image');scene.style.backgroundColor=t.pageColor||palette[t.pageEnergy]||'#191c25'}
 if(t.art)scene.dataset.custom='true';art.style.setProperty('--zc-art-opacity',String((t.opacity??100)/100));
 const copy=el('div','wordmark zc-hero-copy');
 const content={
   home:['Training schedule',clubSession(),routine.length?routine.length+' exercises':'Rest & recovery',routine.length?(S.nxSessions?.[key()]?.status==='active'||S.nxSessions?.[key()]?.status==='paused'?'Resume workout':'Start workout'):'View weekly plan','play',clubStart],
   training:['Gravity room',clubSession(),routine.length?routine.length+' exercises':'Rest & recovery',routine.length?'Open workout':'View weekly plan','training',clubStart],
   nutrition:['Korin’s tower','Meals today',trackerSlots().filter(slot=>smartIndex(slot,log())>=0).length+' meal slots logged','Log food','plus',clubLogFood],
   groceries:['Capsule Corp','Weekly shop',currentPlans201().length+' planned meals · Week '+S.week,'Plan meals','calendar',planWeek],
   progress:['The Lookout',scoreInfo().rank,fmt(scoreInfo().xp)+' lifetime XP','Log measurement','scale',measurements19]
 }[page];
 const badge=el('span','zc-hero-label');badge.append(clubIcon(page==='home'||page==='training'?'training':clubPages[page][2]),document.createTextNode(content[0]));
 const title=el('h2','zc-hero-title',content[1]);
 const split=/^(Upper|Lower) (body [AB])$/i.exec(content[1]);
 if(split){title.replaceChildren(document.createTextNode(split[1]+' '),el('span','zc-routine-suffix',split[2]))}
 copy.append(badge,title);
 const meta=el('p','zc-hero-meta');
 if(page==='home'||page==='training')meta.append(document.createTextNode(days[S.day]),el('i'));
 meta.append(document.createTextNode(content[2]));copy.append(meta,clubButton(content[3],content[4],content[5],'zc-hero-btn'));
 scene.append(art,copy);
 if(page==='home'&&!tools&&sub.home==='Overview'){
   const lead=el('div','zc-lead');lead.append(scene,clubRank());shell.append(lead);
 }else shell.append(scene);
}
function clubRank(){
 const {xp,rank}=scoreInfo(),level=Math.floor(xp/500)+1,r=card('Power level');
 r.classList.add('zc-rank');const heading=el('div','zc-section-label');heading.append(clubIcon('bolt'),document.createTextNode('Power level'));
 const emblem=el('img','zc-rank-emblem');emblem.src='power-emblem.jpg';emblem.alt='';
 const vv=el('div','zc-rank-main');vv.append(el('span','zc-level','Level '+level),el('strong','',rank));
 const row=el('div','zc-rank-nums');row.append(el('b','',fmt(xp)+' lifetime XP'),el('span','',fmt(xp%500)+' / 500'));
 const open=btn('',()=>{
   if(page!=='progress'){clubOpen('progress');return}
   const {a}=dialog('Power level');a.append(el('h3','',fmt(xp)+' lifetime XP · '+rank+' · Level '+level),el('p','',fmt(500-xp%500)+' XP to the next level.'),el('p','','A completed workout earns 100 XP. A day within all three nutrition ranges earns 50 XP.'));
 },'zc-hit');open.setAttribute('aria-label',page==='progress'?'View rank details':'View power level and progress');
 r.append(heading,emblem,vv,bar(xp%500,500),row,open);return r;
}
function clubHeading(label,action,fn){
 const row=el('div','zc-card-head');row.append(el('h2','',label));if(action)row.append(btn(action,fn,'zc-text-btn'));return row;
}
function clubIntake(){
 const panel=card('Daily intake');panel.classList.add('zc-intake');if(!clubMode())panel.classList.add('standalone-intake');
 panel.append(page==='nutrition'?clubHeading('Daily nutrition','Edit targets',clubTargets):clubHeading('Daily nutrition','Food diary',()=>clubOpen('nutrition')));
 const {values:totals,goals:g,missing}=dailyTrackers(),kcal=totals[0],goal=g[0];
 const layout=el('div','zc-macros'),ring=btn('',()=>trackerEditor(0),'zc-cal-ring');ring.setAttribute('aria-label','Track calories');
 ring.style.setProperty('--pct',clamp(100*kcal/Math.max(1,goal),0,100)+'%');
 const center=el('span','zc-ring-center');center.append(clubIcon('flame'),el('b','',fmt(kcal)+(missing[0]?'+':'')),el('small','','kcal logged'));ring.append(center);
 const ringBlock=el('div','zc-calories');ringBlock.append(ring,el('small','','Goal '+fmt(goal)+' kcal'));
 const list=el('div','zc-macro-list');
 for(const [i,label,goal,color] of [[1,'Protein',g[1],'#f77840'],[3,'Carbs',S.carbGoal,'#5692d7'],[4,'Fat',S.fatGoal,'#9b7ccf'],[2,'Fiber',g[2],'#6b9c63']]){
   const row=btn('',()=>trackerEditor(i),'zc-macro');row.setAttribute('aria-label','Track '+label.toLowerCase());
   row.style.setProperty('--metric',color);const line=el('span','zc-macro-line');line.append(el('b','',label),el('span','',fmt(totals[i])+(missing[i]?'+':'')+(goal?' / '+fmt(goal):'')+' g'));
   row.append(line,bar(totals[i],goal));list.append(row);
 }
 layout.append(ringBlock,list);panel.append(layout);
 const water=btn('',()=>trackerEditor(5),'zc-water');water.setAttribute('aria-label','Track water');const text=el('span');text.append(el('b','','Water'),el('small','',unitWater16(Number(log().water)||0)+' / '+unitWater16(waterGoal())));
 water.append(clubIcon('water'),text,clubIcon('plus'));panel.append(water);return panel;
}
function clubTargets(){
 const {a,d}=dialog('Nutrition targets'),form=el('form','tracker-form');
 const fields=[];
 for(const [key,name] of [['carbGoal','Carbs'],['fatGoal','Fat']]){
   const label=el('label','',name+' (g per day)'),input=el('input');Object.assign(input,{type:'number',min:'0',step:'any',value:S[key]||''});label.append(input);form.append(label);fields.push([key,input]);
 }
 const saveButton=el('button','nx-gold','Save targets');saveButton.type='submit';form.append(saveButton);
 form.onsubmit=e=>{e.preventDefault();if(!form.reportValidity())return;for(const [key,input] of fields)S[key]=Number(input.value);save();d.remove();render()};
 a.append(form,btn('Calorie, protein, fiber & water targets',()=>{d.remove();openProfileSettings()}));
}
function clubArrange(){
 if(!clubMode()||tools)return;
 const column=(grid,items)=>{const col=el('div','zc-column');for(const item of items)if(item)col.append(item);grid.append(col)};
 const grid=el('div','zc-page-grid'),find=id=>shell.querySelector('[data-card="'+id+'"]');
 let left,right;
 if(page==='training'&&sub.training==='Today'){
   left=[find('Exercise list')];right=[find('Training schedule'),find('Daily intake')];
 }else if(page==='nutrition'&&sub.nutrition==='Today'){
   left=[find('Meals today')];right=[find('Daily intake'),find('Food scanner'),find('Creatine')];
 }else if(page==='progress'&&sub.progress==='Overview'){
   left=[find('Body measurements'),find('Progress photos')];right=[clubRank(),find('Body weight trend'),find('Weekly activity'),find('Workout and nutrition progress')];
 }else return;
 const first=page==='nutrition'?q('.rb-tabs',shell)?.nextElementSibling:[...shell.children].find(item=>left.includes(item)||right.includes(item));
 if(!first)return;first.before(grid);column(grid,left);column(grid,right);
}
function clubWeek(){
 const c=card('Training week');c.classList.add('zc-week-card');
 c.append(clubHeading('Training week','View plan',()=>clubOpen('training','Week')));
 const grid=el('div','zc-week-grid'),list=el('div','zc-week-list');
 for(const [i,day] of days.entries()){
   const routine=dayRoutine(i),done=routine.length&&routine.every((_,j)=>S.logs[S.week+'-'+i]?.['done'+j]);
   const b=btn('',()=>navigateTrainingDay(S.week,i),'zc-week-day');b.setAttribute('aria-label',day+', '+clubSession(i));b.setAttribute('aria-pressed',String(i===S.day));b.dataset.training=String(!!routine.length);
   b.append(el('span','',day.slice(0,1)),el('i',done?'zc-done':''));grid.append(b);
   if(!routine.length)continue;
   const r=btn('',()=>{if(navigateTrainingDay(S.week,i,false))clubOpen('training')},'zc-week-row');const title=el('div');title.append(el('small','',day),el('strong','',clubSession(i)));r.append(title,done?clubIcon('check'):el('span','',''+routine.length+' exercises'));list.append(r);
 }
 c.append(grid,list);return c;
}
function clubHome(){
 const cols=el('div','zc-overview-grid');cols.append(homeNutrition(),clubWeek());shell.append(cols);
 const row=el('div','zc-overview-grid'),slot=trackerSlots().find(s=>s[1]==='dinner');
 if(currentPlans201().some(p=>+p.day===S.day)){
   row.append(nextMealCard(true));
 }else if(slot?.[3].length){
   const remaining=trackerSlots().filter(s=>smartIndex(s,log())<0&&s[3].length),idx=remaining.findIndex(s=>s[1]==='dinner');
   const chosen=idx>=0?searchMeals(snapshot().total,remaining).p[idx]:smartIndex(slot,log()),meal=slot[3][Math.max(0,chosen)];
   if(meal){const c=card('Recommended meal');c.classList.add('zc-dinner');const image=mealPicture(meal);if(image)c.append(image);
     const info=el('div');info.append(el('small','zc-section-label',idx>=0?'Dinner suggestion':'Logged dinner'),el('h2','',meal[0]),el('p','',meal[2]+' kcal · '+meal[3]+' g protein'),btn(idx>=0?'Log dinner':'Edit dinner',()=>pickMeal(slot,chosen),'zc-text-btn'));c.append(info);row.append(c)}
 }
 const quick=card('Quick actions');quick.classList.add('zc-shortcuts');quick.append(clubHeading('Quick actions'));
 for(const [label,icon,cb] of [['Scan food','scan',()=>scan19()],['Log a measurement','scale',measurements19],['Theme Studio','studio',studio]])quick.append(clubButton(label,icon,cb,'zc-action-row'));
 row.append(quick);shell.append(row);
}
function clubDock(){
 dock.classList.remove('with-friends');dock.replaceChildren();dock.setAttribute('role','navigation');dock.setAttribute('aria-label','Main navigation');
 dock.append(clubBrand());const nav=el('div','zc-nav-links');
 Object.entries(clubPages).filter(([p])=>p!=='friends').forEach(([p,[desktop,mobile,icon]])=>{
   const b=btn('',()=>{const modal=q('#rb-dialog');if(modal?.matches('.nx-session,.studio-dialog'))(modal.querySelector('.studio-head .gear')||q('button',modal))?.click();if(modal?.isConnected)modal.remove();clubOpen(p)},'zc-nav-item');
   let glyph=clubIcon(icon);
   if(S.clubArtNav){glyph=el('img','zc-nav-art');glyph.src='nav'+Object.keys(clubPages).indexOf(p)+'.jpg';glyph.alt=''}
   b.append(glyph,el('span','zc-nav-full',desktop),el('span','zc-nav-short',mobile));b.setAttribute('aria-label',desktop);if(page===p)b.setAttribute('aria-current','page');nav.append(b);
 });dock.append(nav);
 const foot=el('div','zc-rail-foot');foot.append(clubButton('Theme Studio','studio',studio),clubButton('Settings & tools','settings',clubMenu));dock.append(foot);
}

function clubMode(){return ['light','dark'].includes(S.clubAppearance)}
function fullSimplified(){return clubMode()&&S.clubCustomization!==true}
function plainSimplifiedBackground(){
 return clubMode()&&!draft&&(fullSimplified()||S.clubPlainBackground===true);
}
function displayTheme(){
 if(draft)return draft;
 return fullSimplified()?{}:pageTheme(page);
}
function customApplyLabel(label){
 if(!fullSimplified())return label;
 return label+' & use '+(S.clubAppearance==='dark'?'Dark':'Light');
}
function toggleSimplified(){
 const previous=S.clubAppearance,previousColor=S.clubColorMode;
 if(clubMode()){S.clubColorMode=previous;S.clubAppearance='chamber'}
 else S.clubAppearance=S.clubColorMode==='dark'?'dark':'light';
 if(!save()){S.clubAppearance=previous;S.clubColorMode=previousColor;trackerReceipt('Could not save appearance');return false}
 draw();return true;
}
let nativeClubMode;
function applyAppearance(){
 const active=clubMode();
 shell.classList.toggle('zc-shell',active);
 if(active)document.documentElement.dataset.club=S.clubAppearance;
 else delete document.documentElement.dataset.club;
 if(nativeClubMode!==active && window.ChamberNative?.setClubMode){
   ChamberNative.setClubMode(active);nativeClubMode=active;
 }
}
function header(){
 if(page==='home' && chamberEdition==='shared' && !chamberInstalled()){
   const install=btn('Install app',installChamber,'chamber-install'); install.dataset.chamberInstall='';shell.append(install);
 }
 if(clubMode()){clubHeader();return}
 const t=displayTheme(),scene=scenes[page],h=el('header','scene');
 const frame=characterScene(t);
 const im=ChamberArt.element(frame?frame[0]:artURL(t.art||scene[3]),'scene-art');if(t.plain||t.pageEnergy){im.hidden=true;h.classList.add('plain-scene');h.style.background=t.pageEnergy?'linear-gradient(125deg,#071126,'+(palette[t.pageEnergy]||'#d58a20')+'88,#101a26)':t.pageColor||'#101828'}im.alt='';layoutPortrait(im,t);im.style.opacity=(t.opacity??100)/100;if(t.art)h.dataset.custom='true';
 const src=artURL(t.art||defaultArt());
 if(src==='gravity-room.webp'){
   h.classList.add('chamber-scene');
   const untouched=!t.panOrigin && (t.zoom??1)===1 && (t.x??50)===50 && (t.y??0)===0;
   if(page==='training' && frame && (untouched || t.trainingPortraitFit))h.classList.add('training-portrait-fit');
 }
 if(characters.some(([,file,x])=>file===src&&x===undefined))h.classList.add('portrait-scene');
 const logo=el('div','wordmark');logo.append(el('small','kicker',scene[2]),el('h1','',scene[0]));if(scene[1])logo.append(el('strong','',scene[1]));
 const menuButton=btn('☰',menu,'gear');menuButton.setAttribute('aria-label','Menu');
 if(t.background && !t.plain && !t.pageEnergy && t.art && (!worldArt.has(src)||src===reunionArt))h.classList.add('separate-portrait');
 if(frame||src.startsWith('portraits/')||pagePortraits.some(([,file])=>file===src)){
   h.classList.add('framed-portrait');
   const portrait=el('div','portrait-window');portrait.append(im);h.append(portrait);
 }else if(page==='friends' && src===reunionArt){
   h.classList.add('reunion-scene');
   const panorama=el('div','reunion-art');panorama.append(im);
   if(!draft){
     const enlarge=btn('⛶',()=>ChamberFriends.viewArt(reunionArt,'Z Fighters reunion'),'reunion-zoom');
     enlarge.setAttribute('aria-label','Zoom Friends group artwork');panorama.append(enlarge);
   }
   h.append(panorama);
 }else h.append(im);
 h.append(logo,menuButton);
 const shortcuts = {
   home: ['Theme Studio', '✦ Themes', studio],
   training: ['Weekly training plan', '▦', () => {openSection('Week')}],
   nutrition: ['Planned meals', '▦', () => {openSection('Plan')}],
   groceries: ['Plan meals', '+', () => {openSection('Meal Plan')}],
   progress: ['Progress photos', '▣', () => {openSection('Photos')}],
   friends: ['Theme Studio', '✦', studio]
 };
 const [label, icon, action] = shortcuts[page];
 const shortcut = btn(icon, action, 'scene-shortcut');
 shortcut.setAttribute('aria-label', label);
 h.append(shortcut);
 if(page!=='friends')h.append(power());
 if(page==='training'){
   const routine=dayRoutine(S.day),logged=completedExercises(routine);
   const stats=el('div','chamber-readouts');
   const readouts=routine.length?[['Exercises',routine.length],['Complete',logged+' / '+routine.length]]:[['Day type','Recovery'],['Week',S.week]];
   for(const [label,value] of readouts){
     const stat=el('div');const number=el('b','',value);
     if(label==='Complete')number.dataset.workoutCount='';
     stat.append(el('small','',label),number);stats.append(stat);
   }
   h.append(stats);
 }
 shell.append(h)
}
function updatePower(c){
 const {xp,rank}=scoreInfo();
 if(c.dataset.xp===String(xp))return;
 c.dataset.xp=xp;
 const badge=ChamberFriends.badge(xp),old=c.querySelector('.saiyan-badge');
 if(old)old.replaceWith(badge);else c.querySelector('.power-values').before(badge);
 c.querySelector('.power-values>b').textContent=fmt(xp);
 c.querySelector('.rank').textContent=rank+' · Lv '+(Math.floor(xp/500)+1);
 c.querySelector('.rb-bar>i').style.width=(xp%500/5)+'%';
 c.querySelector('.xp').textContent='XP '+xp%500+' / 500';
}
function power(){
 const c=card('Power level',true),info=el('div','power-values');c.classList.add('power');
 info.append(el('small','kicker','Power level'),el('b'),el('small','rank'),bar(0,500),el('small','xp'));
 c.append(info);updatePower(c);
 {
   const hit=btn('',()=>{
     if(page!=='progress'){sub.progress='Overview';go('progress');return}
     const {a}=dialog('Power level'),{xp,rank}=scoreInfo();
     a.append(el('h3','',fmt(xp)+' XP · '+rank),
       el('p','',fmt(500-xp%500)+' XP to level '+(Math.floor(xp/500)+2)+'.'),
       el('p','','A completed workout earns 100 XP. A day within all three nutrition ranges earns 50 XP.'));
   },'power-link');
   hit.setAttribute('aria-label',page==='progress'?'View XP and rank details':'View power level and training progress');
   c.append(hit);
 }
 return c}
const trackerInfo = [
 ['Calories','calories','🔥','#ff9044'], ['Protein','g','💪','#ffbb42'],
 ['Fiber','g','🌿','#91dc68'], ['Carbs','g','🌾','#dfb958'],
 ['Fat','g','◆','#cc95fc'], ['Water','L','💧','#56c9ff']
];
let receiptTimer;
function trackerReceipt(message){
 let live=document.querySelector('.tracker-receipt');
 if(!live){live=el('div','tracker-receipt');live.setAttribute('role','status');document.body.append(live);}
 clearTimeout(receiptTimer);live.textContent=message;
 receiptTimer=setTimeout(()=>live.remove(),5000);
}
function trackerEditor(index) {
 if(index===5) {asc11Water(); return}
 const [label,unit] = trackerInfo[index];
 const {a,d} = dialog(label + ' tracker');
 const day=key(),nutrient=nutrientKeys201[index];
 const {totals,missing} = total201();
 a.append(el('p','tracker-summary',fmt(totals[index]) + (missing[index]?'+':'') + ' ' + unit + ' consumed'));
 const form = el('form','tracker-form'), field = el('label','','Amount to add or remove (' + unit + ')');
 const quickRows=record=>(record.customFoods||[]).filter(row=>record['custom_'+row.id] &&
   (row.quickNutrient===nutrient||row.id==='nexus_quick_intake')&&Number(row[nutrient])!==0&&Number.isFinite(+row[nutrient]));
 const quickTotal=()=>quickRows(S.logs[day]||{}).reduce((sum,row)=>sum+Number(row[nutrient]),0);
 const input = el('input'),status=el('small');status.setAttribute('role','status');
 Object.assign(input,{type:'number',min:0,step:'any',required:true,inputMode:'decimal'});
 field.append(input);
 const submit = el('button','nx-gold','Save entry'); submit.type='submit';
 submit.disabled=true;
 const remove=el('button','','Remove amount');remove.type='submit';remove.value='remove';remove.disabled=true;
 input.oninput=()=>{submit.disabled=!(input.valueAsNumber>0 && input.validity.valid);
   remove.disabled=submit.disabled || input.valueAsNumber>quickTotal()+1e-9;};
 function commit(next,message){
   const previous=S.logs[day];S.logs[day]=next;
   if(!save()){S.logs[day]=previous;status.textContent='Could not save this entry. Try again.';return}
   d.remove();render();trackerReceipt(key()===day?message+' · daily total '+fmt(total201().totals[index])+' '+unit:message);
 }
 const undo=btn('Undo last entry',()=>{
   const record=S.logs[day],last=quickRows(record).at(-1);if(!last)return;
   const next={...record};
   if(last.id==='nexus_quick_intake'){
     const updated={...last,[nutrient]:0};
     next.customFoods=record.customFoods.map(row=>row===last?updated:row);
     if(!nutrientKeys201.some(k=>updated[k]>0))next['custom_'+last.id]=false;
   }else next['custom_'+last.id]=false;
   commit(next,'Entry undone');
 });undo.disabled=!quickRows(S.logs[day]||{}).length;
 form.append(field,status,submit,remove,undo,el('small','','Available from quick entries · '+fmt(quickTotal())+' '+unit));
 form.onsubmit = event => {
   event.preventDefault();
   if(!d.isConnected || !form.reportValidity() || !(input.valueAsNumber>0))return;
   const id=crypto.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
   const removing=event.submitter===remove;
   if(removing && input.valueAsNumber>quickTotal()+1e-9)return;
   const amount=(removing?-1:1)*input.valueAsNumber,portion=fmt(amount)+' '+unit;
   const now=new Date(),time=[now.getHours(),now.getMinutes()].map(n=>String(n).padStart(2,'0')).join(':');
   const entry={id,name:'Quick '+label.toLowerCase(),quickNutrient:nutrient,portion,time,c:0,p:0,f:0,carb:0,fat:0,[nutrient]:amount};
   const record=S.logs[day],next={...record,customFoods:[...(record.customFoods||[]),entry],['custom_'+id]:true};
   commit(next,(removing?'Removed ':'Added ')+fmt(Math.abs(amount))+' '+unit+(index?' '+label.toLowerCase():''));
 };
 a.append(form,btn('View food log',()=>{d.remove();sub.nutrition='Consumed';go('nutrition')}));
}
function dailyTrackers(){
 const {totals,missing}=total201();
 return {values:[...totals.slice(0,5),Number(log().water||0)],goals:[...lows(),S.carbGoal,S.fatGoal,waterGoal()],missing};
}
function goalPercent(fraction){
 const rounded=Math.round(fraction*100);
 return fraction<1?Math.min(99,rounded):rounded;
}
function trackerFraction(index,value,goal){
 if(!(goal>0))return 0;
 const display=index===5?unitWater16:fmt;
 // Unit conversion can leave a logged amount just below an identical displayed goal.
 if(value>0 && value<goal && display(value)===display(goal))return 1;
 return value/goal;
}
function dailyGoalMeter(routine,trackers,action,destination){
 const meter=btn('',action,'meter-hit');
 meter.append(el('span','rb-bar goal-segments'),el('b','meter-percent'));
 updateDailyGoalMeter(meter,routine,trackers,destination);
 return meter;
}
function updateDailyGoalMeter(meter,routine,trackers,destination){
 const goals=[];
 if(routine.length)goals.push(['Workout','#bd94ff',completedExercises(routine)/routine.length]);
 for(const index of [0,1,2,5]){
   const target=trackers.goals[index];
   if(target>0){
     const [label,,,color]=trackerInfo[index];
     goals.push([label,color,clamp(trackerFraction(index,trackers.values[index],target),0,1)]);
   }
 }
 const track=meter.querySelector('.goal-segments'),segments=[],descriptions=[];
 let total=0;
 for(const [label,color,fraction] of goals){
   const segment=el('i');segment.style.backgroundColor=color;
   segment.style.width=(fraction/goals.length*100)+'%';
   segments.push(segment);total+=fraction;descriptions.push(label+' '+goalPercent(fraction)+'%');
 }
 const percent=goalPercent(goals.length?total/goals.length:0)+'%';
 for(const segment of track.querySelectorAll(':scope > i'))segment.remove();
 track.append(...segments);meter.querySelector('.meter-percent').textContent=percent;
 meter.title='Daily goals '+percent+' · '+descriptions.join(' · ');
 meter.setAttribute('aria-label',meter.title+'. '+destination);
}
function daily({values,goals,missing}){
 const c=card('Daily intake');
 c.classList.add('tiles');
 const indices=page==='training'?[0,1,2,5]:[0,1,2,5,3,4];
 for(const i of indices){
   const [label,unit,icon,color]=trackerInfo[i], goal=goals[i];
   const value=values[i];
   const b=btn('',()=>trackerEditor(i));
   b.setAttribute('aria-label','Track '+label.toLowerCase());
   b.style.setProperty('--metric',color);
   const heading=el('small','metric-name');
   const glyph=el('span','metric-icon',icon);glyph.setAttribute('aria-hidden','true');
   heading.append(glyph,document.createTextNode(label));
   const quantity=i===5?unitWater16(value):fmt(value)+(missing[i]?'+':'')+(i?' '+unit:'');
   const target=i===5?unitWater16(goal):fmt(goal)+(i?' '+unit:'');
   const fraction=trackerFraction(i,value,goal);
   b.append(heading,el('strong','',quantity),el('span','metric-goal',goal?'Goal '+target:'Logged today'),bar(fraction,1));
   if(page==='home'){
     if(i===3||i===4)b.classList.add('secondary-metric');
     else if(goal>0)b.append(el('span','metric-percent',goalPercent(fraction)+'%'));
   }
   c.append(b);
 }return c
}
function planWeek(){sub.groceries='Meal Plan';go('groceries')}
const actionSymbols = [['goku','Goku · 悟'],['kame','Kame · 亀'],['majin','Majin'],['portrait','Goku portrait']];
let studioSymbols = null;
function actionSeal(type) {
 const seal=el('i','action-seal '+type+'-seal');
 seal.setAttribute('aria-hidden','true');
 if(type!=='plan')seal.dataset.symbol=(studioSymbols||S.actionSymbols)?.[type]||'goku';
 return seal;
}
function actionPlate(label,action,type) {
 const button=btn('',action,'rb-cta action-plate');
 button.setAttribute('aria-label',label);
 button.append(actionSeal(type),el('span','',label));return button;
}
function foodScanner() {
 const panel=card('Food scanner');panel.classList.add('scanner-panel');
 panel.append(actionPlate('Scan food',()=>scan19(),'scan'));return panel;
}
function navigateTrainingDay(week,day,redraw=true){
 if(!Number.isSafeInteger(week)||week<1||!Number.isInteger(day)||day<0||day>6)return false;
 const old=[S.week,S.day,S.browsingDay40,S.programWeeks45];
 S.week=week;S.day=day;S.browsingDay40={week,day,date:new Date().toDateString()};
 rememberProgramWeek(week);
 if(!save()){[S.week,S.day,S.browsingDay40,S.programWeeks45]=old;return false}
 if(redraw)render();
 return true;
}
function programDay(){
 const {a,d}=dialog('Training week & day'),form=el('form','tracker-form');
 const week=el('input');Object.assign(week,{type:'number',min:1,step:1,required:true,value:S.week});
 const day=el('select');day.setAttribute('aria-label','Day');days.forEach((label,i)=>day.add(new Option(label,i)));day.value=String(S.day);
 const weekLabel=el('label','','Program week'),dayLabel=el('label','','Day');
 weekLabel.append(week);dayLabel.append(day);
 const preview=el('p','tracker-summary');
 function update(){preview.textContent=week.validity.valid&&Number.isSafeInteger(+week.value)?dayName(+day.value,+week.value):''}
 week.oninput=day.onchange=update;update();
 const apply=el('button','nx-gold','Use this day');apply.type='submit';
 form.onsubmit=e=>{
   e.preventDefault();if(!form.reportValidity()||!Number.isSafeInteger(+week.value))return;
   if(!navigateTrainingDay(+week.value,+day.value,false)){preview.textContent='Unable to save the selected day.';return}
   d.remove();render();
 };
 form.append(weekLabel,dayLabel,preview,apply,btn('Go to today',()=>{d.remove();gravityToday()}));a.append(form);
}
function openFriends(){go('friends')}
let nextMealTimer;
function mealMacrosText(row){
 return [' calories',' g protein',' g fiber'].flatMap((unit,i)=>row[i+2]==null || row[i+2]===''?[]:[fmt(row[i+2])+unit]).join(' · ') || 'Nutrition unavailable';
}
function foodTaste(library){
 const key=s=>String(s||'').trim().toLowerCase(),tokens=foodWords;
 const match=foodPreferenceMatch(savedFoodLikes(),S.profile14?.exclude,S.profile14?.diet);
 const favorites=new Set(S.fav16||[]),saved=new Set([...(S.library11||[]),...(S.meals11||[])].filter(r=>!r.generated14).map(r=>key(r.name)));
 const favoriteNames=new Set(library.filter(r=>favorites.has(r.id)).map(r=>key(r.name)));
 const plannedNames=new Set(currentPlans201().map(p=>key(p.name)));
 const pastPlans=new Set(Object.values(S.weekPlans201||{}).flat().map(r=>key(r.name)));
 const eaten=new Set(),slots=trackerSlots();
 for(const l of Object.values(S.logs||{})){
  for(const food of l.customFoods||[])if(l['custom_'+food.id])eaten.add(key(food.name));
  for(const slot of slots){const row=slot[3][smartIndex(slot,l)];if(row)eaten.add(key(row[0]));}
 }
 const familiar=new Set(),common=new Set('with and the for night meal serving snack breakfast lunch dinner side small large cup slice easy quick classic plain fresh raw cooked whole medium'.split(' '));
 for(const name of [...favoriteNames,...eaten,...pastPlans,...saved])for(const word of tokens(name))if(word.length>2&&!common.has(word))familiar.add(word);
 const index=new Map(library.map(r=>[key(r.name),r]));
 return (recipe,row)=>{
  const name=key(recipe?.name||row?.[0]),r=recipe||index.get(name)||{};
  const {allowed,liked,matches}=match(recipePreferenceText({...index.get(name),...r,name,portion:r.portion||row?.[1]}));
  const reason=favoriteNames.has(name)||favorites.has(r.id)?'Favorite':liked?'Foods you like':
   plannedNames.has(name)?'In your meal plan':eaten.has(name)?'Previously logged':saved.has(name)?'In your library':pastPlans.has(name)?'Previously planned':
   tokens(name).some(w=>familiar.has(w))?'Similar to your meals':'';
  const priority={Favorite:6,'Foods you like':5,'In your meal plan':4,'Previously logged':3,'In your library':3,'Previously planned':2,'Similar to your meals':1}[reason]||0;
  return {allowed,reason,matches,priority,menu:r.id?.startsWith?.('classic_')||r.generated14||false};
 };
}
function foodPreferences(){
 const {a,d}=dialog('Food preferences'),form=el('form','meal-editor'),likes=el('input'),exclude=el('input'),diet=el('select');
 likes.value=savedFoodLikes();likes.placeholder='e.g. tacos, chicken, rice';
 exclude.value=S.profile14?.exclude||'';exclude.placeholder='e.g. peanuts, tuna';
 for(const name of ['Omnivore','Vegetarian','Vegan'])diet.add(new Option(name,name));diet.value=S.profile14?.diet||'Omnivore';
 mealField(form,'Foods you like (comma separated)',likes);mealField(form,'Diet preference',diet);mealField(form,'Leave out of suggestions (comma separated)',exclude);
 const status=el('small');status.setAttribute('role','status');
 const submit=el('button','rb-gold','Save preferences');submit.type='submit';form.append(status,submit);a.append(form);
 form.onsubmit=e=>{
  e.preventDefault();const old=S.profile14,oldLikes=S.likedFoods;
  S.profile14={...old,likes:likes.value.trim(),diet:diet.value,exclude:exclude.value.trim()};S.likedFoods=likes.value.trim();
  if(!save()){S.profile14=old;S.likedFoods=oldLikes;status.textContent='Could not save preferences.';return}
  d.remove();render();
 };
}
const mealTypes={breakfastChoice:'Breakfast',lunchChoice:'Lunch',dinner:'Dinner',am:'Snacks',pm:'Snacks',extra:'Snacks',shakeChoice:'Shakes',any:'Other meals'};
const sameMealType=(a,b)=>!!a && !!b && mealTypes[a]===mealTypes[b];
const dishKey=name=>name.toLowerCase().replace(/\s+·.*$/,'').replace(/\s+(breakfast|lunch|snack|dinner)$/,'').replace(/\s*(?:&|\+|\bwith\b|\band\b)\s*/g,' ').replace(/\s+/g,' ').trim();
function mealShortlist(rows,limit=8){
 if(rows.some(r=>r.personal&&!r.planned))rows=rows.filter(r=>r.personal||r.planned);
 const used=new Set(),families=new Map(),top=[];
 for(const r of rows){
  const key=dishKey(r.name),family=r.family||key;
  if(used.has(key) || (!r.planned && (families.get(family)||0)>=2))continue;
  used.add(key);families.set(family,(families.get(family)||0)+1);top.push(r);
  if(top.length===limit)break;
 }
 return top;
}
function mealPicker(select,label){
 const box=el('div','meal-picker'),filter=el('select'),pager=el('div','meal-page'),count=el('small');
 let rows=[],page=0;
 const size=10;
 filter.setAttribute('aria-label','Browse meals by type');
 const previous=btn('Previous',()=>{page--;draw(select.value)}),next=btn('Next',()=>{page++;draw(select.value)});
 count.setAttribute('aria-live','polite');pager.append(previous,count,next);
 function choose(value){draw(String(value));select.value=value;select.dispatchEvent(new Event('change',{bubbles:true}))}
 const nutrient=nutrientFilter(()=>{
   page=0;draw(select.value);search.querySelector('input').dispatchEvent(new Event('input'));
   select.dispatchEvent(new Event('change',{bubbles:true}));
 });
 const search=mealSearch(()=>rows.filter(r=>nutrient.matches(r.macros)).map(r=>({name:r.label||r.name,value:r.value,detail:foodMacroSummary(r.macros)})),choose,label);
 box.append(search,nutrient.box,filter,pager);
 filter.onchange=()=>{page=0;draw(select.value)};
 function draw(selected){
  const found=rows.filter(r=>nutrient.matches(r.macros)),restricted=Object.keys(nutrient.values()).length>0;
  const curated=filter.value==='top';
  let list=curated?(restricted?found:mealShortlist(found.filter(r=>r.relevant!==false))):
   found.filter(r=>filter.value==='all'||(mealTypes[r.slot]||mealTypes.any)===filter.value)
    .sort((a,b)=>(mealTypes[a.slot]||mealTypes.any).localeCompare(mealTypes[b.slot]||mealTypes.any)||a.name.localeCompare(b.name));
  const start=page*size,slice=list.slice(start,start+size),active=found.find(r=>String(r.value)===selected);
  select.replaceChildren();const groups=new Map();
  function add(r,group){
   if(!groups.has(group)){const g=el('optgroup');g.label=group;groups.set(group,g);select.append(g)}
   groups.get(group).append(new Option([r.label||r.name,foodMacroSummary(r.macros)].filter(Boolean).join(' · '),r.value));
  }
  if(active&&!slice.includes(active))add(active,'Current choice');
  for(const r of slice)add(r,r.planned?'Planned meal':curated?'Recommended for you':mealTypes[r.slot]||mealTypes.any);
  if(active)select.value=selected;
  if(!list.length&&restricted){const empty=new Option('No meals meet these amounts','');empty.disabled=true;select.add(empty);select.selectedIndex=-1;}
  pager.hidden=list.length<=size;
  previous.disabled=page===0;next.disabled=start+size>=list.length;
  count.textContent=list.length?(start+1)+'–'+Math.min(start+size,list.length)+' of '+list.length:'';
 }
 function update(items,selected){
  rows=items;
  const old=filter.value,types=[...new Set(['Breakfast','Lunch','Dinner','Snacks','Shakes','Other meals'])].filter(t=>rows.some(r=>(mealTypes[r.slot]||mealTypes.any)===t));
  filter.replaceChildren(new Option('Suggested meals','top'),...types.map(t=>new Option(t,t)),new Option('All meals','all'));
  filter.value=[...filter.options].some(o=>o.value===old)?old:'top';page=0;draw(String(selected??''));
 }
 return {box,search,update,choose};
}
function pickerRows(entry,options){
 return options.map((o,i)=>({value:i,name:o.row[0],macros:Object.fromEntries(nutrientKeys201.map((k,j)=>[k,o.row[j+2]])),planned:o.planned,personal:o.taste.priority>0,relevant:o.recommended,slot:o.planned?entry.plan.slot:o.recipe?.slot||entry.slot?.[1],
  family:o.recipe?.ingredients?.split(', ')[0],label:[o.recommended?(mealFitLabels[o.fit]||'Limited data'):'',o.row[0]+(o.planned?' (planned)':''),o.taste.reason].filter(Boolean).join(' · ')}));
}
function suggestionPlan(entry,choice){
 const {slot,plan}=entry;
 if(choice.planned)return {...plan};
 const base=slot?.[3]?.[choice.i],recipe=base?{...choice.recipe,name:base[0],portion:base[1],...Object.fromEntries(nutrientKeys201.map((k,i)=>[k,base[i+2]]))}:choice.recipe;
 return {...createPlan201(recipe,S.day,plan?.servings||1),id:plan?.id||'slot_'+slot[1],slot:plan?.slot||slot[1],time:plan?.time||slot?.[0]?.split(' · ')[0]};
}
function mealSavedNotice(message){
 let toast=document.querySelector('.meal-saved-notice');
 if(!toast){toast=el('div','meal-saved-notice');toast.setAttribute('role','status');document.body.append(toast)}
 toast.textContent=message;clearTimeout(toast.timer);toast.timer=setTimeout(()=>toast.remove(),2600);
}
function saveMealChoices(picks){
 const before=S.weekPlans201,rows=[...currentPlans201()];
 for(const {entry,choice} of picks){
  const plan=suggestionPlan(entry,choice);
  if(!entry.plan)plan.id='selected_'+S.day+'_'+entry.slot[1];
  const i=rows.findIndex(p=>p.id===plan.id && +p.day===+plan.day);
  if(i<0)rows.push(plan);else rows[i]=plan;
 }
 S.weekPlans201={...before,[S.week]:rows};
 if(!save()){S.weekPlans201=before;return false}return true;
}
function mealSuggestions(entry,projected){
 const {slot,plan}=entry,library=recipesFor201(),taste=foodTaste(library);
 const slotKey=slot?.[1]||plan?.slot;
 const byName=new Map(library.map(r=>[r.name,r]));
 const options=(slot?.[3]||[]).map((row,i)=>({row,i,recipe:byName.get(row[0])})),names=new Set(options.map(o=>o.row[0]));
 for(const recipe of library){
  if(names.has(recipe.name))continue;names.add(recipe.name);
  options.push({recipe,row:[recipe.name,recipe.portion,...nutrientKeys201.map(k=>recipe[k])],outside:!!slotKey && slotKey!=='any' && !sameMealType(recipe.slot,slotKey) && recipe.slot!=='any'});
 }
 if(plan){
  // A plan can specify more than one serving. Compare the portions users will actually log.
  for(const option of options){
   option.row=[option.row[0],option.row[1],...option.row.slice(2).map(n=>n==null||n===''?null:round201(n*plan.servings))];
  }
  const alternatives=options.filter(o=>o.row[0]!==plan.name);
  options.splice(0,options.length,{planned:true,row:[plan.name,mealPortion201(plan,library),...planNutrition(plan)]},...alternatives);
 }
 for(const o of options){
   o.taste=taste(o.planned?plan:o.recipe,o.row);
   o.recommended=o.taste.allowed&&(!o.outside || (o.taste.matches>0&&mainMealSlot(slotKey)&&mainMealSlot(o.recipe?.slot)));
 }
 const recommended=options.filter(o=>o.recommended),levels=mealFitLevels(recommended.map(o=>o.row),projected);
 recommended.forEach((o,i)=>o.fit=levels[i]);
 return options.sort((a,b)=>Number(b.recommended)-Number(a.recommended) || b.taste.matches-a.taste.matches ||
  Number(!!b.planned)-Number(!!a.planned) || b.taste.priority-a.taste.priority || Number(a.outside||false)-Number(b.outside||false) ||
  (a.fit>=0?a.fit:3)-(b.fit>=0?b.fit:3) || Number(b.taste.menu)-Number(a.taste.menu));
}
window.nexusRecommendRemaining=function(){
 const out=document.getElementById('recommendResult'),snap=snapshot(),schedule=mealScheduleForDay(snap);
 const picks=[],used=new Set();let total=snap.total;
 out.replaceChildren(el('h3','','Suggested remaining foods'));
 for(const entry of schedule.filter(e=>!e.eaten)){
  const ranked=mealSuggestions(entry,projectedMealTotals(schedule,entry,total));
  const choices=ranked.filter(o=>o.recommended);
  const bestMatches=choices[0]?.taste.matches;
  const preferred=choices.filter(o=>o.taste.matches===bestMatches);
  const choice=preferred.find(o=>o.planned)||preferred.find(o=>!used.has(o.row[0]))||preferred[0];
  if(!choice)continue;
  used.add(choice.row[0]);picks.push({entry,choice});total=plus(total,vec(choice.row));
  const row=el('p');row.append(el('strong','',entry.slot?.[0]||'Planned meal'),document.createElement('br'),
   document.createTextNode([mealFitLabels[choice.fit],choice.row[0],choice.taste.reason].filter(Boolean).join(' · ')),
   el('small','meal-portion',servingText201(mealPortion201({name:choice.row[0],portion:choice.row[1]}),entry.plan?.servings)));
  out.append(row);
 }
 if(!picks.length){out.append(el('p','','No remaining suggestions for this day.'));return}
 const dayKey=key();
 out.append(el('p','','Projected total · '+Math.round(total[0])+' calories · '+Math.round(total[1])+' g protein · '+Math.round(total[2])+' g fiber'),
  btn('Save suggestions to plan',()=>{
   if(key()!==dayKey)return;
   if(!saveMealChoices(picks)){out.append(el('p','','Could not save these meals.'));return}
   render();mealSavedNotice('Suggestions saved to your meal plan');
  }),btn('Log suggested foods as eaten',()=>{
   if(key()!==dayKey)return;
   const old=log(),record={...old,customFoods:[...(old.customFoods||[])]},current=mealScheduleForDay(snapshot());
   for(const {entry,choice} of picks){
    const {slot,plan}=entry;
    if(!current.some(e=>!e.eaten && (plan?e.plan?.id===plan.id:!e.plan && e.slot?.[1]===slot[1])))continue;
    if(!plan && choice.i!=null){
     record[slot[1]]=choice.i+slot[4];record[slot[2]]=true;
     for(let i=0;i<5;i++)delete record['override_'+slot[2]+'_'+i];
    }else{
     const food=plannedFood201(suggestionPlan(entry,choice));
     record.customFoods=record.customFoods.filter(x=>x.id!==food.id);record.customFoods.push(food);record['custom_'+food.id]=true;
    }
   }
   S.logs[dayKey]=record;if(!save()){S.logs[dayKey]=old;out.append(el('p','','Could not save the food log.'));return}render();
  }));
};
function logMealChoice(entry,choice){
 const {slot,plan}=entry,old=log(),record={...old};
 const selection=suggestionPlan(entry,choice),id='plan_'+selection.id;
 const priorSlot=slot && 'plan_slot_'+slot[1];
 if(slot){
  if(!record[slot[2]] && !record['custom_'+id] && !record['custom_'+priorSlot]){
   const scanned=record.customFoods?.find(f=>f.slot17===slot[2] && record['custom_'+f.id]);
   if(scanned)record['custom_'+scanned.id]=false;
  }
  record['custom_'+priorSlot]=false;record[slot[2]]=false;
 }
 if(!plan && choice.i!=null){
  record[slot[1]]=choice.i+slot[4];record[slot[2]]=true;record['custom_'+id]=false;
  for(let i=0;i<5;i++)delete record['override_'+slot[2]+'_'+i];
 }else{
  const food=plannedFood201(selection);
  record.customFoods=[...(record.customFoods||[]).filter(x=>x.id!==id),food];record['custom_'+id]=true;
 }
 S.logs[key()]=record;if(save())return true;S.logs[key()]=old;return false;
}
window.nexusPlannerSlot=function(field,slot,snap,schedule){
 const select=field.querySelector('select');if(!select)return;
 const entry=schedule.find(e=>e.slot?.[1]===slot[1])||{slot,time:Infinity};
 const current=smartIndex(slot,snap.l);
 const options=mealSuggestions(entry,projectedMealTotals(schedule,entry,snap.total.map((n,i)=>n-(snap.values[snap.slots.indexOf(slot)]?.[i]||0))));
 const rows=pickerRows(entry,options),first=options.findIndex(o=>o.planned||current>=0 && o.i===current);
 const short=mealShortlist(rows.filter(r=>r.relevant));
 if(first>=0 && !short.includes(rows[first]))short.unshift(rows[first]);
 select.replaceChildren(new Option('Choose a meal',''),...short.map(r=>new Option(r.label,r.value)));
 select.value=first>=0?String(first):'';select.disabled=false;select.setAttribute('aria-label',slot[0]+' meal');
 const detail=el('p','meal-portion'),actions=el('div','planner-actions'),notice=el('small');notice.setAttribute('role','status');
 const savePlan=btn('Save to plan',()=>commit(false)),logFood=btn('Log meal',()=>commit(true));
 const actionsFor=()=>{const o=select.value===''?null:options[+select.value];savePlan.disabled=logFood.disabled=!o;
  detail.textContent=o?[servingText201(mealPortion201({name:o.row[0],portion:o.row[1]}),entry.plan?.servings),mealMacrosText(o.row)].join(' · '):'';};
 function commit(eat){
  const choice=options[+select.value];if(select.value===''||!choice)return;
  if(!(eat?logMealChoice(entry,choice):saveMealChoices([{entry,choice}]))){notice.textContent='Could not save this meal.';return}
  render();mealSavedNotice(eat?'Meal logged':'Saved to your meal plan');
 }
 actions.append(savePlan,logFood,btn('More meals',()=>showMealSuggestions(entry,options,slot[0],select.value)));
 select.onchange=actionsFor;select.after(detail,actions,notice);actionsFor();
 const loggedPlan=entry.plan && snap.l['custom_plan_'+entry.plan.id],fallback=snap.l['custom_plan_slot_'+slot[1]];
 if(current>=0 || loggedPlan || fallback){
  actions.append(btn('Remove logged meal',()=>{
   const old=log(),next={...old,[slot[2]]:false,['custom_plan_slot_'+slot[1]]:false};
   if(loggedPlan)next['custom_plan_'+entry.plan.id]=false;
   S.logs[key()]=next;if(!save()){S.logs[key()]=old;notice.textContent='Could not remove this meal.';return}render();
  }));
 }
 for(const e of schedule.filter(e=>e!==entry && e.slot?.[1]===slot[1] && e.plan))
  actions.after(btn('Change '+e.plan.name,()=>pickMeal(slot,undefined,e.plan)));
};
function showMealSuggestions(entry,options,label,initial=0){
 const {d,a}=dialog('Meal suggestions'),select=el('select');
 const likes=savedFoodLikes().trim();
 a.append(el('strong','',label),el('p','',likes?'Based on your liked foods · '+likes:'Fit reflects your remaining calorie, protein and fiber goals.'));
 const picker=mealPicker(select,'Search meal suggestions');picker.update(pickerRows(entry,options),initial===''?0:initial);
 select.setAttribute('aria-label','Meal suggestions');
 const preview=el('div','nx-meal-preview');
 function update(){
  preview.replaceChildren();if(select.selectedIndex<0)return;
  const o=options[+select.value],img=mealPicture(o.planned?entry.plan:o.recipe||o.row);
  preview.replaceChildren();if(img)preview.append(img);
  preview.append(el('strong','',o.row[0]),el('small','',mealMacrosText(o.row)));
  preview.append(el('p','',servingText201(mealPortion201({name:o.row[0],portion:o.row[1]}),entry.plan?.servings)));
  preview.append(btn('Edit ingredients & portions',()=>editMealParts(o.planned?{...entry.plan,parts201:entry.plan.parts}:o.recipe||{name:o.row[0],portion:o.row[1]},food=>{
    const recipe={...food,slot:o.recipe?.slot||entry.slot?.[1]||'any'},row=[food.name,food.portion,...nutrientKeys201.map(k=>food[k])];
    const i=options.push({...o,recipe,row,i:undefined,planned:false})-1;picker.update(pickerRows(entry,options),i);picker.choose(i);
  })));
 }
 select.onchange=update;update();
 const search=picker.search,status=el('small');status.setAttribute('role','status');
 a.append(picker.box,select,preview,status,btn('Save to plan',()=>{
  if(select.selectedIndex<0||!search.querySelector('input').reportValidity())return;
  if(!saveMealChoices([{entry,choice:options[+select.value]}])){status.textContent='Could not save this plan.';return}
  d.remove();render();mealSavedNotice('Saved to your meal plan');
 }),btn('Log meal',()=>{
  if(select.selectedIndex<0||!search.querySelector('input').reportValidity())return;
  if(!logMealChoice(entry,options[+select.value])){status.textContent='Could not log this meal.';return}
  d.remove();render();mealSavedNotice('Meal logged');
 },'rb-gold'),btn('Open smart meal planner',()=>{d.remove();legacy('nutritionlog')}));
}
function homeNutrition(trackers){
 const usePanel=S.homeNutritionLayout==='panel'||(S.homeNutritionLayout!=='tiles'&&clubMode());
 return usePanel?clubIntake():daily(trackers||dailyTrackers());
}
function nextMealCard(compact=false){
 const snap=snapshot(),schedule=mealScheduleForDay(snap),now=new Date(),minute=now.getHours()*60+now.getMinutes();
 // Include the current meal until the next scheduled time, even when an earlier meal was skipped.
 const current=schedule.reduce((last,e)=>e.time<=minute?e.time:last,-1);
 const remaining=schedule.filter(e=>!e.eaten);
 const entry=remaining.find(e=>e.plan&&e.time>=current)||remaining.find(e=>e.time>=current)||remaining.find(e=>e.plan);
 const cardNode=card('Recommended meal',!compact);cardNode.classList.add(compact?'zc-dinner':'feature-meal');
 const details=el('div'),label=entry?.slot?.[0]?.split(' · ').at(-1)||'Planned meal';
 let action;
 if(entry){
  const options=mealSuggestions(entry,projectedMealTotals(schedule,entry,snap.total)),choice=options.find(o=>o.planned)||options[0];
  const available=choice?.planned||choice?.recommended;
  const slot=entry.slot||['','',null,[]],photo=available?mealPicture(choice.planned?entry.plan:choice.recipe||choice.row):null;
  cardNode.append(photo||el('span','meal-placeholder','🍽'));
  const time=Number.isFinite(entry.time)?mealClockLabel(Math.floor(entry.time/60)+':'+String(entry.time%60).padStart(2,'0')):'';
  const heading=[label,time].filter(Boolean).join(' · ');
  details.append(el('small',compact?'zc-section-label':'kicker',(entry.time<current?'Earlier planned meal · ':'Up next · ')+heading),el('h2','',available?choice.row[0]:'Choose your meal'),el('small','',available?[mealMacrosText(choice.row),choice.taste.reason].filter(Boolean).join(' · '):'Browse the meal library'));
  if(available)details.append(el('small','meal-portion',servingText201(mealPortion201({name:choice.row[0],portion:choice.row[1]}),entry.plan?.servings)));
  action=btn('Compare',()=>showMealSuggestions(entry,options,heading,String(options.indexOf(choice))),'arrow meal-card-action');
  action.setAttribute('aria-label','Compare meal suggestions for '+heading);
  if(choice?.planned){
   const dayKey=key(),logButton=btn('Log meal',()=>{
    if(key()!==dayKey||!cardNode.isConnected||log()['custom_plan_'+entry.plan.id])return;
    if(!logMealChoice(entry,choice)){mealSavedNotice('Could not save this meal.');return}
    render();mealSavedNotice('Meal logged');
   },compact?'zc-text-btn':'home-log-meal');
   details.append(logButton);
  }
 }else{
  details.append(el('small','kicker','Next meal'),el('h2','','No upcoming meals'));
  action=btn('View plan',()=>{sub.nutrition='Plan';go('nutrition')},'arrow meal-card-action');
 }
 if(compact){if(!details.querySelector('button'))details.append(action);cardNode.append(details)}else cardNode.append(details,action);
 const next=schedule.find(e=>e.time>minute && Number.isFinite(e.time));
 const boundary=new Date(now);boundary.setHours(0,next?.time??1440,0,0);
 nextMealTimer=setTimeout(()=>{if(cardNode.isConnected)cardNode.replaceWith(nextMealCard(compact))},Math.max(1,boundary-now));
 return cardNode;
}
function sleepShortcuts(){
 const nav=el('nav','sleep-shortcuts');nav.setAttribute('aria-label','Sleep shortcuts');
 const log=btn('Log sleep',()=>sleepUI.edit());log.prepend(clubIcon('sleep'));
 nav.append(log,btn('Sleep history',()=>{sub.progress='Sleep';go('progress')}));
 return nav;
}
function home(){
 if(clubMode()){clubHome();return}
 shell.append(sleepShortcuts(),accountShortcuts());
 const routine=dayRoutine(S.day),c=card('Today’s workout',true),summary=el('div');c.classList.add('mission');
 const date=btn(S.week>12?'Week '+S.week+' · Cycle week '+cycleWeek():'Week '+S.week+' of 12',programDay,'kicker week-picker');date.setAttribute('aria-label','Change training week and day');
 const trackers=dailyTrackers();
 const meter=dailyGoalMeter(routine,trackers,()=>{sub.training='Today';go('training')},'View workout progress');
 summary.append(date,el('h2','',days[S.day]+' · '+dayName(S.day)),meter);
 const b=btn(routine.length?(S.nxSessions?.[key()]?.status==='paused'?'Resume workout ▸':'Start workout ▸'):'View week ▸',()=>{if(routine.length)guidedWorkout();else{sub.training='Week';go('training')}},'mini-cta');
 if(routine.length)b.prepend(actionSeal('workout'));
 const emblem=el('img','workout-emblem');emblem.src='nav1.jpg';emblem.alt='';
 c.append(emblem,summary,b);shell.append(c,cardioUI.homeGlance(()=>{sub.training='Cardio';go('training')}),homeNutrition(trackers));
 shell.append(nextMealCard());
 shell.append(foodScanner());
 const links=el('div','dashboard-links');links.append(btn('Plan week',planWeek),btn('Theme Studio',studio),...(window.ChamberNative?[btn('Friends',openFriends)]:[]),btn('My plan & tools',()=>openSection('Tools')));shell.append(links)
}
function tabs(items){const e=el('div','rb-tabs');for(const t of new Set([...items,'Tools'])){const b=btn(t,()=>{openSection(t)},sub[page]===t?'rb-selected':'');b.setAttribute('aria-pressed',String(sub[page]===t));e.append(b)}shell.append(e)}
function weekControl(){let row=el('div','rb-row rb-between');row.append(el('small','','Program week'),btn('‹',()=>{navigateTrainingDay(Math.max(1,S.week-1),S.day)}));const w=el('input');w.type='number';w.min=1;w.step=1;w.value=S.week;w.setAttribute('aria-label','Program week');w.onchange=()=>{if(Number.isSafeInteger(+w.value)&&+w.value>0){navigateTrainingDay(+w.value,S.day)}};row.append(w,btn('›',()=>{navigateTrainingDay(S.week+1,S.day)}));shell.append(row)}
function dayControl(){const row=el('div','rb-week');days.forEach((d,i)=>{const b=btn('',()=>navigateTrainingDay(S.week,i),i===S.day?'rb-selected':'');b.append(el('strong','',d.slice(0,3).toUpperCase()),el('div','',dayRoutine(i).length?dayName(i).split(' ').at(-1):'Rest'));row.append(b)});shell.append(row)}
const anatomyNames = {
 'lower back':'Back','middle back':'Back',lats:'Back',traps:'Back',
 quadriceps:'Quads',abdominals:'Core','shoulders':'Shoulders'
};
function muscleGroups(name) {
 const detail = movementDetails[movementId(name)];
 if(detail) {
   const groups = [...detail.primary,...detail.secondary].map(group => anatomyNames[group] || group[0].toUpperCase()+group.slice(1));
   if(/reverse fly/i.test(name)) groups[0]='Rear delts';
   return [...new Set(groups)];
 }
 const n=String(name).toLowerCase();if(/close.?grip|skull|tricep|pushdown|dip/.test(n))return ['Triceps','chest'];if(/bench|chest|pec|push.?up|incline.*press/.test(n))return ['Chest','triceps'];if(/deadlift|\brdl\b|hamstring|leg curl/.test(n))return ['Hamstrings','glutes','back'];if(/squat|lunge|leg press|step.?up/.test(n))return ['Quads','glutes'];if(/hip thrust|glute|bridge/.test(n))return ['Glutes','hamstrings'];if(/calf/.test(n))return ['Calves'];if(/row|pull.?up|pulldown|chin.?up/.test(n))return ['Back','biceps'];if(/reverse fly|face pull/.test(n))return ['Rear delts','back'];if(/shoulder|lateral|overhead|front raise/.test(n))return ['Shoulders'];if(/curl/.test(n))return ['Biceps'];if(/plank|crunch|abdominal|sit.?up/.test(n))return ['Core'];return []}
function muscleDiagram(name, view){
 const primary=muscleGroups(name)[0],tile={Chest:0,Back:1,Shoulders:3,Biceps:4}[primary];
 if(tile!=null && !view){const im=el('img','anatomy');im.src=artURL('art/anatomy-'+tile+'.webp');im.alt=primary+' muscles highlighted';return im}
 const secondary=muscleGroups(name).slice(1).map(x=>x.toLowerCase());
 const rear=view?view==='Back':['Back','Triceps','Glutes','Hamstrings','Rear delts','Calves'].includes(primary),wrap=el('div','nx-muscle');
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 100 151');wrap.setAttribute('role','img');wrap.setAttribute('aria-label',primary?primary+' highlighted':'Custom exercise');
 const draw=(d,group,mirror=false)=>{const p=document.createElementNS(svg.namespaceURI,'path');p.setAttribute('d',d);p.setAttribute('fill',group===primary?'#ff713c':secondary.includes(group.toLowerCase())?'#f4bd5c':'#8799ae');p.setAttribute('stroke','#333b48');p.setAttribute('stroke-width','1');if(mirror)p.setAttribute('transform','translate(100 0) scale(-1 1)');svg.append(p)};
 draw('M43 8 Q45 1 51 2 Q59 2 59 11 L56 19 L52 23 L47 21 L43 15Z','Head');
 for(const m of [false,true]){
 draw('M47 20 L50 23 L50 30 L45 35 L33 32 L39 27 L45 25Z','Neck',m);
 draw('M33 30 Q22 30 22 44 L26 48 Q34 44 37 35Z',rear?'Rear delts':'Shoulders',m);
 draw(rear?'M33 33 L49 26 L50 47 L43 58 L37 48Z':'M36 34 Q43 31 49 34 L49 45 Q45 52 33 47Z',rear?'Back':'Chest',m);
 draw('M33 47 Q39 52 46 51 L48 65 L42 75 L37 69 L34 57Z',rear?'Back':'Core',m);
 draw('M45 51 L50 47 L50 74 L45 75 L42 68Z',rear?'Back':'Core',m);
 draw('M23 44 L29 45 Q32 53 25 62 L21 67 L19 64 Q18 54 23 44Z',rear?'Triceps':'Biceps',m);
 draw('M29 44 L33 44 Q34 52 29 60 L25 64 L24 60Z',rear?'Triceps':'Biceps',m);
 draw('M19 65 L26 62 Q26 72 21 81 L17 92 L13 91 L15 77Z','Forearms',m);
 draw('M13 89 L18 92 L17 98 L14 103 L12 102 L12 97 L10 100 L10 95Z','Hand',m);
 draw('M38 68 L46 73 L50 72 L50 87 Q44 94 35 84Z',rear?'Glutes':'Hips',m);
 draw('M35 83 Q42 88 47 88 L42 111 L38 117 L35 111 Q33 97 35 83Z',rear?'Hamstrings':'Quads',m);
 draw('M47 87 L50 84 L48 101 Q47 110 42 116 L40 111Z',rear?'Hamstrings':'Quads',m);
 draw('M35 112 Q39 118 43 113 L42 121 L37 122Z','Knee',m);
 draw('M36 120 L40 121 Q43 127 39 136 L36 145 L33 145 L34 136 Q31 128 36 120Z',rear?'Calves':'Shins',m);
 draw('M40 121 L43 118 Q46 128 40 137 L37 144 L37 136Z',rear?'Calves':'Shins',m);
 draw('M33 143 L38 143 L38 149 L29 150 L27 148Z','Foot',m)
 }wrap.append(svg);return wrap
}
function preferredLiftUnit(){return (S.liftUnit19||S.units16?.weight)==='kg'?'kg':'lb'}
function startingPounds(text){
 const match=String(text||'').match(/\d+(?:\.\d+)?/);
 return match?Number(match[0])*(/\bkg\b/i.test(text)?1/.45359237:1):0;
}
function setsDialog(i,r,onSaved){
 const {a,d}=dialog(r[0]+' · Sets'),quick=el('div','rb-row'),units=el('select');
 units.setAttribute('aria-label','Weight unit');units.add(new Option('Pounds','lb'));units.add(new Option('Kilograms','kg'));units.value=preferredLiftUnit();
 const factor=()=>units.value==='kg'?.45359237:1,display=n=>Number((n*factor()).toFixed(3));
 const sets=(log()['sets19_'+i]||[]).map(x=>({...x}));
 if(!sets.length)for(let n=0;n<(parseInt(r[1])||3);n++)sets.push({w:null,r:null});
 let current=sets[0]?.w??startingPounds(log()['lift'+i]||r[2]);
 const val=el('b'),rows=el('div');
 function shift(delta){current=Math.max(0,current+delta/factor());sets[0].w=current;redraw()}
 quick.append(el('small','','Quick weight'),btn('−5',()=>shift(-5)),val,btn('+5',()=>shift(5)),units);a.append(quick);
 function redraw(){
   rows.replaceChildren();val.textContent=display(current)+' '+units.value;
   sets.forEach((set,j)=>{
     const line=el('div','rb-row');line.append(el('small','','Set '+(j+1)));
     for(const [key,title] of [['w','Weight ('+units.value+')'],['r','Reps']]){
       const label=el('label','',title),input=el('input');input.type='number';input.min=0;input.step=key==='w'?'any':'1';
       input.value=set[key]==null?'':key==='w'?display(set.w):set.r;
       input.oninput=()=>{set[key]=input.value===''?null:Math.max(0,input.valueAsNumber)/(key==='w'?factor():1);
         if(j===0&&key==='w'){current=set.w??0;val.textContent=display(current)+' '+units.value}};
       label.append(input);line.append(label);
     }
     rows.append(line);
   });
 }
 units.onchange=()=>{S.liftUnit19=units.value;save();redraw()};
 redraw();
 a.append(rows,btn('Add set',()=>{sets.push({w:null,r:null});redraw()}),btn('Save sets',()=>{
   const rec=log();rec['sets19_'+i]=sets;
   const valid=sets.filter(x=>x.w!=null&&x.r!=null);
   markExerciseDone(rec,i,valid.filter(x=>x.r>0).length>=(parseInt(r[1])||3));
   if(valid.length){const best=valid.reduce((x,y)=>x.w>=y.w?x:y);rec['lift'+i]=best.w+' x '+best.r+' x '+valid.length}
   else if(sets.some(x=>x.w!=null))rec['lift'+i]=String(sets.find(x=>x.w!=null).w);
   else delete rec['lift'+i];
   save();d.remove();onSaved();
 }),btn('Advanced set / unit tools',()=>{d.remove();legacy('daily')}));
}
function editToday(action,index,row) {
 const id=key(),previous=log(),current=dayRoutine(S.day);
 const record={...previous},list=current.map(r=>[...r]),removed=[...(record.removedExercises14||[])];
 const oldSession=S.nxSessions?.[id],session=oldSession?structuredClone(oldSession):null;
 let insert=action!=='remove',saved;
 if(action==='restore'){
   saved=removed.pop();if(!saved)return false;
   index=Math.min(saved.index,list.length);row=saved.row;
 }
 // Log and session fields use row indices. Move every sibling together with its exercise.
 const newIndex=i=>i<index?i:insert?i+1:i===index?-1:i-1;
 const fields=Object.entries(previous).filter(([key])=>/^(done|lift|sets19_|checkedAt33_|checkedDate45_)\d+$/.test(key));
 const stash={};
 for(const [field] of fields)delete record[field];
 for(const [field,value] of fields){
   const [,prefix,number]=field.match(/^(done|lift|sets19_|checkedAt33_|checkedDate45_)(\d+)$/),to=newIndex(Number(number));
   if(to<0)stash[prefix]=value;else record[prefix+to]=value;
 }
 if(insert){list.splice(index,0,row);for(const [prefix,value] of Object.entries(saved?.fields||{}))record[prefix+index]=value;}
 else removed.push({index,row:list.splice(index,1)[0],fields:stash,draft:session?.drafts?.[index]});
 if(session){
   const drafts={};
   for(const [i,value] of Object.entries(session.drafts||{})){const to=newIndex(+i);if(to>=0)drafts[to]=value;}
   if(saved?.draft)drafts[index]=saved.draft;
   session.drafts=drafts;session.names=list.map(r=>r[0]);
   const focus=newIndex(session.index||0);
   session.index=Math.max(0,Math.min((focus<0?index:focus),list.length-1));
   if(action==='add'&&session.status==='finished'){session.status='paused';session.restLeft=0;session.index=index;}
   S.nxSessions[id]=session;
 }
 record.workout14=list;
 if(removed.length)record.removedExercises14=removed;else delete record.removedExercises14;
 S.logs[id]=record;
 if(save()){render();return true;}
 S.logs[id]=previous;if(oldSession)S.nxSessions[id]=oldSession;
 return false;
}
function exerciseDayGroups(title, routineGroups){
 const upper=['Chest','Back','Shoulders','Biceps','Triceps'],lower=['Legs','Glutes'];
 const focus=new Set();
 const add=(pattern,groups)=>{if(pattern.test(title))groups.forEach(group=>focus.add(group));};
 add(/full[ -]?body|total[ -]?body/i,[...upper,...lower,'Core']);
 add(/upper/i,upper);
 add(/lower|legs?|quads?|hamstrings?|calves/i,lower);
 add(/push/i,['Chest','Shoulders','Triceps']);
 add(/pull/i,['Back','Biceps']);
 add(/\barms?\b/i,['Biceps','Triceps']);
 add(/abs|abdominals?/i,['Core']);
 add(/rest|recovery/i,['Mobility','Cardio']);
 add(/conditioning|endurance/i,['Cardio']);
 for(const group of [...upper,...lower,'Core','Cardio','Mobility']){
   if(title.toLowerCase().includes(group.toLowerCase().replace(/s$/,'')))focus.add(group);
 }
 return focus.size?focus:new Set(routineGroups.filter(group=>group&&group!=='Custom'));
}
function addToday(){
 const {d,a}=dialog('Add exercise'),form=el('form','today-editor');
 const normalize=value=>value.toLowerCase().replace(/\bdb\b/g,'dumbbell').replace(/\bbb\b/g,'barbell').replace(/[-–]/g,' ').trim().replace(/\s+/g,' ');
 const library=window.nexusExerciseCatalog(),catalog=new Map(library.map(x=>[normalize(x.name),x]));
 const routine=dayRoutine(S.day),scheduled=new Set(routine.map(r=>normalize(r[0])));
 const groupFor=name=>{
   const primary=muscleGroups(name)[0];
   if(['Quads','Hamstrings','Calves','Adductors','Abductors'].includes(primary))return 'Legs';
   return primary==='Rear delts'?'Shoulders':primary||'Custom';
 };
 for(const name of [...window.nexusExerciseChoices(),...routine.map(r=>r[0])]){
   if(!catalog.has(normalize(name)))catalog.set(normalize(name),{name,group:groupFor(name)});
 }
 const title=dayName(S.day),focus=exerciseDayGroups(title,routine.map(r=>catalog.get(normalize(r[0]))?.group));
 const field=(label,control)=>{const item=el('label','',label);item.append(control);form.append(item);};
 const category=el('select');category.add(new Option('Suggested for '+title,'suggested'));category.add(new Option('All exercises','all'));
 const groupNames=[...new Set([...catalog.values()].map(x=>x.group))].sort();
 for(const group of ['Upper body','Lower body',...groupNames])category.add(new Option(group,group));
 field('Exercise category',category);
 const name=el('input');name.type='text';name.placeholder='Search or enter an exercise';name.required=true;name.maxLength=100;field('Exercise name',name);
 const count=el('small','exercise-result-count'),choices=el('div','today-choices');
 count.setAttribute('role','status');choices.setAttribute('role','group');choices.setAttribute('aria-label','Exercise suggestions');form.append(count,choices);
 let chosenName='';
 const suggest=()=>{
   const terms=normalize(name.value).split(' ').filter(Boolean),categoryName=category.value;
   const relevant=x=>focus.has(x.group);
   const matches=[...catalog.values()].filter(x=>{
     const searchText=normalize([x.name,x.group,x.eq].filter(Boolean).join(' '));
     if(!terms.every(term=>searchText.includes(term)))return false;
     if(categoryName==='suggested')return terms.length||!focus.size||relevant(x);
     return categoryName==='all'||window.matchExercise17(x,categoryName);
   });
   const score=x=>(relevant(x)?4:0)+(scheduled.has(normalize(x.name))?0:2)+(window.matchExercise17(x,'Compound lifts')?1:0);
   matches.sort((a,b)=>(categoryName==='suggested'?score(b)-score(a):0)||a.name.localeCompare(b.name));
   count.textContent=matches.length?matches.length+(matches.length===1?' exercise':' exercises'):'No matches. You can add this name as a custom exercise.';
   choices.replaceChildren();choices.scrollTop=0;
   for(const x of matches){
     const pick=btn('',()=>{chosenName=x.name;name.value=x.name;choices.replaceChildren();count.textContent='Selected · '+x.name;sets.focus();});
     pick.append(el('span','',x.name),el('small','',x.group));choices.append(pick);
   }
 };
 category.onchange=()=>{if(name.value===chosenName)name.value='';chosenName='';suggest()};
 const sets=el('input');Object.assign(sets,{type:'number',min:'1',max:'20',value:'3',required:true});field('Sets',sets);
 const reps=el('input');Object.assign(reps,{value:'10',maxLength:40,required:true});field('Reps or duration',reps);
 const status=el('p');status.setAttribute('role','status');
 const submit=el('button','nx-gold','Add to this workout');submit.type='submit';
 form.append(submit,status);a.append(el('p','','Week '+S.week+' · '+days[S.day]+' · '+title),form);name.oninput=suggest;suggest();
 form.onsubmit=e=>{
   e.preventDefault();if(!form.reportValidity())return;
   if(!name.value.trim()||!reps.value.trim()){status.textContent='Enter an exercise and a rep target.';return;}
   if(editToday('add',dayRoutine(S.day).length,[name.value.trim(),sets.value+' × '+reps.value.trim(),'']))d.remove();
   else status.textContent='Unable to save. Free up device storage and try again.';
 };
}
function removeToday(index,row){
 const {d,a}=dialog('Remove exercise?');
 a.append(el('p','',row[0]+' will be removed from '+days[S.day]+' in week '+S.week+'. You can restore it from this list.'));
 const status=el('p');status.setAttribute('role','status');
 a.append(btn('Remove from this workout',()=>{if(editToday('remove',index))d.remove();else status.textContent='Unable to save the change.'},'nx-gold'),btn('Keep exercise',()=>d.remove()),status);
}

const workoutField32 = key => /^(?:done|lift|sets19_|checkedAt33_|checkedDate45_)\d+$/.test(key) ||
 ['workout14','workoutName32','removedExercises14','workoutXpEarned50','workoutHistoryName52'].includes(key);
function trainingConfig(){
 const config=structuredClone(S.trainingPlans32||{plans:{},days:{},weeks:{},periods:[]});
 // Older exports stored alternating day names and exercise text in the routine editor.
 const legacy=S.templates11||[],imported=config.importedTemplates||0;
 for(let i=imported;i<legacy.length;i++){
   const source=legacy[i];if(!source?.name)continue;
   const r=days.map((_,d)=>source.r?.[d]??String(source.values?.[d*2+1]||'').split('\n')
     .filter(line=>line.trim()).map(line=>{const [name='',sets='',weight='']=line.split('|').map(v=>v.trim());return [name,sets,weight]}));
   const n=days.map((_,d)=>source.n?.[d]||source.values?.[d*2]||(r[d].length?'Training':'Rest'));
   config.plans['template-'+i]={...source,r,n};
 }
 config.importedTemplates=legacy.length;
 return config;
}
function assignTrainingPlan(config,scope,id,week,day){
 if(scope==='day'){
   if(id)config.days[week+'-'+day]=id;else delete config.days[week+'-'+day];
 }else if(scope==='week'){
   if(id)config.weeks[week]=id;else delete config.weeks[week];
 }else if(scope==='default'){
   config.defaultId=id||'program';
   if(config.periods.some(p=>p.week<=week)){
     config.periods=[...config.periods.filter(p=>p.week!==week),{week,value:config.defaultId}];
   }
 }
 else if(scope==='period')config.periods=[...config.periods.filter(p=>p.week!==week),{week,value:id}];
}
function saveTrainingConfig(config,week,editDay,selectedDay=S.day){
 const previous=[S.trainingPlans32,S.logs,S.nxSessions,S.week,S.day,S.browsingDay40,S.programWeeks45];
 const logs={...S.logs},sessions={...S.nxSessions};
 for(const key of new Set([...Object.keys(logs),...Object.keys(sessions)])){
   if(!/^\d+-[0-6]$/.test(key))continue;
   const [w,d]=key.split('-').map(Number),record=logs[key]||{};
   const before=scheduledPlanId(w,d),after=scheduledPlanId(w,d,config);
   const fields=Object.fromEntries(Object.entries(record).filter(([key])=>workoutField32(key)));
   const hasWork=Object.keys(fields).length||sessions[key];
   if(!hasWork && !record.savedWorkouts32)continue;
   const changedRows=before===after && config.plans[after] &&
     JSON.stringify(config.plans[after].r[d])!==JSON.stringify(S.trainingPlans32?.plans[before]?.r[d]);
   if(before===after&&!changedRows)continue;
   const oldRows=dayRoutine(d,w),oldName=dayName(d,w);
   const archived={...record.savedWorkouts32};
   const historical=w<week || (w===week && d<editDay);
   if(historical && hasWork && (before==='program'||config.plans[before])){
     logs[key]={...record,workout14:oldRows,workoutName32:oldName};
     if(before!==after)config.days[key]=before;
     continue;
   }
   const clean={...record};
   for(const name of Object.keys(fields))delete clean[name];
   if(before!==after){
     if(hasWork)archived[before]={fields:{...fields,workout14:oldRows,workoutName32:oldName},session:sessions[key]};
     const restored=archived[after];Object.assign(clean,restored?.fields);delete archived[after];
     if(restored?.session)sessions[key]=restored.session;else delete sessions[key];
   }else{
     // Move index-based records with their exercise when editing a logged workout.
     if(record.workoutXpEarned50)clean.workoutXpEarned50=true;
     if(record.workoutHistoryName52)clean.workoutHistoryName52=record.workoutHistoryName52;
     const next=config.plans[after].r[d],used=new Set(),removed=[...(record.removedExercises14||[])];
     const drafts={};let focus=0;
     oldRows.forEach((row,i)=>{
       const j=next.findIndex((r,n)=>!used.has(n)&&r[0].toLowerCase()===row[0].toLowerCase());
       const values={};
       for(const prefix of ['done','lift','sets19_','checkedAt33_','checkedDate45_'])if(fields[prefix+i]!=null)values[prefix]=fields[prefix+i];
       const draft=sessions[key]?.drafts?.[i];
       if(j<0){if(Object.keys(values).length||draft)removed.push({index:i,row,fields:values,draft});return}
       used.add(j);
       for(const [prefix,value] of Object.entries(values))clean[prefix+j]=value;
       if(draft)drafts[j]=draft;
       if(i===sessions[key]?.index)focus=j;
     });
     if(removed.length)clean.removedExercises14=removed;
     if(sessions[key])sessions[key]={...sessions[key],names:next.map(r=>r[0]),index:focus,drafts};
   }
   logs[key]={...clean,savedWorkouts32:archived};
 }
 Object.assign(S,{trainingPlans32:config,logs,nxSessions:sessions,week,day:selectedDay,browsingDay40:{week,day:selectedDay,date:new Date().toDateString()}});
 rememberProgramWeek(week);
 if(save())return true;
 [S.trainingPlans32,S.logs,S.nxSessions,S.week,S.day,S.browsingDay40,S.programWeeks45]=previous;return false;
}
function renameWorkoutDay(week,day){
 const slot=week+'-'+day,{a,d}=dialog('Rename '+days[day]+' workout');
 const form=el('form','tracker-form'),label=el('label','','Workout name'),name=el('input');
 name.value=dayName(day,week);name.maxLength=40;name.required=true;label.append(name);
 const status=el('p','rb-note');status.setAttribute('role','status');
 const submit=el('button','nx-gold','Save name');submit.type='submit';
 form.append(el('p','','Week '+week+' · '+days[day]),label,status,submit);a.append(form);
 form.onsubmit=event=>{
   event.preventDefault();
   if(!name.value.trim()){status.textContent='Enter a workout name.';name.focus();return}
   const previous=S.trainingPlans32,config=trainingConfig();
   config.labels={...config.labels,[slot]:name.value.trim()};
   S.trainingPlans32=config;
   if(!save()){S.trainingPlans32=previous;status.textContent='Could not save the workout name.';return}
   d.remove();render();
 };
}
function deleteTrainingPlan(id){
 const config=trainingConfig(),plan=config.plans[id];
 if(id==='program'||!plan)return false;
 for(const [slot,session] of Object.entries(S.nxSessions||{})){
   const [week,day]=slot.split('-').map(Number);
   if(session?.status==='active'&&scheduledPlanId(week,day)===id){
     alert('Pause or finish the running workout on '+days[day]+' in week '+week+' before deleting '+plan.name+'.');return false;
   }
 }
 if(!confirm('Delete “'+plan.name+'”? Days assigned to it will use their next scheduled plan. Logged workouts and XP will be kept.'))return false;
 for(const slot of Object.keys(config.labels||{})){
   const [week,day]=slot.split('-').map(Number);
   if(scheduledPlanId(week,day,config)===id)delete config.labels[slot];
 }
 for(const assignments of [config.days,config.weeks]){
   for(const [slot,assigned] of Object.entries(assignments))if(assigned===id)delete assignments[slot];
 }
 config.periods=config.periods.filter(period=>period.value!==id);
 if(config.defaultId===id)config.defaultId='program';
 (config.deletedPlanNames??={})[id]=plan.name;
 delete config.plans[id];
 // Legacy template IDs use array positions. Keep the other templates at their original indices.
 const templates=S.templates11,legacy=/^template-(\d+)$/.exec(id);
 if(legacy&&templates?.[+legacy[1]])S.templates11=templates.map((item,index)=>index===+legacy[1]?null:item);
 if(!saveTrainingConfig(config,S.week,S.day)){
   S.templates11=templates;alert('Could not save the deletion. Your plan is still available.');return false;
 }
 const oldPicker=q('#routineList11');if(oldPicker)oldPicker.innerHTML=workoutTemplateOptions();
 return true;
}
function planSwitcher(){
 const id=scheduledPlanId(S.week,S.day),name=S.trainingPlans32?.plans?.[id]?.name||'Original program';
 return btn('Workout plan · '+name,function openPlans(){
   const {a,d}=dialog('Workout plans'),form=el('div','meal-editor'),config=trainingConfig();
   const plans=el('select'),scope=el('select'),week=el('input'),day=el('select'),note=el('p');
   for(const [id,p] of Object.entries(config.plans))plans.add(new Option(p.name,id));
   plans.add(new Option('Original program','program'));plans.value=id;
   for(const [v,label] of [['day','This day'],['week','This week'],['default','Default plan']])scope.add(new Option(label,v));
   scope.value='week';
   Object.assign(week,{type:'number',min:1,step:1,value:S.week,required:true});
   days.forEach((name,i)=>day.add(new Option(name,i)));day.value=S.day;
   mealField(form,'Workout plan',plans);mealField(form,'Apply to',scope);
   const weekLabel=mealField(form,'Program week',week).parentElement,dayLabel=mealField(form,'Workout day',day).parentElement;
   const dayNameField=el('input');dayNameField.maxLength=40;
   mealField(form,'Day name (optional)',dayNameField);
   const readDayName=()=>{dayNameField.value=config.labels?.[week.value+'-'+day.value]||'';dayNameField.placeholder=dayName(+day.value,+week.value)};
   const remove=btn('Delete selected plan',()=>{
     if(deleteTrainingPlan(plans.value)){d.remove();render();openPlans()}
   });
   function showDelete(){remove.hidden=!config.plans[plans.value]}
   let explicitChoice=false;plans.onchange=()=>{explicitChoice=true;showDelete()};
   function targetChanged(){
     readDayName();
     const w=scope.value==='default'?S.week:+week.value,dd=scope.value==='day'?+day.value:S.day;
     const assigned=scope.value==='default'?config.defaultId||'program':scheduledPlanId(w,dd,config);
     if(!explicitChoice)plans.value=assigned;showDelete();
     note.textContent='Current plan · '+(config.plans[assigned]?.name||'Original program')+(scope.value==='week'?' · Day assignments take priority.':'');
   }
   week.oninput=day.onchange=targetChanged;readDayName();
   const inherit=btn('Use inherited plan',()=>apply(''));
   function refresh(){weekLabel.hidden=scope.value==='default';dayLabel.hidden=scope.value!=='day';dayNameField.parentElement.hidden=scope.value!=='day';inherit.hidden=scope.value==='default';
    targetChanged();}
   function apply(value){
     if(scope.value!=='default'&&!week.reportValidity())return;
     const w=scope.value==='default'?S.week:+week.value,dd=scope.value==='day'?+day.value:S.day;
     const next=trainingConfig();assignTrainingPlan(next,scope.value,value,w,dd);
     if(scope.value==='day'){
       const labels=next.labels??={},key=w+'-'+dd;
       if(value && dayNameField.value.trim())labels[key]=dayNameField.value.trim();else delete labels[key];
     }
     if(!saveTrainingConfig(next,w,scope.value==='day'?dd:0,scope.value==='day'?dd:S.day)){note.textContent='Could not save the plan.';return}
     d.remove();render();
   }
   scope.onchange=refresh;refresh();form.append(note,btn('Apply plan',()=>apply(plans.value),'nx-gold'),inherit,
    btn('Edit current plan',()=>customWorkoutPlan(true)),btn('Create workout plan',()=>customWorkoutPlan()),remove);a.append(form);
 },'rb-toolslink');
}
function customWorkoutPlan(editActive=false) {
 editActive=editActive===true;
 const {d,a}=dialog('Create workout plan'),form=el('form','custom-plan-form tracker-form');
 const title=el('input');title.required=true;title.maxLength=70;title.placeholder='Workout plan name';
 const day=el('select'),dayTitle=el('input'),list=el('div','plan-exercise-rows'),status=el('p','rb-note');
 day.setAttribute('aria-label','Plan day');days.forEach((name,i)=>day.add(new Option(name,i)));
 dayTitle.maxLength=40;dayTitle.placeholder='e.g. Upper body';
 function field(label,input){const wrap=el('label','',label);wrap.append(input);return wrap;}
 const rows=days.map(()=>[]),names=days.map(()=>''),preferences=days.map(()=>({}));
 const loadUnit=el('select');loadUnit.setAttribute('aria-label','Starting weight unit');
 loadUnit.add(new Option('Pounds','lb'));loadUnit.add(new Option('Kilograms','kg'));loadUnit.value=preferredLiftUnit();
 const catalog=el('datalist');catalog.id='plan-exercise-library';
 window.nexusExerciseChoices().forEach(name=>catalog.append(new Option(name)));
 const overview=el('p','plan-week-summary');overview.setAttribute('aria-live','polite');
 function summarize(){
   const active=days.filter((_,i)=>rows[i].length).map(d=>d.slice(0,3));
   overview.textContent=active.length?'Training days · '+active.join(', '):'Choose your first training day. Other days are rest days.';
 }
 function drawDay(){
   const i=+day.value;dayTitle.value=names[i];list.replaceChildren();summarize();
   focus.value=preferences[i].focus||focus.options[0].value;
   equipment.value=preferences[i].equipment||equipment.options[0].value;suggest();
   rows[i].forEach((row,j)=>{
     const line=el('div','plan-exercise'),exercise=el('input'),sets=el('input'),load=el('input');
     for(const [n,control,label,limit] of [[0,exercise,'Exercise name',90],[1,sets,'Sets and reps',45],[2,load,'Starting weight ('+loadUnit.value+', optional)',40]]){
       control.value=row[n];control.maxLength=limit;control.setAttribute('aria-label',label);
       control.placeholder=label;control.oninput=()=>{row[n]=control.value};
     }
     exercise.setAttribute('list',catalog.id);exercise.placeholder='Search or enter an exercise';
     const remove=btn('Remove',()=>{rows[i].splice(j,1);drawDay()});remove.type='button';
     line.append(exercise,sets,load,remove);list.append(line);
   });
   if(!rows[i].length)list.append(el('p','rb-note','Rest day'));
 }
 loadUnit.onchange=()=>{const previous=loadUnit.value==='kg'?'lb':'kg';for(const items of rows)for(const row of items)if(/^\d+(?:\.\d+)?$/.test(row[2].trim()))row[2]=row[2].trim()+' '+previous;drawDay()};
 day.onchange=drawDay;dayTitle.oninput=()=>{names[+day.value]=dayTitle.value};
 const add=btn('Add exercise',()=>{rows[+day.value].push(['','3 × 10','']);drawDay();list.lastElementChild?.querySelector('input')?.focus()});
 add.type='button';status.setAttribute('role','status');
 // Start after recorded training so existing exercise indices, sets and completions keep their meaning.
 const weeks=Object.entries(S.logs||{}).filter(([,entry])=>Object.keys(entry).some(k=>/^(done\d|lift\d|sets19_|workout14|removedExercises14)/.test(k)))
   .map(([key])=>Number(key.split('-')[0])).filter(Number.isSafeInteger);
 const first=Math.max(S.week,1,...weeks.map(w=>w+1));
 const week=el('input');Object.assign(week,{type:'number',min:first,step:1,value:first,required:true});
 const saved=el('select');saved.setAttribute('aria-label','Start from a saved plan');
 saved.add(new Option('Blank weekly plan',''));
 const savedPlans=Object.values(trainingConfig().plans);savedPlans.forEach((plan,i)=>saved.add(new Option(plan.name,i)));
 saved.onchange=()=>{
   const template=savedPlans[saved.value];
   days.forEach((_,i)=>{
     const values=template?.values, lines=values?.[i*2+1]||'';
     preferences[i]={...template?.preferences?.[i]};names[i]=template?.n?.[i]||values?.[i*2]||'';
     rows[i]=template?.r?.[i]?.map(r=>[r[0]||'',r[1]||'',r[2]||''])||
       lines.split('\n').filter(line=>line.trim()).map(line=>{const [n='',sets='',weight='']=line.split('|').map(x=>x.trim());return [n,sets,weight]});
   });
   title.value=template?.name||'';drawDay();
 };
 const config=trainingConfig(),active=scheduledPlanId(S.week,S.day);
 const scope=el('select');
 for(const [v,label] of [['period','From this week forward'],['day','One day'],['week','One week'],['default','Default plan'],['library','Save without scheduling']])scope.add(new Option(label,v));
 const mode=el('select');mode.add(new Option('Create another plan','new'));mode.add(new Option('Edit current plan','edit'));
 let original;
 function loadMode(){
   editActive=mode.value==='edit';week.min=1;week.value=editActive?S.week:first;
   const update=scope.querySelector('[value="update"]');
   if(update)update.remove();
   if(editActive && active!=='program')scope.add(new Option('Update saved plan everywhere it is assigned','update'));
   scope.value=editActive?(active==='program'?(config.days[key()]?'day':'week'):'update'):'period';day.value=editActive?S.day:0;
   title.value=editActive?(config.plans[active]?.name||'My workout plan'):'';
   days.forEach((_,i)=>{preferences[i]=editActive?{...config.plans[active]?.preferences?.[i]}:{};rows[i]=editActive?structuredClone(config.plans[active]?.r[i]??dayRoutine(i)):[];names[i]=editActive?(config.plans[active]?.n[i]??dayName(i)):'';});
   original={name:title.value,names:[...names],exercises:JSON.stringify(rows),preferences:JSON.stringify(preferences)};
   drawDay();
 }
 mode.value=editActive?'edit':'new';mode.onchange=loadMode;
 const focus=el('select'),equipment=el('select'),picks=el('div','today-choices'),library=window.nexusExerciseCatalog();
 for(const group of [...new Set(library.map(x=>x.group))].sort())focus.add(new Option(group,group));
 for(const item of [...new Set(library.map(x=>x.eq).filter(Boolean))].sort())equipment.add(new Option(item,item));
 function suggest(){
   picks.replaceChildren();const items=library.filter(x=>x.group===focus.value&&x.eq===equipment.value);
   for(const item of items)picks.append(btn(item.name,()=>{if(!rows[+day.value].some(r=>r[0]===item.name))rows[+day.value].push([item.name,'3 × 10','']);drawDay();}));
   if(!items.length)picks.append(el('small','','No exercises match this equipment and focus.'));
 }
 focus.onchange=equipment.onchange=()=>{preferences[+day.value]={focus:focus.value,equipment:equipment.value};suggest()};
 const suggestions=el('details');suggestions.append(el('summary','','Choose exercises by focus and equipment'),field('Training focus',focus),field('Available equipment',equipment),picks);
 const submit=el('button','nx-gold','Save and use plan');submit.type='submit';
 const scheduling=el('details','plan-scheduling');
 scheduling.append(el('summary','','Plan options · starts in week '+first),field('Apply plan to',scope),field('Start in program week',week),field('Starting weights',loadUnit));
 const showScope=()=>{scheduling.firstElementChild.textContent='Schedule · '+scope.selectedOptions[0].textContent;
  week.parentElement.hidden=['library','default','update'].includes(scope.value);submit.textContent=scope.value==='library'?'Save plan':'Save and use plan';};
 week.oninput=scope.onchange=showScope;
 form.append(field('Plan action',mode),field('Plan name',title));
 if(saved.options.length>1){const reuse=el('details');reuse.append(el('summary','','Use a saved plan'),saved);form.append(reuse);}
 form.append(field('Day',day),field('Day name',dayTitle),suggestions,list,add,overview,scheduling,catalog,status,submit);
 form.onsubmit=e=>{
   e.preventDefault();if(!form.reportValidity())return;
   const start=+week.value,planName=title.value.trim();
   if(!planName||!Number.isSafeInteger(start)||start<1){status.textContent='Enter a plan name and a valid start week.';return;}
   const clean=rows.map(dayRows=>dayRows.map(row=>row.map(v=>v.trim())));
   const missing=clean.findIndex(dayRows=>dayRows.some(row=>!row[0]||!row[1]));
   if(missing>=0){day.value=missing;drawDay();status.textContent='Enter an exercise name and sets and reps for '+days[missing]+'.';return;}
   if(!clean.some(r=>r.length)){status.textContent='Add at least one exercise to your week.';return;}
   for(const routine of clean)for(const row of routine)if(/^\d+(?:\.\d+)?$/.test(row[2]))row[2]+=' '+loadUnit.value;
   const titles=names.map((n,i)=>n.trim()||(clean[i].length?'Training':'Rest'));
   const next=trainingConfig(),update=editActive&&scope.value==='update';
   const renamed=names.map((name,i)=>name.trim()!==original.names[i].trim()?i:-1).filter(i=>i>=0);
   const scopedDays=scope.value==='day'?renamed.filter(i=>i===+day.value):renamed;
   // A name edit scoped to the current week/day belongs to the existing logged slot.
   if(editActive&&start===S.week&&['day','week'].includes(scope.value)&&scopedDays.length
     &&planName===original.name&&JSON.stringify(rows)===original.exercises
     &&JSON.stringify(preferences)===original.preferences){
     next.labels={...next.labels};
     for(const i of scopedDays)next.labels[start+'-'+i]=titles[i];
     if(!saveTrainingConfig(next,start,0,scope.value==='day'?+day.value:S.day)){status.textContent='Could not save the workout name.';return}
     d.remove();openSection('Week');return;
   }
   const id=update?active:(crypto.randomUUID?.()||'plan-'+Date.now());
   let savedName=planName;
   if(!update && Object.values(next.plans).some(p=>p.name===planName)){
     const suffix=scope.value==='day'?days[+day.value]+' · Week '+start:scope.value==='week'?'Week '+start:'Copy';
     savedName=planName+' · '+suffix;
     let n=2;while(Object.values(next.plans).some(p=>p.name===savedName))savedName=planName+' · '+suffix+' '+n++;
   }
   const template={name:savedName,r:clean,n:titles,preferences,values:titles.flatMap((n,i)=>[n,clean[i].map(r=>r.join(' | ')).join('\n')])};
   next.plans[id]=template;
   if(!update && scope.value!=='library')assignTrainingPlan(next,scope.value,id,start,+day.value);
   if(!saveTrainingConfig(next,scope.value==='library'||scope.value==='default'?S.week:start,scope.value==='day'?+day.value:0,scope.value==='day'?+day.value:S.day)){
     status.textContent='Unable to save the plan. Try again.';return;
   }
   d.remove();openSection('Week');
 };
 loadMode();showScope();mode.onchange=()=>{loadMode();showScope()};a.append(form);
}

// Estimate a checked exercise from its prescription. A logged set supplies its actual reps.
function completedMinutes(row,sets,restOverride){
 const text=String(row[1]||'').toLowerCase();
 const prescription=text.match(/^(?:(\d+)\s*[x×]\s*)?(\d+(?:\.\d+)?)(?:\s*[-–]\s*(\d+(?:\.\d+)?))?\s*(min(?:ute)?s?|sec(?:ond)?s?|s\b)?/);
 const logged=Array.isArray(sets)?sets.filter(set=>Number(set?.r)>0):[];
 const count=Math.max(logged.length,prescription?.[1]?+prescription[1]:1);
 const target=prescription?(+prescription[2]+Number(prescription[3]||prescription[2]))/2:10;
 const duration=prescription?.[4];
 const eachSide=/per (?:side|leg|arm)|\/(?:side|leg|arm)/.test(text)?2:1;
 const reps=logged.reduce((sum,set)=>sum+Number(set.r),0)+(count-logged.length)*target;
 const seconds=duration?count*target*(duration.startsWith('min')?60:1):3*eachSide*reps;
 return (seconds+Math.max(0,count-1)*(restOverride??recommendedSetRest(row)))/60;
}
// When a pinned routine repeats on another calendar week, keep the original
// exercises, sets and session before opening a fresh workout for that weekday.
function prepareRepeatedWorkout(){
 const slot=key(),record=S.logs?.[slot],last=record?.workoutCalendar45;
 if(!last)return;
 const date=new Date(),today=chamberDateKey(date);
 date.setDate(date.getDate()+S.day-(date.getDay()+6)%7);
 const selectedDate=chamberDateKey(date);
 if(last>=selectedDate||selectedDate>today||S.nxSessions?.[slot]?.status==='active')return;
 const selections=Object.keys(S.programWeeks45||{}).filter(date=>date<=today).sort();
 const pinnedSince=selections.at(-1);
 if(!pinnedSince||S.programWeeks45[pinnedSince]!==S.week||pinnedSince>last)return;
 const fields=Object.fromEntries(Object.entries(record).filter(([k])=>workoutField32(k)));
 const session=S.nxSessions?.[slot],planId=scheduledPlanId(S.week,S.day);
 fields.workout14??=dayRoutine(S.day).map(row=>[...row]);fields.workoutName32??=dayName(S.day);
 const archived={fields,session,planId,plans:record.savedWorkouts32};
 const next={...record,pastTrainingDays45:{...record.pastTrainingDays45,[last]:archived},workoutCalendar45:selectedDate};
 for(const k of Object.keys(next))if(/^(?:done|lift|sets19_|checkedAt33_|checkedDate45_)\d+$/.test(k))delete next[k];
 delete next.savedWorkouts32;delete next.workoutXpEarned50;delete next.workoutHistoryName52;delete next.removedExercises14;
 S.logs[slot]=next;if(session)delete S.nxSessions[slot];
 if(!save()){S.logs[slot]=record;if(session)S.nxSessions[slot]=session}
}
let checkedCache;
// Checked exercises live in program-week slots. Attribute each one to a single
// local date, even when the same program week stays selected across Mondays.
function checkedWorkoutHistory(){
 const today=chamberDateKey(Date.now());
 if(checkedCache?.revision===chamberSaveRevision&&checkedCache.day===today)return checkedCache.days;
 const byDate=new Map(),anchor=new Date(S.startDate+'T00:00:00');
 for(const [key,record] of Object.entries(S.logs||{})){
   if(!/^\d+-[0-6]$/.test(key)||!record)continue;
   const [week,day]=key.split('-').map(Number);
   for(const {id,fields,session} of savedWorkoutRecords(week,day,record)){
     const dates=new Map();
     const indices=new Set();
     for(const [field,value] of Object.entries(fields)){
       if(/^done\d+$/.test(field)&&value)indices.add(Number(field.slice(4)));
       if(/^sets19_\d+$/.test(field)&&Array.isArray(value)&&value.some(set=>set?.r>0))indices.add(Number(field.slice(7)));
     }
     if(!indices.size)continue;
     const rows=fields.workout14||dayRoutine(day,week);
     for(const i of indices){
       const row=rows[i];if(!row)continue;
       const stamp=fields['checkedAt33_'+i],loggedDate=fields['checkedDate45_'+i];
       const date=new Date(loggedDate?loggedDate+'T00:00:00':stamp||anchor);
       if(!loggedDate&&stamp){
         const selected=chamberCalendarDate(stamp);
         // A check on its scheduled weekday has a recorded completion date.
         if(selected.day!==day)date.setDate(date.getDate()+7*(week-selected.week)+day-selected.day);
       }else if(!loggedDate)date.setDate(date.getDate()+7*(week-1)+day);
       date.setHours(0,0,0,0);
       const start=date.getTime(),reset=S.cardioReset32?.at||0;
       if(!Number.isFinite(start)||(stamp??start)<=reset||start> Date.now())continue;
       let group=dates.get(start);
       if(!group){
         group={id,week,day,name:fields.workoutHistoryName52||fields.workoutName32||dayName(day,week),energyId:session?.energyId,minutes:0,exercises:[],sets:0,planned:rows.length};
         dates.set(start,group);
         if(!byDate.has(start))byDate.set(start,[]);
         byDate.get(start).push(group);
       }
       const sets=fields['sets19_'+i];group.sets+=Array.isArray(sets)?sets.filter(set=>set?.r>0).length:0;
       if(!fields['done'+i])continue;
       group.minutes+=completedMinutes(row,sets,session?.restOverrides?.['exercise:'+row[0]]);
       group.exercises.push(row[0]);
     }
   }
 }
 checkedCache={revision:chamberSaveRevision,day:today,days:byDate};
 return byDate;
}
const cardioUI=ChamberCardio.ui({el,btn,card,checkedWorkoutHistory,weightLb:()=>recent('weight')[0]?.value||S.profile14?.weight||S.personal11?.p0,refresh:()=>draw(),watchUpdated:()=>{if((page==='training'&&sub.training==='Cardio'||page==='progress'&&['Overview','Trends'].includes(sub.progress))&&!tools&&!q('dialog[open],#rb-dialog'))draw();},
 watchLink:start=>{const {week,day}=chamberProgramDate(start);return week>0?{week,day,dayName:days[day]+' · '+dayName(day,week)}:null}});
function workoutCardioLink(){return {week:S.week,day:S.day,planId:scheduledPlanId(S.week,S.day),dayName:days[S.day]+' · '+dayName(S.day)};}
function exerciseTracker(){return cardioUI.exerciseTracker(workoutCardioLink(),()=>openSection('Cardio'));}
window.openExerciseCardio=()=>{
 sub.training='Exercises';go('training');
 const tracker=shell.querySelector('.exercise-cardio-tracker details');
 if(tracker){tracker.open=true;tracker.querySelector('summary').focus();tracker.scrollIntoView({block:'start'});}
};
function clubSchedule(){
 const schedule=card('Training schedule');schedule.classList.add('zc-schedule');
 schedule.append(clubHeading('Weekly schedule','Week '+S.week,programDay));
 const daysRow=el('div','zc-week-grid');
 for(const [i,label] of days.entries()){
   const b=btn('',()=>{navigateTrainingDay(S.week,i)},'zc-week-day');b.setAttribute('aria-label',label+' · '+clubSession(i));
   b.setAttribute('aria-pressed',String(i===S.day));b.dataset.training=String(!!dayRoutine(i).length);
   b.append(el('span','',label.slice(0,3)),el('i'));daysRow.append(b);
 }
 const weekRoutines=days.map((_,i)=>dayRoutine(i)),total=weekRoutines.flat().length;
 const line=btn('',()=>openSection('Week'),'zc-text-btn'),meter=bar(0,total);
 function refresh(){
   const done=weekRoutines.reduce((sum,items,i)=>sum+items.filter((_,j)=>S.logs[S.week+'-'+i]?.['done'+j]).length,0);
   line.textContent=done+' of '+total+' exercises completed';
   meter.firstElementChild.style.width=(total?100*done/total:0)+'%';
 }
 schedule.addEventListener('workoutchange',refresh);
 refresh();schedule.append(daysRow,line,meter);return schedule;
}
function loggedWorkouts(){
 const workouts=[];
 const slots=new Set([...Object.keys(S.logs||{}),...Object.keys(S.nxSessions||{})]);
 for(const slot of slots){
   if(!/^\d+-[0-6]$/.test(slot))continue;
   const [week,day]=slot.split('-').map(Number);
   for(const entry of savedWorkoutRecords(week,day,S.logs[slot]||{})){
     const {fields,session,id,current}=entry,plan=S.trainingPlans32?.plans?.[id];
     const rows=fields.workout14??(current?dayRoutine(day,week):session?.names?.map(name=>[name])??plan?.r?.[day]??[]);
     const complete=rows.length>0&&rows.every((_,i)=>fields['done'+i]);
     const finished=complete||fields.workoutXpEarned50;
     const deleted=S.trainingPlans32?.deletedPlanNames?.[id];
     const hasProgress=fields.workoutHistoryName52||session?.elapsed>0||rows.some((_,i)=>fields['done'+i]||fields['lift'+i]||fields['sets19_'+i]?.some(s=>s?.r>0||s?.w!=null));
     const removedProgress=fields.removedExercises14?.some(r=>r.fields?.done||r.fields?.lift||r.fields?.sets19_?.length);
     if(!finished&&!hasProgress&&!removedProgress&&session?.status!=='finished')continue;
     const name=fields.workoutHistoryName52||(current?dayName(day,week):fields.workoutName32||plan?.n?.[day])||'Workout';
     const date=entry.date||fields.workoutCalendar45||rows.map((_,i)=>fields['checkedDate45_'+i]).filter(Boolean).sort().at(-1)||session?.finishedDate50;
     workouts.push({week,day,id,current,archiveDate:entry.date,name,date,fields,session,rows,finished,plan:plan?.name||deleted||(id==='program'?'Original program':'')});
   }
 }
 return workouts.sort((a,b)=>(b.date||'').localeCompare(a.date||'')||b.week-a.week||b.day-a.day);
}
// Locate the recorded session by its original date and plan, independent of the day on screen.
function storeHistoryChange(entry,changes){
 const {week,day,id,archiveDate}=entry,slot=week+'-'+day;
 const old=S.logs[slot],oldSessions=S.nxSessions,oldIntervals=S.liftingIntervals32;
 const live=[...savedWorkoutRecords(week,day,old||{})].find(r=>r.id===id&&r.date===archiveDate);
 if(!live||(old&&live.fields!==entry.fields)||live.session!==entry.session){
   alert('This workout changed. Reopen it in history to make your correction.');return false;
 }
 if(live.current&&live.session?.status==='active'){alert('Pause the workout timer before changing this entry.');return false}
 const record={...old},sessions={...oldSessions};
 const past=archiveDate?{...record.pastTrainingDays45[archiveDate]}:null;
 const primary=past?past.planId===id:live.current;
 const alternatives={...(past?past.plans:record.savedWorkouts32)};
 if(changes){
   const fields={...live.fields,...changes.fields};
   for(const field of changes.clear)delete fields[field];
   if(!primary)alternatives[id]={...alternatives[id],fields};
   else if(past)past.fields=fields;
   else Object.assign(record,fields);
   if(live.current)for(const field of changes.clear)delete record[field];
 }else{
   delete alternatives[id];
   if(primary&&past){delete past.fields;delete past.session}
   if(live.current){
     // The scheduled routine, its name, and the rest of this day's log stay usable.
     for(const field of Object.keys(record)){
       if(workoutField32(field)&&!['workout14','workoutName32'].includes(field))delete record[field];
     }
     if(!Object.keys(alternatives).length)delete record.workoutCalendar45;
     delete sessions[slot];
   }
   if(Array.isArray(oldIntervals)){
     S.liftingIntervals32=oldIntervals.filter(row=>{
       if(live.session?.energyId&&row.workoutId)return row.workoutId!==live.session.energyId;
       const link=row.link;
       return !(link?.week===week&&link?.day===day&&link?.planId===id&&entry.date===chamberDateKey(row.start));
     });
   }
 }
 if(past){
   past.plans=alternatives;
   record.pastTrainingDays45={...record.pastTrainingDays45};
   if(past.fields||Object.keys(alternatives).length)record.pastTrainingDays45[archiveDate]=past;
   else delete record.pastTrainingDays45[archiveDate];
 }else if(Object.keys(alternatives).length)record.savedWorkouts32=alternatives;
 else delete record.savedWorkouts32;
 S.logs[slot]=record;S.nxSessions=sessions;
 if(!save()){
   if(old)S.logs[slot]=old;else delete S.logs[slot];
   S.nxSessions=oldSessions;S.liftingIntervals32=oldIntervals;
   alert('Could not save the change. Your workout is still in history.');return false;
 }
 if(page==='friends')ChamberFriends.refreshProfile();else render();
 ChamberFriends.trainChanged();workoutHistory();return true;
}
function editWorkoutHistory(entry){
 const {a}=dialog('Edit workout'),form=el('form','tracker-form workout-history-editor');
 const name=el('input');name.value=entry.name;name.maxLength=80;name.required=true;
 mealField(form,'Workout name',name);
 const changes={},clear=new Set(),editors=[];
 const unit=preferredLiftUnit(),factor=unit==='kg'?.45359237:1;
 function exercise(row,i,original,removed=false){
   const group=el('fieldset'),legend=el('legend','',row[0]);group.append(legend);
   const done=el('input');done.type='checkbox';done.checked=!!original.done;
   const completed=el('label','');completed.append(done,document.createTextNode(' Exercise completed'));group.append(completed);
   let edited=false;
   const saved=Array.isArray(original.sets19_)?original.sets19_:[];
   const sets=saved.map(set=>({...set})),list=el('div');
   const legacy=el('input');legacy.value=original.lift||'';
   if(!saved.length&&original.lift)mealField(group,'Logged weight / reps',legacy);
   function draw(){
     list.replaceChildren();
     sets.forEach((set,j)=>{
       const line=el('div','history-set');
       for(const [key,label] of [['w','Weight ('+unit+')'],['r','Reps']]){
         const input=el('input');input.type='number';input.min=key==='r'?1:0;input.step=key==='w'?'any':1;
         input.value=set[key]==null?'':key==='w'?Number((set.w*factor).toFixed(3)):set.r;
         input.oninput=()=>{edited=true;set[key]=input.value===''?null:input.valueAsNumber/(key==='w'?factor:1)};
         mealField(line,label,input);
       }
       const remove=btn('Remove set',()=>{edited=true;sets.splice(j,1);draw()});remove.setAttribute('aria-label','Remove set '+(j+1)+' for '+row[0]);
       line.append(remove);list.append(line);
     });
   }
   group.append(list,btn('Add set',()=>{sets.push({w:null,r:null});draw();list.lastElementChild.querySelector('input').focus()}));draw();form.append(group);
   editors.push(()=>{
     const update={...original};
     if(done.checked!==!!original.done){
       update.done=done.checked;
       if(done.checked&&entry.date){update.checkedDate45_=original.checkedDate45_||entry.date;update.checkedAt33_=original.checkedAt33_||new Date(entry.date+'T12:00:00').getTime()}
       else if(!done.checked){delete update.checkedAt33_;if(!sets.some(s=>s.r>0))delete update.checkedDate45_}
       if(!removed)clear.add('workoutXpEarned50');
     }
     if(edited){
       update.sets19_=sets.filter(s=>s.r!=null||s.w!=null);
       const best=update.sets19_.filter(s=>s.w!=null&&s.r>0).sort((a,b)=>b.w-a.w)[0];
       if(best)update.lift=best.w+' x '+best.r+' x '+update.sets19_.length;
       else delete update.lift;
     }else if(legacy.value!==String(original.lift||''))update.lift=legacy.value.trim();
     if(removed)return update;
     for(const prefix of Object.keys({...original,...update})){
       if(update[prefix]===original[prefix])continue;
       if(update[prefix]==null)clear.add(prefix+i);else changes[prefix+i]=update[prefix];
     }
   });
 }
 entry.rows.forEach((row,i)=>{
   const original={};
   for(const prefix of ['done','sets19_','lift','checkedAt33_','checkedDate45_']){
     if(entry.fields[prefix+i]!=null)original[prefix]=entry.fields[prefix+i];
   }
   exercise(row,i,original);
 });
 const removed=entry.fields.removedExercises14||[],removedEditors=[];
 for(const r of removed){
   if(r.fields?.done||r.fields?.sets19_?.length||r.fields?.lift){exercise(r.row,0,r.fields,true);removedEditors.push(editors.pop())}
   else removedEditors.push(null);
 }
 const submit=el('button','nx-gold','Save changes');submit.type='submit';
 form.onsubmit=e=>{
   e.preventDefault();if(!name.value.trim()){name.focus();return}
   clear.clear();for(const field of Object.keys(changes))delete changes[field];
   editors.forEach(apply=>apply());
   if(removedEditors.some(Boolean))changes.removedExercises14=removed.map((r,i)=>removedEditors[i]?{...r,fields:removedEditors[i]()}:r);
   changes.workoutHistoryName52=name.value.trim();
   if(!entry.current&&!entry.fields.workout14)changes.workout14=entry.rows;
   storeHistoryChange(entry,{fields:changes,clear});
 };
 form.append(btn('Cancel',workoutHistory),submit);a.append(form);
}
function workoutHistory(){
 const {a}=dialog('Workout history'),list=el('div','finished-workouts'),unit=preferredLiftUnit();
 const stats=lifetimeRewards();
 a.append(el('p','tracker-summary',stats.workouts+' completed workouts · '+stats.thisWeek+' this program week · '+fmt(stats.xp)+' XP · '+ChamberFriends.rank(stats.xp).name));
 for(const entry of loggedWorkouts()){
   const {week,day,name,date,fields,session,rows,plan}=entry;
   const item=el('details'),title=el('summary'),detail=el('div','finished-workout-detail');
   title.append(el('strong','',name),el('small','',(entry.finished?'':'Partial workout · ')+'Week '+week+' · '+days[day]+(date?' · '+date:'')));
   if(plan)detail.append(el('small','',plan));
   const done=rows.filter((_,i)=>fields['done'+i]).length;
   const seconds=Math.floor(Number(session?.elapsed)||0);
   detail.append(el('p','',done+' / '+rows.length+' exercises complete'+(seconds?' · '+Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')+' elapsed':'')));
   function appendExercise(row,checked,sets,lift){
     if(!row?.[0])return;
     const line=el('div');line.append(el('b','',(checked?'✓ ':'')+row[0]));
     const logged=Array.isArray(sets)?sets.filter(s=>s&&s.r>0):[];
     if(logged.length){
       line.append(el('small','',logged.map(s=>(s.w==null?'':fmt(Number(s.w)*(unit==='kg'?.45359237:1))+' '+unit+' × ')+s.r+' reps').join(' · ')));
     }else if(lift)line.append(el('small','','Logged weight / reps: '+lift));
     else if(row[1])line.append(el('small','','Planned: '+row[1]));
     detail.append(line);
   }
   rows.forEach((r,i)=>appendExercise(r,fields['done'+i],fields['sets19_'+i],fields['lift'+i]));
   for(const removed of fields.removedExercises14||[]){
     const old=removed.fields;
     if(old?.done||old?.lift||old?.sets19_?.length)appendExercise(removed.row,old.done,old.sets19_,old.lift);
   }
   detail.append(btn('Edit workout',()=>editWorkoutHistory(entry)),btn('Delete workout',()=>{
     if(confirm('Permanently delete “'+name+'” from week '+week+', '+days[day]+'? Its logged sets, workout XP and tracked lifting time will be removed.'))storeHistoryChange(entry,null);
   }));
   item.append(title,detail);list.append(item);
 }
 if(!list.children.length)list.append(el('p','','No workouts logged on this device yet.'));
 a.append(list);
}
function training(){
 const sections=['Today','Week','Cardio','Exercises'];if(clubMode()||sub.training!=='Today')tabs(sections);
 if(sub.training==='Cardio'){cardioUI.page(shell);return}
 if(sub.training==='Week'){shell.append(planSwitcher(),btn('Workout history',workoutHistory));weekControl();const c=card('Weekly plan',true);days.forEach((d,i)=>c.append(btn(d+' · '+dayName(i),()=>{if(navigateTrainingDay(S.week,i,false)){sub.training='Today';go('training')}},'week-line')));shell.append(c,btn('Create workout plan',customWorkoutPlan,'nx-gold'),btn('Edit weekly routine',()=>legacy('weekly')));return}
 if(sub.training==='Exercises'){shell.append(btn('Exercise library',()=>showLibrary17('exercise')),btn('Demonstrations & form guide',()=>legacy('training')),btn('Customize routines',()=>legacy('weekly')),btn('Training recommendations',()=>legacy('daily')),exerciseTracker());return}
 const routine=dayRoutine(S.day);
 let mission,meter,schedule;
 if(clubMode()){
   schedule=clubSchedule();shell.append(schedule);
 }else{
   const trackers=dailyTrackers();
   mission=card('Today’s training',true);
   mission.classList.add('training-mission');const row=el('div','rb-row rb-between');const weekButton=btn('Week '+S.week,programDay,'week-tag');weekButton.setAttribute('aria-label','Change training week and day');row.append(weekButton,el('small','kicker','Today’s training'));
   const day=el('select','day-select');day.setAttribute('aria-label','Training day');days.forEach((name,i)=>day.add(new Option(name+' · '+dayName(i),i)));day.value=S.day;day.onchange=()=>navigateTrainingDay(S.week,+day.value);
   meter=dailyGoalMeter(routine,trackers,()=>openSection('Week'),'View weekly plan');
   const weight=el('img','mission-emblem');weight.src='nav1.jpg';weight.alt='';mission.append(weight,row,day,meter);
   const consolePanel=el('div','training-console');consolePanel.append(mission,daily(trackers));shell.append(consolePanel);
 }
 const cardio=exerciseTracker(),checks=[];
 const workoutLabel=()=>['active','paused'].includes(S.nxSessions?.[key()]?.status)?'Resume workout':'Go to today’s workout';
 const workout=routine.length?actionPlate(workoutLabel(),()=>guidedWorkout(updateWorkout),'workout'):actionPlate('View weekly plan',()=>openSection('Week'),'plan');
 if(!clubMode())shell.append(workout);
 function updateWorkout(){
   if(!(schedule||mission).isConnected)return;
   const record=log();
   checks.forEach((box,index)=>{box.checked=!!record['done'+index];});
   if(schedule){
     schedule.dispatchEvent(new Event('workoutchange'));
   }else{
     q('[data-workout-count]',shell).textContent=completedExercises(routine)+' / '+routine.length;
     updateDailyGoalMeter(meter,routine,dailyTrackers(),'View weekly plan');
     updatePower(q('.scene .power',shell));
   }
   const label=workoutLabel();workout.lastElementChild.textContent=label;workout.setAttribute('aria-label',label);
   cardio.dispatchEvent(new Event('workoutchange'));
   if(!draft)ChamberFriends.trainChanged();
 }
 const c=card('Exercise list',true);const heading=el('div','exercise-heading');
 const library=btn('Library',()=>showLibrary17('exercise'),'exercise-library-shortcut');
 library.setAttribute('aria-label','Exercise library');library.title='Exercise library';
 const add=btn('＋ Add',addToday,'add-today');add.append(el('span','exercise-add-suffix',' exercise'));add.setAttribute('aria-label','Add exercise');
 heading.append(el('h2','plate-title','Today’s exercises'),library,add);c.append(heading);
 if(routine.length)c.append(el('p','exercise-demo-hint','Tap an exercise for an example. Tap sets × reps to log.'));
 routine.forEach((r,i)=>{const line=el('div','rb-exrow'),visual=btn('',()=>showMovement(r),'muscle-btn'),name=btn('',()=>showMovement(r),'exercise-name');name.setAttribute('aria-label',r[0]+' example');visual.append(muscleDiagram(r[0]));visual.setAttribute('aria-label',r[0]+' movement');name.append(el('b','',r[0]),el('small','',muscleGroups(r[0])[0]||'Custom exercise'));
 const sets=btn(r[1],()=>setsDialog(i,r,updateWorkout),'set-count'),cb=el('input');sets.setAttribute('aria-label','Log '+r[1]+' for '+r[0]);cb.type='checkbox';cb.checked=!!log()['done'+i];cb.setAttribute('aria-label','Complete '+r[0]);checks.push(cb);
 cb.onchange=()=>{set('done'+i,cb.checked);updateWorkout();};
 const remove=btn('×',()=>removeToday(i,r),'remove-today');remove.setAttribute('aria-label','Remove '+r[0]);line.append(visual,name,sets,cb,remove);c.append(line)});
 if(!routine.length)c.append(el('p','','Recovery day'));
 c.append(btn('Workout history',workoutHistory),btn('Rename '+days[S.day]+' workout',()=>renameWorkoutDay(S.week,S.day),'rb-toolslink'));
 const archived=log().removedExercises14?.at(-1);
 if(archived)c.append(btn('Restore '+archived.row[0],()=>{if(!editToday('restore'))alert('Unable to save the change.')},'restore-today'));
 shell.append(c);if(clubMode())shell.append(clubIntake());shell.append(cardio,planSwitcher());if(!clubMode())tabs(sections);shell.append(btn('Create workout plan',customWorkoutPlan,'rb-toolslink'),btn('Workout details & recommendations',()=>legacy('daily'),'rb-toolslink'))
}
function showMovement(r){
 const {a,d}=dialog(r[0]); d.classList.add('movement-overlay');a.classList.add('movement-dialog');
 const groups=muscleGroups(r[0]), anatomy=el('div','anatomy-detail');
 for(const face of ['Front','Back']){
   const figure=el('figure'); figure.append(muscleDiagram(r[0],face),el('figcaption','',face)); anatomy.append(figure);
 }
 const key=el('div','anatomy-key');
 if(groups.length){
   key.append(el('small','kicker','Primary'),el('strong','',groups[0]));
   if(groups.length>1) key.append(el('small','', 'Assisting'),el('span','',groups.slice(1).join(', ')));
 }else key.append(el('small','','Muscle group unspecified'));
 anatomy.append(key);
 a.append(exercisePicture(r[0]),el('p','movement-cue',movement(r[0])),anatomy);
}
window.nexusMovement=name=>showMovement([name]);
function movement(name){
 const tips=['Plant your feet. Lower the bar to your chest with control, then press up.','Hinge at the hips and keep your torso steady. Pull the bar toward your lower ribs.','Sit upright with the weights at shoulder height. Press up and lower slowly.','With elbows slightly bent, raise your arms out to the sides to shoulder height.','Keep elbows by your sides. Curl the dumbbells and lower under control.','Keep wrists stacked over elbows. Lower the bar toward the chest and press up.','Brace your torso, bend at knees and hips, then drive up through the whole foot.','Keep the bar close. Push the hips back with soft knees, then stand tall.','Step back and bend both knees. Push through the front foot to return.','Rise onto the balls of your feet, pause, then lower your heels slowly.','Set the bench at an incline. Press the dumbbells up from your upper chest.','Support one hand on the bench and row the weight toward your hip.','Keep elbows softly bent. Open your arms under control and bring them together.','Hinge forward and open your arms to the sides without shrugging.','Keep palms facing each other and curl without swinging.','Lie back, keep upper arms steady and bend the elbows to lower the weights.','Brace and keep the bar close as hips and knees extend together.','Hold the weight at your chest. Sit down between your hips, then stand.','Rest the rear foot on the bench. Lower through the front leg and drive back up.','Support your upper back on the bench and lift your hips until your torso and thighs align.','Balance on one leg, hinge at the hips and extend the other leg behind you.','Anchor the band securely and bend the knee to draw the heel toward the glutes.'];
 return tips[exerciseNames.findIndex(n=>n.toLowerCase()===name.toLowerCase())]||movementDetails[movementId(name)]?.cue||'See the exercise library for your custom exercise details.'
}
function pickMeal(slot,suggested,planned,scannedFood){
 const selectedDay=S.day;let snap,schedule,library;
 try{if(planned)S.day=+planned.day;snap=snapshot();schedule=mealScheduleForDay(snap);library=recipesFor201();}
 finally{S.day=selectedDay}
 const record=snap.l;
 const entry=planned?schedule.find(e=>e.plan?.id===planned.id):
  schedule.find(e=>e.slot?.[1]===slot?.[1] && !e.eaten)||schedule.find(e=>e.slot?.[1]===slot?.[1]);
 const plan=planned||entry?.plan;slot=entry?.slot||slot;
 const slotKey=slot?.[1],done=slot?.[2],day=plan?.day??S.day,dest=S.week+'-'+day;
 const storedId=plan?.id||'slot_'+slotKey,foodId='plan_'+storedId;
 const consumed=(record['custom_'+foodId] && record.customFoods?.find(x=>x.id===foodId)) || scannedFood;
 const legacyIndex=slot?smartIndex(slot,record):-1;
 const label=slot?.[0]?.split(' · ').at(-1)||'Planned meal',time=plan?.time||slot?.[0]||'';
 const heading=mealClockParts(time)?mealClockLabel(time).split(' · ')[0]+' · '+label:label;
 const {a,d}=dialog(heading),choices=[];
 const defaults=slot?.[3]||[];
 for(const [i,row] of defaults.entries()){
  const original=library.find(r=>r.name===row[0] && (r.slot===slotKey||r.slot==='any'));
  choices.push({recipe:{...original,name:row[0],portion:row[1],...Object.fromEntries(nutrientKeys201.map((k,j)=>[k,row[j+2]]))},row,i});
 }
 if(scannedFood){
  const recipe={...scannedFood,portion:mealPortion201(scannedFood,library)||scannedFood.portion};
  choices.unshift({recipe,scanned:true,row:[recipe.name,recipe.portion,...nutrientKeys201.map(k=>recipe[k])]});
 }
 const names=new Set(choices.map(o=>o.recipe.name));
 for(const recipe of library){
  if(names.has(recipe.name))continue;names.add(recipe.name);
  choices.push({recipe,row:[recipe.name,recipe.portion,...nutrientKeys201.map(k=>recipe[k])]});
 }
 if(plan){
  const recipe={name:plan.name,scannerSource:plan.scannerSource,imageUrl:plan.imageUrl,foodPhoto201:plan.foodPhoto201,parts201:plan.parts,partialNutrients:plan.partialNutrients,estimatedNutrients:plan.estimatedNutrients,portion:mealPortion201(plan,library),...plan.extraNutrition,
   ...Object.fromEntries(nutrientKeys201.map((k,i)=>[k,plan.nutrition?.[i]]))};
  choices.unshift({recipe,row:[plan.name,recipe.portion,...(plan.nutrition||[])],planned:true});
 }
 const taste=foodTaste(library);for(const o of choices)o.taste=taste(o.recipe,o.row);
 const base=snap.total.slice(),previous=consumed?[consumed.c,consumed.p,consumed.f]:slot?snap.values[snap.slots.findIndex(s=>s[1]===slotKey)]:null;
 const projected=projectedMealTotals(schedule,entry||{time:Infinity},base.map((v,i)=>v-(Number(previous?.[i])||0)));
 const clock=mealClockInput('Meal time',time),servings=el('input');
 servings.type='number';servings.min='.01';servings.step='any';servings.required=true;servings.value=plan?.servings||1;
 const select=el('select');select.setAttribute('aria-label','Meal choice');
 const picker=mealPicker(select,'Search meals'),search=picker.search,preview=el('div','nx-meal-preview'),recs=el('details','slot-recs'),list=el('div','slot-recs-list');
 recs.append(el('summary','','Recommended meals'),el('small','','How a serving fits your remaining calorie, protein and fiber goals.'),list);
 const status=el('small');status.setAttribute('role','status');
 function showChoice(){
  const o=choices[+select.value];preview.replaceChildren();if(!o||select.selectedIndex<0)return;
  const picture=mealPicture(o.recipe);if(picture)preview.append(picture);
  preview.append(el('strong','',o.recipe.name),el('small','',mealMacrosText([o.recipe.name,'',...nutrientKeys201.map(k=>o.recipe[k]==null?null:round201(o.recipe[k]*(servings.valueAsNumber||1)))])));
  preview.append(el('small','meal-portion',servingText201(mealPortion201(o.recipe),servings.valueAsNumber)));
  preview.append(btn('Edit ingredients & portions',()=>editMealParts(o.recipe,food=>{
    const recipe={...food,slot:o.recipe.slot},row=[recipe.name,recipe.portion,...nutrientKeys201.map(k=>recipe[k])];
    const i=choices.push({recipe,row,taste:taste(recipe,row)})-1;rate();picker.choose(i);
  })));
 }
 function rate(){
  const count=servings.valueAsNumber||1,rows=choices.map(o=>[o.recipe.name,'',...nutrientKeys201.map(k=>o.recipe[k]==null?null:o.recipe[k]*count)]);
  const projectedTotals=rows.map(r=>r.slice(2,5).every(n=>n!=null)?score(plus(projected,vec(r))):Infinity);
  // Compare the suggested foods for this meal time, while keeping the full library searchable.
  const relevant=choices.map((o,i)=>i).filter(i=>{
    const o=choices[i];
    return o.taste.allowed && (o.planned||o.i!=null||slotKey==='any'||sameMealType(o.recipe.slot,slotKey)||o.recipe.slot==='any'||
      (o.taste.matches>0 && mainMealSlot(o.recipe.slot) && mainMealSlot(slotKey)));
  });
  const levels=mealFitLevels(relevant.map(i=>rows[i]),projected),byChoice=new Map(relevant.map((i,k)=>[i,levels[k]]));
  const selected=select.value;
  const preferred=suggested!=null?choices.findIndex(o=>o.i===suggested):-1;
  const logged=consumed?choices.findIndex(o=>o.recipe.name===consumed.name):choices.findIndex(o=>legacyIndex>=0 && o.i===legacyIndex);
  const ranked=choices.map((o,i)=>({value:i,name:o.recipe.name,macros:Object.fromEntries(nutrientKeys201.map((k,j)=>[k,rows[i][j+2]])),planned:o.planned,personal:o.taste.priority>0,relevant:byChoice.has(i),slot:o.recipe.slot||(o.i!=null?slotKey:'any'),family:o.recipe.ingredients?.split(', ')[0],
   label:(byChoice.has(i)?(mealFitLabels[byChoice.get(i)]||'Limited data')+' · ':'')+o.recipe.name+(o.planned?' (planned)':'')+(o.taste.reason&&!o.planned?' · '+o.taste.reason:'')}))
   .sort((a,b)=>Number(b.relevant)-Number(a.relevant)||choices[b.value].taste.matches-choices[a.value].taste.matches||Number(!!b.planned)-Number(!!a.planned)||
     choices[b.value].taste.priority-choices[a.value].taste.priority||(byChoice.get(a.value)??4)-(byChoice.get(b.value)??4)||
     projectedTotals[a.value]-projectedTotals[b.value]||Number(choices[b.value].taste.menu)-Number(choices[a.value].taste.menu));
  list.replaceChildren();
  for(const pick of mealShortlist(ranked.filter(r=>r.relevant),6)){
   const b=btn(pick.label,()=>picker.choose(pick.value));b.append(el('small','',foodMacroSummary(pick.macros)));
   b.append(el('small','',servingText201(mealPortion201(choices[pick.value].recipe),count)));list.append(b);
  }
  if(!list.childElementCount)list.append(el('small','','Search all meals for another choice.'));
  picker.update(ranked,selected!==''?selected:preferred>=0?preferred:plan?0:logged>=0?logged:ranked[0]?.value);
  showChoice();
 }
 select.onchange=showChoice;servings.oninput=rate;rate();
 const form=el('div','meal-editor');form.append(clock.group,picker.box,restaurantChoice(food=>{
   const recipe={...food,slot:slotKey||'any'},row=[recipe.name,recipe.portion,...nutrientKeys201.map(k=>recipe[k])];
   const i=choices.push({recipe,row,taste:taste(recipe,row)})-1;
   servings.value=1;rate();picker.choose(i);
 }));mealField(form,'Meal choice',select);mealField(form,'Servings',servings);form.append(preview,recs);
 function commit(mode){
  if(select.selectedIndex<0||!search.querySelector('input').reportValidity()||!servings.reportValidity()||!choices[+select.value])return;
  const o=choices[+select.value],count=servings.valueAsNumber;
  const oldTimes=S.times11,oldPlans=S.weekPlans201,oldLog=S.logs[dest],nextLog={...oldLog},mealTime=clock.read();
  const edit=o.planned?{...plan}:{...createPlan201(o.recipe,day,count)};
  const id=plan?.id||(mode==='log'||consumed?storedId:edit.id);
  Object.assign(edit,{id,slot:slotKey||plan?.slot||'any',time:mealTime,servings:count,portion:mealPortion201(o.recipe)});
  if(slotKey && !plan)S.times11={...oldTimes,[slotKey]:mealTime+' · '+label};
  if(mode==='log' && scannedFood)nextLog['custom_'+scannedFood.id]=false;
  if(mode==='plan'){
   const rows=currentPlans201();
   S.weekPlans201={...oldPlans,[S.week]:plan?rows.map(p=>p.id===plan.id && +p.day===+plan.day?edit:p):[...rows,edit]};
  }else{
   if(done)nextLog[done]=false;
   if(plan && slotKey && storedId!=='slot_'+slotKey)nextLog['custom_plan_slot_'+slotKey]=false;
   if(!plan && o.i!=null && count===1){
    nextLog[done]=true;nextLog[slotKey]=o.i+slot[4];nextLog['custom_'+foodId]=false;
    if(legacyIndex!==o.i){
      for(let i=0;i<5;i++)delete nextLog['override_'+done+'_'+i];
      nextLog.labelNutrients={...nextLog.labelNutrients};delete nextLog.labelNutrients[done];
    }
   }else{
    const food=o.scanned && count===1?{...scannedFood,id:foodId}:plannedFood201(edit);
    nextLog.customFoods=[...(nextLog.customFoods||[]).filter(x=>x.id!==food.id),food];
    nextLog['custom_'+food.id]=true;
   }
   S.logs[dest]=nextLog;
  }
  if(!save()){S.times11=oldTimes;S.weekPlans201=oldPlans;if(oldLog)S.logs[dest]=oldLog;else delete S.logs[dest];status.textContent='Unable to save this meal.';return}
  d.remove();render();if(mode==='plan')mealSavedNotice('Saved to your meal plan');
 }
 form.append(btn(consumed||legacyIndex>=0?'Update food log':'Log meal',()=>commit('log'),'rb-gold'),btn('Save to plan',()=>commit('plan')),status);
 if(consumed||legacyIndex>=0)form.append(btn('Remove from food log',()=>{
  const next={...record,['custom_'+(consumed?.id||foodId)]:false};if(done)next[done]=false;S.logs[dest]=next;
  if(!save()){S.logs[dest]=record;status.textContent='Unable to save this change.';return}d.remove();render();
 }));
 form.append(btn('More foods, servings & nutrition labels',()=>{d.remove();legacy('nutritionlog')}));
 if(slot && !plan)form.append(btn('Remove from today’s schedule',()=>{
  const old=record.hiddenMealSlots;record.hiddenMealSlots=[...new Set([...(old||[]),slotKey])];
  if(!save()){record.hiddenMealSlots=old;status.textContent='Unable to save this change.';return}d.remove();render();
 }));
 if(plan)form.append(btn('Remove from plan',()=>{d.remove();removePlannedMeal(plan)}));
 a.append(form);
}
window.nexusPickMeal=pickMeal;
function mealField(form, name, control) {
 const label=el('label','',name);
 control.setAttribute('aria-label',name);label.append(control);form.append(label);
 return control;
}
window.editCreatineAmount = function() {
 const dayKey=key(), {a,d}=dialog('Creatine amount');
 const form=el('form','meal-editor'), input=el('input');
 input.type='number';input.inputMode='decimal';input.min='0';input.step='any';input.required=true;
 input.value=creatineGrams(log());mealField(form,'Amount (g)',input);
 const defaultBox=el('input');defaultBox.type='checkbox';
 const label=el('label','meal-remember');label.append(defaultBox,document.createTextNode(' Use as my default amount'));
 const saveButton=el('button','rb-gold','Save amount');saveButton.type='submit';
 const status=el('p');status.setAttribute('role','status');
 form.append(label,saveButton,status);a.append(form);
 input.oninput=()=>input.setCustomValidity('');
 form.onsubmit=e=>{
  e.preventDefault();
  if(!(input.valueAsNumber>0) || !Number.isFinite(input.valueAsNumber)){
   input.setCustomValidity('Enter an amount greater than zero.');input.reportValidity();return;
  }
  if(!saveCreatineEntry(dayKey,input.valueAsNumber,!!S.logs[dayKey]?.creatine,defaultBox.checked)){
   status.textContent='Unable to save the amount on this device.';return;
  }
  d.remove();render();
 };
};
function nutritionActions() {
 const row=el('div','nutrition-actions');
 row.append(btn('Custom meal',()=>customMeal()),btn(S.fasting?.start?'Fasting · in progress':'Fasting',fastingEditor),btn('Nutrient trackers',nutrientSettings),btn('Food preferences',foodPreferences));
 return row;
}
function nutrientSettings(){
 const {a,d}=dialog('Nutrient trackers'),selected=new Set(activeNutrients());
 a.append(el('p','','Choose which daily totals to show. The scanner saves all available nutrient values when you log a portion.'));
 for(const [key,[name,unit]] of Object.entries(extraNutrients)){
  const label=el('label','nutrient-toggle'),check=el('input');check.type='checkbox';check.checked=selected.has(key);
  check.onchange=()=>{if(check.checked)selected.add(key);else selected.delete(key)};
  label.append(check,document.createTextNode(name+' ('+unit+')'));a.append(label);
 }
 if(activeNutrients().length)a.append(optionalTotals());
 a.append(btn('Save trackers',()=>{S.trackedNutrients=[...selected];save();d.remove();render()},'rb-gold'));
}
function optionalTotals(){
 const block=card('Nutrient trackers',true), rows=dailyExtraNutrients();
 block.append(el('h2','plate-title','Daily nutrients'));
 for(const key of activeNutrients()){
  const line=el('div','rb-row rb-between');line.append(el('span','',extraNutrients[key][0]),el('strong','',nutrientTotal(rows,key)));
  const reported=rows.filter(row=>hasNutrientAmount(row,key));
  if(!reported.length){block.append(line);continue}
  const details=el('details','consumed-nutrient'),summary=el('summary');
  summary.append(line);details.append(summary);
  for(const row of reported){
    const value=row[key];
    details.append(el('p','',[row.name,row.portion,(row.partialNutrients?.includes(key)?'≥ ':'')+(row.estimatedNutrients?.includes(key)?'~':'')+round201(+value)+' '+extraNutrients[key][1]].filter(Boolean).join(' · ')));
  }
  block.append(details);
 }
 return block;
}
function editMealParts(recipe,onChoose){
 if(!recipe)return;
 scan19({mode:'ingredients',recipe,onChoose});
}
function restaurantChoice(onChoose){
 return btn('Browse restaurant menu',()=>scan19({mode:'restaurants',onChoose}));
}
function customMeal(mode='log',day=S.day,initialRecipe) {
 const planning=mode==='plan', {a,d}=dialog(planning?'Add meal to plan':'Custom meal');
 const form=el('form','meal-editor'), library=el('select'), recipes=recipesFor201();

 const picker=mealPicker(library,'Search meal library'),taste=foodTaste(recipes);
 const candidates=recipes.map((r,i)=>{const fit=taste(r);return {name:r.name,value:i,macros:r,slot:r.slot,relevant:fit.allowed,matches:fit.matches,priority:fit.priority,family:r.ingredients?.split(', ')[0]};}).sort((a,b)=>b.matches-a.matches||b.priority-a.priority);
 picker.update([{name:'Create a custom meal',value:'',slot:'any'},...candidates],initialRecipe??'');
 function addCustomChoice(food){
   const value=recipes.push({...food,slot:'any'})-1;
   candidates.push({name:food.name,value,macros:food,slot:'any'});
   picker.update([{name:'Create a custom meal',value:'',slot:'any'},...candidates],value);
   picker.choose(value);servings.value=1;
 }
 form.append(picker.box,restaurantChoice(addCustomChoice));mealField(form,'Meal library',library);
 form.append(btn('Search foods or scan a barcode',()=>scan19({mode:'search',onChoose:addCustomChoice})));
 const mealType=el('select');
 for(const [value,text] of [['any','Any meal'],['breakfastChoice','Breakfast'],['am','Morning snack'],['lunchChoice','Lunch'],['pm','Afternoon snack'],['dinner','Dinner'],['shakeChoice','Shake']])mealType.add(new Option(text,value));
 mealField(form,'Meal type',mealType);
 form.append(btn('Edit ingredients & portions',()=>{if(library.value==='')scan19({mode:'ingredients',onChoose:addCustomChoice});
  else editMealParts(recipes[+library.value],addCustomChoice);}));

 const name=mealField(form,'Meal name',el('input'));name.required=true;name.maxLength=120;
 const portion=mealField(form,'Portion per serving',el('input'));portion.placeholder='e.g. 1 bowl';
 const inputs={},fields=el('div','meal-nutrients');form.append(fields);
 for(const key of ['c','p','carb','fat','f',...Object.keys(extraNutrients)]) {
  const labels={c:'Calories',p:'Protein (g)',carb:'Carbs (g)',fat:'Fat (g)',f:'Fiber (g)'};
  const input=el('input');input.type='number';input.min='0';input.step='any';input.placeholder='—';
  inputs[key]=mealField(fields,labels[key]||extraNutrients[key].join(' · '),input);
 }
 const servings=el('input');servings.type='number';servings.min='0.01';servings.step='any';servings.value='1';servings.required=true;
 mealField(form,'Servings',servings);
 const clock=mealClockInput('Meal time');form.append(clock.group);
 const photo=foodPhotoPicker14();form.append(photo.box);
 const remember=el('input');remember.type='checkbox';remember.checked=true;
 const rememberLabel=el('label','meal-remember');rememberLabel.append(remember,document.createTextNode(' Save to my meal library'));form.append(rememberLabel);
 library.onchange=()=>{
  photo.clear();
  const selected=library.value===''?null:recipes[+library.value];
  name.value=selected?.name||'';portion.value=selected?.portion||'';mealType.value=selected?.slot||'any';if(!mealType.value)mealType.value='any';
  for(const key of Object.keys(inputs))inputs[key].value=selected?.[key]??'';
  remember.checked=!selected;
 };
 if(initialRecipe!=null)picker.choose(initialRecipe);
 const status=el('p');status.setAttribute('role','status');
 const logButton=el('button','rb-gold',planning?'Add to plan':'Log meal');
 logButton.type='submit';logButton.value=mode;
 form.append(status,logButton);
 if(!planning){const planButton=el('button','','Add to plan');planButton.type='submit';planButton.value='plan';form.append(planButton)}
 a.append(form);
 form.onsubmit=async e=>{
  e.preventDefault();if(d.inert)return;
  if(!name.value.trim()){name.focus();return}
  if(!Object.values(inputs).some(i=>i.value!=='')){status.textContent='Enter at least one nutrition value per serving.';return}
  const selected=library.value===''?null:recipes[+library.value];
  const id=crypto.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
  const recipe={...selected,id,parts201:selected?recipeParts201(selected):undefined,name:name.value.trim(),portion:portion.value.trim()||'1 serving',slot:mealType.value||'any'};
  for(const [key,input] of Object.entries(inputs)){
   const value=input.value===''?null:input.valueAsNumber;
   if(value!==recipe[key])for(const flag of ['partialNutrients','estimatedNutrients'])if(recipe[flag])recipe[flag]=recipe[flag].filter(k=>k!==key);
   recipe[key]=value;
  }
  const count=servings.valueAsNumber, time=clock.read(), dest=S.week+'-'+day;
  const action=e.submitter?.value||mode;d.inert=true;
  try{
   await saveWithFoodPhoto14(recipe,photo.file,()=>{
    const previousLibrary=S.meals11, previousPlans=S.weekPlans201, previousLog=S.logs[dest];
    if(remember.checked)S.meals11=[...(S.meals11||[]),recipe];
    if(action==='plan'){
     const plan={...createPlan201(recipe,day,count),time};
     S.weekPlans201={...S.weekPlans201,[S.week]:[...currentPlans201(),plan]};
    }else{
     const food={id,name:recipe.name,parts201:recipe.parts201,partialNutrients:recipe.partialNutrients,estimatedNutrients:recipe.estimatedNutrients,servings:count,portionPerServing:recipe.portion,scannerSource:recipe.scannerSource,foodPhoto201:recipe.foodPhoto201,imageUrl:recipe.imageUrl,portion:count+' × '+recipe.portion,time};
     for(const key of [...nutrientKeys201,...Object.keys(extraNutrients)])food[key]=recipe[key]==null?null:round201(recipe[key]*count);
     S.logs[dest]={...previousLog,customFoods:[...(previousLog?.customFoods||[]),food],['custom_'+id]:true};
    }
    if(!save()){
     S.meals11=previousLibrary;S.weekPlans201=previousPlans;
     if(previousLog)S.logs[dest]=previousLog;else delete S.logs[dest];
     throw Error('Unable to save on this device. Your meal is still here.');
    }
   });
  }catch(error){status.textContent=error.message;return}
  finally{d.inert=false}
  d.remove();render();
 };
}
function fastingEditor() {
 const {a,d}=dialog('Fasting'), state=S.fasting||{}, history=state.history||[];
 const stamp=t=>new Date(t).toLocaleString('en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit',hour12:true});
 const duration=(start,end)=>{
  const minutes=Math.max(0,Math.floor((end-start)/60000));
  return Math.floor(minutes/60)+'h '+(minutes%60)+'m';
 };
 const status=el('p');status.setAttribute('role','status');
 function commit(next){
  const before=S.fasting;S.fasting=next;
  if(!save()){S.fasting=before;status.textContent='Unable to save this fast. Try again.';return}
  d.remove();render();fastingEditor();
 }
 if(state.start){
  const timer=el('strong','fast-elapsed'), start=state.start;
  function tick(){if(!timer.isConnected)return;timer.textContent=duration(start,Date.now());setTimeout(tick,30000)}
  a.append(el('p','','Started '+stamp(start)),timer,btn('End fast',()=>{
   const now=Date.now();
   if(now<start){status.textContent='The current time is before the start of this fast.';return}
   commit({history:[...history,{start,end:now}]});
  },'rb-gold'));
  tick();
 }else{
  const form=el('form','meal-editor'),today=new Date(),date=el('input');date.type='date';date.required=true;
  date.value=[today.getFullYear(),String(today.getMonth()+1).padStart(2,'0'),String(today.getDate()).padStart(2,'0')].join('-');
  date.max=date.value;mealField(form,'Start date',date);
  const clock=mealClockInput('Start time');form.append(clock.group);
  const submit=el('button','rb-gold','Start fast');submit.type='submit';form.append(submit);a.append(form);
  form.onsubmit=e=>{
   e.preventDefault();const minute=new Date(date.value+'T'+clock.read()).getTime(),now=Date.now();
   const start=Math.floor(minute/60000)===Math.floor(now/60000)?now:minute;
   if(!Number.isFinite(start)||start>Date.now()){status.textContent='Choose a start time in the past or right now.';return}
   if(history.some(f=>f.end>start)){status.textContent='Choose a time after your previous fast ended.';return}
   commit({history,start});
  };
 }
 a.append(status);
 if(history.length){
  const list=el('details','fast-history');list.append(el('summary','','Past fasts ('+history.length+')'));
  for(const fast of [...history].reverse())list.append(el('p','',stamp(fast.start)+' – '+stamp(fast.end)+' · '+duration(fast.start,fast.end)));
  a.append(list);
 }
}
function removePlannedMeal(plan) {
 const {a,d}=dialog('Remove planned meal'),status=el('p');status.setAttribute('role','status');
 a.append(el('p','','Remove '+plan.name+' from '+days[plan.day]+'’s plan?'),
  btn('Remove from plan',()=>{
   const old=S.weekPlans201;S.weekPlans201={...old,[S.week]:currentPlans201().filter(p=>p.id!==plan.id)};
   if(!save()){S.weekPlans201=old;status.textContent='Unable to save on this device.';return}
   d.remove();render();
  }),btn('Cancel',()=>d.remove()),status);
}
let planSelection=null;
function selectedMealDay(){return planSelection?.context===key()?planSelection.day:S.day}
function plannedMealRow(plan,library,...buttons){
 const row=el('article','planned-meal-row'),summary=el('div','planned-meal-summary');
 row.setAttribute('aria-label',plan.name);
 const picture=mealPicture(plan);
 if(picture)summary.append(picture);
 const info=el('div','planned-meal-info');
 if(plan.time)info.append(el('small','planned-meal-time',mealClockLabel(plan.time)));
 info.append(el('strong','',plan.name),el('small','meal-portion',servingText201(mealPortion201(plan,library),plan.servings)));
 summary.append(info);
 const actions=el('div','planned-meal-actions');actions.append(...buttons);
 row.append(summary,actions);return row;
}
function scheduledMeals(day,edit) {
 const c=card('Planned meals',true),library=recipesFor201(), plans=currentPlans201().filter(p=>Number(p.day)===day);
 const header=el('div','planned-meals-heading');
 header.append(el('h2','plate-title',edit?'Meal plan':'Planned meals'),btn('Add meal',()=>customMeal('plan',day)));c.append(header);
 if(edit){
  const dropdown=el('select');days.forEach((name,i)=>dropdown.add(new Option(name,i)));dropdown.value=day;
  dropdown.onchange=()=>{planSelection={context:key(),day:+dropdown.value};draw()};
  mealField(c,'Plan day',dropdown);
 }
 const record=S.logs[S.week+'-'+day]||{};
 for(const p of plans){
  const logged=!!record['custom_plan_'+p.id],logMeal=btn(logged?'Logged':'Log as eaten',()=>logPlan201(p));
  logMeal.disabled=logged;
  const change=btn('Change',()=>pickMeal(null,undefined,p));change.setAttribute('aria-label','Change '+p.name);
  const remove=btn('Remove',()=>removePlannedMeal(p));remove.setAttribute('aria-label','Remove '+p.name+' from plan');
  c.append(plannedMealRow(p,library,logMeal,change,remove));
 }
 if(!plans.length)c.append(el('p','','No meals planned for '+days[day]+'.'));
 if(edit){
  const totals=el('div','plan-macros');totals.setAttribute('aria-label','Planned daily macros');
  for(const [i,label] of ['Calories','Protein','Fiber','Carbs','Fat'].entries()){
   let value=0,missing=false;
   for(const meal of plans){const per=meal.nutrition?.[i];if(per==null||per==='')missing=true;else value+=Number(per)*meal.servings}
   const suffix=i?' g':'';
   totals.append(el('span','',label+' '+round201(value)+suffix+(missing?' + unrecorded':'')));
  }
  for(const key of activeNutrients()){
   const rows=plans.map(p=>({partialNutrients:p.partialNutrients,[key]:p.extraNutrition?.[key]==null?null:p.extraNutrition[key]*p.servings}));
   totals.append(el('span','',extraNutrients[key][0]+' '+nutrientTotal(rows,key)));
  }
  c.append(el('h3','','Planned daily macros'),totals);
 }
 return c;
}
function scannedMealDetails(food,dayKey){
 food=foodPortions.enrich(food,food.parts201,Number(food.servings)||1);
 const {a,d}=dialog(food.name),clock=mealClockInput('Consumed time',food.time);
 a.append(el('p','',food.portion),clock.group);
 for(const [i,key] of nutrientKeys201.entries()){
  const value=food[key],label=nutrientNames201[i];
  if(hasNutrientAmount(food,key))a.append(el('p','',label+' · '+(food.partialNutrients?.includes(key)?'≥ ':'')+fmt(value)+(i?' g':' calories')));
 }
 const details=el('details');details.append(el('summary','','Nutrients'));
 for(const [key,[name]] of Object.entries(extraNutrients))if(hasNutrientAmount(food,key))details.append(el('p','',name+' · '+nutrientTotal([food],key)));
 if(details.childElementCount>1)a.append(details);
 const status=el('p');status.setAttribute('role','status');
 function commit(remove){
  const previous=S.logs[dayKey];
  if(!previous || !previous['custom_'+food.id]){d.remove();render();return;}
  const record={...previous};
  if(remove)record['custom_'+food.id]=false;
  else{
   const time=mealClockLabel(clock.read());
   record.customFoods=previous.customFoods.map(item=>{
    if(item.id!==food.id||time===item.time)return item;
    const next={...item,time,slot17:'custom'};
    if(Number.isFinite(item.consumedAt)){
     const at=new Date(item.consumedAt),parts=mealClockParts(time);at.setHours(parts.hour,parts.minute,0,0);next.consumedAt=at.getTime();
    }
    return next;
   });
  }
  S.logs[dayKey]=record;
  if(!save()){S.logs[dayKey]=previous;status.textContent='Unable to save the food log.';return;}
  d.remove();render();
 }
 a.append(btn('Update food log',()=>commit(false),'rb-gold'),btn('Remove from food log',()=>commit(true)),status);
}
function nutrition(){tabs(['Today','Plan','Consumed']);shell.querySelector('.rb-tabs')?.after(btn('Smart meal planner',()=>legacy('nutritionlog'),'smart-planner-shortcut'));if(sub.nutrition==='Plan'){shell.append(scheduledMeals(selectedMealDay(),true),btn('Plan week',()=>{sub.groceries='Meal Plan';go('groceries')},'rb-cta'));return}if(sub.nutrition==='Consumed'){shell.append(btn('Edit consumed foods & label values',()=>legacy('nutritionlog'),'rb-cta'));let c=card('Consumed foods',true);for(const s of trackerSlots()){const r=s[3][smartIndex(s,log())];if(r)c.append(el('p','',s[0]+' · '+r[0]+' · '+servingText201(mealPortion201({name:r[0],portion:r[1]}))));}for(const x of log().customFoods||[])if(log()['custom_'+x.id])c.append(el('p','',[x.name,x.portion||'Portion size unrecorded',mealClockParts(x.time)?mealClockLabel(x.time):'',x.quickNutrient?'':(x.c??'—')+' calories'].filter(Boolean).join(' · ')));shell.append(c);if(activeNutrients().length)shell.append(optionalTotals());return}const {totals,missing}=total201(),g=lows(),targets=[g[0],g[1],g[2],Number(S.carbGoal)||0,Number(S.fatGoal)||0];const c=card('Nutrition summary',true);c.classList.add('rb-nutri');const ring=el('div','rb-ring');ring.style.setProperty('--pc',clamp(totals[0]/Math.max(1,g[0])*100,0,100)+'%');let inn=el('div');inn.append(el('strong','',fmt(totals[0])),el('small','','/ '+fmt(g[0])+' calories'));ring.append(inn);const lines=el('div');for(const [i,icon,color] of [[1,'💪','#38c9ff'],[3,'🌾','#ffcf35'],[4,'◆','#bd66ff'],[2,'🌿','#6de530']]){let line=el('div','rb-nline');line.style.setProperty('--line',color);let row=el('div','rb-row rb-between');row.append(el('b','',icon+' '+nutrientNames201[i].replace('Carbohydrate','Carbs')),el('span','',fmt(totals[i])+' g'+(targets[i]?' / '+targets[i]+' g':'')+(missing[i]?' + ?':'')));line.append(row);line.append(bar(totals[i],targets[i]));line.tabIndex=0;line.setAttribute('role','button');line.onclick=()=>{if(i!==3&&i!==4){legacy('nutritionlog');return}const {a,d}=dialog(nutrientNames201[i]+' target'),input=el('input');input.type='number';input.min=0;input.step='any';input.value=targets[i]||'';const label=el('label','','Daily target (grams)');label.append(input);a.append(label,btn('Save target',()=>{if(!input.validity.valid)return;S[i===3?'carbGoal':'fatGoal']=+input.value;save();d.remove();render()}),btn('Edit foods and nutrition',()=>{d.remove();legacy('nutritionlog')}))};line.onkeydown=e=>{if(e.key==='Enter')line.click()};lines.append(line)}c.append(ring,lines);shell.append(clubMode()?clubIntake():c,nutritionActions());if(activeNutrients().length)shell.append(optionalTotals());shell.append(foodScanner());let meals=card('Meals today',true);let title=el('div','rb-row rb-between');const add=btn('+',()=>customMeal());add.setAttribute('aria-label','Add or edit food');title.append(el('h2','plate-title','Meals – Today'),add);meals.append(title,mealSearch(()=>recipesFor201().map((recipe,i)=>({name:recipe.name,value:i})),i=>{
 const recipe=recipesFor201()[i],slot=trackerSlots().find(s=>s[1]===recipe.slot && !log().hiddenMealSlots?.includes(s[1]));
 const row=slot?.[3].findIndex(r=>r[0]===recipe.name);
 if(row>=0)pickMeal(slot,row);else customMeal('log',S.day,i);
},'Search meals'));const hidden=log().hiddenMealSlots||[],snap=snapshot(),library=recipesFor201(),entries=mealScheduleForDay(snap),shownFood=new Set(),timeline=[];
 const dayKey=key();
 const extra=snap.slots.find(s=>s[1]==='extra');
 if(extra&&!hidden.includes('extra')&&!entries.some(e=>e.slot?.[1]==='extra'))entries.push({slot:extra});
 for(const {slot:s,plan,time} of entries){
  const label=s?.[0]?.split(' · ').at(-1)||'Planned meal',when=plan?.time?mealClockLabel(plan.time)+' · '+label:(s?.[0]||label);
  const id='plan_'+(plan?.id||'slot_'+s[1]),eaten=s?s[3][smartIndex(s,snap.l)]:null;
  const food=(snap.l['custom_'+id] && snap.l.customFoods?.find(x=>x.id===id)) ||
   (!eaten && s && snap.l.customFoods?.find(x=>x.slot17===s[2] && snap.l['custom_'+x.id] && !shownFood.has(x.id)));
  if(food)shownFood.add(food.id);
  const actual=food?.name||eaten?.[0];
  const title=plan?.name||actual||'Choose meal',info=actual?(actual===title?'Logged':'Logged · '+actual):plan?'Planned':'Not logged';
  const row=btn('',()=>pickMeal(s,undefined,plan,food?.slot17?food:undefined),'rb-foodrow');
  const text=el('div');text.append(el('strong','',when),el('small','',title));
  if(plan)text.append(el('small','meal-portion',servingText201(mealPortion201(plan,library),plan.servings)));
  text.append(el('small','',info));
  if(actual){
   const serving=(food && (mealPortion201(food,library)||food.portion))||servingText201(mealPortion201({name:eaten?.[0],portion:eaten?.[1]},library));
   if(!plan || actual!==title || serving!==servingText201(mealPortion201(plan,library),plan.servings))text.append(el('small','meal-portion',(plan?'Logged portion · ':'')+serving));
  }
  const macros=food?nutrientKeys201.map(k=>food[k]):eaten?legacyMacros201(eaten,s[2],snap.l):plan?planNutrition(plan):null;
  if(macros)text.append(el('small','',macros.map((v,i)=>v==null?null:fmt(v)+[' calories',' g protein',' g fiber',' g carbs',' g fat'][i]).filter(Boolean).join(' · ')));
  const pictured=plan||food||eaten;
  const original=pictured && library.find(r=>r.name===(pictured.name||pictured[0]) && r.foodPhoto201);
  const visual=mealPicture(pictured?.foodPhoto201?pictured:original||pictured)||emptyMealPicture(s?.[1]);
  row.append(visual||el('span','rb-foodglyph','🍽'),text,el('span','',actual?'✓':'›'));timeline.push({time:time??Infinity,row});
 }
 for(const x of snap.l.customFoods||[])if(snap.l['custom_'+x.id]&&!shownFood.has(x.id)){
  if(!x.quickNutrient && x.id!=='nexus_quick_intake'){
   const row=btn('',()=>scannedMealDetails(x,dayKey),'rb-foodrow'),description=el('div');
   const clock=mealClockParts(x.time),when=clock?mealClockLabel(x.time)+' · Logged':'Logged';
   description.append(el('strong','',x.name),el('small','',when),el('small','meal-portion',mealPortion201(x,library)||x.portion));
   description.append(el('small','',nutrientKeys201.map((k,i)=>x[k]==null?null:(x.partialNutrients?.includes(k)?'≥ ':'')+fmt(x[k])+[' calories',' g protein',' g fiber',' g carbs',' g fat'][i]).filter(Boolean).join(' · ')));
   row.append(mealPicture(x)||el('span','rb-foodglyph','🍽'),description,el('span','','✓'));
   timeline.push({time:clock?clock.hour*60+clock.minute:Infinity,row});continue;
  }
  const row=el('div','rb-shoprow'),description=el('div');description.append(el('strong','',x.name),el('small','meal-portion',mealPortion201(x,library)||x.portion||'Portion size unrecorded'));
  description.append(el('small','',x.quickNutrient?mealClockLabel(x.time):nutrientKeys201.map((k,i)=>x[k]==null?null:fmt(x[k])+[' calories',' g protein',' g fiber',' g carbs',' g fat'][i]).filter(Boolean).join(' · ')));const image=mealPicture(x);if(image)description.prepend(image);row.append(description);timeline.push({time:Infinity,row});
 }
 for(const {row} of timeline.sort((a,b)=>a.time-b.time))meals.append(row);
if(hidden.length){
 const restore=el('details');restore.append(el('summary','','Removed meal slots'));
 for(const slot of trackerSlots().filter(s=>hidden.includes(s[1])))restore.append(btn('Restore '+slot[0],()=>{
  log().hiddenMealSlots=hidden.filter(k=>k!==slot[1]);if(!save()){log().hiddenMealSlots=hidden;return}render();
 }));
 meals.append(restore);
}shell.append(meals);if(currentPlans201().some(p=>Number(p.day)===S.day))shell.append(scheduledMeals(S.day,false));const supplement=card('Creatine',true);supplement.insertAdjacentHTML('beforeend',creatineTracker());shell.append(supplement);shell.append(btn('Plan week',planWeek,'rb-toolslink'),btn('Meal library, recommendations & macro editing',()=>legacy('nutritionlog'),'rb-toolslink'))}
function pantryView(){
 const c=card('Pantry inventory',true),recipes=recipesFor201(),parts=new Map();
 for(const r of recipes)for(const p of recipeParts201(r))parts.set(ingredientId201(p),p);
 for(const p of required201(currentPlans201()))parts.set(ingredientId201(p),p);
 for(const p of Object.values(S.pantry201||{}))parts.set(ingredientId201(p),p);
 c.append(el('h2','','My pantry'));const f=el('form'),item=el('select'),amount=el('input');amount.type='number';amount.min=0;amount.step='any';amount.required=true;
 for(const [id,p] of [...parts].sort((a,b)=>a[1].name.localeCompare(b[1].name)))item.add(new Option(p.name+' · '+p.unit,id));
 item.onchange=()=>{amount.value=S.pantry201?.[item.value]?.amount||0};item.onchange();
 for(const [name,input] of [['Ingredient',item],['Quantity on hand',amount]]){const l=el('label','',name);l.append(input);f.append(l)}
 const commit=el('button','','Update pantry');commit.type='submit';f.append(commit);
 f.onsubmit=e=>{e.preventDefault();const part=parts.get(item.value);if(!part||amount.value===''||+amount.value<0)return;S.pantry201??={};if(+amount.value)S.pantry201[item.value]={...part,amount:+amount.value};else delete S.pantry201[item.value];save();render()};c.append(f);
 for(const [id,p] of Object.entries(S.pantry201||{})){const row=el('div','rb-shoprow');row.append(el('span','',p.name),btn(fmt(p.amount)+' '+p.unit,()=>{item.value=id;item.onchange();amount.focus()}));c.append(row)}shell.append(c);
 const rec=card('Pantry recommendations',true),serv=Number(S.nexusHousehold)||1;rec.append(el('h2','','Meals from your pantry'));
 const ranked=recipes.map(r=>({r,missing:recipeParts201(r).map(p=>({...p,amount:p.amount*serv-stock201(p)})).filter(p=>p.amount>.001)})).sort((a,b)=>a.missing.length-b.missing.length);
 for(const {r,missing} of ranked.slice(0,4)){const row=el('div','rb-shoprow'),desc=el('div');desc.append(el('b','',r.name),el('small','',missing.length?'Need '+missing.map(p=>fmt(p.amount)+' '+p.unit+' '+p.name).join(', '):'Ready · '+serv+' servings'));row.append(desc,btn('Plan',()=>setPlans201([...currentPlans201(),createPlan201(r,S.day,serv)])));rec.append(row)}shell.append(rec)
}
function weeklyMealPlan(plans){
 const panel=card('Meal plan',true),form=el('form','meal-editor'),recipes=recipesFor201();
 const daysMeals=day=>plans.filter(p=>Number(p.day)===day);
 const day=el('select'),meal=el('select'),serv=el('input'),household=el('input');
 days.forEach((name,i)=>{
  const count=daysMeals(i).length;
  day.add(new Option(name+' · '+count+(count===1?' meal':' meals'),i));
 });
 day.value=selectedMealDay();

 for(const input of [household,serv])Object.assign(input,{type:'number',min:'.25',step:'.25',value:S.nexusHousehold||1,required:true});
 const householdLabel=el('label','','Default household servings');householdLabel.append(household);
 household.onchange=()=>{if(household.checkValidity()){S.nexusHousehold=household.valueAsNumber;serv.value=household.value;save()}};
 const picker=mealPicker(meal,'Search meals');mealField(form,'Day',day);form.append(picker.box);mealField(form,'Meal',meal);mealField(form,'Servings',serv);
 const suggestions=el('details','slot-recs'),suggestionList=el('div','slot-recs-list');
 suggestions.append(el('summary','','Suggested meals'),suggestionList);form.append(suggestions);
 const taste=foodTaste(recipes);
 const add=el('button','','Add meal');add.type='submit';form.append(add);
 form.onsubmit=e=>{
  e.preventDefault();const recipe=recipes[+meal.value];
  if(meal.selectedIndex>=0&&recipe)setPlans201([...currentPlans201(),createPlan201(recipe,+day.value,serv.valueAsNumber)]);
 };
 const portionPreview=el('small','meal-portion');meal.closest('label').after(portionPreview);
 portionPreview.after(btn('Edit ingredients & portions',()=>{if(meal.selectedIndex<0)return;const original=recipes[+meal.value];
  editMealParts(original,food=>{const i=recipes.push({...food,slot:original.slot})-1;showDay();picker.choose(i);});
 }));
 function showPortion(){const r=recipes[+meal.value];portionPreview.textContent=r?servingText201(mealPortion201(r),serv.valueAsNumber):'';}
 meal.addEventListener('change',showPortion);serv.addEventListener('input',showPortion);household.addEventListener('change',showPortion);showPortion();
 const list=el('section','week-day-meals');
 function showDay(){
  const name=days[+day.value],items=daysMeals(+day.value);
  const alreadyPlanned=items.reduce((total,p)=>plus(total,vec([p.name,'',...planNutrition(p)])),[0,0,0]);
  const picks=recipes.map((r,i)=>({i,r,taste:taste(r)})).filter(o=>o.taste.allowed);
  const fits=mealFitLevels(picks.map(o=>[o.r.name,'',...nutrientKeys201.map(k=>o.r[k]==null?null:o.r[k]*serv.valueAsNumber)]),alreadyPlanned);
  picks.forEach((o,i)=>o.fit=fits[i]);picks.sort((a,b)=>b.taste.matches-a.taste.matches||b.taste.priority-a.taste.priority||Number(b.taste.menu)-Number(a.taste.menu)||(a.fit<0?3:a.fit)-(b.fit<0?3:b.fit));
  const ranked=picks.map(o=>({name:o.r.name,value:o.i,macros:o.r,personal:o.taste.priority>0,slot:o.r.slot,family:o.r.ingredients?.split(', ')[0]}));
  const allowed=new Set(ranked.map(r=>r.value));
  picker.update([...ranked,...recipes.flatMap((r,i)=>allowed.has(i)?[]:[{name:r.name,value:i,macros:r,slot:r.slot,relevant:false}])],meal.value||ranked[0]?.value||'0');
  showPortion();
  suggestionList.replaceChildren(...mealShortlist(ranked,4).map(r=>picks.find(o=>o.i===r.value)).map(o=>btn([mealFitLabels[o.fit]||'Limited data',o.r.name,o.taste.reason,foodMacroSummary(o.r)].filter(Boolean).join(' · '),()=>picker.choose(o.i))));
  if(!picks.length)suggestionList.textContent='No matching suggestions. Search the full meal library.';
  list.setAttribute('aria-label',name+' meals');list.replaceChildren(el('h3','',name+'’s meals'));
  if(!items.length)list.append(el('p','','No meals planned for '+name+'.'));
  for(const plan of items){
   const change=btn('Change',()=>pickMeal(null,undefined,plan)),remove=btn('Remove',()=>setPlans201(currentPlans201().filter(p=>p.id!==plan.id)));
   change.setAttribute('aria-label','Change '+plan.name);remove.setAttribute('aria-label','Remove '+plan.name);
   list.append(plannedMealRow(plan,recipes,change,remove));
  }
 }
 day.onchange=()=>{planSelection={context:key(),day:+day.value};showDay()};serv.onchange=showDay;showDay();
 panel.append(el('h2','','Plan this week'),householdLabel,form,list);return panel;
}
function groceries(){tabs(['Shopping List','Pantry','Meal Plan']);weekControl();const plans=currentPlans201(),needed=required201(plans);
 if(sub.groceries==='Meal Plan'){shell.append(weeklyMealPlan(plans));return}
 if(sub.groceries==='Pantry'){pantryView();return}let row=el('div','rb-row rb-between');row.append(el('h2','','This Week’s Meals'),el('small','',needed.length+' ingredients'));shell.append(row);const groups={'Proteins':[], 'Carbs & produce':[], 'Other':[]};for(const n of needed){let name=n.name.toLowerCase();groups[/chicken|beef|turkey|egg|sirloin|ham|protein|yogurt|steak|fish/.test(name)?'Proteins':/bread|rice|potato|oat|fruit|banana|apple|berry|tortilla|shell|bun|cheerio|roll/.test(name)?'Carbs & produce':'Other'].push(n)}for(const [name,items] of Object.entries(groups)){if(!items.length)continue;let c=card(name,true);c.append(el('h2','',name+' ('+items.length+')'));for(const p of items){const r=el('div','rb-shoprow'),cb=el('input');cb.type='checkbox';const remaining=Math.max(0,p.amount-stock201(p));cb.checked=remaining<.0001;cb.setAttribute('aria-label','Add '+p.name+' to pantry');cb.title=cb.checked?'Already in pantry':'Mark purchased';cb.disabled=cb.checked;cb.onchange=()=>{if(cb.checked){purchase201(p,remaining);save();render()}};const desc=el('div');desc.append(el('span','',p.name),el('small','',fmt(p.amount)+' '+p.unit+' planned · '+fmt(stock201(p))+' '+p.unit+' on hand'));r.append(cb,desc,el('b','',remaining>=.0001?'Buy '+fmt(remaining)+' '+p.unit:'In pantry'));c.append(r)}shell.append(c)}if(!needed.length){let c=card('Shopping list',true);c.append(el('p','','Select weekly meals to generate your shopping list.'));shell.append(c,btn('Plan meals',()=>{openSection('Meal Plan')},'rb-cta'))}const manual=card('Manual shopping');manual.append(el('h2','','Manual shopping list'));for(const [i,name] of (S.shopping201?.[S.week]||[]).entries()){let r=el('div','rb-shoprow');r.append(el('span','',name),btn('Remove',()=>{S.shopping201[S.week].splice(i,1);save();render()}));manual.append(r)}let input=el('input');input.placeholder='Item and quantity';let f=el('form','rb-row');f.append(input,(()=>{let b=el('button','','Add');b.type='submit';return b})());f.onsubmit=e=>{e.preventDefault();if(input.value.trim()){((S.shopping201??={})[S.week]??=[]).push(input.value.trim());save();render()}};manual.append(f);shell.append(manual,btn('Pantry recommendations & original grocery list',()=>legacy('shop'),'rb-toolslink'))}
function recent(k){const map={weight:'Body weight',waist:'Waist',chest:'Chest',arm:'Left biceps',hips:'Hips / glutes',thigh:'Left thigh',neck:'Neck',fat:'Body fat %'};const measures=(S.measure17||[]).filter(x=>x.part===map[k]&&Number.isFinite(+x.v)).sort((a,b)=>b.date.localeCompare(a.date)).map(x=>({key:x.date,value:+x.v}));if(measures.length)return measures;return Object.entries(S.logs||{}).filter(([,v])=>v[k]!=null&&v[k]!==''&&Number.isFinite(+v[k])).sort((a,b)=>{let [w,d]=a[0].split('-').map(Number),[x,y]=b[0].split('-').map(Number);return x-w||y-d}).map(([key,v])=>({key,value:+v[k]}))}
function measurementUnit(key) {
 if(key==='fat') return '%';
 if(key==='weight') return S.units16?.weight==='kg'?'kg':'lb';
 return S.units16?.length==='cm'?'cm':'in';
}
function measurementValue(key,value) {
 const unit=measurementUnit(key);return value*(unit==='kg'?.45359237:unit==='cm'?2.54:1);
}
function trend(k='weight'){const title=k==='weight'?'Body weight':'Body fat';let c=card(title+' trend',true);c.append(el('h2','',title+' trend'));let data=recent(k).slice(0,12).reverse().map(x=>({...x,value:measurementValue(k,x.value)}));if(data.length<2){c.append(el('p','rb-note','Record two measurements to see your trend.'));return c}const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('class','rb-trend');svg.setAttribute('viewBox','0 0 320 115');let lo=Math.min(...data.map(x=>x.value))-1,hi=Math.max(...data.map(x=>x.value))+1;function add(tag,a,t){let e=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(a))e.setAttribute(k,v);if(t)e.textContent=t;svg.append(e)}for(let i=0;i<3;i++){let y=12+i*40;add('line',{x1:28,x2:309,y1:y,y2:y,stroke:'#345674'});add('text',{x:0,y:y+3,fill:'#d2e0ee','font-size':10},(hi-i*(hi-lo)/2).toFixed(0))}let pts=data.map((x,i)=>[30+i*275/(data.length-1),12+(hi-x.value)*80/(hi-lo)]);add('polygon',{points:'30,92 '+pts.map(p=>p.join(',')).join(' ')+' 305,92',fill:'#8066e3','fill-opacity':'.25'});add('polyline',{points:pts.map(p=>p.join(',')).join(' '),stroke:'#b79bff','stroke-width':2.5,fill:'none'});const readout=el('small','');pts.forEach(([x,y],i)=>{add('circle',{cx:x,cy:y,r:6,fill:'#54d5ef',stroke:'#eee0ff'});const dot=svg.lastChild;dot.setAttribute('tabindex','0');const label=data[i].key+' · '+fmt(data[i].value)+' '+measurementUnit(k);dot.setAttribute('aria-label',label);dot.onclick=dot.onfocus=()=>readout.textContent=label});c.append(svg,readout);return c}
function galleryCard(){let c=card('Progress photos',true),r=el('div','rb-row rb-between');r.append(el('h2','','Transformation'),btn('View all ›',()=>gallery19(),'rb-link'));c.append(r);let grid=el('div','rb-photos');for(const label of ['Front','Side','Back'])grid.append(btn('＋\n'+label,()=>gallery19()));c.append(grid);try{const req=chamberDatabase(nexus?'saiyanNexusPhotos17':'ascensionXPhotos17',1);req.onupgradeneeded=()=>req.result.createObjectStore('photos',{keyPath:'id'});req.onsuccess=()=>{const db=req.result,tx=db.transaction('photos','readonly'),get=tx.objectStore('photos').getAll();get.onsuccess=()=>{const photos=get.result.sort((a,b)=>b.date.localeCompare(a.date));if(!grid.isConnected)return;for(const [i,pose] of ['Front','Side','Back'].entries()){const photo=photos.find(x=>x.pose===pose);if(photo&&/^data:image\//.test(photo.data)){const image=el('img');image.src=artURL(photo.data);image.alt=pose+' · '+photo.date;image.onclick=()=>gallery19();const button=grid.children[i];button.replaceChildren(image);button.setAttribute('aria-label','Open '+pose+' progress photo')}}};tx.oncomplete=()=>db.close()}}catch(e){}return c}
function friends(){
 const panel=card('Friends',true),content=el('div');
 panel.append(content);shell.append(panel);
 ChamberFriends.mount(content,{preview:!!draft});
}
function activityTrends(overview=false){
 const c=card(overview?'Weekly activity':'Training trends',true);
 c.append(el('h2','',overview?'Activity · last 7 days':'Training trends'));
 const metrics={minutes:['Cardio time','min'],calories:['Burned calories','kcal'],hr:['Average workout heart rate','bpm'],steps:['Steps','steps'],workouts:['Completed workouts','workouts'],sets:['Logged lifting sets','sets']};
 const data=cardioUI.dailySeries(overview?7:56);
 function value(rows,key){
   if(key==='hr'){
     const minutes=rows.reduce((s,r)=>s+r.heartTime,0);
     return minutes?rows.reduce((s,r)=>s+r.heartSum,0)/minutes:null;
   }
   const values=rows.filter(r=>r[key]!=null);
   return values.length?values.reduce((s,r)=>s+r[key],0):null;
 }
 function unitValue(rows,key){
   const n=value(rows,key);if(n==null)return '—';
   const prefix=key==='calories'&&rows.some(r=>r.estimated)?'~':'';
   const units=metrics[key][1];
   return prefix+Math.round(n).toLocaleString()+' '+(n===1?units.replace(/s$/,''):units);
 }
 if(overview){
   c.append(el('p','activity-week-summary',unitValue(data,'minutes')+' of cardio · '+unitValue(data,'workouts')),
     btn('View activity trends',()=>openSection('Trends'),'rb-link'));return c;
 }
 const range=el('select'),metric=el('select'),readout=el('p','activity-trend-summary'),plot=el('div','activity-trend-chart'),dates=el('small','activity-trend-dates');
 for(const n of [7,28])range.add(new Option(n+' days',n));
 for(const [key,[name]] of Object.entries(metrics))metric.add(new Option(name,key));
 const controls=el('div','activity-trend-controls'),details=el('details'),rows=el('div','activity-trend-values');
 for(const [label,control] of [['Period',range],['Metric',metric]]){const wrap=el('label','',label);wrap.append(control);controls.append(wrap);}
 readout.setAttribute('aria-live','polite');details.append(el('summary','','Daily values'),rows);plot.setAttribute('aria-hidden','true');
 function draw(){
   const n=+range.value,key=metric.value,current=data.slice(-n),prior=data.slice(-2*n,-n);
   readout.textContent=unitValue(current,key)+' this period · '+unitValue(prior,key)+' previous '+n+' days';
   const peak=Math.max(1,...current.map(r=>r[key]||0));
   plot.replaceChildren();rows.replaceChildren();
   for(const r of current){
     const date=r.date.toLocaleDateString(undefined,{month:'short',day:'numeric'}),v=r[key],bar=el('i');
     bar.style.height=v==null||v===0?'0':Math.max(2,100*v/peak)+'%';plot.append(bar);
     const row=el('div','rb-row rb-between');row.append(el('span','',date),el('strong','',unitValue([r],key)));rows.append(row);
   }
   dates.textContent=current[0].date.toLocaleDateString(undefined,{month:'short',day:'numeric'})+' – '+current.at(-1).date.toLocaleDateString(undefined,{month:'short',day:'numeric'});
   if(value(current,key)==null)dates.textContent+=' · No recorded '+metrics[key][0].toLowerCase()+' in this period.';
 }
 range.onchange=metric.onchange=draw;draw();c.append(controls,readout,plot,dates,details);return c;
}
const sleepUI=ChamberSleep.ui({el,btn,card,dialog,field:mealField,receipt:trackerReceipt,refresh:()=>{if(!tools&&(page==='home'||(page==='progress'&&sub.progress==='Sleep')))draw()}});
function progress(){tabs(['Overview','Photos','Trends','Sleep']);if(sub.progress==='Sleep'){sleepUI.page(shell);return}if(sub.progress==='Photos'){shell.append(galleryCard());return}if(sub.progress==='Trends'){shell.append(activityTrends(),trend(),trend('fat'),btn('All strength & nutrition graphs',()=>legacy('progress'),'rb-cta'));return}let stats=el('div','rb-statgrid');for(const [label,k] of [['Weight','weight'],['Body Fat','fat']]){const r=el('div');r.append(el('small','',label),el('strong','',recent(k)[0]?fmt(measurementValue(k,recent(k)[0].value))+' '+measurementUnit(k):'—'));stats.append(r)}shell.append(stats,activityTrends(true),trend());const c=card('Body measurements',nexus);let row=el('div','rb-row rb-between');row.append(el('h2','','Body Measurements'),btn('Edit',()=>measurements19(),'rb-link'));c.append(row);let grid=el('div','rb-statgrid rb-measures');for(const [name,k] of [['Chest','chest'],['Arms','arm'],['Waist','waist'],['Hips','hips'],['Thighs','thigh'],['Neck','neck']]){let x=el('div');x.append(el('small','',name),el('strong','',recent(k)[0]?fmt(measurementValue(k,recent(k)[0].value))+' '+measurementUnit(k):'—'));grid.append(x)}c.append(grid);shell.append(c,galleryCard());const perf=card('Workout and nutrition progress',true),rows=allStats();perf.append(el('h2','','Training record'),el('p','',rows.filter(r=>r.complete).length+' completed workouts · '+rows.filter(r=>inGoals(r.t,r.w)).length+' days within nutrition goals'));const records=main.querySelectorAll('section');for(const section of records){if(/lifetime personal records/i.test(section.querySelector('h2')?.textContent||'')){const list=el('details');list.append(el('summary','','Personal records'));for(const item of section.querySelectorAll('p'))list.append(el('p','',item.textContent));perf.append(list);break}}shell.append(perf);shell.append(btn('Full measurements, records & graphs',()=>legacy('progress'),'rb-toolslink'))}
const paths=['<path d="M3 11 12 3l9 8v10h-6v-7H9v7H3z"/>','<path d="M3 8v8m4-11v14m10-14v14m4-11v8M7 12h10"/>','<path d="M5 3v7m4-7v7m-4 0h4m-2 0v11M17 3c-3 4-3 9 0 10h2V3m0 10v8"/>','<path d="M2 3h3l3 13h11l3-9H6m3 13h.01m9 0h.01"/>','<path d="M3 20h18M5 17v-5m5 5V8m5 9v-7m5 7V4"/>'];

function exercisePicture(name){
 const demo = el('exercise-demo'); demo.setAttribute('name', name); return demo;
}
const drinkPictures=[
 [/chocolate milk|milk.*chocolate/,'chocolate-milk'],[/iced coffee|coffee.*iced|cold brew/,'iced-coffee'],
 [/latte|cappuccino|macchiato|mocha/,'latte'],[/coffee|espresso/,'coffee'],
 [/iced tea|ice tea|tea.*iced|sweet tea/,'iced-tea'],[/\btea\b|matcha/,'tea'],
 [/energy drink|energy beverage|red bull|monster energy|celsius/,'energy-drink'],
 [/sports? drink|electrolyte|gatorade|powerade/,'sports-drink'],[/orange.*(?:soda|pop)|(?:soda|pop).*orange/,'orange-soda'],
 [/lemon.lime|sprite|7.up|ginger ale/,'lime-soda'],[/cola|pepsi|dr pepper|root beer|\bsoda\b/,'cola'],
 [/apple.*(?:juice|cider)|(?:juice|cider).*apple/,'apple-juice'],[/grape.*juice|juice.*grape/,'grape-juice'],
 [/cranberry.*(?:juice|cocktail)|juice.*cranberry/,'cranberry-juice'],[/orange.*juice|juice.*orange/,'orange-juice'],
 [/lemonade/,'lemonade'],[/green smoothie|vegetable smoothie|vegetable juice/,'green-smoothie'],[/smoothie/,'smoothie'],
 [/hard seltzer|sparkling water|seltzer|club soda/,'seltzer'],[/margarita/,'margarita'],[/vodka|tequila|\bgin\b/,'vodka'],
 [/whisk(?:e)?y|bourbon|brandy|dark rum/,'whiskey'],[/white wine|chardonnay|riesling|sauvignon blanc|pinot grigio/,'white-wine'],
 [/\bwine\b|merlot|cabernet|pinot noir/,'red-wine'],[/\bbeer\b|lager|pilsner|\bipa\b|\bstout\b/,'beer'],
 [/protein shake|protein drink|whey|milkshake|\bshake\b/,'shake'],[/\bmilk\b|fairlife/,'milk'],[/\bwater\b/,'water']
];
const pantryPictures=[
 [/cereal bar|granola bar|protein bar|nutrition bar/,'granola-bar'],[/potato chips|tortilla chips|doritos|cheetos|pringles/,'chips'],
 [/spaghetti|macaroni|fettuccine|ravioli|lasagna|penne|\bpasta\b/,'pasta'],[/soup|broth|chowder|stew/,'soup'],
 [/salad dressing/,'food-package'],[/\bsalad\b/,'salad'],[/sushi|california roll/,'sushi'],
 [/waffle/,'waffle'],[/pancakes?/,'pancakes'],[/donut|doughnut/,'donut'],[/ice cream|gelato|frozen yogurt/,'ice-cream'],
 [/brownie/,'brownie'],[/cookies?|biscuits?/,'cookies'],[/chocolate bar|dark chocolate|milk chocolate/,'chocolate'],
 [/hot dog|frankfurter/,'hot-dog'],[/burrito/,'burrito'],[/french fries|french fried potatoes/,'fries'],
 [/fried chicken|chicken drumstick/,'fried-chicken'],[/fish sticks|breaded fish|fish fillet/,'fish'],
 [/yogurt|yoghurt/,'yogurt'],[/boiled eggs?/,'boiled-egg'],[/broccoli/,'broccoli'],[/carrots?/,'carrots'],[/tomato(es)?$/,'tomatoes'],
 [/pizza sauce|pasta sauce|tomato sauce|marinara|salsa/,'sauce'],[/shrimp|prawns?/,'shrimp'],[/sausages?|bratwurst/,'sausages'],
 [/steak|sirloin|ribeye/,'steak'],[/pork chop|loin chop/,'pork-chop'],[/\bham\b/,'ham'],[/bagels?/,'bagel'],[/muffins?/,'muffin'],
 [/cheesecake|layer cake|\bcake\b/,'cake'],[/\bpie\b/,'pie'],[/crackers?/,'crackers'],[/granola/,'granola'],[/peanut butter/,'peanut-butter'],
 [/\b(jam|jelly|preserves)\b/,'jam'],[/olive oil|vegetable oil|canola oil/,'oil'],[/\bflour\b/,'flour'],[/\bbutter\b/,'butter'],
 [/candy|candies|gummies/,'candy'],[/\bgrapes?\b/,'grapes'],[/peach|nectarine/,'peach'],[/pineapple/,'pineapple'],[/green peas/,'peas'],[/\bbread\b/,'bread'],
 [/popcorn/,'popcorn'],[/cheddar|mozzarella|provolone|cream cheese|swiss cheese/,'cheese']
];
const foodPictures=[
 [/cheerios|o[- ]shaped cereal/,'cereal'],[/peanut butter.*banana.*toast|pb banana toast/,'pb-banana-toast'],
 [/french toast.*eggs/,'french-toast-eggs'],[/pancakes?.*strawberr/,'strawberry-pancakes'],
 [/eggs?.*toast.*banana/,'eggs-toast-banana'],[/egg.*sandwich/,'egg-sandwich'],
 [/cheeseburger/,'cheeseburger'],[/cottage cheese/,'cottage-cheese'],[/yogurt.*berr/,'yogurt-berries'],
 [/potato chips|classic lays|lay.?s classic/,'chips'],[/pretzels?/,'pretzels'],[/cheese and crackers|cheese.*crackers/,'cheese-crackers'],
 [/turkey.*sandwich/,'turkey-sandwich'],[/protein shake|whey|protein .*shake/,'shake']
];
const ingredientPictures=[
 [/\boat(?:s|meal)\b/,'oats'],[/sweet potato/,'sweet-potato'],[/\bpotato(?:es)?\b/,'potatoes'],
 [/chicken/,'chicken'],[/ground beef|lean beef/,'beef'],[/turkey/,'turkey'],[/salmon/,'salmon'],
 [/tofu/,'tofu'],[/lentils?/,'lentils'],[/chickpeas?/,'chickpeas'],[/black beans/,'beans'],[/tuna/,'tuna'],
 [/eggs?/,'eggs'],[/toast|whole wheat bread/,'toast'],[/rice/,'rice'],[/quinoa/,'quinoa'],[/tortilla|whole grain wrap/,'tortilla'],
 [/fairlife|^milk$/,'milk'],[/\b(nuts|almonds|walnuts)\b/,'nuts'],[/\b(beer|lager|ale)\b/,'beer'],
 [/banana/,'banana'],[/apple/,'apple'],[/strawberr/,'strawberries'],[/raspberr/,'raspberries'],[/blueberr/,'blueberries'],[/orange/,'orange']
];
const restoredPhotos={
 'r4-food0.jpg':'classic-breakfast-hd','r4-food1.jpg':'classic-chicken-hd','r4-food2.jpg':'classic-shake-hd','r4-food3.jpg':'classic-steak-hd'
};
function sharpenClassic(image,path){
 if(restoredPhotos[path]){
  image.srcset=artURL(path)+' 69w, '+mealArt(restoredPhotos[path])+' 620w';
  image.sizes='(max-width: 600px) 160px, 200px';
 }
}
function emptyMealPicture(slot){
 const path={breakfastChoice:'r4-food0.jpg',lunchChoice:'r4-food1.jpg',am:photoAssets[15],pm:photoAssets[15],extra:photoAssets[15],shakeChoice:'r4-food2.jpg',dinner:'tacos.webp'}[slot];
 if(!path)return null;
 const img=el('img','nx-mealpic');img.alt='';img.src=artURL(path);sharpenClassic(img,path);return img;
}
const mealArt=name=>'meal-art/'+name+'.webp';
function mealPicture(item){
 if(!item)return null;
 const title=String(item.name||item[0]||'').trim(),name=title.toLowerCase().replace(/ · (?:label serving|\d.*)$/,'');
 const liquid=item.basis==='ml'||item.group==='drink'||item.group==='alcohol';
 if(!name)return null;
 let classic=D.names.findIndex(n=>n.toLowerCase()===name);
 if(classic<0)classic=D.names.findIndex(n=>n.length>7 && name.includes(n.toLowerCase()));
 const alias={'beef quesadilla':9,'beef burrito':3,'chicken and potatoes':10,'everyday shake':12,'muscle-building shake':13,'high-fiber shake':14};
 const index=classic>=0?classic:alias[name];
 const pizza=/\bpizza\b/.test(name) && !/\b(sauce|seasoning|rolls?|crust|dough|snack mix)\b/.test(name);
 let src=name==='hard-shell beef tacos'?artURL('tacos.webp'):index!=null?photoAssets[index]:pizza?photoAssets[D.names.indexOf('Pizza night')]:null,side;
 if(!src){
  if(/snack mix/.test(name))src=photoAssets[15];
  else if(/eggs?.*toast.*banana|three eggs and toast/.test(name))src='r4-food0.jpg';
  else if(/grilled chicken.*potato/.test(name))src='r4-food1.jpg';
  else if(/grilled steak|sirloin steak/.test(name))src='r4-food3.jpg';
 }
 if(!src){
  const parts=name.split(/\s+(?:with|and|&|\+)\s+/);
  const find=(rules,text)=>rules.find(([rule])=>rule.test(text))?.[1];
  const match=text=>find(foodPictures,text)||find(pantryPictures,text)||find(ingredientPictures,text);
  const dessert=/\b(cake|cookie|ice cream|bar|sauce|marinad\w*|vinegar|chips|seasoning|beans|powder)\b/.test(name);
  const beverage=liquid||!dessert && /\b(drink|beverage|juice|beer|wine|vodka|whiskey|margarita|water|soda|cola|coffee|tea|smoothie|latte|lemonade|seltzer)\b/.test(name);
  const primary=(beverage && find(drinkPictures,name))||match(name)||(!dessert && find(drinkPictures,name));
  if(primary){
   if(primary==='cereal')src=mealArt(/banana/.test(name)?'cereal-banana':/honey nut/.test(name)?'honey-nut-cheerios':/milk|fairlife/.test(name)?'cereal-milk-hd':'original-cheerios');
   else{
    src=mealArt(primary);
    if(parts.length>1 && match(parts[0])===primary && !['cereal','eggs-toast-banana','french-toast-eggs','yogurt-berries','pb-banana-toast'].includes(primary)){
     side=match(parts.slice(1).join(' '));if(side===primary)side=null;
    }
   }
  }
 }
 const exactPhoto=productLibrary.picture(item);
 const generic=!src&&!exactPhoto;if(generic)src=mealArt(liquid?'drink-bottle':'food-package');
 const img=el('img','nx-mealpic');img.alt=generic?(liquid?'Beverage':'Food item'):'Illustration of '+title;img.loading='lazy';
 if(src){img.src=src;sharpenClassic(img,src);}
 if(exactPhoto){
  const fallback=src||mealArt(liquid?'drink-bottle':'food-package');
  img.onerror=()=>{img.onerror=null;img.src=fallback;img.alt=title;};
  img.src=exactPhoto;img.alt=title;side=null;
 }
 let visual=img;
 if(side){
  visual=el('span','nx-mealpic meal-pair');const garnish=el('img');garnish.alt='';garnish.src=mealArt(side);visual.append(img,garnish);
 }
 if(item.foodPhoto201){
  const holder=el('span','nx-mealpic meal-saved-photo');
  if(src)holder.append(visual);else holder.append(document.createTextNode('🍽'));
  foodPhotoStore201('readonly',s=>s.get(item.foodPhoto201)).then(url=>{
   if(!url)return;const saved=el('img');saved.alt='Saved photo of '+name;saved.onload=()=>holder.replaceChildren(saved);saved.src=url;
  }).catch(()=>{});return holder;
 }
 return visual;
}
window.nexusMealPicture=mealPicture;

function openMyProfile(){
 if(!window.ChamberNative?.friendsProof){openTrainingGoals();return}
 openFriends();ChamberFriends.editSelf();
}
function openTrainingGoals(){
 const modal=openProfileSettings();
 const goals=q('#personal11',modal).closest('details');
 goals.open=true;goals.scrollIntoView({block:'start'});
}
function restorePageAppearance(){
 const current=page;
 const {a,d}=dialog('Restore page defaults');
 a.append(el('p','','Restore the artwork, panels and text colors for this page or for every page?'));
 const status=el('p','');status.setAttribute('role','status');
 function restorePages(pages){
   const oldThemes=S.rbThemes,oldArt=S.nexusArtwork14,oldIds=ChamberArt.ids(S);
   // An empty theme also overrides themes imported from older versions.
   S.rbThemes={...oldThemes,...Object.fromEntries(pages.map(p=>[p,{}]))};
   const used=usedArtwork(S.rbThemes,S.nexusPresets);
   S.nexusArtwork14=Object.fromEntries(Object.entries(oldArt||{}).filter(([key])=>used.has(key)));
   if(!save()){
     S.rbThemes=oldThemes;S.nexusArtwork14=oldArt;
     status.textContent='Could not save. Try again.';return;
   }
   const remaining=ChamberArt.ids(S);
   ChamberArt.remove([...oldIds].filter(id=>!remaining.has(id))).catch(()=>{});
   d.remove();draw();trackerReceipt(pages.length===1?'Page appearance restored':'All page appearances restored');
 }
 a.append(btn('Restore this page · '+current[0].toUpperCase()+current.slice(1),()=>restorePages([current])),
   btn('Restore all pages',()=>restorePages(Object.keys(scenes))),btn('Cancel',()=>d.remove()),status);
}
function appearanceSetting(){
 const controls=el('div','appearance-controls');
 function preference(label,options){
   const field=el('label','club-setting',label),select=el('select');
   select.setAttribute('aria-label',label);
   for(const [value,name] of options)select.add(new Option(name,value));
   field.append(select);controls.append(field);return select;
 }
 const mode=preference('App appearance',[['chamber','Training Chamber'],['simplified','Simplified']]);
 const scheme=preference('Simplified mode',[]);
 for(const [group,prefix] of [['Saved backgrounds and panels',''],['Plain backgrounds and panels','full-']]){
   const options=el('optgroup');options.label=group;
   for(const [value,label] of [['light','Light'],['dark','Dark']]){
     options.append(new Option(prefix?'Full Simplified '+label:label,prefix+value));
   }
   scheme.append(options);
 }
 const background=preference('Page background',[['theme','Use saved theme'],['plain','Plain']]);
 const customize=btn('Simplified customization',()=>{
   const host=controls.closest('#rb-dialog,.hud-settings');
   if(host?.id==='rb-dialog')host.remove();
   else if(host){host.hidden=true;document.body.style.overflow=''}
   studio();
 },'simplified-customization');
 controls.append(customize);
 controls.append(btn('Restore page defaults…',()=>{
   const hud=controls.closest('.hud-settings');
   if(hud){hud.hidden=true;document.body.style.overflow=''}
   restorePageAppearance();
 }));
 const nutrition=preference('Home nutrition',[['auto','Match appearance'],['panel','Daily nutrition panel'],['tiles','Individual trackers']]);
 function sync(){
   mode.value=clubMode()?'simplified':'chamber';
   const color=clubMode()?S.clubAppearance:(S.clubColorMode||'light');
   scheme.value=(S.clubCustomization===true?'':'full-')+color;
   customize.hidden=!clubMode();
   background.value=fullSimplified()||S.clubPlainBackground===true?'plain':'theme';
   background.disabled=fullSimplified();
   background.parentElement.hidden=!clubMode();
   scheme.parentElement.hidden=!clubMode();
   nutrition.value=S.homeNutritionLayout||'auto';
 }
 function apply(event){
   const before=[S.clubAppearance,S.clubColorMode,S.homeNutritionLayout,S.clubCustomization,S.clubPlainBackground];
   if(event.target===background)S.clubPlainBackground=background.value==='plain';
   S.clubCustomization=!scheme.value.startsWith('full-');
   S.clubColorMode=scheme.value.replace(/^full-/,'');S.clubAppearance=mode.value==='simplified'?S.clubColorMode:'chamber';
   S.homeNutritionLayout=nutrition.value;
   if(!save()){
     [S.clubAppearance,S.clubColorMode,S.homeNutritionLayout,S.clubCustomization,S.clubPlainBackground]=before;
     sync();trackerReceipt('Could not save appearance');return;
   }
   sync();draw();
 }
 mode.onchange=scheme.onchange=nutrition.onchange=background.onchange=apply;
 sync();return controls;
}
function openProfileSettings(){
 q('.hero .asc-settings')?.click();
 const modal=q('.hud-settings');
 if(modal&&!q('.launch-settings-shortcut',modal)){
   const button=btn('Loading screens',()=>{modal.hidden=true;document.body.style.overflow='';effectSettings()},'launch-settings-shortcut');
   const sound=btn('Workout start sound',()=>{
     modal.hidden=true;document.body.style.overflow='';
     const {a}=dialog('Workout start sound');ChamberLaunch.workoutSoundSettings(a);
   });
   modal.prepend(q('header',modal),appearanceSetting(),button,sound,btn('Workout history',()=>{modal.hidden=true;document.body.style.overflow='';workoutHistory()}),btn('Reset cardio',()=>{if(cardioUI.reset())trackerReceipt('Cardio reset')}));
 }
 else if(modal)q('.appearance-controls',modal)?.replaceWith(appearanceSetting());
 if(modal)modal.scrollTop=0;
 return modal;
}
function effectSettings(){const {a,d}=dialog('Screen effects & sound');window.ChamberLaunch.settings(a);ChamberLaunch.workoutSoundSettings(a);a.append(el('p','rb-note','Volume applies to the entry cue and tab effects. Choose Saved navigation effect to use your fighter’s sound on the bottom tabs.'));for(const [id,label] of [['power-work','Workout fighter'],['power-mode','Workout effect'],['power-nav','Navigation fighter'],['power-navmode','Navigation effect'],['power-volume','Volume'],['power-visual','Visual energy aura']]){const orig=document.getElementById(id);if(!orig)continue;const field=orig.cloneNode(true);field.removeAttribute('id');field.value=orig.value;field.checked=orig.checked;const lab=el('label','',label);lab.append(field);field.onchange=()=>{orig.value=field.value;orig.checked=field.checked;orig.dispatchEvent(new Event('change',{bubbles:true}))};a.append(lab)}a.append(btn('Preview workout effect',()=>window.ascAchievement?.('preview',a)),btn('Preview navigation effect',()=>ChamberLaunch.navigation(a)),btn('Advanced audio & imported clips',()=>{d.remove();legacy(pageMap[page]);q('.asc-settings')?.click()}))}
function previousSets(name){let entries=Object.entries(S.logs||{}).sort((a,b)=>{const [w,d]=a[0].split('-').map(Number),[x,y]=b[0].split('-').map(Number);return x-w||y-d});for(const [k,l] of entries){const [w,d]=k.split('-').map(Number);if(w>S.week||(w===S.week&&d>=S.day))continue;let i=dayRoutine(d,w).findIndex(r=>r[0]===name);if(i<0)continue;let sets=(l['sets19_'+i]||[]).filter(x=>x.w!=null&&x.r!=null&&Number.isFinite(+x.w)&&Number.isFinite(+x.r));if(sets.length)return sets;const match=String(l['lift'+i]||'').match(/^(\d+(?:\.\d+)?)\s*x\s*(\d+)/i);if(match)return [{w:+match[1],r:+match[2]}]}return []}
function recommendedSetRest([name,prescription]){
 const reps=Number(String(prescription).match(/[x×]\s*(\d+)/i)?.[1]);
 if(/stretch|mobility|yoga/i.test(name))return 30;
 if(/squat|deadlift|\brdl\b|bench|press|row\b|pull[- ]?up|chin[- ]?up|lunge|hip thrust/i.test(name))
   return reps>0&&reps<=6?180:120;
 if(/curl|raise|extension|pushdown|fly|plank|crunch|calf/i.test(name))return 60;
 return 90;
}
function guidedWorkout(onLeave=render){
 const k=key(),routine=dayRoutine(S.day).map(r=>[...r]),record=log(),sessions=S.nxSessions??={};
 if(!routine.length)return;
 const names=routine.map(r=>r[0]);
 let st=sessions[k];
 if(!st||!Array.isArray(st.names)||st.names.join('|')!==names.join('|')){
   st=sessions[k]={status:'ready',names,index:Math.max(0,routine.findIndex((_,i)=>!record['done'+i])),elapsed:0,restEnd:0};
 }
 if(!Number.isInteger(st.index)||st.index<0||st.index>=routine.length)st.index=Math.max(0,routine.findIndex((_,i)=>!record['done'+i]));
 st.drafts??={};
 if(!st.restOverrides){
   st.restOverrides={};
   if(st.restSeconds&&st.restSeconds!==90)for(const name of names)st.restOverrides['exercise:'+name]=st.restSeconds;
 }
 const {a,d}=dialog('Workout · '+dayName(S.day));d.classList.add('nx-session');
 const close=q('button',a),body=el('div','nx-session-body');a.append(body);
 const unit=preferredLiftUnit,factor=()=>unit()==='kg'?.45359237:1;
 const sec=()=>Math.floor((st.elapsed||0)+(st.status==='active'&&st.started?Math.max(0,Date.now()-st.started)/1000:0));
 const clock=n=>Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
 let timer=0,elapsed,rest,selection;
 function stop(){
   if(st.status!=='active')return;
   cardioUI.recordLifting(st.started,Date.now(),st.energyId,st.energyLink||workoutCardioLink());st.elapsed=sec();st.restLeft=Math.max(0,(st.restEnd||0)-Date.now());
   st.started=st.restEnd=0;st.status='paused';clearInterval(timer);save();
   ChamberLaunch.setRestDeadline(0);ChamberLaunch.stopWorkoutSound();
 }
 function start(){
   if(st.status==='active')return;
   if(st.status==='finished'){st.elapsed=0;st.restLeft=0;}
   if(!st.energyId||st.status==='finished')st.energyId=crypto.randomUUID?.()||'workout-'+Date.now();
   st.status='active';st.started=Date.now();st.energyLink=workoutCardioLink();
   st.restEnd=st.restLeft?st.started+st.restLeft:0;st.restLeft=0;save();
   ChamberLaunch.prepareRestSound();ChamberLaunch.setRestDeadline(st.restEnd);
   drawSession();timer=setInterval(updateClock,500);ChamberLaunch.playWorkoutSound(a).catch(()=>{});
 }
 function leave(){stop();d.remove();onLeave()}
 if(st.status==='active')stop();
 close.onclick=leave;
function required(i){return Math.max(1,Math.min(20,parseInt(routine[i][1])||3))}function sets(i){return (record['sets19_'+i]||[]).filter(x=>x.w!=null&&x.r!=null&&Number.isFinite(+x.w)&&Number.isFinite(+x.r)&&+x.r>0)}function nextIncomplete(i){for(let j=1;j<=routine.length;j++){let x=(i+j)%routine.length;if(!record['done'+x])return x}return (i+1)%routine.length}function updateClock(){
 if(!d.isConnected){clearInterval(timer);return}
 elapsed.textContent=clock(sec());
 const energy=body.querySelector('[data-lifting-calories]');if(energy){
   const burned=cardioUI.liftingCalories(st,workoutCardioLink());
   energy.textContent=burned==null?'Burned calories · add your weight to estimate':(burned.estimated?'~':'')+burned.value+' burned calories';
 }
 const seconds=Math.max(0,Math.ceil(((st.restEnd||0)-Date.now())/1000));
 if(st.status==='active')rest.textContent=seconds?'Rest · '+clock(seconds):'Ready for next set';
 else rest.textContent=st.status==='paused'?'Workout stopped':st.status==='finished'?'Workout finished':'Ready to start';
}
function drawSession(){body.replaceChildren();let top=el('div','session-clock');elapsed=el('strong','','0:00');rest=el('span','');top.append(elapsed,rest);const units=el('select');units.setAttribute('aria-label','Weight unit');units.add(new Option('Pounds','lb'));units.add(new Option('Kilograms','kg'));units.value=unit();units.onchange=()=>{S.liftUnit19=units.value;save();drawSession()};top.append(units);body.append(top);
 const active=st.status==='active';
 close.setAttribute('aria-label',active?'Pause and close workout':'Close workout');
 body.append(btn(active?'Stop workout':st.status==='paused'?'Resume workout':'Start workout',active?()=>{stop();drawSession()}:start,active?'session-toggle':'session-toggle nx-gold'));
 const burn=el('small');burn.dataset.liftingCalories='';body.append(burn);
 let done=routine.filter((_,i)=>record['done'+i]).length;body.append(el('small','',done+' / '+routine.length+' exercises complete'),bar(done,routine.length,'green'));selection=el('div','nx-exselect');routine.forEach((r,i)=>{let b=btn('',()=>{st.index=i;save();drawSession()},i===st.index?'nx-current':'');b.append(muscleDiagram(r[0]),(()=>{let t=el('div');t.append(el('b','',r[0]),el('small','',muscleGroups(r[0]).join(' · ')),el('small','',sets(i).length+' / '+required(i)+' sets · '+r[1]));return t})(),el('span','',record['done'+i]?'✓':i===st.index?'▶':'○'));selection.append(b)});const queue=el('details','session-queue');queue.append(el('summary','','Exercises · '+routine.length),selection);body.append(queue);let i=st.index,r=routine[i],logged=sets(i),prior=previousSets(r[0]),j=logged.length,reference=prior[Math.min(j,prior.length-1)],last=logged.at(-1)||reference;const recommended=recommendedSetRest(r),restKey='exercise:'+r[0];
let panel=el('div','nx-active-set');panel.append(el('h3','',r[0]+' · '+(j>=required(i)?'Extra set '+(j-required(i)+1):'Set '+(j+1)+' of '+required(i))),el('small','',r[1]+' · Target '+r[2]));let media=el('div','nx-motion');media.append(exercisePicture(r[0]),muscleDiagram(r[0]));let tips=el('a','','Movement reference & instructions');tips.href='https://www.google.com/search?q='+encodeURIComponent(r[0]+' proper exercise form');tips.target='_blank';tips.rel='noopener noreferrer';media.append(tips);panel.append(media,el('p','movement-cue',movement(r[0])));if(reference)panel.append(el('small','','Previous session: '+fmt(reference.w*factor())+' '+unit()+' × '+reference.r+' reps'));let inputs=el('div','nx-set-inputs');let w=el('input'),rep=el('input');for(let x of [w,rep]){x.type='number';x.min='0';x.inputMode='decimal'}w.step='any';rep.min='1';rep.step='1';rep.inputMode='numeric';const guessed=String(r[2]).match(/\d+(?:\.\d+)?/);w.value=last?+(last.w*factor()).toFixed(2):guessed?+(startingPounds(r[2])*factor()).toFixed(2):'';const repTarget=String(r[1]).match(/[x×]\s*(\d+)/i);rep.value=last?.r??(repTarget?+repTarget[1]:'');if(st.drafts[i]){w.value=st.drafts[i].w==null?'':+(st.drafts[i].w*factor()).toFixed(2);rep.value=st.drafts[i].r??''}w.oninput=rep.oninput=()=>{st.drafts[i]={w:w.value===''?null:+w.value/factor(),r:rep.value};save()};for(const [label,x] of [['Weight ('+unit()+')',w],['Reps',rep]]){let l=el('label','',label);l.append(x);inputs.append(l)}panel.append(inputs);let message=el('small','nx-message','');panel.append(message);let complete=btn('✓ COMPLETE SET',()=>{if(w.value===''||rep.value===''||!Number.isFinite(+w.value)||+w.value<0||!Number.isInteger(+rep.value)||+rep.value<1){message.textContent='Enter a valid weight and positive whole reps.';return}delete st.drafts[i];const entry={w:+w.value/factor(),r:+rep.value};const list=[...sets(i),entry];record['sets19_'+i]=list;const best=list.reduce((a,b)=>a.w>=b.w?a:b);record['lift'+i]=`${+best.w.toFixed(2)} x ${best.r} x ${list.length}`;if(list.length>=required(i))markExerciseDone(record,i,true);st.restEnd=Date.now()+1000*(st.restOverrides[restKey]??recommended);ChamberLaunch.setRestDeadline(st.restEnd);save();drawSession();window.ascAchievement?.('set',q('.nx-active-set',a))},'nx-gold');complete.disabled=!active;panel.append(complete);if(logged.length){const history=el('details');history.append(el('summary','','Logged sets ('+logged.length+')'));logged.forEach((x,k)=>{let line=el('div','rb-row rb-between');line.append(el('span','',`Set ${k+1} · ${fmt(x.w*factor())} ${unit()} × ${x.r}`),btn('Edit',()=>{line.replaceChildren();const weight=el('input'),reps=el('input');Object.assign(weight,{type:'number',step:'any',min:'0',value:+(x.w*factor()).toFixed(2)});Object.assign(reps,{type:'number',min:'1',step:'1',value:x.r});weight.setAttribute('aria-label','Edit set weight');reps.setAttribute('aria-label','Edit set repetitions');line.append(weight,reps,btn('Save edit',()=>{if(weight.value===''||!weight.checkValidity()||!reps.value||!reps.checkValidity())return;const list=sets(i);list[k]={w:+weight.value/factor(),r:+reps.value};record['sets19_'+i]=list;const best=list.reduce((a,b)=>a.w>=b.w?a:b);record['lift'+i]=best.w+' x '+best.r+' x '+list.length;save();drawSession()}),btn('Cancel',drawSession));weight.focus()}),btn('Remove',()=>{if(!confirm('Remove this logged set?'))return;let list=sets(i);list.splice(k,1);record['sets19_'+i]=list;if(list.length){const best=list.reduce((a,b)=>a.w>=b.w?a:b);record['lift'+i]=`${+best.w.toFixed(2)} x ${best.r} x ${list.length}`}else delete record['lift'+i];markExerciseDone(record,i,list.length>=required(i));save();drawSession()}));history.append(line)});panel.append(history)}body.append(panel);const restRow=el('div','rb-row rb-between'),restSelect=el('select');
 restSelect.setAttribute('aria-label','Rest after '+r[0]);
 restSelect.add(new Option('Recommended · '+recommended+' sec','auto'));
 for(const n of [30,60,90,120,180])restSelect.add(new Option(n+' sec rest',n));
 restSelect.value=st.restOverrides[restKey]??'auto';
 restSelect.onchange=()=>{
   if(restSelect.value==='auto')delete st.restOverrides[restKey];else st.restOverrides[restKey]=+restSelect.value;
   save();
 };
 restRow.append(restSelect,btn('Skip rest',()=>{st.restEnd=st.restLeft=0;ChamberLaunch.setRestDeadline(0);save();updateClock()}));
 body.append(restRow,ChamberLaunch.restToggle());
 let nav=el('div','nx-session-actions');nav.append(btn('‹ Previous',()=>{st.index=(i+routine.length-1)%routine.length;save();drawSession()}),btn('Next exercise ›',()=>{st.index=nextIncomplete(i);save();drawSession()}),btn('Save and close',leave),btn('Finish workout',()=>{let remain=routine.filter((_,j)=>!record['done'+j]).length;if(remain&&!confirm(remain+' exercises remain. Finish this session anyway? Your logged sets will be kept.'))return;ChamberLaunch.setRestDeadline(0);ChamberLaunch.stopWorkoutSound();if(st.status==='active')cardioUI.recordLifting(st.started,Date.now(),st.energyId,st.energyLink||workoutCardioLink());st.elapsed=sec();st.restLeft=0;st.status='finished';st.finishedDate50=chamberDateKey(Date.now());st.started=0;st.restEnd=0;save();window.ascAchievement?.('workout',a);clearInterval(timer);d.remove();onLeave()},'nx-gold'));nav.lastElementChild.disabled=st.status==='ready'||st.status==='finished';
 body.append(nav,cardioUI.exerciseTracker(workoutCardioLink()));updateClock()}
drawSession();
}
function elements(){
 const theme=displayTheme();
 const entries=[...shell.querySelectorAll('.wordmark,.scene-art,.zc-hero-btn,.zc-cal-ring,.zc-water,.zc-macro,.zc-week-row,.zc-action-row,.rb-cta,.tiles button,.mission .mini-cta,.rb-nline,.rb-foodrow,.rb-exrow,.rb-bar,.dashboard-links button')];
 const counts=new Map();for(const n of entries){
 const group=n.closest('.dashboard-links')?'Food scanner':n.closest('[data-card]')?.dataset.card||page;
 const label=n.matches('.scene-art')?'Character artwork':n.matches('.wordmark')?'Page title':n.matches('.rb-bar')?'Progress bar':n.querySelector('.metric-name')?.lastChild.textContent||n.querySelector('strong,small,b')?.textContent||n.textContent.trim().slice(0,36);
 const savedLabel=n.matches('.action-plate')&&n.querySelector('.workout-seal')?(label==='Resume workout'?'Resume workout  ▸':'Start workout  ▸'):label;
 const base=group+' / '+savedLabel,idx=(counts.get(base)||0)+1;counts.set(base,idx);n.dataset.element=base+(idx>1?' '+idx:'');
 const own=theme.cards?.[n.dataset.element];
 if(own&&Object.keys(own).length){n.classList.add('styled-element');applyStyle(n,own)}
 }
}
function draw(){
 prepareRepeatedWorkout();checkedCache=null;
 clearTimeout(nextMealTimer);
 if(shell.contains(main))engineAnchor.after(main);
 shell.replaceChildren();shell.dataset.page=page;applyAppearance();
 const t=displayTheme();shell.dataset.themed=String(!!(t.art||t.background||t.pageEnergy||t.plain));shell.dataset.plain=String(!!t.plain);shell.style.background=plainSimplifiedBackground()?'var(--club-paper)':(t.pageColor||'');
 backdrop();header();
 if(tools){
   const entry=toolGroups[page]?.find(([,route])=>route===view);
   // The engine adds shared reference panels before its destination-specific guide.
   const guide=main.querySelector(':scope > section.guide');
   if(guide)main.prepend(guide);
   const browse=view==='daily' && main.querySelector('[data-exercise-library]');
   if(browse)main.prepend(browse);
   back.replaceChildren(btn('‹ '+page[0].toUpperCase()+page.slice(1),()=>go(page)),el('h2','plate-title',entry?.[0]||'Exercise library'));
   shell.append(back,main);
 }else if(sub[page]==='Tools')featurePage();
 else ({home,training,nutrition,groceries,progress,friends})[page]();
 clubArrange();elements();
 if(clubMode()&&!plainSimplifiedBackground()&&(t.art||t.background?.art||t.pageColor||t.pageEnergy)){
   const backdrop=t.plain||t.pageEnergy?null:sceneBackground(t);
   const surface=backdrop?{fill:'art',picture:backdrop}:{fill:'solid',background:t.pageColor||palette[t.pageEnergy],alpha:100};
   for(const node of shell.querySelectorAll('.zc-top,.zc-mobile-head'))applyPanelInk(node,surface);
 }
 markPanelText(shell);drawDock();if(!draft)ChamberFriends.trainChanged();
}
function navArtwork(destination,index){
 return destination==='friends'?'friends-potara.webp':artURL('nav'+index+'.jpg');
}
function drawDock(){
 if(clubMode()){clubDock();return}
 dock.removeAttribute('role');dock.removeAttribute('aria-label');
 const entries=Object.keys(pageMap);
 const active=page;
 dock.classList.toggle('with-friends',entries.includes('friends'));
 dock.replaceChildren();
 entries.forEach((destination,i)=>{
   const b=btn('',()=>{
     const modal=q('#rb-dialog');
     if(modal?.matches('.nx-session,.studio-dialog'))(q('.studio-head .gear',modal)||q('button',modal))?.click();
     if(modal?.isConnected)modal.remove();
     if(active!==destination)ChamberLaunch.navigation(b);
     if(sub[destination]==='Tools')sub[destination]=sections[destination][0];
     go(destination);
   },destination===active?'rb-selected':'');
   const icon=el('img','rb-nav-art');icon.src=navArtwork(destination,i);icon.alt='';icon.draggable=false;
   b.append(icon,el('span','',destination[0].toUpperCase()+destination.slice(1)));
   b.setAttribute('aria-current',destination===active?'page':'false');
   dock.append(b);
 });
}

function internArtwork(object,key,assets){
 const image=object?.[key];
 if(typeof image!=='string'||!image.startsWith('data:image/'))return;
 let id=Object.keys(assets).find(k=>assets[k]===image);
 if(!id){id='nx-art:'+(crypto.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2));assets[id]=image}
 object[key]=id;
}
function usedArtwork(themes,presets){
 const used=new Set();
 for(const theme of [...Object.values(themes||{}),...(presets||[]).map(p=>p.theme)]){
   used.add(theme?.art);used.add(theme?.background?.art);
   for(const style of [theme?.all,...Object.values(theme?.cards||{})])used.add(style?.picture);
 }
 return used;
}

const borderFinishes=[
 ['original','Page metal'],['gold','Gold alloy'],['blue','Blue steel'],['red','Red'],['white','White'],['green','Green']
];
const auraColors=[
 ['gold','Gold'],['red','Red'],['blue','Blue'],['green','Green'],['violet','Violet'],['rose','Rose'],['silver','Silver']
];
function auraSwatches(current,choose) {
 const group=el('div','aura-swatches');
 group.setAttribute('role','group');group.setAttribute('aria-label','Aura color');
 for(const [key,label] of auraColors){
   const b=btn('',()=>choose(key));b.dataset.aura=key;b.title=label+' aura';
   b.setAttribute('aria-label',b.title);b.setAttribute('aria-pressed',String(key===current));group.append(b);
 }
 return group;
}
const quickBorders=[
 ...borderFinishes.map(([value,label])=>[label,value,'none']),
 ['SSJ2 lightning','','lightning'],['Golden aura','','aura'],['Aura + lightning','','charged']
];
const panelColors=[
 ['Default',null],['Charcoal','#20252d'],['Navy','#142b46'],['Forest','#183c32'],
 ['Burgundy','#4a2332'],['Plum','#392c4d'],['Teal','#114349'],['Bronze','#493820']
];
const textColors=[['Automatic',null],['White','#ffffff'],['Black','#000000'],['Gold','#ffd078'],['Blue','#91d6ff']];
const quickPhotos=[
 ['Highlands','saiyan-highlands.webp'],['Gravity Room','gravity-room.webp'],['Korin’s tower','korin-sanctuary.webp'],
 ['Capsule Corp','capsule-lab.webp'],['The Lookout','lookout-terrace.webp'],['Z Fighters',reunionArt]
];
function quickPanel(panel) {
 const dest=page,id=panel.dataset.card||panel.dataset.element,theme=pageTheme(dest);
 const inherited=panel.dataset.card?theme.all:{},original=theme.cards?.[id]||{},settings={...original};
 const dialog=el('dialog','quick-panel-picker'),title=el('h2','',id.split(' / ').at(-1));
 title.id='panel-picker-title';dialog.setAttribute('aria-labelledby',title.id);
 const previous=document.activeElement, tabs=el('div','quick-panel-tabs'),choices=el('div','quick-panel-options');
 const actions=el('footer'),status=el('p','quick-panel-status');status.setAttribute('role','status');
 const initialAttrs=new Map(['style','class','data-rim','data-rim-motion','data-border','data-custom-fill','data-energy','data-animate','data-ink-surface'].map(key=>[key,panel.getAttribute(key)]));
 const originalLayers=[...panel.children].filter(n=>n.matches('.surface-art,.ki-rim,chamber-panel-fill'));
 const layerStyles=new Map(originalLayers.flatMap(layer=>[layer,...layer.querySelectorAll('.panel-picture')]).map(node=>[node,node.getAttribute('style')]));
 const input=el('input');input.type='file';input.accept='image/*,video/*';input.hidden=true;
 const uploads=new Set();
 let section='Colors',seq=0,saved=false,busy=false;
 const close=btn('Cancel',()=>dialog.close(),'chamber-close'),apply=btn(customApplyLabel('Apply'),commit,'quick-apply');
 const upload=btn('Upload artwork',()=>input.click(),'quick-upload');
 const opacityRow=el('label','quick-opacity'),slider=el('input'),percent=el('output');
 Object.assign(slider,{type:'range',min:'0',max:'100',step:'1'});slider.setAttribute('aria-label','Background opacity');
 opacityRow.append(el('span','','Background opacity'),slider,percent);
 function displayOpacity(value){slider.value=value;percent.textContent=value+'%';slider.setAttribute('aria-valuetext',value+'%');}
 slider.oninput=()=>{settings.alpha=slider.valueAsNumber;displayOpacity(settings.alpha);preview();};
 function restore() {
   inkRevision.set(panel,(inkRevision.get(panel)||0)+1);
   for(const label of [panel,...panel.querySelectorAll('[data-panel-copy]')]){
     label.removeAttribute('data-panel-copy');label.removeAttribute('data-copy-backing');
   }
   for(const layer of panel.querySelectorAll(':scope > .surface-art,:scope > .ki-rim,:scope > chamber-panel-fill'))layer.remove();
   for(const [key,value] of initialAttrs){if(value===null)panel.removeAttribute(key);else panel.setAttribute(key,value)}
   for(const [node,style] of layerStyles){if(style===null)node.removeAttribute('style');else node.setAttribute('style',style)}
   for(const layer of originalLayers){if(layer.matches('.surface-art,chamber-panel-fill'))panel.prepend(layer);else panel.append(layer)}
 }
 function preview(){
   if(!panel.isConnected||dest!==page){dialog.close();return}
   restore();
   for(const layer of originalLayers)layer.remove();
   panel.classList.remove('with-art','has-default-fill');delete panel.dataset.rim;delete panel.dataset.rimMotion;delete panel.dataset.border;
   if(original.fill||inherited?.fill||original.background||inherited?.background)panel.style.removeProperty('background');
   if(original.alpha!=null||inherited?.alpha!=null)panel.style.removeProperty('--alpha');
   if(panel.dataset.element)panel.classList.add('styled-element');
   applyStyle(panel,{...inherited,...settings});
   markPanelText(panel);
 }
 function choose(file) {
   settings.fill='art';settings.picture=file;
   Object.assign(settings,{pictureZoom:1,pictureX:50,pictureY:50,picturePanX:0,picturePanY:0,pictureFit:'cover'});
   status.textContent='';preview();drawOptions();
 }
 function chooseColor(color){
   for(const key of ['picture','pictureZoom','pictureX','pictureY','picturePanX','picturePanY','pictureFit','end'])delete settings[key];
   settings.fill=color?'solid':'default';
   settings.background=color;
   if(settings.alpha==null&&inherited?.alpha==null&&color)settings.alpha=100;
   status.textContent='';preview();
 }
 function drawOptions(){
   choices.replaceChildren();
   for(const tab of tabs.children)tab.setAttribute('aria-pressed',String(tab.textContent===section));
   const effective={...inherited,...settings};displayOpacity(panelOpacity(effective));
   if(section==='Colors'){
     const isSolid=effective.fill==='solid'||(!effective.fill&&effective.background);
     for(const [label,color] of panelColors){
       const b=btn('',()=>{chooseColor(color);drawOptions()});
       const sample=el('span','quick-color-sample');if(color)sample.style.background=color;
       b.setAttribute('aria-pressed',String(color?isSolid&&effective.background?.toLowerCase()===color:!isSolid&&(!effective.fill||effective.fill==='default')));
       b.append(sample,el('span','',label));choices.append(b);
     }
     const custom=el('label','quick-custom-color'),input=el('input');input.type='color';
     input.value=/^#[0-9a-f]{6}$/i.test(effective.background)?effective.background:'#142b46';
     input.oninput=()=>{chooseColor(input.value);for(const b of choices.querySelectorAll('button'))b.setAttribute('aria-pressed','false');};
     input.onchange=()=>{chooseColor(input.value);drawOptions();};
     custom.append(input,el('span','','Custom color'));choices.append(custom);
   }else if(section==='Text color'){
     const pick=color=>{
       if(color||inherited?.textColor)settings.textColor=color;else delete settings.textColor;
       preview();drawOptions();
     };
     for(const [label,color] of textColors){
       const option=btn('',()=>pick(color)),sample=el('span','quick-color-sample');
       if(color)sample.style.background=color;
       option.setAttribute('aria-pressed',String((effective.textColor||null)===color));
       option.append(sample,el('span','',label));choices.append(option);
     }
     const label=el('label','quick-custom-color'),color=el('input');color.type='color';
     color.setAttribute('aria-label','Custom text color');color.value=effective.textColor||'#ffffff';
     color.oninput=()=>{settings.textColor=color.value;preview()};
     color.onchange=()=>pick(color.value);
     label.append(color,el('span','','Custom text color'));choices.append(label);
   }else if(section==='Position'){
     if(effective.fill==='art'&&effective.picture){
       const rect=panel.getBoundingClientRect();
       choices.append(framePanelArtwork(settings,inherited,rect.width/rect.height,()=>{
         const media=panel.querySelector(':scope > .surface-art .panel-picture');
         if(media)positionPanelMedia(media,{...inherited,...settings});
         else preview();
       }));
     }else choices.append(el('p','','Choose a clip or photo to position.'));
   }else if(section==='Borders'){
     for(const [label,border,rim] of quickBorders){
       const swatch=el('span','quick-rim-sample rb-panel rb-frame');
       applyStyle(swatch,{border:border||effective.border,rim,rimColor:effective.rimColor,rimAnimated:false});
       const b=btn('',()=>{
         if(border)settings.border=border;else settings.rim=effective.rim===rim?'none':rim;
         preview();drawOptions();
       });
       b.setAttribute('aria-pressed',String(border?border===(effective.border||'original'):(effective.rim||'none')===rim));
       b.append(swatch,el('span','',label));choices.append(b);
     }
     const colors=el('div','quick-aura-colors');colors.append(el('span','','Aura color'),auraSwatches(effective.rimColor||'gold',color=>{
       settings.rimColor=color;
       if(effective.rim!=='aura'&&effective.rim!=='charged')settings.rim=effective.rim==='lightning'?'charged':'aura';
       preview();drawOptions();
     }));choices.append(colors);
   }else{
     for(const [label,file] of (section==='Clips'?ChamberArt.clips:quickPhotos)){
       const b=btn('',()=>choose(file)),img=el('img');
       img.alt='';img.src=section==='Clips'?file.replace(/\.webm$/,'.webp'):file;
       b.setAttribute('aria-pressed',String(effective.fill==='art'&&effective.picture===file));
       b.append(img,el('span','',label));choices.append(b);
     }
   }
   upload.hidden=!['Photos','Clips','Position'].includes(section);
 }
 for(const name of ['Colors','Text color','Clips','Photos','Position','Borders'])tabs.append(btn(name,()=>{section=name;drawOptions()}));
 function setBusy(value){busy=value;apply.disabled=value;upload.disabled=value;choices.inert=value;tabs.inert=value;slider.disabled=value}
 input.onchange=async()=>{
   const file=input.files[0];if(!file)return;
   const version=++seq;setBusy(true);status.textContent='Reading artwork…';
   try{
     const type=ChamberArt.kind(file),key=type?await ChamberArt.prepare(file,type):await compactPhoto201(file,800);
     if(version!==seq||!dialog.open){if(type)ChamberArt.discard(key);return}
     if(type)uploads.add(key);choose(key);
   }catch(error){if(version===seq)status.textContent=error.message}
   finally{if(version===seq){setBusy(false);input.value=''}}
 };
 async function commit(){
   if(busy)return;setBusy(true);
   const oldIds=ChamberArt.ids(S),required=new Set(settings.picture?[settings.picture]:[]);
   try{
     await ChamberArt.store(required);
     if(!dialog.open||dest!==page)return;
     const current=pageTheme(dest),oldThemes=S.rbThemes,oldArt=S.nexusArtwork14,assets={...oldArt};
     const selected={...settings};internArtwork(selected,'picture',assets);
     S.rbThemes={...oldThemes,[dest]:{...current,cards:{...current.cards,[id]:selected}}};
     const used=usedArtwork(S.rbThemes,S.nexusPresets);
     S.nexusArtwork14=Object.fromEntries(Object.entries(assets).filter(([k])=>used.has(k)));
     const enableCustomization=fullSimplified(),oldCustomization=S.clubCustomization;
     if(enableCustomization)S.clubCustomization=true;
     if(!save()){S.clubCustomization=oldCustomization;S.rbThemes=oldThemes;S.nexusArtwork14=oldArt;throw Error('Could not save. Check device storage and try again.')}
     saved=true;dialog.close();
     if(enableCustomization)draw();
     const currentIds=ChamberArt.ids(S);
     ChamberArt.remove([...oldIds].filter(k=>!currentIds.has(k))).catch(()=>{});
   }catch(error){status.textContent=error.message||'Could not save the panel.'}
   finally{
     if(!saved)ChamberArt.remove([...required].filter(key=>uploads.has(key)&&!ChamberArt.ids(S).has(key))).catch(()=>{});
     setBusy(false);
   }
 }
 const reset=btn(panel.dataset.card?'Page style':'Original style',()=>{
   if(section==='Text color')delete settings.textColor;
   else if(section==='Borders'){delete settings.rim;delete settings.rimColor;delete settings.rimAnimated;delete settings.border}
   else for(const key of ['picture','fill','background','end','alpha','pictureZoom','pictureX','pictureY','picturePanX','picturePanY','pictureFit'])delete settings[key];
   preview();drawOptions();
 },'quick-reset');
 const leave=()=>dialog.close();
 dialog.onclose=()=>{
   scrollObserver.disconnect();
   seq++;if(!saved){restore();markPanelText(panel)}
   for(const key of uploads)ChamberArt.discard(key);
   window.removeEventListener('hashchange',leave);dialog.remove();
   if(previous?.isConnected)previous.focus({preventScroll:true});
 };
 const rect=panel.getBoundingClientRect();
 dialog.dataset.side=rect.top+rect.height/2>innerHeight/2?'top':'bottom';
 const head=el('header');head.append(title,reset);
 const scroll=el('div','quick-panel-scroll'),content=el('div'),hint=el('small','quick-scroll-hint','More options below ↓');
 scroll.tabIndex=0;scroll.setAttribute('role','region');scroll.setAttribute('aria-label','Panel options');
 content.append(tabs,choices,opacityRow,input,status);scroll.append(content);
 function updateHint(){
   hint.hidden=scroll.scrollTop+scroll.clientHeight>=scroll.scrollHeight-2;
 }
 const scrollObserver=new ResizeObserver(updateHint);
 scrollObserver.observe(scroll);scrollObserver.observe(content);scroll.addEventListener('scroll',updateHint);
 actions.append(upload,close,apply);dialog.append(head,scroll,hint,actions);
 drawOptions();document.body.append(dialog);dialog.showModal();
 window.addEventListener('hashchange',leave);
}

function enablePanelHold() {
 const selector='[data-card],.tiles button[data-element],.action-plate[data-element]';
 let press=null,blockClick=false,nativeStart=null;
 document.addEventListener('pointerdown',()=>{blockClick=false},true);
 const blocked=()=>draft||[...document.querySelectorAll('#rb-dialog,dialog[open],.asc11-dialog')].some(n=>n.getClientRects().length&&getComputedStyle(n).visibility!=='hidden');
 function panelAt(node){
   if(!shell.contains(node)||node.closest('input,textarea,select,a,[contenteditable=true]'))return null;
   return node.closest(selector)||node.closest('[data-element]');
 }
 function stop(){
   if(!press)return;
   clearTimeout(press.timer);press.target.classList.remove('panel-holding');press=null;
 }
 function open(target){
   if(!target?.isConnected||blocked()||document.hidden)return;
   stop();blockClick=true;quickPanel(target);
 }
 function begin(target,x,y,id){
   blockClick=false;stop();
   if(!target||blocked())return;
   const timer=setTimeout(()=>open(target),2000);
   press={id,x,y,target,timer};target.classList.add('panel-holding');
 }
 function moved(x,y){if(press&&Math.hypot(x-press.x,y-press.y)>16)stop();}
 shell.addEventListener('touchstart',e=>{
   if(e.touches.length!==1){stop();return}
   const t=e.touches[0];begin(panelAt(e.target),t.clientX,t.clientY,'touch');
 },{capture:true,passive:true});
 document.addEventListener('touchmove',e=>{
   if(press?.id==='touch'&&e.touches.length===1)moved(e.touches[0].clientX,e.touches[0].clientY);
 },{capture:true,passive:true});
 for(const type of ['touchend','touchcancel'])document.addEventListener(type,stop,{capture:true,passive:true});
 shell.addEventListener('pointerdown',e=>{
   if(e.pointerType==='touch')return;
   if(e.isPrimary&&e.button===0)begin(panelAt(e.target),e.clientX,e.clientY,e.pointerId);
 },true);
 document.addEventListener('pointermove',e=>{if(press?.id===e.pointerId)moved(e.clientX,e.clientY)},{capture:true,passive:true});
 for(const event of ['pointerup','pointercancel'])document.addEventListener(event,e=>{if(press?.id===e.pointerId)stop()},true);
 function cancel(){stop();nativeStart=null}
 window.addEventListener('scroll',cancel,{capture:true,passive:true});
 window.addEventListener('blur',cancel);document.addEventListener('visibilitychange',cancel);
 shell.addEventListener('dragstart',e=>{if(press&&panelAt(e.target))e.preventDefault()},true);
 shell.addEventListener('contextmenu',e=>{if(panelAt(e.target)&&(press||nativeStart||blockClick))e.preventDefault()},true);
 document.addEventListener('click',e=>{
   if(blockClick&&e.detail){blockClick=false;e.preventDefault();e.stopImmediatePropagation()}
 },true);
 shell.addEventListener('keydown',e=>{
   if(blocked()||!(e.key==='ContextMenu'||(e.shiftKey&&e.key==='F10')))return;
   const target=panelAt(e.target);if(target){e.preventDefault();quickPanel(target)}
 });
 // Android WebView can cancel DOM contacts when it recognizes a native long click.
 // Its real finger-down timer still observes release, multi-touch and movement.
 window.chamberPanelContact=(u,v,finish)=>{
   const vp=window.visualViewport;
   const target=panelAt(document.elementFromPoint(u*(vp?.width||innerWidth),v*(vp?.height||innerHeight)));
   if(!finish){nativeStart=blocked()?null:target;return Boolean(nativeStart);}
   if(target&&target===nativeStart)open(target);
   nativeStart=null;return false;
 };
}
function pickPanelByName(){
 const {d,a}=dialog('Customize a panel');
 const items=[...shell.querySelectorAll('[data-card],.tiles button[data-element],.action-plate[data-element]')].filter(n=>n.getClientRects().length);
 for(const target of items){
   const name=(target.dataset.card||target.dataset.element).split(' / ').at(-1);
   a.append(btn(name,()=>{d.remove();target.scrollIntoView({block:'nearest'});quickPanel(target)}));
 }
}

function studio() {
 const origin=page, originView=view, wasEditor=tools, originalSections={...sub}, pending={}, uploads=new Set();
 tools=false;document.body.classList.remove('rb-tools');
 for(const p of Object.keys(sub))if(sub[p]==='Tools')sub[p]=sections[p][0];
 view=pageMap[page];
 const copy = theme => JSON.parse(JSON.stringify(theme || {}));
 const {a, d} = dialog('Theme Studio');
 a.classList.add('studio');
 d.classList.add('studio-dialog');
 let all = false, target = 'all', busy = false, uploadVersion = 0;
 draft = copy(pageTheme(page));
 studioSymbols = {...S.actionSymbols};
 const choices = [
   ['home','Saiyan Ascension','Battlefield · Golden aura','saiyan-highlands.webp','gold'],
   ['training','Gravity Chamber','Capsule Corp · Crimson glow','gravity-room.webp','red'],
   ['progress','Hyperbolic Time Chamber','The Lookout · Blue energy','lookout-terrace.webp','blue']
 ];
 function cancel() {
   uploadVersion++;
   for(const key of uploads)ChamberArt.discard(key);
   draft = null;
   studioSymbols = null;
   d.remove();
   Object.assign(sub,originalSections);
   if(wasEditor)legacy(originView,null,false);else go(origin,false);
 }
 function switchPage(next) {
   if (!all) pending[page] = copy(draft);
   page = next;
   view = pageMap[next];
   if (!all) draft = copy(pending[next] || pageTheme(next));
   target = 'all';
   rebuild();
 }
 // Store uploaded images once, including when a theme is applied to all screens.
 async function persist(presetName) {
   const seq=uploadVersion;
   const oldIds=ChamberArt.ids(S);
   const edits=presetName?[draft]:[...Object.values(pending),draft];
   const required=ChamberArt.ids({nexusPresets:edits.map(theme=>({theme}))});
   try { await ChamberArt.store(required); }
   catch { return false; }
   const rollbackUploads=()=>ChamberArt.remove([...required].filter(key=>!ChamberArt.ids(S).has(key))).catch(()=>{});
   if(seq!==uploadVersion||!d.isConnected){await rollbackUploads();return false;}
   const oldThemes = S.rbThemes, oldPresets = S.nexusPresets, oldArt = S.nexusArtwork14;
   const oldSymbols = S.actionSymbols,oldCustomization=S.clubCustomization;
   const assets = {...oldArt};
   function pack(theme) {
     const saved = copy(theme);
     internArtwork(saved,'art',assets);internArtwork(saved.background,'art',assets);
     for (const style of [saved.all,...Object.values(saved.cards || {})]) internArtwork(style,'picture',assets);
     return saved;
   }
   if (presetName) S.nexusPresets = [...(oldPresets || []), {name:presetName,theme:pack(draft),actionSymbols:{...studioSymbols}}];
   else {
     const edits = all ? Object.fromEntries(Object.keys(scenes).map(key => [key,draft])) : {...pending,[page]:draft};
     if(fullSimplified())S.clubCustomization=true;
     S.actionSymbols = {...studioSymbols};
     S.rbThemes = {...oldThemes};
     for (const [key,theme] of Object.entries(edits)) S.rbThemes[key] = pack(theme);
   }
   const used=usedArtwork(S.rbThemes,S.nexusPresets);
   S.nexusArtwork14 = Object.fromEntries(Object.entries(assets).filter(([key]) => used.has(key)));
   if (save()) {
     const current=ChamberArt.ids(S);
     ChamberArt.remove([...oldIds].filter(key=>!current.has(key))).catch(()=>{});
     return true;
   }
   S.rbThemes = oldThemes; S.nexusPresets = oldPresets; S.nexusArtwork14 = oldArt; S.actionSymbols = oldSymbols; S.clubCustomization=oldCustomization;
   await rollbackUploads();return false;
 }
 function rebuild() {
   if(characterScene(draft))draft.portraitLayout=true;
   if(!draft.background && artURL(draft.art||defaultArt())==='lookout-terrace.webp' && (draft.zoom??1)===1 && (draft.x??50)===50 && (draft.y??0)===0)draft.widthFit=true;
   uploadVersion++; busy = false;
   a.replaceChildren();
   const head = el('div','studio-head');
   const close = btn('Close',cancel,'gear chamber-close'); close.setAttribute('aria-label','Close Theme Studio');
   head.append(el('small','kicker','Saiyan Training Chamber'),el('h2','','Theme Studio'),close);
   a.append(head);
   function field(label,input,parent) {
     const node = el('label','field',label); input.setAttribute('aria-label',label);
     node.append(input); parent.append(node); return input;
   }
   function select(options, value, change) {
     const node = el('select');
     for(const [id,label] of options) node.add(new Option(label,id));
     node.value = value;
     node.onchange = () => change(node.value);
     return node;
   }
   function group(label) {
     const node = el('details','studio-group');
     node.append(el('summary','',label)); a.append(node); return node;
   }
   const scope = select([...Object.keys(scenes).map(p => [p,p[0].toUpperCase()+p.slice(1)]),['all','Entire application']],all?'all':page,value => {
     if(value==='all') {pending[page]=copy(draft); all=true; rebuild()}
     else {if(all){all=false; draft=copy(pending[page] || pageTheme(page))} switchPage(value)}
   });
   field('Apply to',scope,a);
   const symbols=group('Button icons · all pages');
   for(const [type,label] of [['scan','Scan Food'],['workout','Start or resume workout']]){
     const row=el('fieldset','button-symbols');
     row.append(el('legend','',label));symbols.append(row);
     for(const [value,name] of actionSymbols){
       const option=btn('',()=>{
         studioSymbols[type]=value;
         for(const choice of row.querySelectorAll('button'))choice.setAttribute('aria-pressed',String(choice===option));
         refresh();
       });
       const seal=actionSeal(type);seal.dataset.symbol=value;
       option.setAttribute('aria-label',name);
       option.setAttribute('aria-pressed',String(value===(studioSymbols[type]||'goku')));
       option.append(seal,el('small','',name.split(' · ')[0]));row.append(option);
     }
   }
   const list = el('div','theme-list');
   for(const [id,title,caption,file,energy] of choices) {
     const choice = btn('',() => {
       delete draft.background;delete draft.panOrigin;
       Object.assign(draft,{art:file,widthFit:file==='lookout-terrace.webp',portraitLayout:!!characterScenes[file],plain:false,pageEnergy:'',fullPage:true,x:50,y:sceneY({art:file}),zoom:1,accent:scenes[id][5]});
       clearPanelOverrides(draft,['border','energy','animate']);
       draft.all = {...draft.all,border:energy==='blue'?'blue':'gold',energy,animate:true};
       refresh();
       fields();
     },'theme-choice');
     choice.dataset.preset = id;
     choice.style.setProperty('--halo',scenes[id][5]);
     const pic = el('img'); pic.src=file; pic.alt='';
     const label = el('div'); label.append(el('b','',title),el('small','',caption));
     choice.append(pic,label); list.append(choice);
   }
   a.append(list);
   function photoGallery(title,items,pick,current,alwaysOpen=false,keywords=name=>name){
     const gallery=el('section','character-gallery'),head=el('div','gallery-heading');
     const controls=el('div','gallery-controls'),grid=el('div','character-roster');
     const search=el('input');search.type='search';search.placeholder=title==='Character artwork'?'Search characters or forms':'Search artwork';
     search.setAttribute('aria-label',title+' search');
     function normalize(text){return text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/maji+in/g,'majin').replace(/ssjb/g,'super saiyan blue').replace(/ssjg/g,'super saiyan god').replace(/ssj(?:\s*(\d))?/g,(_,n)=>'super saiyan '+(n||''));}
     let expanded=alwaysOpen,pageNo=0;
     controls.append(search);
     const navigation=el('div','gallery-pages'),counter=el('span');counter.setAttribute('aria-live','polite');
     const previous=btn('‹',()=>{pageNo--;draw()}),next=btn('›',()=>{pageNo++;draw()});
     previous.setAttribute('aria-label','Previous photos');next.setAttribute('aria-label','Next photos');
     navigation.append(previous,counter,next);
     const toggle=btn('',()=>{expanded=!expanded;pageNo=0;search.value='';draw()});
     const empty=el('p','','No matching artwork.');search.oninput=()=>{pageNo=0;draw()};
     head.append(el('h3','',title),toggle);gallery.append(head,controls,grid,empty,navigation);
     function draw(){
       const words=normalize(search.value).trim().split(/\s+/);
       const matches=items.filter(([name])=>words.every(w=>normalize(keywords(name)).includes(w)));
       const pages=Math.max(1,Math.ceil(matches.length/6));pageNo=clamp(pageNo,0,pages-1);
       let visible=matches.slice(pageNo*6,pageNo*6+6);
       if(!expanded){
         visible=items.slice(0,4);
         const chosen=items.find(([,file])=>file===current());
         if(chosen&&!visible.includes(chosen))visible[3]=chosen;
       }
       controls.hidden=!expanded||(alwaysOpen&&items.length<=6);toggle.hidden=alwaysOpen;navigation.hidden=!expanded||matches.length<=6;grid.dataset.expanded=String(expanded);
       empty.hidden=visible.length>0;navigation.hidden||=!matches.length;
       previous.disabled=pageNo===0;next.disabled=pageNo===pages-1;
       counter.textContent=(pageNo*6+1)+'–'+Math.min(matches.length,pageNo*6+6)+' of '+matches.length;
       toggle.textContent=expanded?'Show fewer':'Browse '+items.length;toggle.setAttribute('aria-expanded',String(expanded));
       grid.replaceChildren();
       for(const [name,file,x] of visible){
         const button=btn('',()=>pick(file,x), 'character-option');
         button.dataset.file=file;button.setAttribute('aria-label',name);
         button.setAttribute('aria-pressed',String(file===current()));
         const img=el('img');img.alt='';img.src=ChamberArt.isMotion(file)?file.replace(/\.webm$/,'.webp'):file||defaultArt();img.loading='lazy';
         img.style.objectPosition=(x??50)+'% '+(x===undefined?14:50)+'%';
         button.append(img,el('span','',name));grid.append(button);
       }
     }
     draw();return gallery;
   }
   const foreground=()=>draft.plain||draft.pageEnergy?null:artURL(draft.art||'');
   const gallery=el('div','character-browser');
   const groups=ChamberFriends.characterFamilies(characters),families=[...groups.keys()];
   const familyEntries=families.map(name=>[name,...groups.get(name)[0].slice(1)]);
   const familyFor=file=>families.find(name=>groups.get(name).some(row=>row[1]===file));
   let familyPage;
   function versions(name){
     const back=btn('‹ All characters',()=>{gallery.replaceChildren(familyPage)},'back-families');
     const options=photoGallery(name+' versions',groups.get(name),(file,x)=>useCharacter(file,x??50,x===undefined?14:50),foreground,true);
     gallery.replaceChildren(back,options);back.focus({preventScroll:true});
   }
   familyPage=photoGallery('Character artwork',familyEntries,file=>versions(familyFor(file)),
     ()=>groups.get(familyFor(foreground()))?.[0][1],true,
     name=>[name,...groups.get(name).map(row=>row[0])].join(' '));
   gallery.append(familyPage);list.before(gallery);
   a.append(el('small','kicker','Themed navigation preview'));
   const nav = el('div','studio-nav');
   nav.classList.toggle('with-friends',!!pageMap.friends);
   Object.keys(scenes).forEach((p,i) => {
     const b=btn('',()=>switchPage(p)); const icon=el('img'); icon.src=navArtwork(p,i); icon.alt='';
     b.append(icon,el('span','',p[0].toUpperCase()+p.slice(1))); b.setAttribute('aria-pressed',String(page===p)); nav.append(b);
   });
   a.append(nav);
   const pv = el('div','live-preview');
   const expand = btn('Full-page preview',()=> {
     const expanded=d.classList.toggle('expanded-preview');
     expand.textContent=expanded?'Back to editor':'Full-page preview';
     expand.setAttribute('aria-expanded',String(expanded)); pv.scrollTop=0;
   },'expand-preview');
   expand.setAttribute('aria-expanded','false');
   a.append(el('small','kicker','Live page preview'),expand,pv);
   const art=group('Artwork & crop');
   const sceneEffect=select([['','Character scene'],['storm','Lightning storm'],['gold','Golden aura'],['blue','Kamehameha'],['violet','Special Beam Cannon'],['final','Final Flash'],['disc','Destructo Disc']],draft.pageEnergy||'',v=>{
     draft.pageEnergy=v;draft.plain=false;draft.fullPage=true;refresh();
   });
   field('Scene effect',sceneEffect,art);
   const plain=el('input');plain.type='checkbox';plain.onchange=()=>{
     draft.plain=plain.checked;draft.pageEnergy='';draft.fullPage=!plain.checked;refresh();
   };
   field('Plain page background',plain,art);
   const base=el('input');base.type='color';base.value=draft.pageColor||'#101828';
   base.oninput=()=>{draft.pageColor=base.value;refresh()}; field('Page color',base,art);
   function useImage(file,x=50,y=50) {
     delete draft.panOrigin;
     Object.assign(draft,{art:file,widthFit:(file||defaultArt())==='lookout-terrace.webp',portraitLayout:!!characterScenes[file||defaultArt()],pageEnergy:'',plain:false,fullPage:true,x,y,zoom:1});refresh();
   }
   function useCharacter(file,x=50,y=0) {
     keepBackground(draft);
     useImage(file,x,y);
   }
   const sceneGallery=photoGallery('Scenes',[['Page original',''],...pagePortraits,...originalScenes],file=>{
     if(pagePortraits.some(([,portrait])=>portrait===file))useCharacter(file);
     else useImage(file,file?50:sceneX({}),sceneY({art:file}));
   },foreground);
   const library=el('details','art-library');library.append(el('summary','','Choose a scene'),sceneGallery);art.append(library);
   const status=el('p','studio-status');status.setAttribute('role','status');
   function upload(label,parent,size,accept) {
     const input=el('input');input.type='file';input.accept='image/*,video/*';
     input.onchange=async()=>{
       if(!input.files.length)return;
       const seq=++uploadVersion;busy=true;status.textContent='Reading artwork…'; apply.disabled=true;
       try {
         const file=input.files[0],type=ChamberArt.kind(file);
         const image=type?await ChamberArt.prepare(file,type):await compactPhoto201(file,size);
         if(seq===uploadVersion && d.isConnected){
           if(type)uploads.add(image);
           accept(image);status.textContent='';
         }else if(type)ChamberArt.discard(image);
       } catch(error){if(seq===uploadVersion)status.textContent=error.message}
       finally {input.value='';if(seq===uploadVersion){busy=false;apply.disabled=false}}
     };
     field(label,input,parent);
   }
   upload('Upload artwork',art,1100,file=>ChamberArt.isMotion(file)?useCharacter(file,50,50):useImage(file));
   const bgEditor=group('Background artwork');
   const bgFiles=[...originalScenes,...ChamberArt.clips,...characters.map(([label,file])=>[label,file]),...pagePortraits];
   const bgGallery=photoGallery('Background image',[['Follow scene',''],...bgFiles],file=>{
     if(file)draft.background={art:file};else delete draft.background;
     draft.plain=false;draft.pageEnergy='';draft.fullPage=true;refresh();
   },()=>draft.background?.art||'');
   bgEditor.append(bgGallery);
   const bgFit=select([['width','Fit to width'],['cover','Fill screen']],'width',value=>{
     keepBackground(draft);draft.background.fit=value;refresh();
   });
   field('Background fit',bgFit,bgEditor);
   upload('Upload background',bgEditor,1400,image=>{draft.background={art:image};draft.plain=false;draft.pageEnergy='';draft.fullPage=true;refresh()});
   const bgControls={};
   for(const [label,key,min,max,step,initial] of [['Background size','zoom',.35,3,.05,1],['Background horizontal position','x',0,100,1,50],['Background vertical position','y',-100,100,1,0]]){
     const input=el('input');Object.assign(input,{type:'range',min,max,step,value:initial});
     input.oninput=()=>{
       keepBackground(draft);
       draft.background[key]=Number(input.value);refresh();
     };
     field(label,input,bgEditor);bgControls[key]=input;
   }
   const cropPreview=el('div','console crop-preview');cropPreview.dataset.page=page;
   art.append(cropPreview,el('small','','Drag the scene to position it. Pinch or use Zoom to crop.'));
   const cropControls={};
   function beginPortraitEdit() {
     if(!q('.framed-portrait,.separate-portrait,.reunion-scene',shell))return;
     if(q('.training-portrait-fit',shell))draft.trainingPortraitFit=true;
     keepBackground(draft);draft.panOrigin??={x:draft.x??sceneX(draft),y:draft.y??sceneY(draft)};
   }
   function range(label,key,min,max,step,object,initial,parent,update) {
     const input=el('input');
     Object.assign(input,{type:'range',min,max,step,value:object[key]??initial});
     input.oninput=()=>{if(object===draft && ['x','y','zoom'].includes(key))beginPortraitEdit();object[key]=Number(input.value);update()};field(label,input,parent);return input;
   }
   for(const [label,key,min,max,step,initial] of [['Zoom','zoom',.35,4,.05,1],['Horizontal crop','x',0,100,1,50],['Vertical crop','y',0,100,1,50],['Scene visibility','backgroundStrength',0,100,1,67]]) {
     cropControls[key]=range(label,key,min,max,step,draft,initial,art,updateCrop);
   }
   const cfg=group('Customize selected element');
   const sampleHolder=el('div','panel-art-preview');
   function previewPanel(){
     const sample=el('div','rb-panel');
     applyStyle(sample,styleFor(target));
     sample.append(el('b','',target==='all'?'All panels':target));
     markPanelText(sample);
     sampleHolder.replaceChildren(sample);
   }
   function fields() {
     cfg.replaceChildren(el('summary','','Customize · '+(target==='all'?'All panels':target)));
     const components=qa('[data-card],[data-element]',shell).filter(n=>!n.matches('.scene-art')).map(n=>n.dataset.element||n.dataset.card);
     field('Element',select([['all','All panels'],...[...new Set(components)].map(key=>[key,key])],target,id=>{
       uploadVersion++;busy=false;apply.disabled=false;target=id;fields();refresh();
     }),cfg);
     if(target==='all')cfg.append(el('p','rb-note','Styles the full panels. Hold a nutrient tile or action bar to change it individually.'));
     const style=target==='all'?(draft.all??={}):((draft.cards??={})[target]??={});
     function changed(...keys){
       if(target==='all')clearPanelOverrides(draft,keys);
       refresh();
     }
     function property(label,key,options,initial) {
       return field(label,select(options,style[key]??initial,value=>{style[key]=value;changed(key);if(key==='rim')fields()}),cfg);
     }
     property('Border','border',[...borderFinishes,['plain','Plain'],['none','None']],'original');
     const swatches=el('div','studio-border-swatches');
     swatches.setAttribute('role','group');swatches.setAttribute('aria-label','Border colors');
     for(const [value,label] of borderFinishes.slice(1)){
       const swatch=btn('',()=>{style.border=value;changed('border');fields()});
       swatch.dataset.border=value;swatch.title=label;swatch.setAttribute('aria-label',label);
       swatch.setAttribute('aria-pressed',String(style.border===value));swatches.append(swatch);
     }
     cfg.append(swatches);
     property('Border effect','rim',[['none','None'],['lightning','SSJ2 lightning'],['aura','Golden aura'],['charged','Golden aura + lightning']],'none');
     const effectiveStyle=target==='all'?style:styleFor(target);
     const inheritedColor=target!=='all'&&isPanelStyle(target);
     const colorMode=style.textColor===undefined&&inheritedColor?'inherit':style.textColor?
       (textColors.some(([,hex])=>hex===style.textColor)?style.textColor:'custom'):'auto';
     const customText=el('input');customText.type='color';customText.value=effectiveStyle.textColor||'#ffffff';
     const colorOptions=textColors.map(([name,hex])=>[hex||'auto',name]);
     if(inheritedColor)colorOptions.unshift(['inherit','Use page setting']);
     colorOptions.push(['custom','Custom color']);
     field('Text color',select(colorOptions,colorMode,value=>{
       if(value==='inherit'||(value==='auto'&&!inheritedColor))delete style.textColor;
       else style.textColor=value==='custom'?customText.value:value==='auto'?null:value;
       customField.hidden=value!=='custom';
       if(style.textColor)customText.value=style.textColor;
       changed('textColor');
     }),cfg);
     customText.oninput=()=>{style.textColor=customText.value;changed('textColor')};
     const customField=field('Custom text color',customText,cfg).parentElement;
     customField.hidden=colorMode!=='custom';
     if(['aura','charged'].includes(effectiveStyle.rim)){
       cfg.append(el('span','aura-caption','Aura color'),auraSwatches(effectiveStyle.rimColor||'gold',color=>{
         style.rimColor=color;changed('rimColor');fields();
       }));
     }
     if(style.rim&&style.rim!=='none'){
       const toggle=el('input');toggle.type='checkbox';toggle.checked=style.rimAnimated!==false;
       toggle.onchange=()=>{style.rimAnimated=toggle.checked;changed('rimAnimated')};
       field('Animate border',toggle,cfg);
     }
     cfg.append(sampleHolder);previewPanel();
     property('Energy','energy',[['none','None'],['gold','Super Saiyan aura'],['storm','SSJ2 lightning'],['blue','Kamehameha'],['violet','Special Beam Cannon'],['final','Final Flash'],['disc','Destructo Disc'],['red','Kaio-ken'],['green','Legendary aura']],'none');
     const fill=field('Background',select([['default','Page default'],['solid','Solid color'],['gradient','Gradient'],['art','Artwork'],...ChamberArt.clips.map(([label,file])=>[file,label+' · video'])],style.fill==='art'&&ChamberArt.isMotion(style.picture)&&ChamberArt.clips.some(([,id])=>id===style.picture)?style.picture:style.fill||'default',value=>{
       if(ChamberArt.clips.some(([,id])=>id===value)){style.picture=value;style.fill='art'}
       else style.fill=value;
       changed(...panelFillKeys);fields();
     }),cfg);
     for(const [key,label,initial] of [['background','Color','#101a2d'],['end','Gradient end','#394a68']]){
       const input=el('input');input.type='color';input.value=style[key]||initial;
       input.oninput=()=>{style[key]=input.value;if(!style.fill||style.fill==='default')style.fill='solid';fill.value=style.fill;changed(...panelFillKeys)};
       field(label,input,cfg);
     }
     const pickClip=file=>{uploadVersion++;busy=false;apply.disabled=false;style.picture=file;style.fill='art';changed(...panelFillKeys);fields()};
     cfg.append(photoGallery('Panel clips',ChamberArt.clips,pickClip,()=>style.fill==='art'?style.picture:null,true));
     upload('Card artwork',cfg,800,image=>{style.picture=image;style.fill='art';fill.value='art';changed(...panelFillKeys);fields()});
     if(effectiveStyle.fill==='art'&&effectiveStyle.picture){
       const targetNode=qa('[data-card],[data-element]',shell).find(n=>(n.dataset.card||n.dataset.element)===target);
       const bounds=targetNode?.getBoundingClientRect();
       cfg.append(framePanelArtwork(style,effectiveStyle,bounds?.height?bounds.width/bounds.height:3,(...keys)=>{
         changed(...keys);for(const [label,key] of [['Artwork horizontal position','pictureX'],['Artwork vertical position','pictureY']]){
           const slider=cfg.querySelector('[aria-label="'+label+'"]');if(slider)slider.value=style[key]??50;
         }
       }));
       range('Artwork horizontal position','pictureX',0,100,1,style,50,cfg,()=>changed('pictureX'));
       range('Artwork vertical position','pictureY',0,100,1,style,50,cfg,()=>changed('pictureY'));
     }
     range('Border thickness','thickness',0,5,.5,style,1,cfg,()=>changed('thickness'));
     range('Glow strength','glow',0,24,1,style,4,cfg,()=>changed('glow'));
     range('Background opacity','alpha',0,100,1,style,panelOpacity(effectiveStyle),cfg,()=>changed('alpha'));
     const animate=el('input');animate.type='checkbox';animate.checked=!!style.animate;
     animate.onchange=()=>{style.animate=animate.checked;changed('animate')};field('Animate energy',animate,cfg);
     if(target==='all'&&Object.keys(style).length){
       cfg.append(btn('Reapply all panel settings',()=>{
         const keys=Object.keys(style);
         changed(...(keys.some(k=>['fill','background','picture'].includes(k))?[...keys,...panelFillKeys]:keys));
         fields();
       }));
     }
   }
   function updateCrop() {
     for(const root of [shell,pv.querySelector('.mini-page'),cropPreview]){
       if(!root)continue;
       const img=q('.scene-art',root), bg=q('.environment',root);
       if(img)layoutPortrait(img,draft);
       if(bg)applyBackdropCrop(bg,draft);
     }
     cropControls.y.min=q('.framed-portrait,.separate-portrait,.reunion-scene',shell)?-100:0;
     for(const [key,value] of Object.entries({x:sceneX(draft),y:sceneY(draft),zoom:1,backgroundStrength:worldArt.has(artURL(draft.art||defaultArt()))?100:67}))cropControls[key].value=draft[key]??value;
   }
   function refresh() {
     draw();
     const clone=shell.cloneNode(true);clone.removeAttribute('id');clone.classList.add('mini-page');
     clone.style.setProperty('--preview-page-ink',getComputedStyle(shell).color);
     const frame=q('.framed-portrait,.separate-portrait,.reunion-scene',clone);
     cropPreview.dataset.world=String(!!(frame||draft.background)&&shell.dataset.world==='true');
     const backdrop=q('.environment',clone);
     cropPreview.dataset.widthFit=backdrop?.dataset.widthFit||'false';
     cropPreview.dataset.worldCrop=String(!frame&&shell.dataset.world==='true');
     cropPreview.style.setProperty('--world-ratio',shell.style.getPropertyValue('--world-ratio'));
     const cropScene=q('.scene,.zc-top',clone).cloneNode(true);
     cropScene.querySelectorAll('button,.power,.chamber-readouts').forEach(n=>n.remove());
     if(backdrop&&(frame||draft.background))cropPreview.replaceChildren(backdrop.cloneNode(true),cropScene);
     else cropPreview.replaceChildren(cropScene);
     const offset=pv.scrollTop;
     for(const control of qa('input,button,select,a',clone))control.tabIndex=-1;
     qa('select',clone).forEach((select,i)=>select.value=qa('select',shell)[i].value);
     const selected=qa('[data-card],[data-element]',clone).find(n=>(n.dataset.element||n.dataset.card)===target);
     selected?.classList.add('editing-card');pv.replaceChildren(clone);pv.scrollTop=offset;
     const file=artURL(draft.art||'');
     for(const [id,,,src] of choices){
       const choice=list.querySelector('[data-preset="'+id+'"]');
       const selected=!draft.plain&&!draft.pageEnergy&&(file===src || !file&&page===id || id==='training'&&file===artURL(scenes.training[3]));
       choice.classList.toggle('chosen',selected);choice.setAttribute('aria-pressed',String(selected));
     }
     for(const option of [...qa('.character-option',gallery),...qa('.character-option',sceneGallery)])
       option.setAttribute('aria-pressed',String(option.dataset.file===foreground()));
     const selectedFamily=familyFor(foreground());
     for(const option of qa('.character-option',familyPage))
       option.setAttribute('aria-pressed',String(option.getAttribute('aria-label')===selectedFamily));
     for(const option of qa('.character-option',bgGallery))
       option.setAttribute('aria-pressed',String(option.dataset.file===(draft.background?.art||'')));
     bgFit.value=q('.environment',shell)?.dataset.widthFit==='true'?'width':'cover';
     for(const [key,value] of Object.entries({zoom:1,x:50,y:0}))bgControls[key].value=draft.background?.[key]??value;
     plain.checked=!!draft.plain;sceneEffect.value=draft.pageEnergy||'';
     nav.style.setProperty('--accent',draft.accent||scenes[page][5]);updateCrop();previewPanel();
   }
   const pointers=new Map();let last,dragged=false;
   function geometry() {
     const [u,v]=pointers.values();
     return !u?null:v?[(u.x+v.x)/2,(u.y+v.y)/2,Math.hypot(u.x-v.x,u.y-v.y)]:[u.x,u.y,0];
   }
   for(const surface of [pv,cropPreview]) {
   surface.onpointerdown=e=>{
     dragged=false;
     if(!e.target.closest('.scene')||e.target.closest('[data-card]')||draft.plain||draft.pageEnergy)return;
     pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});last=geometry();
   };
   surface.onpointermove=e=>{
     if(!pointers.has(e.pointerId))return;
     pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});const now=geometry();
     const dx=now[0]-last[0],dy=now[1]-last[1];
     if(!dragged&&Math.abs(dx)+Math.abs(dy)<2&&!now[2])return;
     dragged=true;if(!surface.hasPointerCapture(e.pointerId))surface.setPointerCapture(e.pointerId);
     const img=q('.scene-art',surface);
     if(!img)return;
     beginPortraitEdit();
     if(last[2]&&now[2])draft.zoom=clamp((draft.zoom??1)*now[2]/last[2],.35,4);
     if(draft.panOrigin){
       const bounds=img.parentElement.getBoundingClientRect();
       draft.x=clamp((draft.x??sceneX(draft))+100*dx/bounds.width,0,100);
       draft.y=clamp((draft.y??sceneY(draft))+100*dy/bounds.height,-100,100);
       last=now;updateCrop();return;
     }
     const plane=surface===pv&&shell.dataset.world==='true'&&!img.closest('.framed-portrait,.separate-portrait')?q('.environment',surface):img;
     const zoom=draft.zoom??1,rect=plane.getBoundingClientRect();
     const width=rect.width/zoom,height=rect.height/zoom;
     const fit=img.closest('.portrait-window')?Math.min:Math.max;
     if(!img.naturalWidth||!img.naturalHeight)return;
     const scale=fit(width/img.naturalWidth,height/img.naturalHeight)*zoom;
     const maxX=img.naturalWidth*scale-width,maxY=img.naturalHeight*scale-height;
     if(Math.abs(maxX)>1)draft.x=clamp((draft.x??sceneX(draft))-100*dx/maxX,0,100);
     if(Math.abs(maxY)>1)draft.y=clamp((draft.y??sceneY(draft))-100*dy/maxY,0,100);
     last=now;updateCrop();
   };
   surface.onpointerup=surface.onpointercancel=e=>{pointers.delete(e.pointerId);last=geometry()};
   }
   pv.addEventListener('click',e=>{
     e.preventDefault();e.stopPropagation();
     if(dragged){dragged=false;return}
     const node=e.target.closest('[data-element],[data-card]') || e.target.closest('.scene')?.querySelector('.scene-art');
     if(!node)return;
     d.classList.remove('expanded-preview');expand.textContent='Full-page preview';expand.setAttribute('aria-expanded','false');
     if(node.matches('.scene-art')) {art.open=true;cropPreview.scrollIntoView({block:'center'});return}
     target=node.dataset.element||node.dataset.card;cfg.open=true;fields();refresh();cfg.scrollIntoView({block:'nearest'});
   },true);
   const presets=group('Saved presets'),name=el('input');name.placeholder='Preset name';
   field('Name',name,presets);
   presets.append(btn('Save preset',async()=>{
     if(!name.value.trim()){name.focus();return}
     if(busy)return;
     busy=true;apply.disabled=true;
     if(await persist(name.value.trim()))rebuild();else {busy=false;apply.disabled=false;status.textContent='Could not save the preset. Check device storage and retry.'}
   }));
   for(const preset of S.nexusPresets||[])presets.append(btn(preset.name,()=>{draft=copy(preset.theme);if(preset.actionSymbols)studioSymbols={...preset.actionSymbols};rebuild()}));
   a.append(btn('Sound effects & volume',()=>{
     const current=draft;d.remove();draft=null;effectSettings();
     q('#rb-dialog button').onclick=()=>{q('#rb-dialog').remove();draft=current;document.body.append(d);rebuild()};
   }));
   const actions=el('div','studio-actions');
   const apply=btn(customApplyLabel('Apply theme'),async()=>{
     if(busy)return;busy=true;apply.disabled=true;
     if(await persist())cancel();else {busy=false;apply.disabled=false;status.textContent='Unable to save. Check device storage and try again.'}
   },'nx-gold');
   actions.append(btn('Restore default',()=>{draft={};studioSymbols={};rebuild()}),apply);a.append(status,actions);
   refresh();fields();
 }
 rebuild();
}
{
 const pending=[];
 lifetimeRewards(allStats(),pending);
 if(pending.length)save();
}
ChamberFriends.init({
 openFriends,openTrainingGoals,workoutHistory,characters, defaultIcon:()=>pageTheme('home').art||'goku.jpg',
 summary:()=>{const {xp,workouts,thisWeek}=lifetimeRewards();return {xp,week:S.week,workouts,thisWeek};},
 earnedXp:()=>lifetimeRewards().earned,
 recoverXp:(previous,baseline)=>{
   if(!Number.isSafeInteger(previous)||previous<=0||previous>100000000)return;
   const needed=previous-baseline;
   if(needed<=0)return;
   const prior=S.recoveredXp50;
   if(needed<=(prior||0))return;
   S.recoveredXp50=needed;
   if(!save()){S.recoveredXp50=prior;throw Error('Unable to save recovered XP.');}
   queueMicrotask(()=>render());
 }
});
window.openStudio201=studio;document.addEventListener('click',e=>{const b=e.target.closest('button');if(b&&!b.closest('#rb-dialog,#rb-screen')&&/^(open )?theme studio$/i.test(b.textContent.trim())){e.preventDefault();e.stopImmediatePropagation();document.querySelector('.asc11-dialog')?.remove();const oldSettings=q('.hud-settings');if(oldSettings)oldSettings.hidden=true;document.body.style.overflow='';studio()}},true);
render=function(){if(rendering)return;rendering=true;try{if(tools||(!clubMode()&&page!=='friends'&&page!=='training'))prior();draw()}finally{rendering=false}};tab = v => v==='home'?go('home'):legacy(v);
let deviceDate=new Date().toDateString(),dayTimer;
function checkDeviceDay(){
 clearTimeout(dayTimer);
 const now=new Date(),stamp=now.toDateString(),next=new Date(now);next.setHours(24,0,0,0);
 // An open log or workout keeps the day it was opened for until it is saved or closed.
 if(stamp!==deviceDate && !document.hidden && !q('#rb-dialog,.asc11-dialog,dialog[open],#setup13') && !document.activeElement?.matches('input:not([type=checkbox],[type=radio],[type=button],[type=submit]),textarea,select')){
   deviceDate=stamp;selectDeviceDay();render();
 }
 dayTimer=setTimeout(checkDeviceDay,stamp===deviceDate?Math.min(60000,Math.max(100,next-now+50)):1000);
}
if(!(S.browsingDay40?.date===new Date().toDateString() && S.browsingDay40.week===S.week && S.browsingDay40.day===S.day))selectDeviceDay();
else if(rememberProgramWeek(S.week))save();
enablePanelHold();readRoute();checkDeviceDay();
window.addEventListener('focus',checkDeviceDay);
window.addEventListener('chamberresume',checkDeviceDay);
document.addEventListener('visibilitychange',checkDeviceDay);
window.addEventListener('hashchange', () => {
 const open = q('#rb-dialog');
 if (open) (q('.studio-head .gear', open) || q('button', open))?.click();
 document.querySelectorAll('.asc11-dialog,.asc12').forEach(node => node.remove());
 readRoute();
});
window.rbGo=go;new ResizeObserver(()=>document.documentElement.style.setProperty('--nx-dock',Math.ceil(dock.getBoundingClientRect().height)+'px')).observe(dock);if(window.visualViewport){const vv=window.visualViewport;const fit=()=>{const keyboard=window.innerHeight-vv.height>150&&document.activeElement?.matches('input,textarea,select');document.body.classList.toggle('nx-keyboard',!!keyboard);dock.style.bottom=keyboard?'0px':Math.max(0,window.innerHeight-vv.height-vv.offsetTop)+'px'};vv.addEventListener('resize',fit);vv.addEventListener('scroll',fit);document.addEventListener('focusout',()=>setTimeout(fit,100))}document.addEventListener('click',e=>{if(page==='progress'&&!tools&&e.target.closest('.asc11-dialog')&&/close/i.test(e.target.textContent||''))setTimeout(draw,60)});
})();
