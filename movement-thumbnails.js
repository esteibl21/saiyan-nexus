// Side-view start and finish positions for library variations without a photographed demonstration.
// Each pose contains the hip, then spine, upper arm, forearm, thigh and shin angles (degrees from down).
(() => {
  const illustrated = {
    'dumbbell bench press':'anatomy-flat-dumbbell', 'resistance band bench press':'anatomy-flat-band',
    'dumbbell incline press':'anatomy-incline-dumbbell'
  };
  const stand=[61,55,178,8,8,3,0], squat=[52,68,153,50,75,60,-25];
  const bench=[56,58,-94,10,175,78,5], press=[56,58,-94,172,174,78,5];
  const hinge=[50,57,115,10,0,20,-10], kneel=[54,52,101,10,0,-12,-92];
  const patterns = [
    [/incline.*press/, [58,61,-138,12,165,68,3], [58,61,-138,165,172,68,3],'incline'],
    [/floor press|bench press|chest press|triceps press/,bench,press,'bench'],
    [/skull crusher/, [56,58,-94,167,-73,78,5],press,'bench'],
    [/pullover/, [56,58,-94,-104,-94,78,5], press,'bench'],
    [/push.up/, [58,54,112,16,5,-99,-96], [57,61,109,-45,44,-101,-94]],
    [/pec deck|chest fly|low-to-high fly|\bfly$/, [65,56,165,-58,105,5,-5], [65,56,165,100,91,5,-5]],
    [/reverse fly|rear delt|reverse pec deck/,hinge,[50,57,115,-65,-55,20,-10]],
    [/pull.up|chin.up/, [62,56,178,180,179,2,-15], [62,39,178,6,160,2,-15]],
    [/pulldown|high row|face pull/, [63,60,178,145,156,82,2], [63,60,178,-22,94,82,2],'seat'],
    [/row/,hinge,[50,57,115,-68,12,20,-10]],
    [/lateral raise|front raise|wall slide/, stand, [61,55,178,99,99,3,0]],
    [/overhead press|shoulder press|landmine press/, [61,55,178,45,170,3,0],[61,55,178,164,172,3,0]],
    [/leg curl|hamstring curl/,[63,59,178,5,84,81,67],[63,59,178,5,84,81,-11],'seat'],
    [/curl/,stand,[61,55,178,12,150,3,0]],
    [/leg extension/,[60,59,172,5,84,84,0],[60,59,172,5,84,84,84],'seat'],
    [/pushdown|kickback.*trice|trice.*kickback/, [61,55,163,0,84,3,0],[61,55,163,0,-3,3,0]],
    [/kickback|donkey kick|fire hydrant|hip abduction/,kneel,[54,52,101,10,0,-94,-169]],
    [/extension/, [61,55,178,170,-30,3,0],[61,55,178,170,175,3,0]],
    [/leg press|hack squat/,[52,64,-139,10,80,118,31],[52,64,-139,10,80,62,58],'incline'],
    [/lunge|split squat|hip flexor stretch/, [64,53,175,4,-2,15,9],[58,68,171,4,-2,82,-7],'split'],
    [/step.up|stair/, [54,63,156,5,1,84,-5],[65,42,172,5,1,4,0],'step'],
    [/squat|wall sit/,stand,squat],
    [/deadlift|good morning|pull.through/,stand,hinge],
    [/calf raise|ankle mobility|calf stretch/,stand,[61,51,169,8,8,3,0]],
    [/hip thrust|bridge/, [57,73,-125,10,75,80,1],[56,58,-93,10,75,81,3],'floor'],
    [/bird dog|dead bug/,kneel,[54,52,101,97,92,-98,-90]],
    [/crunch|hollow hold/,[52,76,-91,35,116,115,10],[52,75,-143,45,116,133,17],'floor'],
    [/plank|mountain climber/,[58,59,102,4,75,-96,-92],[58,58,104,8,75,-94,-93],'floor'],
    [/cat cow/,kneel,[54,55,115,8,2,-10,-95]],
    [/jack/,[61,57,180,3,3,5,3],[61,51,180,150,149,22,20]],
    [/walking|jogging|marching/,[59,54,172,-35,34,36,15],[63,54,172,28,85,-29,-43],'stride'],
    [/chin tuck|doorway|thoracic|side bend|wood chop|pallof/, [61,55,177,28,87,3,0],[61,55,154,86,106,3,0]],
    [/kickback/, [50,57,115,-59,18,20,-10],[50,57,115,-59,-72,20,-10]]
  ];
  const delta=(point,angle,length)=>[point[0]+Math.sin(angle*Math.PI/180)*length,point[1]+Math.cos(angle*Math.PI/180)*length];
  const pt=p=>p.map(n=>n.toFixed(1)).join(',');
  const line=(a,b,color,width)=>'<path d="M'+pt(a)+' L'+pt(b)+'" stroke="'+color+'" stroke-width="'+width+'" stroke-linecap="round"/>';
  function muscle(a,b,width,highlight,far=false) {
    const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy),nx=-dy/d*width,ny=dx/d*width;
    const edge=(t,w)=>pt([a[0]+dx*t+nx*w,a[1]+dy*t+ny*w]);
    return '<path d="M'+pt(a)+' Q'+edge(.32,1.6)+' '+edge(.68,.58)+' L'+pt(b)+' Q'+edge(.75,-.8)+' '+edge(.38,-1)+' Q'+edge(.16,-.85)+' '+pt(a)+'Z" fill="'+(highlight?'#bc4339':far?'#82909b':'#b9bfc1')+'" stroke="#48505a" stroke-width=".8"/>'+line([a[0]+dx*.22,a[1]+dy*.22],[a[0]+dx*.62,a[1]+dy*.62],highlight?'#e57e66':'#e1e2e0',1);
  }
  function figure(p,group,equipment,surface,finish,name) {
    const [x,y,sp,arm,fore,thigh,shin]=p,hip=[x,y],shoulder=delta(hip,sp,27);
    const head=delta(shoulder,sp,10),elbow=delta(shoulder,arm,15),hand=delta(elbow,fore,15);
    const knee=delta(hip,thigh,20),foot=delta(knee,shin,19);
    let mark=line([9,98],[139,98],'#cdd2d3',1);
    if(['bench','incline','seat'].includes(surface)) {
      mark+=line([28,89],[29,68],'#525861',3)+line([78,89],[76,69],'#525861',3)+line([21,surface==='incline'?43:66],[66,67],'#424955',5)+line([65,67],[80,67],'#424955',5);
    }
    if(surface==='step')mark+=line([73,79],[111,79],'#53636e',4)+line([108,80],[108,97],'#53636e',3);
    const rearKnee=delta([x-3,y],surface==='split'? -36:surface==='stride'?-thigh:thigh-13,20);
    const rearFoot=delta(rearKnee,surface==='split'?-45:surface==='stride'?-shin:shin-10,19);
    mark+=muscle([x-3,y],rearKnee,4,false,true)+muscle(rearKnee,rearFoot,3,false,true)+line(rearFoot,delta(rearFoot,94,7),'#535b64',3);
    mark+=muscle(hip,knee,5,group==='Legs'||group==='Glutes')+muscle(knee,foot,3.8,/calf/.test(name))+line(foot,delta(foot,94,7),'#46525b',3.6);
    mark+=muscle(hip,shoulder,7,group==='Back'||group==='Core')+muscle(delta(hip,sp,15),shoulder,6,group==='Chest');
    mark+=line(shoulder,head,'#8f9697',5)+'<ellipse cx="'+head[0]+'" cy="'+head[1]+'" rx="5.1" ry="6.5" fill="#a8aeaf" stroke="#515a60" stroke-width=".9"/>';
    mark+=muscle(shoulder,elbow,4.1,['Shoulders','Biceps','Triceps'].includes(group))+muscle(elbow,hand,2.8,false);
    if(equipment==='Dumbbell'||equipment==='Barbell') {
      mark+=line([hand[0]-6,hand[1]],[hand[0]+6,hand[1]],'#414951',2);
      for(const dx of [-5,5])mark+=line([hand[0]+dx,hand[1]-3.5],[hand[0]+dx,hand[1]+3.5],'#36404a',equipment==='Barbell'?4.5:3.3);
    } else if(equipment==='Resistance band'||equipment==='Cable'||equipment==='Machine'){
      const anchor=equipment==='Resistance band'?(surface==='bench'?hip:foot):[123,/pulldown|pushdown|wood chop/.test(name)?13:67];
      mark+=line(hand,anchor,equipment==='Resistance band'?'#684751':'#73818a',1.3);
      if(equipment!=='Resistance band')mark+=line([124,20],[124,93],'#8d979d',3);
    }
    return '<g class="thumb-position position-'+finish+'">'+mark+'</g>';
  }
  const visible=new IntersectionObserver(entries=>{
    for(const e of entries)e.target.toggleAttribute('playing',e.isIntersecting);
  });
  class MovementThumbnail extends HTMLElement {
    connectedCallback(){
      visible.observe(this);
      if(this.childElementCount)return;
      const name=this.getAttribute('name').toLowerCase(),equipment=this.getAttribute('equipment'),group=this.getAttribute('muscle');
      this.setAttribute('role','img');this.setAttribute('aria-label',this.getAttribute('name')+' movement preview');
      const id=illustrated[name]||movementId(name);
      if(id){
        const span=document.createElement('span');span.className='thumb-strip';span.style.backgroundImage='url("demos/'+id+'.webp")';
        if(!illustrated[name])span.classList.add('photographic');
        this.append(span);return;
      }
      const pattern=patterns.find(([re])=>re.test(name));
      if(!pattern){this.textContent=group;return;}
      const [,start,end,surface]=pattern;
      this.innerHTML='<svg viewBox="0 0 146 104" aria-hidden="true">'+figure(start,group,equipment,surface,0,name)+figure(end,group,equipment,surface,1,name)+'</svg>';
    }
    disconnectedCallback(){visible.unobserve(this);}
  }
  customElements.define('movement-thumbnail',MovementThumbnail);
})();
