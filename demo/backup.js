'use strict';
window.SetupViews ??= {};
window.SetupViews.backup=(root,context)=>{
  const $=id=>root.getElementById(id);
  let csrf='',busy=false,checked=false;
  const status=text=>{$('status').textContent=text;};
  function update(){ $('download').disabled=busy||!csrf; $('file').disabled=busy||!csrf; $('check').disabled=busy||!csrf||!$('file').files.length; $('restore').disabled=busy||!checked||!$('confirm').checked; $('cancel').disabled=busy; }
  async function post(data){ const response=await fetch('/api/backup',{method:'POST',headers:{'Content-Type':'application/json','X-CSRF-Token':csrf},body:JSON.stringify(data)}); if(!response.headers.get('Content-Type')?.includes('application/json'))throw Error('Session expired or controller restarted. Sign in and reopen this page.'); const result=await response.json(); if(!response.ok) throw Error(result.message||'Request failed. Reopen this page.'); return result.message; }
  async function work(action){ if(busy)return; busy=true;update();try{await action();}catch(e){status(e.message||'Connection lost. Reopen this page.');}finally{busy=false;update();} }
  function clear(){checked=false;$('review').hidden=true;$('confirm').checked=false;update();}
  $('download').onclick=()=>work(async()=>{ const response=await fetch('/api/backup');if(!response.ok)throw Error('Could not create backup. Sign in again or retry.');const text=await response.text();const data=JSON.parse(text);if(data.format!=='dmx-light-studio')throw Error('Unexpected backup response');const link=document.createElement('a');const url=URL.createObjectURL(new Blob([text],{type:'application/json'}));link.href=url;link.download=`dmx-light-studio-${new Date().toISOString().replace(/[:.]/g,'-')}.json`;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);status('Backup downloaded. It contains your Wi-Fi network password.');});
  $('file').onchange=()=>{clear();status('File selected. Check it before restoring.');};
  $('check').onclick=()=>work(async()=>{clear();const file=$('file').files[0];if(!file||file.size>98304||!file.size)throw Error('Choose a JSON backup no larger than 96 KiB.');const text=await file.text();JSON.parse(text);await post({action:'begin'});let index=0;for(let offset=0;offset<text.length;){let end=Math.min(offset+512,text.length);if(end<text.length&&text.charCodeAt(end-1)>=0xd800&&text.charCodeAt(end-1)<=0xdbff)end--;await post({action:'chunk',index:index++,data:text.slice(offset,end)});offset=end;status(`Checking backup… ${Math.round(offset/text.length*100)}%`);}const summary=await post({action:'validate'});checked=true;$('summary').textContent=summary;$('review').hidden=false;status('Backup checked. Review the details before restoring.');});
  $('confirm').onchange=update;
  $('cancel').onclick=()=>work(async()=>{await post({action:'cancel'});clear();status('Restore cancelled. Current configuration is unchanged.');});
  $('restore').onclick=()=>{if(!checked||!$('confirm').checked)return;work(async()=>{const message=await post({action:'restore',confirm:true});clear();csrf='';status(message);});};
  fetch('/api/bootstrap').then(r=>{if(!r.ok)throw Error('Sign in again and reopen Backup & restore.');return r.json();}).then(data=>{csrf=data.csrf;status('Ready.');update();}).catch(e=>status(e.message));
};
