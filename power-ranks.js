'use strict';
window.ChamberPower=(()=>{
  const growth=0.05;
  const levelsPerForm=10;
  const masteryXp=146000;
  const masteryLevel=91;
  // Scale the geometric series to reach mastery at its exact XP threshold.
  const scale=masteryXp/Math.expm1((masteryLevel-1)*Math.log1p(growth));
  // Round cumulative thresholds once so every XP belongs to exactly one level.
  function xpForLevel(level){
    return Math.round(scale*Math.expm1((level-1)*Math.log1p(growth)));
  }
  const forms=[
    ['Base Saiyan','power-emblem.jpg','#e7af4c'],
    ['Kaioken','portraits/goku-kaioken.webp','#ff5962'],
    ['Super Saiyan','goku-header.webp','#ffdb4e'],
    ['Super Saiyan 2','portraits/goku-super-saiyan-2.webp','#8acfff'],
    ['Super Saiyan 3','portraits/goku-super-saiyan-3.webp','#ffaa36'],
    ['Super Saiyan God','portraits/goku-super-saiyan-god.webp','#ff5056'],
    ['Super Saiyan God Super Saiyan','portraits/goku-super-saiyan-blue.webp','#35dfef'],
    ['Ultra Instinct Sign','portraits/goku-ultra-instinct-sign.webp','#9c99ff'],
    ['Ultra Instinct','portraits/goku-mastered-ultra-instinct.webp','#d6e3ff'],
    ['Mastered Ultra Instinct','portraits/goku-mastered-ultra-instinct.webp','#ffffff']
  ].map(([name,image,color],index)=>{
    const level=1+index*levelsPerForm;
    return {name,image,color,unlockLevel:level,minimumXp:xpForLevel(level)};
  });

  function rank(xp){
    const points=Number.isFinite(xp)?Math.max(0,Math.floor(xp)):0;
    let level=1+Math.floor(Math.log1p(points/scale)/Math.log1p(growth));
    if(points>=xpForLevel(level+1))level++;
    const tier=Math.min(forms.length,1+Math.floor((level-1)/levelsPerForm));
    const start=xpForLevel(level),end=xpForLevel(level+1);
    return {...forms[tier-1],tier,level,levelXp:points-start,levelCost:end-start,
      remainingXp:end-points,nextForm:forms[tier]||null};
  }
  function nextFormText(xp){
    const next=rank(xp).nextForm;
    return next?(next.minimumXp-xp).toLocaleString()+' XP to '+next.name:'Top form unlocked';
  }
  return {forms,rank,nextFormText,xpForLevel};
})();
