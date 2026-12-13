'use strict';
window.SetupViews ??= {};
window.SetupViews.network=(root,context)=>{
  const $=id=>root.getElementById(id),config=context.config,form=$('networkForm');
  let dirty=false,saved=false,busy=false,searching=false,timer=null,scan=null,controller=null;
  const bytes=v=>new TextEncoder().encode(v).length;
  const value=(id,v)=>$(id).value=String(v??'');
  value('ssid',config.ssid);value('hostname',config.hostname);value('universe',config.universe);value('signalTimeout',config.timeoutMs/1000);value('loss',config.loss);value('ipMode',config.staticIp?1:0);
  for(const [id,key] of [['staticIp','ip'],['gateway','gateway'],['subnetMask','mask'],['dns','dns'],['artnetSource','artnetSource']])value(id,config[key]);
  $('limitSender').checked=!!config.artnetSource;$('artnetAdvanced').open=!!config.artnetSource;
  function password(){const keep=!!config.passwordStored&&$('ssid').value===config.ssid;$('savedPassword').hidden=!keep;const show=!keep||$('changeWifiPassword').checked;$('wifiPasswordField').hidden=!show;$('wifiPassword').required=show;if(!show)$('wifiPassword').value='';}
  function ipMode(){const fixed=$('ipMode').value==='1';$('staticFields').hidden=!fixed;$('dhcpHint').hidden=fixed;for(const input of $('staticFields').querySelectorAll('input')){input.disabled=!fixed;input.required=fixed;}}
  function sender(){const one=$('limitSender').checked;$('senderField').hidden=!one;$('artnetSource').hidden=!one;$('artnetSource').required=one;if(!one)$('artnetSource').value='';}
  function fields(){password();ipMode();sender();$('timeout').value=Math.round(Number($('signalTimeout').value)*1000);$('hostnameHint').textContent='Local address: http://'+$('hostname').value+'.local';}
  $('saveNetwork').hidden=true;context.onShow=()=>status(context.state());
  fields();
  form.addEventListener('input',event=>{event.target.setCustomValidity?.('');dirty=true;fields();$('networkResult').textContent='Changes not saved.';});form.addEventListener('change',()=>{dirty=true;fields();});
  $('showWifiPassword').onclick=()=>{const show=$('wifiPassword').type==='password';$('wifiPassword').type=show?'text':'password';$('showWifiPassword').textContent=show?'Hide':'Show';$('showWifiPassword').setAttribute('aria-pressed',String(show));};
  window.addEventListener('beforeunload',event=>{if(dirty&&!saved){event.preventDefault();event.returnValue='';}});
  function allowed(){return !controller||!(controller.mode==='show'||controller.mode==='scheduled'||controller.schedule?.armed||(controller.mode==='artnet'&&controller.artnetActive)||controller.network?.mode==='connecting'||controller.network?.switchPending);}
  function buttons(){if(context.networkSaveButton)context.networkSaveButton.disabled=busy||!context.online();const enabled=allowed()&&!busy;$('chooseNetwork').disabled=!enabled;$('refreshNetworks').disabled=!enabled||searching||!!scan?.retryMs;$('scanAvailability').hidden=enabled;$('scanAvailability').textContent='Stop playback and Art-Net input before searching for Wi-Fi networks.';}
  function status(s){const n=s?.network,mode=n?.mode||config.mode;$('currentMode').dataset.mode=mode;$('currentMode').textContent=mode==='hotspot'?'Standalone hotspot':mode==='client'?'Wi-Fi client':'Connecting to Wi-Fi';$('currentConnection').textContent=mode==='hotspot'?config.hotspot:n?.ssid||config.ssid;$('currentAddress').textContent='IP '+(s?.ip||config.address);$('hotspotName').textContent='Controller hotspot: '+config.hotspot;buttons();}
  window.addEventListener('controller-state',event=>{controller=event.detail;if(context.visible())status(controller);});controller=context.state();status(controller);
  async function getScan(){const r=await fetch('/api/wifi/networks',{cache:'no-store',credentials:'same-origin'});if(!r.ok)throw Error(r.status===401?'Session expired. Refresh to sign in.':'Could not read the network list.');return r.json();}
  const strength=rssi=>rssi>=-55?'Strong':rssi>=-70?'Good':rssi>=-80?'Fair':'Weak';
  function renderScan(data){scan=data;searching=['queued','scanning'].includes(data.phase);$('wifiNetworkList').replaceChildren();$('wifiSuggestions').replaceChildren();
    for(const n of data.networks||[]){const b=document.createElement('button');b.type='button';b.disabled=!n.supported;const name=document.createElement('strong');name.textContent=n.ssid;const info=document.createElement('small');info.textContent=strength(n.rssi)+' · '+n.security+(n.supported?'':' · not supported');b.append(name,info);b.setAttribute('aria-current',String(n.ssid===$('ssid').value));b.onclick=()=>{$('ssid').value=n.ssid;$('ssid').dispatchEvent(new Event('input',{bubbles:true}));$('wifiDialog').close();$('wifiPasswordField').hidden?$('ssid').focus():$('wifiPassword').focus();};$('wifiNetworkList').append(b);if(n.supported){const option=document.createElement('option');option.value=n.ssid;$('wifiSuggestions').append(option);}}
    $('scanStatus').textContent=searching?'Searching…':data.phase==='error'?data.message:data.phase==='ready'?(data.networks.length?data.networks.length+' networks found.':'No networks found. Enter the name manually or try again.'):'Find nearby networks, or enter the name manually.';buttons();
  }
  async function poll(){clearTimeout(timer);if(!$('wifiDialog').open)return;try{renderScan(await getScan());}catch(e){$('scanStatus').textContent=e.message;searching=false;buttons();}if($('wifiDialog').open)timer=setTimeout(poll,searching?450:1500);}
  async function search(){if(searching||!allowed())return;searching=true;buttons();$('scanStatus').textContent='Starting search…';try{const r=await fetch('/api/control',{method:'POST',credentials:'same-origin',body:new URLSearchParams({action:'wifiScan',csrf:form.elements.csrf.value})});const result=await r.json();if(!r.ok)throw Error(result.message||'Wi-Fi search unavailable.');await poll();}catch(e){searching=false;$('scanStatus').textContent=e.message;buttons();}}
  context.onHide=()=>{$('wifiDialog').close();clearTimeout(timer);};
  $('chooseNetwork').onclick=async()=>{$('wifiDialog').showModal();try{const result=await getScan();renderScan(result);if(result.phase==='idle'||(result.phase==='ready'&&result.ageMs>30000)||result.phase==='error')await search();else await poll();}catch(e){$('scanStatus').textContent=e.message;}};
  $('refreshNetworks').onclick=search;$('closeWifiDialog').onclick=()=>$('wifiDialog').close();$('manualNetwork').onclick=()=>{$('wifiDialog').close();$('ssid').focus();};$('wifiDialog').addEventListener('close',()=>clearTimeout(timer));
  form.addEventListener('submit',async event=>{event.preventDefault();if(busy)return;fields();
    $('ssid').setCustomValidity(bytes($('ssid').value)>32?'Use a network name of at most 32 UTF-8 bytes.':'');
    const pass=$('wifiPassword');pass.setCustomValidity(pass.required&&(bytes(pass.value)<8||bytes(pass.value)>63)?'Enter the Wi-Fi password (8–63 bytes).':'');
    $('hostname').setCustomValidity(/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test($('hostname').value)?'':'Use lowercase letters, numbers and hyphens; start and end with a letter or number.');if(!form.reportValidity())return;
    busy=true;buttons();$('saveNetwork').disabled=true;$('networkResult').textContent='Saving settings…';
    try{const response=await fetch('/save',{method:'POST',credentials:'same-origin',body:new URLSearchParams(new FormData(form))});const text=await response.text();if(!response.ok)throw Error(text||'Settings could not be saved.');saved=true;dirty=false;$('networkResult').textContent='Settings saved. The controller is restarting.\nJoin '+$('ssid').value+' and open http://'+$('hostname').value+'.local after the restart.';for(const input of form.querySelectorAll('input,select,button'))input.disabled=true;}
    catch(e){$('networkResult').textContent=e.message;busy=false;$('saveNetwork').disabled=false;buttons();}
  });
};
