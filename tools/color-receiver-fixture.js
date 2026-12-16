/* Browser-test/demo fixture, never part of firmware. */
function mockColorRequest(c){
 const reply=(value,status=200)=>new Response(JSON.stringify(value),{status,headers:{'Content-Type':'application/json'}}),s=mockState.studio;
 if(c.revision!==s.revision||mockState.schedule?.armed||!['manual','show'].includes(mockState.mode)||s.playbacks?.some(l=>l.kind==='sequence'))return reply({message:'Take manual control or refresh the patch.'},409);
 const channels=[],values=Array(512).fill(0);
 for(let i=0;i<8;i++)if(c.fixtures&(1<<i)){
  const f=mockCatalog.fixtures[i],p=f&&mockProfiles[f.profile];if(!p||!(p.reviewed||[0,2].includes(f.profile)))return reply({message:'Review the profile first.'},400);
  const groups=FixtureProfiles.colorGroups(p).filter(g=>['red','green','blue'].every(k=>g.channels[k]!==undefined));if(!groups.length)return reply({message:'Choose an RGB fixture.'},400);
  for(const g of groups)for(const [part,key]of ['red','green','blue','white'].entries())if(g.channels[key]!==undefined){const ch=f.address+g.channels[key];channels.push(ch);values[ch-1]=Math.min(255,c.rgbw[part]+(part<3&&g.channels.white===undefined?c.rgbw[3]:0));}
  if(c.dimmers)p.channels.forEach((v,off)=>{if(v.function==='dimmer'){channels.push(f.address+off);values[f.address+off-1]=c.level;}});
 }
 if(!channels.length)return reply({message:'Choose a color fixture.'},400);
 const bytes=Array(64).fill(0);channels.forEach(ch=>bytes[(ch-1)>>3]|=1<<((ch-1)%8));const mask=bytes.map(v=>v.toString(16).padStart(2,'0')).join('');
 if(c.action==='saveColorScene'){if(mockCatalog.scenes[c.index])return reply({message:'Choose an empty slot.'},409);mockCatalog.scenes[c.index]={name:c.name,maskHex:mask,values,channels:channels.length};s.revision++;s.dirty=true;return reply({ok:true});}
 const owns=(l,ch)=>l.demoMask?!!(parseInt(l.demoMask.slice(((ch-1)>>3)*2,((ch-1)>>3)*2+2),16)&(1<<((ch-1)%8))):false;
 const old=s.playbacks||[],removed=old.filter(l=>l.kind==='color'||channels.some(ch=>owns(l,ch))),keep=old.filter(l=>!removed.includes(l));if(keep.length>=4)return reply({message:'Four playbacks are active.'},409);
 for(const l of removed)for(let ch=1;ch<=512;ch++)if(owns(l,ch))mockState.web[ch-1]=0;
 channels.forEach(ch=>mockState.web[ch-1]=values[ch-1]);mockState.output=mockState.blackout?Array(512).fill(0):[...mockState.web];
 let slot=0;while(keep.some(l=>l.slot===slot))slot++;s.playbacks=[...keep,{kind:'color',slot,instance:(s.colorInstance=(s.colorInstance||1000)+1),pad:-1,target:0,channels:channels.length,rgbw:[...c.rgbw],running:false,paused:false,demoMask:mask}];mockState.mode=keep.some(l=>l.running)?'show':'manual';return reply({ok:true});
}
