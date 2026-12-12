'use strict';
window.ChamberSleep = (() => {
  const hour = 3600000;
  const store = () => S.sleep53 || {sessions:[], hidden:[]};
  const dateKey = date => chamberDateKey(date.getTime());
  const two = n => String(n).padStart(2,'0');
  function localTime(ms) {
    const d = new Date(ms);
    return dateKey(d)+'T'+two(d.getHours())+':'+two(d.getMinutes());
  }
  function duration(ms) {
    const minutes = Math.round(ms / 60000);
    return Math.floor(minutes/60)+'h '+minutes%60+'m';
  }
  const defaultGoal = 480;
  function goal(day=dateKey(new Date())) {
    const history=S.sleepGoals55||{};
    const effective=Object.keys(history).filter(key=>key<=day).sort().at(-1);
    return history[effective]||defaultGoal;
  }
  function goalDays() {
    const nights=new Map();
    for(const row of store().sessions) {
      if(row.end>row.start&&row.end<=Date.now())
        nights.set(row.day,(nights.get(row.day)||0)+row.end-row.start);
    }
    return [...nights].filter(([day,ms])=>ms>=60000*goal(day)).length;
  }
  function latestSummary() {
    const row=store().sessions.reduce((latest,row)=>!latest||row.end>latest.end?row:latest,null);
    if(!row)return 'No sleep logged yet · Goal '+duration(goal()*60000);
    const day=new Date(row.day+'T12:00:00').toLocaleDateString(undefined,{month:'short',day:'numeric'});
    const rating={good:'Good',bad:'Bad'}[row.quality];
    return [day,duration(row.end-row.start),rating].filter(Boolean).join(' · ');
  }
  function commit(state) {
    const old = S.sleep53;
    S.sleep53 = state;
    if (save()) return true;
    if (old) S.sleep53 = old;
    else delete S.sleep53;
    return false;
  }
  const overlaps = (a,b) => a.start < b.end && b.start < a.end;
  function ui({el,btn,card,dialog,field,refresh,receipt}) {
    function edit(original) {
      const {a,d} = dialog(original?'Edit sleep':'Log sleep');
      const form = el('form','tracker-form sleep-form');
      const now = new Date(), morning = new Date(now);
      morning.setHours(7,0,0,0);
      const wake = Math.min(now.getTime(),morning.getTime());
      const bed = new Date(wake);
      bed.setDate(bed.getDate()-1);
      bed.setHours(23,0,0,0);
      function timeField(name,value) {
        const input = el('input');
        input.type = 'datetime-local';input.required = true;
        input.value = localTime(value);
        field(form,name,input);
        return input;
      }
      const start = timeField('Bedtime',original?.start ?? bed.getTime());
      const end = timeField('Wake time',original?.end ?? wake);
      const quality = el('fieldset','sleep-rating');
      quality.append(el('legend','','How was your sleep?'));
      for (const [value,title] of [['good','Good'],['bad','Bad'],['','Unrated']]) {
        const label = el('label'),radio = el('input');
        radio.type = 'radio';radio.name = 'quality';radio.value = value;
        radio.checked = value === (original?.quality || '');
        label.append(radio,document.createTextNode(title));quality.append(label);
      }
      const status = el('p','rb-note');
      status.setAttribute('role','status');
      const submit = el('button','nx-gold','Save sleep');submit.type = 'submit';
      form.append(quality,status,submit);a.append(form);
      form.onsubmit = e => {
        e.preventDefault();
        const state = store(), index = original ? state.sessions.findIndex(r=>r.id===original.id) : -1;
        if (original && state.sessions[index]!==original) {status.textContent='This entry changed. Reopen it to edit.';return;}
        const read = (input,prior) => prior!=null && localTime(prior)===input.value ? prior : new Date(input.value).getTime();
        const from = read(start,original?.start), to = read(end,original?.end);
        if (!Number.isFinite(from)||!Number.isFinite(to)||to<=from||to-from>24*hour) {
          status.textContent='Enter a wake time after bedtime, within 24 hours.';return;
        }
        if (to>Date.now()) {status.textContent='Choose a wake time that has already passed.';return;}
        const row = {...original,id:original?.id || crypto.randomUUID(),start:from,end:to,
          day:original?.end===to ? original.day : dateKey(new Date(to)),quality:form.elements.quality.value};
        if (row.origin && (original.start!==from||original.end!==to)) row.customTime=true;
        if (state.sessions.some(other=>other.id!==row.id&&overlaps(other,row))) {
          status.textContent='This overlaps another sleep entry. Edit that entry or change these times.';return;
        }
        const sessions = state.sessions.slice();
        if(index<0)sessions.push(row);else sessions[index]=row;
        if(!commit({...state,sessions})) {status.textContent='Could not save sleep. Try again.';return;}
        d.remove();refresh();receipt('Sleep saved · '+duration(to-from));
      };
    }
    let importing = false, message = '';
    async function importSleep() {
      if(importing)return;
      importing=true;message='Reading sleep sessions…';refresh();
      const profile=S;
      try {
        const {rows}=await ChamberCardio.request('sleep');
        if(S!==profile)return;
        const state=store(),sessions=state.sessions.slice(),hidden=new Set(state.hidden);
        const aliases=new Set(sessions.flatMap(row=>row.aliases||[]));
        let addedAliases=false;
        let changes=0, conflicts=0;
        for(const item of rows) {
          if(!item.origin||!item.id||!Number.isFinite(item.start)||!Number.isFinite(item.end)||item.start>=item.end||item.end>Date.now())continue;
          const id='health:'+item.origin+':'+item.id;
          if(hidden.has(id)||aliases.has(id))continue;
          const index=sessions.findIndex(r=>r.id===id), old=sessions[index];
          if(old?.customTime || (old?.start===item.start && old?.end===item.end))continue;
          const row={id,origin:item.origin,source:item.source,start:item.start,end:item.end,
            day:item.day||dateKey(new Date(item.end)),quality:old?.quality||''};
          const conflict=sessions.findIndex(r=>r.id!==id&&overlaps(r,row));
          if(conflict>=0){
            const match=sessions[conflict];
            if(!old&&match.origin&&match.start===row.start&&match.end===row.end){
              sessions[conflict]={...match,aliases:[...(match.aliases||[]),id]};
              aliases.add(id);addedAliases=true;
            }else conflicts++;
            continue;
          }
          if(old?.aliases)row.aliases=old.aliases;
          if(index<0)sessions.push(row);else sessions[index]=row;
          changes++;
        }
        if((changes||addedAliases)&&!commit({...state,sessions}))throw Error('Could not save imported sleep. Try again.');
        message=changes?changes+' sleep '+(changes===1?'entry':'entries')+' saved.':'No new sleep entries.';
        if(conflicts)message+=' Skipped '+conflicts+' overlapping '+(conflicts===1?'session.':'sessions.');
      } catch(err) {message=err.message||'Could not read sleep sessions.';}
      finally {importing=false;if(S===profile)refresh();}
    }
    function page(host) {
      const c=card('Sleep tracker',true), summary=card('Sleep history');
      const state=store(), rows=[...state.sessions].sort((a,b)=>b.end-a.end);
      const today=new Date(), from=new Date(today);from.setDate(from.getDate()-6);
      const first=dateKey(from), last=dateKey(today), nights=new Set();
      let good=0,bad=0,total=0;
      for(const row of rows)if(row.day>=first&&row.day<=last){
        nights.add(row.day);total+=row.end-row.start;
        if(row.quality==='good')good++;else if(row.quality==='bad')bad++;
      }
      c.append(el('h2','plate-title','Sleep · Last 7 days'),el('strong','sleep-average',nights.size?duration(total/nights.size)+' average per logged day':'No sleep logged in the last 7 days'),
        el('p','',nights.size+' of 7 days logged · '+good+' good · '+bad+' bad'),btn('Log sleep',()=>edit(),'nx-gold'));
      const goalForm=el('form','sleep-goal'),target=el('input'),result=el('small');
      target.type='number';target.min=.25;target.max=24;target.step=.25;target.required=true;target.value=goal()/60;
      field(goalForm,'Daily sleep goal (hours)',target);
      const change=el('button','','Save sleep goal');change.type='submit';
      result.setAttribute('role','status');goalForm.append(change,result);c.append(goalForm);
      goalForm.onsubmit=e=>{
        e.preventDefault();if(!goalForm.reportValidity())return;
        const prior=S.sleepGoals55;
        S.sleepGoals55={...prior,[dateKey(new Date())]:Math.round(target.valueAsNumber*60)};
        if(!save()){S.sleepGoals55=prior;result.textContent='Could not save sleep goal.';return;}
        result.textContent='Sleep goal saved for today and future nights.';
      };
      if((window.ChamberNative?.sleepStatus?.()||'unavailable')!=='unavailable') {
        const action=btn('Import from Health Connect',importSleep);
        action.disabled=importing;
        c.append(action,el('small','rb-note','Import sleep sessions shared by your watch or phone in the last 28 days.'));
      }
      if(message){const status=el('p','',message);status.setAttribute('role','status');c.append(status);}
      summary.append(el('h2','plate-title','Sleep history'));
      if(!rows.length)summary.append(el('p','','Log bedtime, wake time, and how you slept.'));
      for(const row of rows){
        const item=el('div','sleep-entry'), info=el('div');
        const date=new Date(row.day+'T12:00:00').toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric',year:'numeric'});
        info.append(el('strong','',date+' · '+duration(row.end-row.start)),el('span','',({good:'Good',bad:'Bad'})[row.quality]||'Unrated'));
        const clock=ms=>new Date(ms).toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'});
        info.append(el('small','',clock(row.start)+' – '+clock(row.end)+(row.origin?' · '+(row.source||'Health Connect'):'')));
        const actions=el('div','sleep-actions');
        actions.append(btn('Edit',()=>edit(row)),btn('Delete',()=>{
          if(!confirm('Delete your sleep entry for '+date+'?'))return;
          const current=store();
          const hidden=row.origin?[...new Set([...current.hidden,row.id,...(row.aliases||[])])]:current.hidden;
          if(!commit({sessions:current.sessions.filter(r=>r.id!==row.id),hidden})) {alert('Could not delete sleep. Try again.');return;}
          refresh();
        }));
        item.append(info,actions);summary.append(item);
      }
      host.append(c,summary);
    }
    return {page,edit};
  }
  return {ui,goalDays,latestSummary};
})();
