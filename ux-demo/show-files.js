'use strict';
let showPackage=null,showPackageRevision=-1,showPackageBusy=false;
function showPackageButtons(){
  $('checkShowPackage').disabled=showPackageBusy||!online||!$('showPackageFile').files.length;
  $('importShowPackage').disabled=showPackageBusy||!online||!showPackage||showPackageRevision<0;
  $('showPackageFile').disabled=showPackageBusy;
}
function showPackageReset(){showPackage=null;showPackageRevision=-1;$('showPackageReview').hidden=true;$('showPackageReview').replaceChildren();showPackageButtons();}
$('showPackageFile').onchange=()=>{showPackageReset();$('showPackageStatus').textContent='File selected. Check it before importing.';};
async function postShowPackage(action){
  const command={action,show:showPackage,...(action==='importShow'?{revision:showPackageRevision}:{})};
  const body=JSON.stringify(command);
  if(new TextEncoder().encode(body).length>4096)throw Error('This show is too large for one import. Use a smaller show file (maximum 4 KiB when compacted).');
  const response=await fetch('/api/show',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','X-CSRF-Token':csrf},body});
  const result=await response.json();if(!response.ok)throw Error(result.message||'Show rejected');return result.message;
}
function reviewShowPackage(message){
  const panel=$('showPackageReview');panel.replaceChildren();panel.hidden=false;
  const title=document.createElement('h3');title.textContent=showPackage.name;panel.append(title);
  const summary=document.createElement('p');summary.textContent=message;panel.append(summary);
  for(const [key,label] of [['scenes','Scenes'],['chases','Chases'],['pads','Live pads']]){
    const heading=document.createElement('h4');heading.textContent=label;panel.append(heading);const list=document.createElement('ul');
    showPackage[key].forEach(item=>{const row=document.createElement('li');row.textContent=item.name+(key==='scenes'?' · '+Object.keys(item.channels).length+' channels':key==='chases'?' · '+item.steps.length+' steps':' · '+item.kind);list.append(row);});panel.append(list);
  }
  if(typeof showPackage.description==='string'){const description=document.createElement('p');description.textContent=showPackage.description;panel.append(description);}
}
async function showPackageWork(work){
  if(showPackageBusy||studioBusy||sending||pending.size)return toast('Wait until the controller is ready',true);
  showPackageBusy=true;studioBusy=true;showPackageButtons();
  try{await work();}catch(e){showPackageRevision=-1;$('showPackageStatus').textContent=e.message+' No output command was sent. If the connection was lost during import, check the library before retrying.';}
  finally{showPackageBusy=false;studioBusy=false;showPackageButtons();renderStudioState();}
}
$('checkShowPackage').onclick=()=>showPackageWork(async()=>{
  showPackageRevision=-1;const file=$('showPackageFile').files[0];
  if(!file||!file.size||file.size>32768)throw Error('Choose a show JSON file no larger than 32 KiB.');
  showPackage=JSON.parse(await file.text());
  if(showPackage.format!=='dmx-light-show'||showPackage.schema!==1)throw Error('Unsupported show format. Choose a dmx-light-show file.');
  const snapshot=await get('/api/state');apply(snapshot);const checkedRevision=snapshot.studio.revision;
  const message=await postShowPackage('checkShow');
  const after=await get('/api/state');apply(after);if(after.studio.revision!==checkedRevision)throw Error('Library changed. Check the file again.');
  showPackageRevision=checkedRevision;reviewShowPackage(message);$('showPackageStatus').textContent='Show checked. Import adds these items to the library. Save library keeps them after restart. It does not start playback.';
});
$('importShowPackage').onclick=()=>showPackageWork(async()=>{
  if(!showPackage||showPackageRevision<0)return;
  if(libraryHasDrafts())throw Error('Update or discard your editor drafts first.');
  $('showPackageStatus').textContent='Importing show…';
  const message=await postShowPackage('importShow');showPackageRevision=-1;
  apply(await get('/api/state'));await refreshStudio();$('showPackageStatus').textContent=message;
});
setInterval(showPackageButtons,1000);
showPackageButtons();

$('saveShowLibrary').onclick=saveLibrary;
