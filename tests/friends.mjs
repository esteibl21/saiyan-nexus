import assert from 'node:assert/strict';
import {generateKeyPairSync, createHash, randomBytes, sign} from 'node:crypto';
import {createInterface} from 'node:readline/promises';
import worker from '../friends/worker.mjs';

const authority=generateKeyPairSync('ec',{namedCurve:'prime256v1'}), signText=(key,text)=>sign('sha256',Buffer.from(text),key).toString('base64url');
const publicBytes=key=>key.export({type:'spki',format:'der'});
const env={FRIENDS_AUTHORITY_SPKI: publicBytes(authority.publicKey).toString('base64'),BUCKET:{
  value:null, n:0,
  async get(){const v=this.value;return v&&{etag:v.etag,json:async()=>JSON.parse(v.text)};},
  async put(key,text,{onlyIf}){if(this.value ? this.value.etag!==onlyIf.etagMatches : onlyIf.etagDoesNotMatch!=='*')return null;this.value={etag:String(++this.n),text};return this.value;}
}};
const remote=process.env.FRIENDS_REMOTE;
let transportKey='';
if(remote){
 console.log('Disposable verification public key: '+env.FRIENDS_AUTHORITY_SPKI);
 const terminal=createInterface({input:process.stdin,output:process.stdout,terminal:false});
 transportKey=(await terminal.question('Ready for private service verification\n')).trim();
 terminal.close();
}
function user(name,slot) {
 const {publicKey,privateKey}=generateKeyPairSync('ec',{namedCurve:'prime256v1'}),pub=publicBytes(publicKey);
 const id=createHash('sha256').update(pub).digest('hex').slice(0,32).toUpperCase(), request=slot+id;
 const token=randomBytes(32).toString('hex');
 const proof={pub:pub.toString('base64'),request,grant:signText(authority.privateKey,(slot==='OWNER-'?'TrainingChamber/friends/owner/1/':'TrainingChamber/guest/1/')+request),
   signature:signText(privateKey,'TrainingChamber/friends/enroll/1/'+request+'/'+token)};
 return {token,proof,profile:{name,icon:'portraits/majin-vegeta.webp',xp:550,week:2,workouts:5,thisWeek:2}};
}
async function call(action,user,payload={},status=200){
 const headers={'Content-Type':'application/json',Origin:'https://appassets.androidplatform.net'};
 if(user)headers.Authorization='Bearer '+user.token;
 if(transportKey)headers['OAI-Sites-Authorization']='Bearer '+transportKey;
 const r=new Request((remote||'https://example.test')+'/v1/'+action,{method:'POST',headers,body:JSON.stringify(payload)});
 const res=remote?await fetch(r):await worker.fetch(r,env), data=await res.json();
 assert.equal(res.status,status,JSON.stringify(data));
 return data;
}

const a=user('Training Partner A','OWNER-'),b=user('Training Partner B',''),c=user('Training Partner C','R2-'),d=user('Training Partner D','R3-');
await call('list',null,{},401);
await call('enroll',b,{profile:b.profile,proof:{...b.proof,grant:a.proof.grant}},403);
await call('enroll',d,{profile:d.profile,proof:{...d.proof,grant:c.proof.grant}},403);
for(const u of [a,b,c,d])await call('enroll',u,{profile:u.profile,proof:u.proof});
try{
 const code=(await call('invite',a)).invite.code;
 await call('request',b,{code});
 const pending=await call('list',a);
 assert.equal(pending.incoming[0].xp,undefined);
 assert.equal(pending.invite,null);
 assert.deepEqual((await call('list',c)).friends,[]);
 await call('request',c,{code},404);
 await call('accept',b,{id:a.proof.request},403);
 await call('accept',a,{id:b.proof.request});
 await call('sync',b,{profile:{...b.profile,crop:{x:2,y:0.5,zoom:2}}},400);
 const crop={zoom:2,x:0.43,y:0.57};
 await call('sync',b,{profile:{...b.profile,crop,xp:1100,workouts:9,privateMeal:'never returned'}});
 assert.deepEqual((await call('list',a)).friends[0].crop,crop);
 let list=await call('list',a);assert.equal(list.friends[0].xp,1100);assert.equal(list.friends[0].privateMeal,undefined);
 assert.equal((await call('list',b)).friends[0].name,a.profile.name);
 await call('remove',c,{id:a.proof.request});
 assert.equal((await call('list',a)).friends.length,1);
 await call('remove',b,{id:a.proof.request});
 assert.deepEqual((await call('list',a)).friends,[]);
 const next=(await call('invite',a)).invite.code;
 const concurrent=await Promise.all([b,c].map(async (u)=>{
   try {return (await call('request',u,{code:next})).outgoing.length===1;}catch{return false;}
 }));
 assert.equal(concurrent.filter(Boolean).length,1);
}finally{for(const u of [a,b,c,d])await call('disable',u);}
await call('list',a,{},401);
console.log('PASS: device proof, all four editions, consent, privacy, live progress, concurrent invite redemption, removal and deletion.');
