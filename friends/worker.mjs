// The approved training group is small. A single conditionally written R2 object
// keeps both sides of a friendship consistent, including during simultaneous edits.
const origin = "https://appassets.androidplatform.net";
const rosterKey = "friends/roster-v1.json";
const hex = bytes => Array.from(new Uint8Array(bytes), n => n.toString(16).padStart(2, "0")).join("");
const digest = async value => hex(await crypto.subtle.digest("SHA-256", typeof value === "string" ? new TextEncoder().encode(value) : value));
const decode = value => Uint8Array.from(atob(value.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
class Rejection extends Error { constructor(status, message) { super(message); this.status = status; } }
function requireValue(value, status, message) { if (!value) throw new Rejection(status, message); }
function rawSignature(encoded) {
  const a = decode(encoded);
  if (a.length < 8 || a[0] !== 48 || a[1] !== a.length-2) throw Error();
  const out = new Uint8Array(64);
  let i = 2;
  for (let part = 0; part < 2; part++) {
    if (a[i++] !== 2) throw Error();
    const n = a[i++], end = i+n;
    if (!n || n>33 || end>a.length || a[i]&128) throw Error();
    if (n>1 && a[i]===0) i++;
    if (end-i>32) throw Error();
    out.set(a.subarray(i,end), (part+1)*32-(end-i)); i=end;
  }
  if (i!==a.length) throw Error();
  return out;
}
async function verified(spki, encoded, message) {
  const alg = {name:"ECDSA", namedCurve:"P-256"};
  const key = await crypto.subtle.importKey("spki", spki, alg, false, ["verify"]);
  return crypto.subtle.verify({name:"ECDSA",hash:"SHA-256"}, key, rawSignature(encoded), new TextEncoder().encode(message));
}
async function identify(proof, token, authority) {
  try {
    const pub = decode(proof.pub), id=(await digest(pub)).slice(0,32).toUpperCase();
    const request=proof.request, owner=request==="OWNER-"+id;
    if (!owner && request!==id && request!=="R2-"+id && request!=="R3-"+id) throw Error();
    const message=owner?"TrainingChamber/friends/owner/1/"+request:"TrainingChamber/guest/1/"+request;
    if (!await verified(decode(authority),proof.grant,message)) throw Error();
    if (!await verified(pub,proof.signature,"TrainingChamber/friends/enroll/1/"+request+"/"+token)) throw Error();
    return request;
  } catch { throw new Rejection(403,"This installation needs owner approval."); }
}
function cleanProfile(input) {
  const {name,icon,xp,week,workouts,thisWeek}=input || {};
  requireValue(typeof name==="string" && name.trim().length>=1 && name.trim().length<=30 && !/[\u0000-\u001f\u007f]/.test(name),400,"Enter a nickname of 1–30 characters.");
  requireValue(typeof icon==="string" && /^(?:portraits\/)?[a-z0-9-]{1,65}\.(?:webp|jpg)$/.test(icon),400,"Choose a character portrait.");
  for(const [number,min,max] of [[xp,0,100000000],[week,1,100000],[workouts,0,1000000],[thisWeek,0,7]])
    requireValue(Number.isSafeInteger(number)&&number>=min&&number<=max,400,"Invalid training summary.");
  const profile={name:name.trim(),icon,xp,week,workouts,thisWeek};
  if(input.crop!=null){
    const {x,y,zoom}=input.crop;
    requireValue([x,y,zoom].every(Number.isFinite)&&x>=0&&x<=1&&y>=0&&y<=1&&zoom>=1&&zoom<=4,400,"Choose a valid portrait crop.");
    profile.crop={zoom,x,y};
  }
  return profile;
}
function present(state,id) {
  const {profiles,edges}=state, me=profiles[id], friends=[], incoming=[], outgoing=[];
  for (const edge of edges) {
    if (edge.from!==id && edge.to!==id) continue;
    const other=edge.from===id?edge.to:edge.from, p=profiles[other];
    if(!p)continue;
    const identity={id:other,name:p.data.name,icon:p.data.icon,...(p.data.crop?{crop:p.data.crop}:{})};
    if(edge.accepted)friends.push({...p.data,id:other,updated:p.updated});
    else (edge.to===id?incoming:outgoing).push(identity);
  }
  return {self:{...me.data,id,updated:me.updated},friends,incoming,outgoing};
}
function change(state,action,body,id,auth,now,randomCode) {
  const {profiles,edges}=state;
  let me=profiles[id], dirty=false;
  if(action==="enroll"){
    const data=cleanProfile(body.profile);
    if(!me){me=profiles[id]={auth,data,updated:now};dirty=true;}
    else if(me.auth!==auth){me.auth=auth;dirty=true;}
  }
  requireValue(me && me.auth===auth,401,"Reconnect this installation to Friends.");
  if(action==="sync" || action==="enroll"){
    const data=cleanProfile(body.profile);
    if(JSON.stringify(me.data)!==JSON.stringify(data)){me.data=data;me.updated=now;dirty=true;}
  }else if(action==="invite"){
    me.invite={code:randomCode,expires:now+7*86400000};dirty=true;
  }else if(action==="request"){
    const code=String(body.code||"").trim().toUpperCase();
    requireValue(/^TCF-[A-F0-9]{24}$/.test(code),400,"Paste the complete friend invite.");
    const target=Object.keys(profiles).find(k=>profiles[k].invite?.code===code && profiles[k].invite.expires>now);
    requireValue(target,404,"This invite has expired or was already used.");
    requireValue(id!==target,400,"This is your own invite.");
    requireValue(!edges.some(e=>(e.from===id && e.to===target)||(e.from===target && e.to===id)),409,"You already have a connection or request.");
    edges.push({from:id,to:target,accepted:false});delete profiles[target].invite;dirty=true;
  }else if(action==="accept" || action==="remove"){
    const pos=edges.findIndex(e=>(e.from===id && e.to===body.id)||(e.to===id && e.from===body.id));
    if(action==="accept"){
      requireValue(pos>=0 && edges[pos].to===id,403,"Only the person who received the request can accept it.");
      edges[pos].accepted=true;dirty=true;
    }else if(pos>=0){edges.splice(pos,1);dirty=true;}
  }else if(action==="disable"){
    delete profiles[id];state.edges=edges.filter(e=>e.from!==id && e.to!==id);
    return {dirty:true,result:{disabled:true}};
  }else if(action!=="list"){throw new Rejection(404,"Unknown action.");}
  const result=present(state,id);
  result.invite=me.invite?.expires>now?me.invite:null;
  return {dirty,result};
}
export default {async fetch(request,env){
  const headers={"Content-Type":"application/json","Cache-Control":"no-store","Vary":"Origin","X-Content-Type-Options":"nosniff"};
  if(request.headers.get("Origin")===origin)Object.assign(headers,{"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Headers":"Authorization, Content-Type","Access-Control-Allow-Methods":"POST, OPTIONS","Access-Control-Max-Age":"600"});
  const reply=(code,data)=>new Response(JSON.stringify(data),{status:code,headers});
  try {
    const path=new URL(request.url).pathname;
    if(request.method==="GET" && ["/","/health"].includes(path))return reply(200,{service:"Training Chamber Friends",version:1});
    const route=/^\/v1\/(enroll|sync|list|invite|request|accept|remove|disable)$/.exec(path);
    requireValue(route,404,"Unknown route.");
    if(request.method==="OPTIONS")return new Response(null,{status:204,headers});
    requireValue(request.method==="POST",405,"Use POST.");
    const token=/^Bearer ([a-f0-9]{64})$/.exec(request.headers.get("Authorization")||"")?.[1];
    requireValue(token,401,"Installation credential required.");
    requireValue(request.headers.get("Content-Type")?.startsWith("application/json"),415,"Use JSON.");
    requireValue(Number(request.headers.get("Content-Length")||0)<=8192,413,"Request too large.");
    const reader=request.body?.getReader();requireValue(reader,400,"Missing request.");
    const chunks=[];let length=0;
    for(;;){const {done,value}=await reader.read();if(done)break;length+=value.length;if(length>8192){await reader.cancel();throw new Rejection(413,"Request too large.");}chunks.push(value);}
    let body;try {body=JSON.parse(await new Blob(chunks).text());}catch{throw new Rejection(400,"Invalid JSON.");}
    requireValue(body && typeof body==="object"&&!Array.isArray(body),400,"Invalid request.");
    const action=route[1], auth=await digest(token), now=Date.now(), randomCode=action==="invite"?"TCF-"+hex(crypto.getRandomValues(new Uint8Array(12))).toUpperCase():"";
    const enrollment=action==="enroll"?await identify(body.proof,token,env.FRIENDS_AUTHORITY_SPKI):null;
    for(let n=0;n<8;n++){
      const obj=await env.BUCKET.get(rosterKey), state=obj?await obj.json():{profiles:{},edges:[]};
      const id=enrollment || Object.keys(state.profiles).find(k=>state.profiles[k].auth===auth);
      requireValue(id,401,"Reconnect this installation to Friends.");
      const {dirty,result}=change(state,action,body,id,auth,now,randomCode);
      if(!dirty)return reply(200,result);
      const stored=await env.BUCKET.put(rosterKey,JSON.stringify(state),{onlyIf:obj?{etagMatches:obj.etag}:{etagDoesNotMatch:"*"}});
      if(stored)return reply(200,result);
    }
    return reply(409,{error:"Another update arrived. Try again."});
  }catch(e){return reply(e.status||503,{error:e.status?e.message:"Friends sync is temporarily unavailable."});}
}};
