'use strict';
let scheduleBusy=false, scheduleRevision=-1, scheduleDraft=false, scheduleStamp=0, scheduleSnapshot=null, scheduleShows='';
const scheduleMessages={idle:'Disarmed',armed:'Armed · waiting for the scheduled start',consumed:'This schedule has been consumed and will not resume after a restart',missed:'Start time missed · show skipped',untrusted:'Start skipped: the clock was no longer trusted',blocked:'Start blocked by blackout or an unavailable chase',stopped:'Timed show stopped · Disarmed',storage_error:'Storage error · automatic start blocked',running:'Scheduled show is running',complete:'Timed show finished · output at zero',manual_running:'Manually started timed show is running',test_wait:'Test starts after a five-second countdown',test_running:'Test show is running'};
window.ControllerClock={
  allowed(controller){const s=controller?.schedule;return !!s&&(s.canSyncClock??(!s.armed&&!s.active&&!['show','scheduled'].includes(controller.mode)));},
  render(root,controller,connected,busy){const s=controller?.schedule;if(!s)return;const source=s.clockSource||(s.synced?'ntp':'none'),label=source==='browser'?'browser':'NTP',allowed=this.allowed(controller);
    for(const view of root.querySelectorAll('[data-clock-view]')){
      const badge=view.querySelector('[data-clock-source]');if(badge){badge.textContent=s.trusted?(source==='browser'?'Synced from browser':'Synced via NTP'):s.synced?'Clock sync expired':'Not synchronized';badge.className='badge '+(s.trusted?'online':'offline');}
      view.querySelector('[data-clock-local]').textContent=s.local||'Time not available yet';view.querySelector('[data-clock-detail]').textContent=s.synced?`Europe/Amsterdam · last synced from ${label} ${age(s.syncAge)} ago`:'Use this device’s clock in hotspot mode. NTP is available when the controller joins Wi-Fi.';
      view.querySelector('[data-clock-browser]').disabled=!connected||busy||!allowed;view.querySelector('[data-clock-ntp]').disabled=!connected||busy||!allowed||!controller.wifi;
      view.querySelector('[data-clock-hint]').textContent=allowed?'Check this device’s clock before syncing. Sync again after restarting the controller.':'Disarm the schedule and stop playback before changing the clock.';
    }
  }
};
function countdown(ms) {
  if (!Number.isFinite(ms)) return '—';
  const seconds=Math.max(0,Math.ceil(ms/1000)),d=Math.floor(seconds/86400),h=Math.floor(seconds%86400/3600),m=Math.floor(seconds%3600/60),s=seconds%60;
  return (d?`${d}d `:'')+[h,m,s].map(v=>String(v).padStart(2,'0')).join(':');
}
function scheduleFields(s) {
  if ([...$('scheduleShow').options].some(o=>Number(o.value)===s.show)) $('scheduleShow').value=s.show;
  $('scheduleDate').value=s.date||s.newYearDate||''; $('scheduleDuration').value=s.duration;
}
function renderScheduleState() {
  const s=state?.schedule; if (!s) return;
  scheduleSnapshot=s; scheduleStamp=performance.now();
  const shows=JSON.stringify([studioData?.shows,studioData?.sequences]);
  if (shows!==scheduleShows) {
    scheduleShows=shows; const selected=$('scheduleShow').value;
    $('scheduleShow').replaceChildren();
    studioData?.shows.forEach((show,i)=> { if (show) $('scheduleShow').append(new Option(`Chase ${i+1} · ${show.name}`,i)); });
    studioData?.sequences?.forEach((show,i)=>{if(show)$('scheduleShow').append(new Option(`Show ${i+1} · ${show.name}`,8+i));});
    if ([...$('scheduleShow').options].some(o=>o.value===selected)) $('scheduleShow').value=selected;
    if (!scheduleDraft) scheduleFields(s);
  }
  if (s.revision!==scheduleRevision && !scheduleBusy) {
    scheduleRevision=s.revision; if (!scheduleDraft) scheduleFields(s);
  }
  if (!$('scheduleDate').value && s.newYearDate && !scheduleDraft) $('scheduleDate').value=s.newYearDate;
  const busy=!online||scheduleBusy, locked=s.armed||s.active;
  const sequence=studioData?.sequences?.[Number($('scheduleShow').value)-8];if(sequence){$('scheduleDuration').value=sequence.duration;}$('scheduleDuration').max=sequence?'57600':'3600';$('scheduleDuration').readOnly=!!sequence;

  ControllerClock.render(document,state,online,scheduleBusy);
  $('scheduleBadge').textContent=s.armed?'Armed':s.active?'Scheduled show active':'Disarmed';
  for (const id of ['scheduleShow','scheduleDate','scheduleDuration']) $(id).disabled=busy||locked;
  $('armSchedule').disabled=busy||locked||!s.trusted||!$('scheduleShow').options.length;
  $('saveSchedule').disabled=busy||locked||!$('scheduleShow').options.length;
  $('disarmSchedule').disabled=busy||!s.armed;
  $('useNewYear').disabled=busy||locked||!s.newYearDate;
  $('startSchedule').disabled=$('testSchedule').disabled=busy||locked||!$('scheduleShow').options.length;
  $('stopSchedule').disabled=busy||(!locked&&state.mode!=='scheduled');
  $('scheduleResult').textContent=scheduleMessages[s.result]||s.result;
  if(typeof renderScheduleOverview==='function'&&studioData)renderScheduleOverview();
  if (state.mode==='scheduled') $('fixtureHint').textContent='Scheduled show active · use the Scheduled show panel for controls.';
  renderCountdowns();
}
function renderCountdowns() {
  const s=scheduleSnapshot; if (!s) return;
  const elapsed=Math.max(0,performance.now()-scheduleStamp), utc=s.utcMs+elapsed;
  $('newYearCountdown').textContent=online&&s.trusted&&s.newYear?countdown(s.newYear*1000-utc):'—';
  $('scheduleCountdownTitle').textContent=s.waiting?'TEST STARTS IN':s.active?'SHOW TIME REMAINING':'UNTIL SCHEDULED START';
  $('scheduleCountdown').textContent=!online?'No connection':s.waiting?countdown(s.testWaitMs-elapsed):s.active?countdown(s.remainingMs-elapsed):s.armed&&s.trusted?countdown(s.target*1000-utc):'—';
}
async function scheduleCommand(action) {
  if (!online || scheduleBusy || studioBusy || sending || pending.size) return toast('Wait until the controller is connected and ready',true);
  if(['sync','syncBrowser'].includes(action)&&!ControllerClock.allowed(state))return toast('Disarm the schedule and stop playback before changing the clock.',true);
  const command={action};if(action==='syncBrowser')command.utcMs=Date.now();
  if (['save','arm','start','test'].includes(action)) {
    command.show=Number($('scheduleShow').value); command.duration=Number($('scheduleDuration').value);
    command.date=$('scheduleDate').value; if (command.date.length===16) command.date+=':00';
    if (!$('scheduleShow').value || !Number.isInteger(command.duration) || command.duration<1 || command.duration>(command.show>=8?57600:3600)) return toast('Select a chase or show and a valid duration',true);
  }
  if(action==='arm'&&!confirm(`Arm ${$('scheduleShow').selectedOptions[0]?.textContent} for ${command.date.replace('T',' ')} (Europe/Amsterdam)? Output stays dark until this start. This ${state.simulation?'simulates':'enables'} an unattended start.`))return;
  scheduleBusy=true; renderScheduleState();window.dispatchEvent(new Event('clock-sync-state'));
  try {
    const response=await fetch('/api/schedule',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','X-CSRF-Token':csrf},body:JSON.stringify(command)});
    if (response.status===401) throw new Error('Session expired; refresh the page.');
    const result=await response.json(); if (!response.ok) throw new Error(result.message||'Command rejected');
    if (['save','arm'].includes(action)) scheduleDraft=false;
    apply(await get('/api/state')); toast(action==='save'?'Schedule saved':action==='arm'?'Armed':action==='sync'?'NTP sync requested':action==='syncBrowser'?'Clock synchronized from this device':'Timed show updated');
  } catch(error) { toast(error.message,true); }
  finally { scheduleBusy=false; renderScheduleState();window.dispatchEvent(new Event('clock-sync-state')); }
}
$('openSchedule').addEventListener('click',()=>openWorkspace('program','schedule'));
for (const id of ['scheduleShow','scheduleDate','scheduleDuration']) $(id).addEventListener('input',()=>{scheduleDraft=true;if(typeof renderScheduleOverview==='function'&&studioData)renderScheduleOverview();});
$('scheduleShow').addEventListener('change',renderScheduleState);
$('useNewYear').addEventListener('click',()=> { if (state?.schedule.newYearDate) { $('scheduleDate').value=state.schedule.newYearDate; scheduleDraft=true; } });
for (const [id,action] of [['syncClock','sync'],['syncBrowserClock','syncBrowser'],['saveSchedule','save'],['armSchedule','arm'],['disarmSchedule','disarm'],['startSchedule','start'],['testSchedule','test'],['stopSchedule','stop']]) $(id).addEventListener('click',()=>scheduleCommand(action));
setInterval(renderCountdowns,200);
