// Only loaded by the static preview. No device handlers, uploads or credentials.
window.SetupViews ??= {};
function demoSetup(key,root,{config}){
  const field=id=>root.getElementById(id);
  const note=(element,text)=>{
    const hint=document.createElement('p');
    hint.className='notice';
    hint.textContent=text;
    element.after(hint);
  };
  for(const form of root.querySelectorAll('form'))form.onsubmit=event=>event.preventDefault();
  for(const control of root.querySelectorAll('button,input,select'))control.disabled=true;
  if(key==='network'){
    for(const id of ['ssid','hostname','universe','loss'])field(id).value=config[id];
    field('signalTimeout').value=config.timeoutMs/1000;
    field('currentMode').textContent='Simulated';
    field('currentConnection').textContent=config.ssid;
    field('currentAddress').textContent=config.address;
    field('hotspotName').textContent='Example hotspot · '+config.hotspot;
    field('wifiPasswordField').replaceChildren();
    note(field('chooseNetwork').parentElement,'Network scan unavailable in preview. Use example data only.');
    field('saveNetwork').parentElement.hidden=true;
    // Let visitors explore optional fields without entering network details.
    const ip=field('ipMode'),limit=field('limitSender');
    ip.disabled=limit.disabled=false;
    ip.onchange=()=>{field('staticFields').hidden=ip.value!=='1';field('dhcpHint').hidden=ip.value==='1';};
    limit.onchange=()=>{field('senderField').hidden=field('artnetSource').hidden=!limit.checked;};
  }else if(key==='system'){
    root.querySelector('[data-clock-local]').textContent='Simulated clock';
    root.querySelector('[data-clock-hint]').textContent='Clock sync unavailable in preview.';
    const account=root.querySelector('#admin-account');
    account.querySelectorAll('form label,form small').forEach(element=>element.remove());
    note(account.querySelector('button'),'Account changes unavailable in preview. Never enter real passwords here.');
  }else{
    for(const id of ['download','check'])note(field(id),'Device backups unavailable in preview.');
    field('status').textContent='No controller connected.';
  }
}
