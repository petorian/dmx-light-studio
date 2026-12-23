/* Memory-only counterpart of the production bulk deletion endpoint. */
window.mockBulkRequest=c=>{
  const fail=(message,status=409)=>new Response(JSON.stringify({message}),{status});
  const s=mockState.studio,key={1:'scenes',2:'shows',4:'sequences'}[c.kind],list=mockCatalog[key];
  if(c.confirm!==true||!list||!Array.isArray(c.indices)||!c.indices.length||new Set(c.indices).size!==c.indices.length||c.indices.some(i=>!Number.isInteger(i)||i<0||i>=list.length))return fail('Invalid selection',400);
  if(c.revision!==s.revision)return fail('Library changed. Review the selection before deleting.');
  if(mockState.mode!=='manual'||s.playbacks?.length||mockState.schedule.armed||mockState.schedule.active)return fail('Stop playback and disarm the schedule.');
  if(c.action==='duplicateSelected'){
    const empty=list.flatMap((item,i)=>item?[]:[i]);
    if(c.indices.some(i=>!list[i])||empty.length<c.indices.length)return fail('Not enough empty slots, or the selection changed. Nothing duplicated.');
    c.indices.slice().sort((a,b)=>a-b).forEach((source,j)=>{
      const dest=empty[j],item=structuredClone(list[source]);let name='';for(const character of item.name){if(new TextEncoder().encode(name+character).length>19)break;name+=character;}item.name=name+' copy';list[dest]=item;
      if(c.kind===2&&s.tempo)s.tempo.chases[dest]=s.tempo.chases[source];
    });
    s.dirty=true;s.revision++;return new Response('{"ok":true}',{headers:{'Content-Type':'application/json'}});
  }
  for(const i of c.indices){
    if(!list[i])return fail('Selection changed. Nothing deleted.');
    const showUse=mockCatalog.sequences.some(show=>show?.steps.some(step=>(step.actions||[step]).some(a=>a.kind===c.kind&&a.target===i)));
    if(c.kind===1&&(mockCatalog.shows.some(chase=>chase?.steps.some(step=>step.scene===i))||showUse)||c.kind===2&&showUse)return fail(list[i].name+' is used by a chase or Show. Nothing deleted.');
    if(c.kind===4&&mockState.schedule.target&&mockState.schedule.show===8+i)return fail(list[i].name+' is selected in Schedule. Nothing deleted.');
  }
  for(const i of c.indices){list[i]=null;mockCatalog.pads.forEach((pad,j)=>{if(pad.kind===c.kind&&pad.target===i)mockCatalog.pads[j]={kind:0,target:0,name:'',color:5};});if(c.kind===2&&s.tempo)s.tempo.chases[i]=0;}
  s.dirty=true;s.revision++;
  return new Response('{"ok":true}',{headers:{'Content-Type':'application/json'}});
};
