'use strict';
window.SetupViews ??= {};
window.SetupViews.system=(root,context)=>{
  const renderClock=()=>ControllerClock.render(root,context.state(),context.online(),context.clockBusy());
  root.querySelector('[data-clock-browser]').onclick=()=>context.syncClock('syncBrowser');root.querySelector('[data-clock-ntp]').onclick=()=>context.syncClock('sync');
  context.onShow=renderClock;for(const event of ['controller-state','controller-connection','clock-sync-state'])window.addEventListener(event,()=>{if(context.visible())renderClock();});renderClock();
  // Account validation stays inside the same content view; successful changes require sign-in.
  const account=root.querySelector('#admin-account form'),accountResult=document.createElement('p');accountResult.setAttribute('role','status');account.after(accountResult);
  account.addEventListener('submit',async event=>{event.preventDefault();const submit=account.querySelector('button');submit.disabled=true;
    try{const response=await fetch('/admin/password',{method:'POST',credentials:'same-origin',body:new URLSearchParams(new FormData(account))}),text=await response.text(),page=new DOMParser().parseFromString(text,'text/html');if(!response.ok)throw Error(page.querySelector('.error')?.textContent||'Could not change the password. Check the fields and try again.');
      account.reset();accountResult.textContent=page.body.textContent;const signIn=document.createElement('a');signIn.href='/#setup/system';signIn.textContent='Sign in again';signIn.onclick=event=>{event.preventDefault();location.reload();};accountResult.append(document.createElement('br'),signIn);
    }catch(error){accountResult.textContent=error.message;submit.disabled=false;}
  });

};
