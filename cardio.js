'use strict';
window.ChamberCardio = (() => {
  // Typical METs for easy, moderate and hard effort. Estimates exclude resting energy.
  // Android type IDs are the platform ExerciseSessionType constants.
  const activities = [
    ['Walking',53,2.5,3.8,5.5], ['Running',33,6,8.5,12], ['Cycling',4,4,6.8,10],
    ['Treadmill',34,3.5,6,9], ['Stationary bike',5,3.5,5.8,8.8], ['Elliptical',60,3.5,5,8],
    ['Rowing machine',61,4,6,8.5], ['Stair climber',59,4,6.8,9], ['Jump rope',-1,6,9,12],
    ['Swimming',49,4.5,6,10], ['Hiking',21,3.8,5.3,7.8], ['Dance',10,3,5,7.8],
    ['Intervals / HIIT',20,4,7,10], ['Wheelchair propulsion',56,2.5,4,7],
    ['Weight lifting',55,2.5,3.5,6], ['Circuit training',6,3.5,5,8],
    ['Basketball',3,4.5,6,8], ['Soccer',41,4,7,10], ['Tennis',51,4.5,6,8],
    ['Pickleball',-2,3,4.5,6], ['Volleyball',52,3,4,6], ['American football',13,4,6,8],
    ['Boxing',7,4,6,9], ['Martial arts',24,4,7,10], ['Badminton',1,3.5,5.5,7],
    ['Ice hockey',22,5,8,10], ['Softball',42,3,5,6], ['Baseball',2,3,5,6],
    ['Other activity',58,null,null,null]
  ];
  const efforts = ['Easy','Moderate','Hard'];
  const otherTypes = {8:'Calisthenics',9:'Cricket',11:'Exercise class',12:'Fencing',14:'Australian football',15:'Flying disc',16:'Golf',17:'Guided breathing',18:'Gymnastics',19:'Handball',23:'Ice skating',25:'Paddling',26:'Paragliding',27:'Pilates',28:'Racquetball',29:'Rock climbing',30:'Roller hockey',31:'Rowing',32:'Rugby',35:'Sailing',36:'Scuba diving',37:'Skating',38:'Skiing',39:'Snowboarding',40:'Snowshoeing',43:'Squash',44:'Stair climbing',45:'Strength training',46:'Stretching',47:'Surfing',48:'Open-water swimming',50:'Table tennis',54:'Water polo',57:'Yoga'};
  const titleFor = row => row.title || activities.find(a => a[1] === row.type)?.[0] || otherTypes[row.type] || 'Workout';
  const all = () => Array.isArray(S.cardioSessions) ? S.cardioSessions : [];
  const nativeStatus = () => window.ChamberNative?.cardioStatus?.() || 'unavailable';
  const formDefaults = () => all().filter(r=>r.source==='manual').sort((a,b)=>b.start-a.start)[0];
  const pending = new Map();
  let nextRequest = 0;
  function request(action,record='') {
    return new Promise((resolve,reject) => {
      const id = ++nextRequest;
      const timer = setTimeout(() => {pending.delete(id);reject(Error('The request timed out. Try again.'));},120000);
      pending.set(id,{resolve,reject,timer});
      try { ChamberNative.cardioRequest(id,action,record); }
      catch(e) { clearTimeout(timer);pending.delete(id);reject(e); }
    });
  }
  function receive(data) {
    const task = pending.get(data?.id);
    if (!task) return;
    pending.delete(data.id);
    clearTimeout(task.timer);
    if (data.error) task.reject(Error(data.error));
    else task.resolve(data);
  }
  const number = (n,places=0) => Number(n).toLocaleString(undefined,{maximumFractionDigits:places});
  const distanceUnit = () => S.units16?.length === 'cm' ? 'km' : 'mi';
  const metersPer = unit => unit==='km' ? 1000 : 1609.344;
  const localDate = ms => new Date(ms).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit',hour12:true});
  function persist(rows) {
    const old = S.cardioSessions;
    S.cardioSessions = rows;
    if (save()) return;
    if (old === undefined) delete S.cardioSessions;
    else S.cardioSessions=old;
    throw Error('Could not save on this device. Please try again.');
  }
  const endOf = row => row.start+row.minutes*60000;
  function overlapMinutes(a,b) {
    return Math.max(0,Math.min(endOf(a),endOf(b))-Math.max(a.start,b.start))/60000;
  }
  function uniqueMinutes(rows,since,until) {
    let last=since,ms=0;
    for(const row of rows.slice().sort((a,b)=>a.start-b.start)){
      const end=Math.min(endOf(row),until);
      ms+=Math.max(0,end-Math.max(last,row.start));last=Math.max(last,end);
    }
    return ms/60000;
  }
  function sameId(row,id) {return row.id===id || row.aliases?.includes(id);}
  function mergeSession(old,added) {
    // Prefer the watch for the canonical interval. Fill missing metrics without summing sources.
    const main=old.source==='health' && added.source!=='health'?old:added;
    const other=main===added?old:added;
    const merged={...other,...main,id:old.id,aliases:[...new Set([old.id,added.id,...old.aliases||[],...added.aliases||[]])],
      link:added.link||old.link||null,effort:added.effort||old.effort||null};
    for(const key of ['avgHr','maxHr','meters','steps'])merged[key]=main[key]??other[key]??null;
    const calories=[main,other].find(r=>r.calories!=null && !r.estimated)||[main,other].find(r=>r.calories!=null);
    merged.calories=calories?.calories??null;merged.estimated=Boolean(calories?.estimated);
    return merged;
  }
  function saveRow(row,automatic=false) {
    const rows=all(),prior=rows.find(r=>sameId(r,row.id));
    if(prior && row.source==='manual' && prior.source==='manual'){persist(rows.map(r=>r===prior?row:r));return true;}
    const overlaps=rows.filter(r=>r!==prior && (r.source!=='manual'||row.source!=='manual') && overlapMinutes(r,row)>0.02);
    if(!prior && overlaps.length===0){persist([row,...rows]);return true;}
    const candidates=prior?[prior,...overlaps]:overlaps;
    const existing=candidates[0];
    const close=candidates.length===1 && (prior||overlapMinutes(existing,row)>=.8*Math.max(existing.minutes,row.minutes));
    if(!close){
      if(automatic)return false;
      const names=candidates.map(r=>r.name+' ('+number(r.minutes,1)+' min)').join(', ');
      if(!confirm('This overlaps '+names+'. Use '+row.name+' ('+number(row.minutes,1)+' min) for this time instead? Cancel keeps the existing log.'))return false;
    }
    // Partial or multiple matches require explicit replacement. Never copy calories or steps
    // for a whole session into a shorter interval or discard the user's choice of interval.
    const merged=close?mergeSession(existing,row):{...row,link:row.link||existing.link||null,
      aliases:[...new Set(candidates.flatMap(r=>[r.id,...r.aliases||[]]))]};
    persist([merged,...rows.filter(r=>!candidates.includes(r))]);return true;
  }
  function summary(row) {
    const result = [number(row.minutes,1)+' min'];
    if(row.effort) result.push(row.effort);
    if(row.calories!=null) result.push((row.estimated?'~':'')+number(row.calories)+' active cal'+(row.estimated?' (est.)':''));
    if(row.avgHr!=null) result.push(number(row.avgHr)+' bpm avg');
    if(row.maxHr!=null) result.push(number(row.maxHr)+' bpm peak');
    if(row.steps!=null) result.push(number(row.steps)+' steps');
    if(row.meters!=null) result.push(number(row.meters/metersPer(distanceUnit()),2)+' '+distanceUnit());
    return result.join(' · ');
  }
  function ui({el,btn,card,checkedWorkoutHistory,weightLb,refresh,watchUpdated,watchLink}) {
    function field(label,control) {
      const wrap=el('label','cardio-field');
      control.setAttribute('aria-label',label);
      wrap.append(el('span','',label),control);
      return wrap;
    }
    function statusNode() {
      const node=el('p','cardio-status');node.setAttribute('role','status');return node;
    }
    function modal(title) {
      const d=el('dialog','cardio-dialog');
      d.setAttribute('aria-label',title);
      d.addEventListener('close',()=>d.remove(),{once:true});
      const head=el('div','cardio-head');
      const close=btn('Close',()=>d.close());
      close.setAttribute('aria-label','Close');
      head.append(el('h2','plate-title',title),close);
      const area=el('div','cardio-form');
      d.append(head,area);
      document.body.append(d);d.showModal();
      return {d,area};
    }
    function contextText(link) {return 'Week '+link.week+' · '+link.dayName;}
    function logButton(link,onSaved) {return btn('Log cardio',()=>edit(link,onSaved),'cardio-log');}
    function sessionLine(row) {
      const line=el('div','cardio-line');
      line.append(el('strong','',row.name),el('span','',summary(row)));
      return line;
    }
    function linkedRows(link) {return all().filter(r=>r.link?.week===link.week && r.link?.day===link.day);}
    function updateRows(link,host) {
      host.replaceChildren(...linkedRows(link).map(sessionLine));
      host.hidden=!host.childElementCount;
    }
    function readings(method,...args) {
      try{return JSON.parse(window.ChamberNative?.[method]?.(...args)||'{}');}catch{return {};}
    }
    function watchVisible(node,fn) {
      fn();
      const interval=setInterval(()=>{if(!node.isConnected){clearInterval(interval);return;}if(!document.hidden)fn();},1500);
    }
    function liftingInterval(start,end,workoutId,link){
      start=Math.max(start,S.cardioReset32?.at||0);
      const minutes=(end-start)/60000;
      if(!(minutes>0))return null;
      return {source:'lifting',name:'Weight lifting',workoutId,link,start,minutes,
        calories:estimatedCalories('Weight lifting','Moderate',minutes,false),estimated:true};
    }
    function recordLifting(start,end,workoutId,link){
      const row=liftingInterval(start,end,workoutId,link);
      if(start>0&&row)(S.liftingIntervals32??=[]).push(row);
    }
    function reset(){
      if(!confirm('Reset cardio history, burned calories and daily steps in Training Chamber? Lifetime phone steps, workouts, sets and food logs will be kept.'))return false;
      const old=[S.cardioSessions,S.liftingIntervals32,S.cardioReset32,S.cardioRecording,S.cardioBurnEntries34];
      const rec=S.cardioRecording;
      S.cardioSessions=[];S.liftingIntervals32=[];S.cardioBurnEntries34=[];
      S.cardioReset32={at:Date.now(),steps:readings('phoneSteps').today||0};delete S.cardioRecording;
      if(!save()){[S.cardioSessions,S.liftingIntervals32,S.cardioReset32,S.cardioRecording,S.cardioBurnEntries34]=old;alert('Unable to save the reset. Try again.');return false}
      if(rec)window.ChamberNative?.finishHeart?.();
      refresh();return true;
    }
    function stepsSinceReset(steps,date){
      if(!Number.isFinite(steps)||!S.cardioReset32)return steps;
      const boundary=new Date(S.cardioReset32.at),start=new Date(date);start.setHours(0,0,0,0);
      boundary.setHours(0,0,0,0);
      if(start<boundary)return null;
      return start.getTime()===boundary.getTime()?Math.max(0,steps-S.cardioReset32.steps):steps;
    }
    function activityRows(now){
      const rows=[...all(),...(S.liftingIntervals32||[])].map(row=>{
        if(Number.isFinite(row.calories))return row;
        const activity=activities.find(a=>a[0]===row.name)||activities.find(a=>a[1]===row.type);
        const calories=estimatedCalories(activity?.[0],row.effort||'Moderate',row.minutes,false);
        return calories==null?row:{...row,calories,estimated:true};
      });
      for(const session of Object.values(S.nxSessions||{})){
        if(session.status!=='active'||!session.started)continue;
        const row=liftingInterval(session.started,now,session.energyId,session.energyLink);if(row)rows.push(row);
      }
      const rec=S.cardioRecording;
      if(rec && !rows.some(r=>sameId(r,rec.id)) && rec.start<now){
        const minutes=(now-rec.start)/60000;
        rows.push({...rec,source:'recording',minutes,calories:estimatedCalories(rec.name,rec.effort,minutes),
          estimated:true,avgHr:readings('recordedHeart',rec.id).avgHr});
      }
      return rows;
    }
    function walkingStepLength(){
      const height=Number(S.profile14?.height);
      return height>=120&&height<=230?height*.00415:.75;
    }
    function activityInRange(source,since,now,phoneSteps){
      const rows=source.filter(r=>endOf(r)>since&&r.start<now&&r.minutes>0);
      // Partition overlapping intervals so a watch import and a live recording
      // contribute at most one value per metric at any instant.
      const rank={health:0,recording:1,manual:2,lifting:3};
      rows.sort((a,b)=>(rank[a.source]??3)-(rank[b.source]??3));
      const bounds=[...new Set(rows.flatMap(r=>[Math.max(since,r.start),Math.min(now,endOf(r))]))].sort((a,b)=>a-b);
      let calories=0,steps=0,heartSum=0,heartTime=0,hasCalories=false,hasSteps=false,estimated=false;
      let coveredSteps=0,meters=0;
      const stepLength=walkingStepLength();
      for(let i=1;i<bounds.length;i++){
        const from=bounds[i-1],to=bounds[i],minutes=(to-from)/60000;
        const active=rows.filter(r=>r.start<to && endOf(r)>from);
        const calorie=active.find(r=>Number.isFinite(r.calories)&&!r.estimated)||active.find(r=>Number.isFinite(r.calories));
        if(calorie){
          // Separate manual logs can share a start time (the form defaults to now).
          // Watch and timer records that describe the same activity still count once.
          const contributions=calorie.source==='manual'?
            active.filter(r=>r.source==='manual'&&Number.isFinite(r.calories)):[calorie];
          for(const entry of contributions){
            calories+=entry.calories*minutes/entry.minutes;hasCalories=true;estimated||=!!entry.estimated||entry.start<since;
          }
        }
        const heart=active.find(r=>Number.isFinite(r.avgHr)&&r.avgHr>0);
        if(heart){heartSum+=heart.avgHr*minutes;heartTime+=minutes;}
        const step=active.find(r=>Number.isFinite(r.steps));
        if(step){steps+=step.steps*minutes/step.minutes;hasSteps=true;}
        const distance=active.find(r=>Number.isFinite(r.meters));
        if(distance)meters+=distance.meters*minutes/distance.minutes;
        if(calorie){
          if(step)coveredSteps+=step.steps*minutes/step.minutes;
          else if(/walk|run|jog|hik|treadmill|stair|elliptical/i.test(calorie.name||''))
            coveredSteps+=calorie.meters>0?calorie.meters*minutes/calorie.minutes/stepLength:100*minutes;
        }
      }
      const totalSteps=phoneSteps??(hasSteps?steps:0);
      const walkingSteps=Math.max(0,totalSteps-coveredSteps),kg=walkingSteps>0?Number(weightLb())*.45359237:0;
      // Level walking uses approximately 0.5 active kcal per kg per kilometre.
      const stepCalories=walkingSteps>0&&kg>0?walkingSteps*stepLength/1000*kg*.5:0;
      if(stepCalories){calories+=stepCalories;hasCalories=true;estimated=true;}
      return {steps:phoneSteps??(hasSteps?steps:null),workoutSteps:phoneSteps==null&&hasSteps,
        calories:hasCalories?calories:rows.length?null:0,estimated,hr:heartTime?heartSum/heartTime:null,
        minutes:uniqueMinutes(rows,since,now),stepCalories,meters,heartSum,heartTime};
    }
    function programDayStart(week,day){
      const now=new Date(),today=chamberProgramDate(now);
      now.setHours(0,0,0,0);now.setDate(now.getDate()+7*(week-today.week)+day-today.day);
      return now.getTime();
    }
    function isStrength(row){
      return row.source==='lifting'||[6,45,55].includes(row.type)||/weight ?lifting|strength training|circuit training/i.test(row.name||'');
    }
    // Checkmarks have a date and prescription but no measured start time. Credit only
    // the estimated minutes beyond the timed coverage for the same workout.
    function workoutCoverage(source,since,until,groups){
      const inRange=source.filter(r=>endOf(r)>since&&r.start<until);
      const owners=new Map();
      for(const row of inRange){
        const candidates=row.link?groups.filter(g=>row.link.week===g.week&&row.link.day===g.day):groups;
        let owner=candidates.find(g=>row.workoutId && row.workoutId===g.energyId);
        if(!owner && isStrength(row)){
          if(row.link?.planId)owner=candidates.find(g=>g.id===row.link.planId);
          else if(candidates.length===1)owner=candidates[0];
          else owner=candidates.find(g=>g.name===row.link?.dayName?.split(' · ').at(-1));
        }
        if(owner)owners.set(row,owner);
      }
      return groups.map(group=>{
        const rows=inRange.filter(r=>owners.get(r)===group);
        const timed=uniqueMinutes(rows,since,until),extra=Math.max(0,group.minutes-timed);
        return {...group,rows,timed,extra,extraCalories:extra?estimatedCalories('Weight lifting','Moderate',extra,false):0};
      });
    }
    function dayActivity(source,since,until,phone,groups=checkedWorkoutHistory().get(since)||[],burns=S.cardioBurnEntries34||[]){
      const stats=activityInRange(source,since,until,phone);
      const workouts=workoutCoverage(source,since,until,groups);
      for(const workout of workouts){
        if(!workout.extra)continue;

        if(workout.extraCalories!=null){stats.calories=(stats.calories??0)+workout.extraCalories;stats.estimated=true;}
        else if(!stats.calories)stats.calories=null;
      }
      const nextDay=new Date(since);nextDay.setDate(nextDay.getDate()+1);
      for(const entry of burns){
        if(entry.at>=since&&entry.at<=until&&entry.at<nextDay.getTime()&&Number.isFinite(entry.calories))
          stats.calories=(stats.calories??0)+entry.calories;
      }
      stats.checkedMinutes=workouts.reduce((sum,w)=>sum+w.extra,0);
      stats.extraWorkouts=workouts.filter(w=>(w.minutes||w.timed)&&!w.rows.some(r=>r.source!=='lifting')).length;
      stats.exercises=groups.flatMap(group=>group.exercises);
      stats.workouts=groups.filter(group=>group.exercises.length===group.planned).length;
      stats.sets=groups.reduce((sum,group)=>sum+group.sets,0);
      return stats;
    }
    function currentPhoneSteps(){
      const phone=readings('phoneSteps');
      return Number.isFinite(phone.today)&&(phone.today>0||(phone.supported!==false&&phone.enabled!==false))?stepsSinceReset(phone.today,Date.now()):null;
    }
    function dailyActivity(){
      const now=Date.now(),midnight=new Date(now);midnight.setHours(0,0,0,0);
      return dayActivity(activityRows(now),midnight.getTime(),now,currentPhoneSteps());
    }
    function dailySeries(count){
      const now=Date.now(),today=new Date(now),rows=activityRows(now),history=readings('phoneStepHistory',count),phone=currentPhoneSteps(),checks=checkedWorkoutHistory();
      return Array.from({length:count},(_,i)=>{
        const date=new Date(today.getFullYear(),today.getMonth(),today.getDate()+1-count+i);
        const end=new Date(date);end.setDate(end.getDate()+1);
        const key=[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
        const steps=i===count-1?phone:stepsSinceReset(history[key],date);
        return {date,...dayActivity(rows,date.getTime(),Math.min(now,end.getTime()),Number.isFinite(steps)?steps:null,checks.get(+date)||[])};
      });
    }
    function suggestedStepTarget(){
      const profile=S.profile14||{};
      const goal=Array.isArray(profile.goals)&&profile.goals.length?setupNutritionGoal(profile.goals):profile.goal;
      const kcal={'Muscle gain':180,Strength:180,'Body recomposition':230,'Fat loss':250}[goal]||205;
      const kg=Number(weightLb())*.45359237;
      const steps=kcal*1000/(.5*(kg>0?kg:75)*walkingStepLength());
      return Math.max(3000,Math.min(12000,Math.round(steps/250)*250));
    }
    function dailyStepTarget(){
      return Number.isSafeInteger(S.dailyStepGoal)&&S.dailyStepGoal>0?S.dailyStepGoal:suggestedStepTarget();
    }
    // The Android sensor can accumulate steps while the WebView is suspended.
    let phoneHistory=null,historyDay='';
    function stepGoalDays(pending){
      const now=Date.now(),today=chamberDateKey(now);
      const awards=S.stepAwards55||{},earned=new Set(Object.keys(awards));
      function check(day,steps){
        if(earned.has(day)||!(steps>0))return;
        const history=S.stepGoalHistory55||{},key=Object.keys(history).filter(k=>k<=day).sort().at(-1);
        const goal=day===today?dailyStepTarget():history[key]||dailyStepTarget();
        if(steps<goal)return;
        earned.add(day);
        if(pending){S.stepAwards55=awards;pending.push([awards,day]);}
      }
      if(!phoneHistory||historyDay!==today){
        phoneHistory=readings('phoneStepHistory',0);historyDay=today;
      }
      for(const [day,n] of Object.entries(phoneHistory)){
        if(day<today&&!earned.has(day))check(day,stepsSinceReset(n,new Date(day+'T12:00:00')));
      }
      const phone=currentPhoneSteps();
      check(today,phone);
      const sessions=new Map();
      for(const row of all()){
        if(!(row.steps>0)||!(row.minutes>0)||!Number.isFinite(row.start))continue;
        const end=Math.min(now,endOf(row));
        for(let start=midnight(row.start);start<end;start=addDays(start,1)){
          const day=chamberDateKey(start);
          if(earned.has(day)||(day===today?phone!=null:Number.isFinite(phoneHistory[day])))continue;
          if(!sessions.has(start))sessions.set(start,[]);
          sessions.get(start).push(row);
        }
      }
      for(const [start,rows] of sessions)
        check(chamberDateKey(start),activityInRange(rows,start,Math.min(now,addDays(start,1)),null).steps);
      return earned.size;
    }
    function syncStepAward(){
      if(document.hidden)return;
      const pending=[];
      stepGoalDays(pending);
      if(pending.length&&save()&&!document.querySelector('dialog[open],#rb-dialog,.asc11-dialog'))refresh();
    }
    function resumeSteps(){phoneHistory=null;syncStepAward();}
    window.addEventListener('chamberresume',resumeSteps);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)resumeSteps()});
    if(window.ChamberNative?.phoneSteps)setInterval(syncStepAward,15000);
    function editStepGoal(onSaved){
      const {d,area}=modal('Daily step goal');
      const form=el('form','cardio-form'),input=el('input'),status=statusNode();
      input.type='number';input.inputMode='numeric';input.min=1;input.step=1;input.required=true;input.value=dailyStepTarget();
      function apply(value){
        const previous=S.dailyStepGoal,history=S.stepGoalHistory55,oldTarget=dailyStepTarget();
        if(value==null)delete S.dailyStepGoal;else S.dailyStepGoal=value;
        S.stepGoalHistory55={'0000-00-00':oldTarget,...history,[chamberDateKey(Date.now())]:dailyStepTarget()};
        if(!save()){S.stepGoalHistory55=history;S.dailyStepGoal=previous;status.textContent='Could not save the daily step goal.';return;}
        d.close();onSaved();
      }
      const submit=el('button','nx-gold','Save step goal');submit.type='submit';
      form.onsubmit=e=>{
        e.preventDefault();if(!form.reportValidity())return;
        if(!Number.isSafeInteger(input.valueAsNumber)){status.textContent='Enter a whole number of steps.';return;}
        apply(input.valueAsNumber);
      };
      const automatic=btn('Use calculated goal',()=>apply(null));automatic.type='button';
      form.append(field('Daily steps',input),submit,automatic,status);
      area.append(el('p','rb-note','Calculated goal · '+number(suggestedStepTarget())+' steps per day. Choose a higher or lower number, or use the calculated goal as your plan changes.'),form);
      input.focus();input.select();
    }
    function activityStrip(host,heading,subheading,onUpdate){
      host.classList.add('cardio-glance');
      const title=el('span','cardio-glance-title'),sub=el('small','',subheading);
      title.append(el('b','',heading),sub);host.append(title);
      function metric(label){
        const cell=el('span','cardio-glance-metric'),value=el('b'),caption=el('small','',label);
        cell.append(value,document.createTextNode(' '),caption);host.append(cell);return {cell,value,caption};
      }
      const step=metric('steps today'),energy=metric('Burned calories'),pulse=metric('Avg. heart rate');
      const goalRow=el('span','cardio-step-goal'),goalLabel=el('small'),track=el('progress');
      track.setAttribute('aria-label','Daily step goal');goalRow.append(goalLabel,track);host.append(goalRow);
      function update(){
        const stats=dailyActivity(),goal=dailyStepTarget();
        goalLabel.textContent='Daily step goal · '+number(goal);
        track.max=goal;track.value=Math.min(goal,stats.steps??0);
        track.setAttribute('aria-valuetext',stats.steps==null?'Steps unavailable, goal '+number(goal):number(stats.steps)+' of '+number(goal)+' steps');

        step.caption.textContent=stats.workoutSteps?'workout steps':'steps today';
        step.value.textContent=stats.steps==null?'—':number(stats.steps);
        energy.value.textContent=stats.calories==null?'—':(stats.estimated?'~':'')+number(stats.calories);
        energy.cell.title=stats.estimated?'Active calories include estimates from exercise or walking steps':'Recorded active calories today';
        pulse.value.textContent=stats.hr==null?'—':number(stats.hr)+' bpm';
        onUpdate?.(stats);
        pulse.cell.title=stats.hr==null?'No workout heart rate recorded today':'Average workout heart rate today, weighted by time';
      }
      watchVisible(host,update);
      return {sub,update};
    }
    function homeGlance(open){
      const panel=card('Activity today',true),button=btn('',open,'cardio-home-button');
      panel.classList.add('cardio-home-panel');button.title='Open Cardio';
      activityStrip(button,'Cardio','Today');panel.append(button);return panel;
    }
    function stepPanel(){
      const c=card('Phone steps',true),heading=el('h2','plate-title','Steps today'),value=el('strong','step-total'),info=el('p','rb-note');
      const action=btn('',()=>{const state=readings('phoneSteps');ChamberNative.setPhoneSteps(!state.enabled);});
      const lifetime=el('strong','step-lifetime'),totals=el('div','phone-step-totals');
      const todayGroup=el('div'),lifetimeGroup=el('div');
      const goalText=el('p','rb-note');
      todayGroup.append(heading,value);
      lifetimeGroup.append(el('h2','plate-title','Lifetime steps'),lifetime);
      totals.append(todayGroup,lifetimeGroup);c.append(totals,goalText,info,action);
      if(window.ChamberNative?.phoneSteps)c.append(el('small','rb-note','Daily steps use this phone. Watch steps appear in the workout details.'));
      watchVisible(c,()=>{
        const st=readings('phoneSteps');
        const height=Number(S.profile14?.height),hasWeight=Number(weightLb())>0;
        goalText.textContent=S.dailyStepGoal?'Custom goal · '+number(dailyStepTarget())+' steps per day.':'Daily goal · '+number(dailyStepTarget())+' steps. Your plan goal sets a walking calorie target. Weight and estimated step length convert it to steps.'+
          (hasWeight?'':' Until you enter a weight, the estimate uses 75 kg.')+
          (height>=120&&height<=230?'':' Until you enter a height, the estimate uses a 0.75 m step.');
        value.textContent=Number.isFinite(st.today)&&(st.supported||st.today>0)?number(stepsSinceReset(st.today,Date.now())):'—';
        lifetime.textContent=Number.isFinite(st.total)&&(st.supported||st.total>0)?number(st.total):'—';
        action.hidden=!st.supported;action.textContent=st.enabled?'Turn off':'Start tracking';
        info.textContent=st.enabled?(st.estimated?'Phone motion estimate · background counting uses extra battery':'Phone step sensor · tracking in the background'):
          st.supported?'Counting is off. Your saved steps are kept.':'Automatic step counting needs a motion sensor in the Android app.';
      });
      return c;
    }
    function startRecording(name,effort,link) {
      if(S.cardioRecording)throw Error('Finish the current recording first.');
      const st=readings('phoneSteps');
      S.cardioRecording={id:crypto.randomUUID(),name,effort,link,start:Date.now(),baseSteps:st.enabled?st.total:null};
      if(!save()){delete S.cardioRecording;throw Error('Could not start the recording on this device.');}
      window.ChamberNative?.autoHeart?.(S.cardioRecording.id);
    }
    function recordingPanel(link,onSaved) {
      const container=el('div','cardio-recorder'),rec=S.cardioRecording;
      if(!rec){container.append(btn('Start recording',()=>edit(link,onSaved,null,true)));return container;}
      const clock=el('strong'),metrics=el('span'),status=statusNode();
      const finish=btn('Finish & save',()=>{
        if(S.cardioRecording?.id!==rec.id)return;
        const step=readings('phoneSteps'),heart=readings('recordedHeart',rec.id),minutes=Math.max(1/60,(Date.now()-rec.start)/60000);
        const calories=estimatedCalories(rec.name,rec.effort,minutes);
        const row={id:rec.id,source:'recording',name:rec.name,effort:rec.effort,start:rec.start,minutes,link:rec.link,
          calories,estimated:calories!=null,avgHr:heart.avgHr??null,maxHr:heart.maxHr??null,
          steps:rec.baseSteps!=null && step.total>=rec.baseSteps?step.total-rec.baseSteps:null};
        delete S.cardioRecording;
        try{if(!saveRow(row) && !save())throw Error('Could not finish the recording. Try again.');}catch(error){S.cardioRecording=rec;status.textContent=error.message;return;}
        window.ChamberNative?.finishHeart?.();onSaved();
      },'nx-gold');
      container.append(el('b','',rec.name),clock,metrics,finish);
      if(window.ChamberNative?.pairHeart)container.append(btn('Heart-rate monitor',()=>ChamberNative.pairHeart(rec.id)));
      container.append(status);
      watchVisible(container,()=>{
        const sec=Math.max(0,Math.floor((Date.now()-rec.start)/1000));
        clock.textContent=Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');
        const step=readings('phoneSteps'),heart=readings('recordedHeart',rec.id),values=[];
        if(rec.baseSteps!=null && step.total>=rec.baseSteps)values.push(number(step.total-rec.baseSteps)+' steps');
        if(heart.bpm && Date.now()-heart.last<15000)values.push(heart.bpm+' bpm');
        else if(heart.status)values.push(heart.status==='Connected'?'Waiting for a heart-rate reading':heart.status);
        metrics.textContent=values.join(' · ');
      });
      return container;
    }
    function estimatedCalories(name,effort,minutes,rounded=true){
      const met=activities.find(a=>a[0]===name)?.[efforts.indexOf(effort)+2];
      const weight=+weightLb()*.45359237;
      if(!met||!(weight>0)||!(minutes>0))return null;
      const value=(met-1)*3.5*weight/200*minutes;return rounded?Math.round(value):value;
    }
    function edit(link,onSaved=refresh,row,recording=false) {
      const {d,area}=modal(recording?'Record activity':row?'Edit activity':'Log cardio or sport');
      const status=statusNode(),previous=formDefaults();
      const activity=el('select');
      const groups=['Cardio','Strength','Sports','Other'].map(label=>{const g=el('optgroup');g.label=label;activity.append(g);return g;});
      activities.forEach(([name],i)=>groups[i<14?0:i<16?1:i<activities.length-1?2:3].append(new Option(name,name)));
      activity.value=row?.name||(recording && link?'Weight lifting':previous?.name)||'Walking';
      const duration=el('input');
      Object.assign(duration,{type:'number',inputMode:'decimal',min:'0.1',max:'1440',step:'any',value:String(row?.minutes??20),required:true});
      const presets=el('div','cardio-presets');
      const adjustPreset=()=>{for(const b of presets.children)b.setAttribute('aria-pressed',String(+b.value===duration.valueAsNumber));};
      for(const n of [5,10,20,30,45,60]){
        const b=btn(n+' min',()=>{duration.value=n;changed();});b.value=n;presets.append(b);
      }
      let effort=row?.effort||'Moderate';
      const intensity=el('fieldset','cardio-effort');intensity.append(el('legend','','Effort'));
      for(const name of efforts)intensity.append(btn(name,()=>{effort=name;changed();}));
      const extras=el('details');extras.append(el('summary','','Optional details'));
      function numeric(min,max,initial) {
        const n=el('input');Object.assign(n,{type:'number',inputMode:'decimal',min:String(min),max:String(max),step:'any',value:initial??''});return n;
      }
      const recorded=numeric(0,30000,row?.estimated?null:row?.calories);
      const hr=numeric(20,260,row?.avgHr),dist=numeric(0,2500,row?.meters==null?null:+(row.meters/metersPer(distanceUnit())).toFixed(3));
      const instant=el('input');
      const start=new Date(row?.start??(Date.now()-duration.valueAsNumber*60000));
      instant.type='datetime-local';instant.value=new Date(start-start.getTimezoneOffset()*60000).toISOString().slice(0,16);
      const estimate=el('p','cardio-estimate');
      const linked=el('input');linked.type='checkbox';linked.checked=Boolean(link);
      const selectedLink=row?.link||link;
      extras.append(field('Recorded active calories',recorded),field('Average heart rate (bpm)',hr),field('Distance ('+distanceUnit()+')',dist));
      const weight=+weightLb()*.45359237;
      function activeCalories() {
        return duration.checkValidity()?estimatedCalories(activity.value,effort,duration.valueAsNumber):null;
      }
      let startEdited=Boolean(row);
      instant.oninput=()=>{startEdited=true;};
      function changed(){
        if(!startEdited&&duration.checkValidity()){const t=new Date(Date.now()-duration.valueAsNumber*60000);instant.value=new Date(t-t.getTimezoneOffset()*60000).toISOString().slice(0,16);}
        adjustPreset();
        for(const b of intensity.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.textContent===effort));
        const c=activeCalories();
        estimate.textContent=recorded.value!==''?'Recorded active calories · '+recorded.value:
          c!=null?'Estimated active calories · '+number(c):
          weight>0?'You can save this activity with duration and effort.':'Save with duration and effort. A weight in your profile enables calorie estimates.';
      }
      const form=el('form','cardio-form');
      const submit=el('button','nx-gold','Save activity');submit.type='submit';
      form.append(field('Activity',activity));
      if(!recording)form.append(field('Started',instant),field('Minutes',duration),presets);
      form.append(intensity);
      if(!recording)form.append(estimate,extras);
      else submit.textContent='Start session';
      if(selectedLink){const l=el('label','cardio-link');l.append(linked,document.createTextNode('Include in '+contextText(selectedLink)));form.append(l);}
      form.append(status,submit);
      area.append(form);
      if(!row && !recording && nativeStatus()!=='unavailable')area.append(btn('Use a watch or phone workout',()=>{d.close();chooseWatch(link,onSaved);}));
      for(const n of [duration,activity,recorded])n.addEventListener('input',changed);
      changed();
      form.onsubmit=e=>{
        e.preventDefault();
        if(recording){
          try{startRecording(activity.value,effort,linked.checked?selectedLink:null);d.close();onSaved();}
          catch(error){status.textContent=error.message;}
          return;
        }
        const startTime=Date.parse(instant.value);
        if(!form.reportValidity()||!Number.isFinite(startTime)||startTime>Date.now()+60000){status.textContent='Enter a start time in the past or present.';return;}
        const value=recorded.value===''?activeCalories():recorded.valueAsNumber;
        try{
          const logged=saveRow({id:row?.id||crypto.randomUUID(),source:'manual',name:activity.value,minutes:duration.valueAsNumber,
            start:startTime,effort,calories:value,estimated:recorded.value===''&&value!=null,
            avgHr:hr.value===''?null:hr.valueAsNumber,meters:dist.value===''?null:dist.valueAsNumber*metersPer(distanceUnit()),
            link:linked.checked?selectedLink:null});
          if(!logged){status.textContent='Existing workout kept.';return;}
          d.close();onSaved();
        }catch(error){status.textContent=error.message;}
      };
    }
    const healthId=item=>'health:'+item.origin+':'+item.id;
    async function watchRow(item,link){
      const {workout:w}=await request('workout',item.id);
      if(w.id!==item.id || w.origin!==item.origin || !Number.isFinite(w.start) || !(w.end>w.start))
        throw Error('Could not match this workout. Refresh and try again.');
      const id=healthId(w),prior=all().find(r=>sameId(r,id));
      return {id,source:'health',sourceLabel:w.source,type:w.type,name:titleFor(w),start:w.start,minutes:(w.end-w.start)/60000,
        calories:w.calories??null,avgHr:w.avgHr??null,maxHr:w.maxHr??null,steps:w.steps??null,meters:w.meters??null,
        modified:w.modified,checked:Date.now(),link:link||prior?.link||null};
    }
    let syncing=false,lastAttempt=0,syncMessage='';
    function syncStatus(message){
      syncMessage=message;
      for(const node of document.querySelectorAll('.watch-sync-status'))node.textContent=message;
    }
    async function syncWatch(items){
      if(syncing || document.hidden || nativeStatus()!=='connected' || (!items && Date.now()-lastAttempt<15000))return;
      syncing=true;lastAttempt=Date.now();
      const profile=S;let changed=false,review=false;
      try{
        const rows=items || (await request('list')).rows;
        for(const item of rows){
          if(document.hidden || S!==profile || nativeStatus()!=='connected')break;
          if(item?.start<(S.cardioReset32?.at||0) || !item?.id || !item.origin || !(item.end>item.start))continue;
          const id=healthId(item),known=all().find(r=>sameId(r,id));
          if(!known && S.cardioIgnored?.includes(id))continue;
          // A watch can write its pulse and calorie samples after the session itself.
          const recent=Date.now()-item.end<86400000,interval=recent?300000:86400000;
          if(known && known.modified===item.modified && Date.now()-(known.checked||0)<interval)continue;
          const row=await watchRow(item,null);
          if(row.start<(S.cardioReset32?.at||0) || S!==profile || (!all().some(r=>sameId(r,id)) && S.cardioIgnored?.includes(id)))continue;
          // Keep any existing workout link when merging a matching local recording.
          if(!row.link && !all().some(r=>r.link && overlapMinutes(r,row)>0))row.link=watchLink(row.start);
          if(saveRow(row,true))changed=true;else review=true;
        }
        syncStatus(review?'Watch sync ready. Review overlapping sessions in Import watch workout.':'Watch sync on · '+new Date().toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit',hour12:true}));
      }catch{syncStatus('Watch sync will retry. Check Health Connect access if workouts are missing.');}
      finally{syncing=false;if(changed)watchUpdated();}
    }
    const visibleSync=()=>{if(!document.hidden)syncWatch();};
    window.addEventListener('chamberresume',visibleSync);
    document.addEventListener('visibilitychange',visibleSync);
    window.addEventListener('focus',visibleSync);
    setTimeout(visibleSync,200);
    setInterval(visibleSync,300000);
    function chooseWatch(link,onSaved=refresh) {
      const {d,area}=modal('Watch & phone workouts'),status=statusNode(),list=el('div','cardio-form');
      const reload=btn('Refresh workouts',()=>load('list'));
      const permissions=btn('Health Connect permissions',()=>ChamberNative.cardioRequest(0,'settings',''));
      area.append(el('p','','Allow exercise access here and enable Health Connect sharing in your watch’s app. Workouts from the past four weeks sync automatically when Training Chamber is open.'),status,list,reload,permissions);
      async function load(action){
        list.replaceChildren();reload.disabled=true;status.textContent='Reading workouts…';
        try{
          const {rows}=await request(action);
          if(action==='connect')syncWatch(rows);
          if(!d.open)return;
          status.textContent=rows.length?'Tap a workout to log its recorded measurements.':'No workouts found in the last four weeks. Sync your watch with its phone app, then refresh.';
          for(const item of rows.sort((a,b)=>b.start-a.start)){
            const id='health:'+item.origin+':'+item.id,prior=all().find(r=>sameId(r,id));
            const b=btn('',async()=>{
              for(const x of list.children)x.disabled=true;
              reload.disabled=true;status.textContent='Reading measurements…';
              try{
                const row=await watchRow(item,link);
                if(!d.open)return;
                const logged=saveRow(row);
                if(!logged){status.textContent='Existing workout kept.';return;}
                d.close();onSaved();
              }catch(error){status.textContent=error.message;}
              finally{reload.disabled=false;for(const x of list.children)x.disabled=false;}
            },'cardio-choice');
            b.append(el('strong','',titleFor(item)+(prior?' · Logged':'')),el('small','',localDate(item.start)+' · '+number((item.end-item.start)/60000)+' min · '+item.source));
            list.append(b);
          }
        }catch(error){status.textContent=error.message;}
        finally{reload.disabled=false;}
      }
      load(nativeStatus()==='connected'?'list':'connect');
    }
    function exerciseTracker(link,openHistory) {
      const panel=card('Cardio and steps',true);
      panel.classList.add('exercise-cardio-tracker');
      panel.setAttribute('aria-label','Cardio and steps');
      const details=el('details'),summary=el('summary','exercise-cardio-summary');
      function linkedMinutes(){
        if(S.cardioRecording)return 'Recording';
        const source=activityRows(Date.now()),since=programDayStart(link.week,link.day);
        const end=new Date(since);end.setDate(end.getDate()+1);
        const workouts=workoutCoverage(source,since,Math.min(Date.now(),end.getTime()),checkedWorkoutHistory().get(since)||[]);
        const workout=workouts.find(w=>w.id===link.planId);
        const linked=new Set([...linkedRows(link),...(workout?.rows||[])]);
        return number(uniqueMinutes([...linked],0,Infinity)+(workout?.extra||0),1)+' min';
      }
      const glance=activityStrip(summary,'Cardio','',()=>{summary.querySelector('.cardio-glance-title small').textContent=linkedMinutes()}),minutes=glance.sub;
      minutes.title='Cardio minutes this workout';
      const controls=el('div','exercise-cardio-controls');
      const burn=el('p','rb-note');
      burn.title='Checked exercise estimates use sets, reps or hold time, rest and body weight. Recorded intervals cover the same minutes first.';
      const quick=el('div','cardio-presets exercise-cardio-quick');
      const feedback=statusNode(),undo=btn('Undo',()=>undoLast());
      undo.hidden=true;
      let undoState=null,lastPreset=null,lastTap=0;
      const actions=el('div','exercise-cardio-actions'),entries=el('div','linked-cardio');
      function updateWorkout(){
        glance.update();
        if(!details.open)return;
        const value=liftingCalories(S.nxSessions?.[link.week+'-'+link.day],link);
        burn.textContent=(link.dayName||'Workout')+' · '+(value==null?'Add body weight for a calorie estimate':(value.estimated?'~':'')+value.value+' burned calories');
      }
      panel.addEventListener('workoutchange',updateWorkout);
      function update(){
        updateWorkout();
        if(!details.open)return;
        updateRows(link,entries);
        actions.replaceChildren(logButton(link,update),recordingPanel(link,update));
        if(nativeStatus()!=='unavailable')actions.append(btn('Watch workout',()=>chooseWatch(link,update)));
      }
      function undoLast(){
        if(!undoState)return;
        const {before,after}=undoState;
        // Leave changes made after this quick log alone.
        if(after.some(r=>all().find(x=>x.id===r.id)!==r)){feedback.textContent='This activity has since changed. Open history to edit it.';undo.hidden=true;return;}
        try{
          persist([...before,...all().filter(r=>!after.includes(r))]);
          undoState=null;lastPreset=null;undo.hidden=true;feedback.textContent='Quick log undone.';update();
        }catch(error){feedback.textContent=error.message;}
      }
      for(const [name,mins,label] of [['Walking',10,'10 min walk'],['Cycling',15,'15 min bike']]){
        quick.append(btn(label,()=>{
          const now=Date.now();
          if(lastPreset===name && now-lastTap<900)return;
          lastPreset=name;lastTap=now;
          const before=all().slice(),calories=estimatedCalories(name,'Moderate',mins);
          try{
            if(!saveRow({id:crypto.randomUUID(),source:'manual',name,start:now-mins*60000,minutes:mins,effort:'Moderate',calories,estimated:calories!=null,link})){
              feedback.textContent='Existing workout kept.';return;
            }
            const after=all();
            undoState={before:before.filter(r=>!after.includes(r)),after:after.filter(r=>!before.includes(r))};
            undo.hidden=false;feedback.textContent=label+' logged.';update();
          }catch(error){feedback.textContent=error.message;}
        }));
      }
      const footer=el('div','exercise-cardio-footer');footer.append(feedback,undo,btn('Add burned calories',addBurnedCalories),btn('Change step goal',()=>editStepGoal(glance.update)));
      if(openHistory)footer.append(btn('Cardio history',openHistory));
      controls.append(burn,quick,actions,entries,footer);details.append(summary,controls);panel.append(details);
      details.ontoggle=()=>{if(details.open)update();else actions.replaceChildren();};
      update();return panel;
    }
    function addBurnedCalories(){
      const {d,area}=modal('Add burned calories'),form=el('form','cardio-form'),amount=el('input');
      const date=el('input');Object.assign(date,{type:'date',required:true,value:chamberDateKey(Date.now()),max:chamberDateKey(Date.now())});
      Object.assign(amount,{type:'number',min:'.1',max:'30000',step:'any',required:true,placeholder:'0'});
      const total=el('p'),status=el('small'),history=el('div','cardio-burn-history');
      status.setAttribute('role','status');
      function draw(){
        const now=Date.now(),start=new Date(date.value+'T00:00:00'),end=new Date(start);end.setDate(end.getDate()+1);
        const isToday=date.value===chamberDateKey(now),phoneHistory=isToday?{}:readings('phoneStepHistory',0);
        const day=isToday?dailyActivity():dayActivity(activityRows(now),+start,Math.min(+end,now),stepsSinceReset(phoneHistory[date.value],+start));
        total.textContent=(isToday?'Burned today':date.value)+' · '+(day.calories==null?'—':(day.estimated?'~':'')+number(day.calories,1)+' cal');
        history.replaceChildren();
        for(const entry of (S.cardioBurnEntries34||[]).filter(e=>chamberDateKey(e.at)===date.value).slice().reverse()){
          const row=el('div','rb-row rb-between');
          row.append(el('span','',localDate(entry.at)+' · +'+number(entry.calories,1)+' cal'),btn('Remove',()=>{
            update((S.cardioBurnEntries34||[]).filter(e=>e.id!==entry.id),'Removed '+number(entry.calories,1)+' cal');
          }));history.append(row);
        }
      }
      function update(next,message){
        const before=S.cardioBurnEntries34;S.cardioBurnEntries34=next;
        if(!save()){S.cardioBurnEntries34=before;status.textContent='Could not save this change.';return false;}
        status.textContent=message;draw();refresh();return true;
      }
      const add=el('button','nx-gold','Add calories');add.type='submit';
      date.onchange=()=>{if(date.validity.valid)draw()};
      form.append(field('Date',date),field('Calories to add',amount),add,status);
      form.onsubmit=e=>{e.preventDefault();if(!form.reportValidity())return;
        const calories=amount.valueAsNumber,at=date.value===chamberDateKey(Date.now())?Date.now():new Date(date.value+'T12:00:00').getTime();
        if(update([...(S.cardioBurnEntries34||[]),{id:crypto.randomUUID(),at,calories}],'Added '+number(calories,1)+' cal')){
          amount.value='';amount.focus();
        }
      };
      area.append(total,form,history);draw();amount.focus();
    }
    function page(shell){
      const c=card('Cardio & sports',true);
      c.append(el('h2','plate-title','Cardio & sports'));
      const today=el('div','exercise-cardio-summary');
      const glance=activityStrip(today,'Today','');c.append(today);
      const actions=el('div','cardio-actions');
      actions.append(btn('Log activity',()=>edit(null),'nx-gold'),btn('Add burned calories',addBurnedCalories),btn('Change step goal',()=>editStepGoal(glance.update)));
      if(nativeStatus()!=='unavailable')actions.append(btn(nativeStatus()==='connected'?'Import watch workout':'Connect watch or phone',()=>chooseWatch(null)));
      c.append(actions,recordingPanel(null,refresh));
      if(nativeStatus()==='connected')c.append(el('small','watch-sync-status',syncMessage||'Watch sync on · Health Connect'));
      if(nativeStatus()==='available')c.append(el('small','','Connect once to automatically sync workouts shared by your watch.'));
      if(nativeStatus()==='unavailable')c.append(el('p','rb-note','Watch import uses Health Connect in the Android app on Android 14 or later.'));
      shell.append(c,stepPanel());
      shell.append(historyPanel());
    }
    function midnight(time){
      const date=new Date(time);date.setHours(0,0,0,0);return +date;
    }
    function addDays(time,days){
      const date=new Date(time);date.setDate(date.getDate()+days);return +date;
    }
    const weekOf=time=>addDays(midnight(time),-((new Date(time).getDay()+6)%7));
    const shortDate=time=>new Date(time).toLocaleDateString(undefined,{month:'short',day:'numeric'});
    function activityText(days){
      let minutes=0,calories=0,stepCalories=0,steps=0,meters=0,exercises=0,sessions=0,estimated=false,hasSteps=false,hasCalories=false;
      for(const day of days){
        minutes+=day.minutes+day.checkedMinutes;calories+=day.calories||0;steps+=day.steps||0;
        hasSteps||=day.steps!=null;hasCalories||=day.calories!=null;estimated||=day.estimated;
        meters+=day.meters;stepCalories+=day.stepCalories;exercises+=day.exercises.length;sessions+=day.sessions;
      }
      const parts=[number(minutes,1)+' active min', (hasCalories?(estimated?'~':'')+number(calories):'—')+' kcal',
        (hasSteps?number(steps):'—')+' steps',sessions+' cardio '+(sessions===1?'session':'sessions'),
        exercises+' completed '+(exercises===1?'exercise':'exercises')];
      if(meters)parts.push(number(meters/metersPer(distanceUnit()),2)+' '+distanceUnit());
      if(stepCalories>=.5)parts.push('~'+number(stepCalories)+' kcal from steps');
      return parts.join(' · ');
    }
    let historyWeek=null;
    function historyPanel(){
      const panel=card('Cardio history',true),now=Date.now(),today=midnight(now),thisWeek=weekOf(today);
      const weeks=new Set([thisWeek]),dates=new Map(),checks=checkedWorkoutHistory();
      function bucket(date){
        if(!dates.has(date))dates.set(date,{rows:[],burns:[],phone:null});
        weeks.add(weekOf(date));return dates.get(date);
      }
      for(const row of activityRows(now)){
        if(!Number.isFinite(row.start)||!Number.isFinite(row.minutes)||row.minutes<=0)continue;
        const end=Math.min(endOf(row),now);
        for(let date=midnight(row.start);date<end;date=addDays(date,1))bucket(date).rows.push(row);
      }
      for(const entry of S.cardioBurnEntries34||[])if(Number.isFinite(entry.at)&&entry.at<=now)bucket(midnight(entry.at)).burns.push(entry);
      for(const date of checks.keys())if(date<=today)bucket(date);
      for(const [key,n] of Object.entries(readings('phoneStepHistory',0))){
        const date=+new Date(key+'T00:00:00'),steps=stepsSinceReset(n,date);
        if(Number.isFinite(date)&&date<=today&&Number.isFinite(steps))bucket(date).phone=steps;
      }
      bucket(today);
      function stats(date,rows,at,phone){
        const items=dates.get(date),end=Math.min(at,addDays(date,1));
        const data=dayActivity(rows,date,end,phone,checks.get(date)||[],items?.burns||[]);
        data.sessions=rows.filter(row=>row.source!=='lifting'&&row.start>=date&&row.start<end).length;
        return data;
      }
      const days=new Map();
      for(const [date,entry] of dates)days.set(date,stats(date,entry.rows,now,entry.phone));
      const select=el('select'),weekStats=el('p','cardio-week-total'),lifetime=el('p','cardio-lifetime-total');
      const dayList=el('div','cardio-days'),sessions=el('div','cardio-sessions');
      const stepNote=el('small','rb-note');
      panel.append(el('h2','plate-title','Cardio history'),field('History week',select),weekStats,
        el('h3','','Lifetime activity'),lifetime,stepNote,dayList,sessions);
      stepNote.textContent=weightLb()>0?'~ marks estimates. Step calories use body weight and exclude steps already credited to workouts.':'Add your body weight in Profile to estimate calories from steps.';
      for(const monday of [...weeks].sort((a,b)=>b-a)){
        const label=shortDate(monday)+' – '+shortDate(addDays(monday,6))+', '+new Date(addDays(monday,6)).getFullYear();
        select.add(new Option((monday===thisWeek?'This week · ':'')+label,String(monday)));
      }
      if(!weeks.has(historyWeek))historyWeek=null;
      select.value=String(historyWeek??thisWeek);
      let dailyLines=[];
      function drawWeek(){
        const monday=Number(select.value),next=addDays(monday,7);
        dayList.replaceChildren();sessions.replaceChildren();dailyLines=[];
        for(let date=monday;date<next;date=addDays(date,1)){
          const line=el('div','cardio-day'),label=el('strong','',new Date(date).toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'})),value=el('span');
          line.append(label,value);dayList.append(line);dailyLines.push([date,value]);
          const names=days.get(date)?.exercises;
          if(names?.length)line.append(el('small','',names.join(' · ')));
        }
        for(const row of all().filter(r=>r.start<next&&endOf(r)>monday).sort((a,b)=>b.start-a.start))
          sessions.append(sessionDetails(row));
        update();
      }
      function update(){
        const time=Date.now(),rows=activityRows(time).filter(r=>r.start<time&&endOf(r)>today);
        days.set(today,stats(today,rows,time,currentPhoneSteps()));
        const selected=[];
        for(const [date,label] of dailyLines){
          const day=days.get(date);
          if(day)selected.push(day);
          const value=day?activityText([day]):date>today?'Upcoming':'No activity recorded';
          if(label.textContent!==value)label.textContent=value;
        }
        const total=activityText(selected),allTime=activityText(days.values());
        if(weekStats.textContent!==total)weekStats.textContent=total;
        if(lifetime.textContent!==allTime)lifetime.textContent=allTime;
      }
      select.onchange=()=>{historyWeek=Number(select.value)===thisWeek?null:Number(select.value);drawWeek()};
      drawWeek();watchVisible(panel,update);return panel;
    }
    function sessionDetails(row){
        const item=el('details','cardio-history');
        const head=el('summary');head.append(sessionLine(row));item.append(head);
        item.append(el('p','',localDate(row.start)+' · '+(row.source==='health'?row.sourceLabel+' via Health Connect':row.source==='recording'?'Recorded in Training Chamber':'Manual log')+(row.link?' · '+contextText(row.link):'')));
        if(row.source==='health' && [row.avgHr,row.calories,row.meters].some(v=>v==null))item.append(el('small','','Only available measurements from the recording app are shown.'));
        if(row.source==='manual')item.append(btn('Edit activity',()=>edit(row.link,refresh,row)));
        item.append(btn('Remove',()=>{
          if(!confirm('Remove this activity from Training Chamber?'))return;
          const previous=S.cardioIgnored;
          const ids=[row.id,...row.aliases||[]].filter(id=>id.startsWith('health:'));
          if(ids.length)S.cardioIgnored=[...new Set([...previous||[],...ids])];
          try{persist(all().filter(x=>x.id!==row.id));refresh();}
          catch(error){S.cardioIgnored=previous;alert(error.message);}
        }));
      return item;
    }
    function liftingCalories(session,link){
      const now=Date.now(),sources=activityRows(now);
      const since=programDayStart(link.week,link.day),end=new Date(since);end.setDate(end.getDate()+1);
      const checked=workoutCoverage(sources,since,Math.min(end.getTime(),now),checkedWorkoutHistory().get(since)||[]).find(w=>w.id===link.planId&&w.week===link.week&&w.day===link.day);
      const intervals=new Set(sources.filter(row=>row.source==='lifting'&&session?.energyId&&row.workoutId===session.energyId));
      for(const row of checked?.rows||[])intervals.add(row);
      let total=0,estimated=false,lastEnd=0;
      for(const row of [...intervals].sort((a,b)=>a.start-b.start)){
        const from=Math.max(lastEnd,row.start),to=Math.min(endOf(row),now);
        if(to<=from)continue;
        const contribution=activityInRange(sources,from,to,null);
        if(contribution.calories==null)return null;
        total+=contribution.calories;estimated||=contribution.estimated;lastEnd=to;
      }
      if(checked?.extra){
        if(checked.extraCalories==null)return null;
        total+=checked.extraCalories;estimated=true;
      }
      return {value:Math.round(total),estimated};
    }
    return {page,exerciseTracker,homeGlance,dailySeries,stepGoalDays,recordLifting,liftingCalories,reset};
  }
  return {ui,receive,request};
})();
