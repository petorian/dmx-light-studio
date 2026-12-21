'use strict';
// Shared by the editor and deterministic Node tests. QXF is converted locally.
const FixtureProfiles=(()=>{
  const functions=['generic','dimmer','red','green','blue','white','strobe','pan','tilt','fog','control','position','colorwheel','trigger'];
  const intensity=f=>['dimmer','red','green','blue','white'].includes(f);
  const bytes=s=>new TextEncoder().encode(s).length;
  function text(value,max,title){if(typeof value!=='string'||!value.trim()||bytes(value)>max||/[\u0000-\u001f\u007f]/u.test(value)||/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/u.test(value))throw Error(`${title}: use 1–${max} UTF-8 bytes without control characters.`);return value;}
  function number(value,max,title){if(!Number.isInteger(value)||value<0||value>max)throw Error(`${title}: use an integer from 0 to ${max}.`);return value;}
  function normalize(p){
    if(!p||!Array.isArray(p.channels)||p.channels.length<1||p.channels.length>32)throw Error('Use 1–32 channels per profile.');
    if(typeof p.reviewed!=='boolean')throw Error('Profile review must be true or false.');
    const result={manufacturer:text(p.manufacturer,48,'Manufacturer'),model:text(p.model,48,'Model'),mode:text(p.mode,48,'Mode'),reviewed:!!p.reviewed,channels:p.channels.map((c,i)=>{
      if(!functions.includes(c.function))throw Error(`Channel ${i+1}: unknown function.`);
      if(typeof c.fade!=='boolean'||(c.ranges!==undefined&&!Array.isArray(c.ranges)))throw Error(`Channel ${i+1}: invalid transition or range list.`);
      if(c.fade&&!intensity(c.function))throw Error(`Channel ${i+1}: fade is available only for dimmer/color channels.`);
      const channel={name:text(c.name,48,`Channel ${i+1} name`),function:c.function,default:number(c.default,255,`Channel ${i+1} default`),fade:!!c.fade};
      if(c.blackout!==undefined)channel.blackout=c.blackout==='keep'?'keep':number(c.blackout,255,`Channel ${i+1} blackout value`);
      if(c.function==='trigger'&&(channel.default!==0||channel.blackout==='keep'||channel.blackout>0))throw Error(`Channel ${i+1}: Trigger channels must default to 0 and use 0 during blackout.`);
      if(c.group!==undefined)channel.group=text(c.group,24,`Channel ${i+1} group`);
      if(c.position!==undefined){const q=c.position;if(!q||typeof q!=='object'||Array.isArray(q)||!['pan','tilt','position','generic','control'].includes(c.function))throw Error(`Channel ${i+1}: position settings require a position/control channel.`);const min=number(q.min,255,'Position minimum'),max=number(q.max,255,'Position maximum');if(min>=max)throw Error('Position minimum must be lower than maximum.');channel.position={min,max};if(q.fine!==undefined){const fine=number(q.fine,p.channels.length,'Fine channel');if(!fine||fine===i+1)throw Error('Choose a different fine channel.');channel.position.fine=fine;}}
      if(c.ranges?.length){if(!Array.isArray(c.ranges)||c.ranges.length>32)throw Error(`Channel ${i+1}: at most 32 ranges.`);let next=0;channel.ranges=c.ranges.map(r=>{const min=number(r.min,255,'Range minimum'),max=number(r.max,255,'Range maximum');if(min>max||min<next)throw Error(`Channel ${i+1}: ranges must be ordered and must not overlap.`);next=max+1;return{min,max,name:text(r.name,64,'Range name')};});}return channel;
    })};
    const used=new Set();for(const c of result.channels)if(c.position?.fine){const i=c.position.fine-1,t=result.channels[i];if(used.has(i)||position(t)||intensity(t.function)||!['generic','control'].includes(t.function))throw Error('A fine channel must be an unshared generic/control channel.');used.add(i);}
    result.channels.forEach((c,i)=>{if((position(c)||used.has(i))&&typeof c.blackout==='number')throw Error('Position and fine channels must keep updating during blackout.');});
    colorGroups(result); // Reject duplicate components in an explicitly named group.
    if(bytes(JSON.stringify(result))>3500)throw Error('Profile exceeds 3500 JSON bytes. Shorten descriptions or reduce ranges.');return result;
  }
  // Legacy labels are recognized only as a compatibility input, not a UI category.
  function position(c){return c.position||(['pan','tilt','position'].includes(c.function)||(['generic','control'].includes(c.function)&&/^Beam [1-6] rotation$/.test(c.name))?{min:0,max:255}:null);}
  function colorGroups(p){
    const groups=[],occurrence={};for(const [offset,c] of (p?.channels||[]).entries())if(['red','green','blue','white'].includes(c.function)){
      const key=c.group?'named:'+c.group:'auto:'+(occurrence[c.function]=(occurrence[c.function]||0)+1);let g=groups.find(g=>g.key===key);
      if(!g){g={key,id:groups.length+1,name:c.group||'',channels:{}};groups.push(g);}if(g.channels[c.function]!==undefined)throw Error('Each color group can contain only one channel per color.');g.channels[c.function]=offset;
    }groups.forEach((g,i)=>{g.name||=groups.length===1?'Main':'Color '+(i+1);});return groups;
  }
  const children=(el,name)=>Array.from(el.children||[]).filter(c=>c.localName===name);
  const child=(el,name)=>children(el,name)[0];
  const content=(el,name)=>child(el,name)?.textContent.trim()||'';
  function qxfDocument(source){
    if(typeof source!=='string'||bytes(source)>262144)throw Error('Choose a QXF file up to 256 KiB.');
    // Qt-generated QXF commonly includes this declaration. External/internal
    // DTD subsets and entity declarations remain unsupported.
    const safe=source.replace(/<!DOCTYPE\s+FixtureDefinition\s*>/i,'');
    if(/<!DOCTYPE|<!ENTITY/i.test(safe))throw Error('External/internal DTDs and entities are not supported.');
    const doc=new DOMParser().parseFromString(safe,'application/xml');const root=doc.documentElement;
    if(doc.getElementsByTagName('parsererror').length||root.localName!=='FixtureDefinition')throw Error('Invalid fixture definition (.qxf).');
    const modes=children(root,'Mode');if(!modes.length)throw Error('This QXF definition contains no modes.');return{root,modes};
  }
  function convertQxf(root,modeIndex){
    const mode=children(root,'Mode')[modeIndex];if(!mode)throw Error('Choose a channel mode.');
    const definitions=new Map();for(const c of children(root,'Channel')){const name=c.getAttribute('Name');if(!name||definitions.has(name))throw Error('Duplicate or unnamed QXF channel.');definitions.set(name,c);}
    const entries=children(mode,'Channel');if(!entries.length||entries.length>32)throw Error('This mode exceeds the supported 1–32 channels.');
    const result=Array(entries.length).fill(null),fineChannels=[];
    const heads=children(mode,'Head').map(h=>children(h,'Channel').map(c=>Number(c.textContent.trim())));
    for(const entry of entries){
      const raw=entry.getAttribute('Number');if(!/^\d+$/.test(raw||''))throw Error('Invalid QXF channel number.');const index=Number(raw);
      if(index>=result.length||result[index])throw Error('QXF channel numbers must cover 0 to channel count − 1 without gaps.');
      if(entry.hasAttribute('ActsOn'))throw Error('This mode uses ActsOn channel dependencies, which are not supported.');
      const c=definitions.get(entry.textContent.trim());if(!c)throw Error('A QXF mode refers to a missing channel.');
      const group=child(c,'Group'),preset=c.getAttribute('Preset')||'';
      const byte=group?.getAttribute('Byte')??'0',isFine=byte==='1'||/Fine$/.test(preset);if(!['0','1'].includes(byte))throw Error('Only coarse/fine position pairs are supported.');
      if(c.getElementsByTagNameNS('*','Alias').length||preset==='Alias'||children(c,'Capability').some(r=>r.getAttribute('Preset')==='Alias'))throw Error('This mode uses conditional channel aliases, which are not supported.');
      const color=content(c,'Colour').toLowerCase();let fn='generic';
      const presets={IntensityMasterDimmer:'dimmer',IntensityDimmer:'dimmer',IntensityRed:'red',IntensityGreen:'green',IntensityBlue:'blue',IntensityWhite:'white',PositionPan:'pan',PositionTilt:'tilt',PositionXAxis:'position',PositionYAxis:'position',ColorWheel:'colorwheel',ColorMacro:'colorwheel'};
      if(presets[preset.replace(/Fine$/,'')])fn=presets[preset.replace(/Fine$/,'')];else if(['red','green','blue','white'].includes(color))fn=color;else if(group?.textContent.trim()==='Intensity'&&(!color||color==='generic'))fn='dimmer';else if(group?.textContent.trim()==='Pan')fn='pan';else if(group?.textContent.trim()==='Tilt')fn='tilt';else if(preset.startsWith('ShutterStrobe'))fn='strobe';
      const initial=c.getAttribute('Default');if(initial!==null&&!/^\d+$/.test(initial))throw Error('Invalid QXF default value.');
      const ranges=children(c,'Capability').map(r=>{if(!/^\d+$/.test(r.getAttribute('Min')||'')||!/^\d+$/.test(r.getAttribute('Max')||''))throw Error('Invalid QXF capability range.');return{min:Number(r.getAttribute('Min')),max:Number(r.getAttribute('Max')),name:r.textContent.trim()||r.getAttribute('Preset')||'Unnamed range'};});
      if(isFine&&!['pan','tilt'].includes(fn))throw Error('Fine channels are supported for Pan and Tilt only.');
      const member=heads.flatMap((h,i)=>h.includes(index)?[i]:[]);if(member.length>1&&['pan','tilt','red','green','blue','white'].includes(fn))throw Error('A channel belongs to multiple fixture heads. Review this mapping manually.');
      result[index]={name:c.getAttribute('Name'),function:isFine?'generic':fn,default:initial===null?0:Number(initial),fade:!isFine&&intensity(fn),...(ranges.length?{ranges}: {}),...(member.length&&['red','green','blue','white'].includes(fn)?{group:'Head '+(member[0]+1)}:{})};
      if(isFine)fineChannels.push({index,fn,head:member[0]});
    }
    for(const f of fineChannels){let candidates=result.flatMap((c,i)=>c.function===f.fn&&(f.head===undefined||heads[f.head].includes(i))?[i]:[]);
      if(candidates.length>1){const stem=n=>n.toLowerCase().replace(/\bfine\b/g,'').replace(/[^a-z0-9]/g,'');candidates=candidates.filter(i=>stem(result[i].name)===stem(result[f.index].name));}
      if(candidates.length!==1||result[candidates[0]].position?.fine)throw Error('Ambiguous Pan/Tilt fine pair. Define the position mapping manually.');result[candidates[0]].position={min:0,max:255,fine:f.index+1};}
    if(result.some(c=>!c))throw Error('QXF mode is missing channels.');
    return normalize({manufacturer:content(root,'Manufacturer'),model:content(root,'Model'),mode:mode.getAttribute('Name'),reviewed:false,channels:result});
  }
  return{functions,intensity,normalize,position,colorGroups,qxfDocument,convertQxf};
})();
if(typeof module!=='undefined')module.exports=FixtureProfiles;
