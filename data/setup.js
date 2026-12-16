'use strict';
// One app/header/live connection. Load each setup view once and retain its form state.
const setupViews=new Map(),setupScripts=new Map();
let setupTheme;

function setupScript(key){
  if(!setupScripts.has(key))setupScripts.set(key,new Promise((resolve,reject)=>{
    const script=document.createElement('script');script.src=key==='network'?'/settings.js':'/'+key+'.js';
    script.onload=resolve;script.onerror=()=>{setupScripts.delete(key);script.remove();reject(Error('Could not load this view. Try again.'));};document.head.append(script);
  }));return setupScripts.get(key);
}
async function setupText(url){const response=await fetch(url,{cache:'no-store',credentials:'same-origin'});if(!response.ok)throw Error(response.status===401?'Session expired. Refresh to sign in.':'Could not load setup. Check the connection and try again.');return response.text();}
async function mountSetup(key,entry){
  const html=await setupText('/api/ui/'+key),parsed=new DOMParser().parseFromString(html,'text/html');
  const main=parsed.querySelector('main');if(!main)throw Error('Setup content is unavailable. Refresh the app.');
  const styles=await Promise.all([...parsed.querySelectorAll('head style,head link[rel=stylesheet]')].filter(el=>el.tagName==='STYLE'||!['/shell.css','/navigation.css','/interface.css'].includes(el.getAttribute('href'))).map(el=>el.tagName==='STYLE'?el.textContent:setupText(el.getAttribute('href'))));
  setupTheme??=setupText('/interface.css').catch(error=>{setupTheme=null;throw error;});const theme=await setupTheme;await setupScript(key);
  const root=entry.host.shadowRoot||entry.host.attachShadow({mode:'open'}),style=document.createElement('style');
  style.textContent=styles.join('\n').replace(/:root|\bbody\b/g,':host')+'\n'+theme+'\n:host{display:block;background:transparent;font:inherit;color:inherit}main{max-width:none!important;margin:0!important;padding:0!important}h1{display:none}section[id],article[id]{scroll-margin-top:var(--app-header-height,240px)}';
  entry.host.replaceChildren();root.replaceChildren(style,main);
  const context={syncClock:action=>scheduleCommand(action),clockBusy:()=>scheduleBusy,saveButton:$('setupSaveLibrary'),networkSaveButton:$('pageNetworkSave'),libraryStatus:$('setupLibraryState'),hasDrafts:()=>libraryHasDrafts(),libraryStatusText:dirty=>libraryStatusText(dirty),librarySaveLabel:dirty=>librarySaveLabel(dirty),setLibrarySaving:value=>{librarySaving=value;},config:parsed.body.dataset.settings?JSON.parse(parsed.body.dataset.settings):{},state:()=>state,online:()=>online,visible:()=>workspace==='setup'&&setupPage===key};entry.context=context;
  root.addEventListener('click',event=>{const info=event.target.closest('[data-help]');if(info){const key='setupHelp';uxHelp[key]=['About this setting',info.dataset.help];showHelp(key);return;}const link=event.target.closest('a');if(!link)return;const url=new URL(link.href,location.href);if(url.origin!==location.origin)return;const legacy={'/settings':'network','/fixtures':'fixtures','/backup':'backup'};
    if(legacy[url.pathname]||url.pathname==='/'&&url.hash.startsWith('#setup/')){event.preventDefault();openWorkspace('setup',(url.pathname==='/settings'&&url.hash==='#admin-account'?'system':legacy[url.pathname])||url.hash.split('/')[1]);}
    else if(url.pathname==='/'){event.preventDefault();const [next,page]=url.hash.slice(1).split('/');openWorkspace(next||'operate',page);}
  });
  for(const head of root.querySelectorAll('.panel-head')){const title=head.querySelector('h2,h3'),info=head.querySelector('.info');if(title&&info){const label=document.createElement('div');label.className='heading-label';title.before(label);label.append(title,info);}}
  window.SetupViews[key](root,context);
  entry.ready=true;context.onShow?.();
}
async function showSetupView(key){
  for(const [name,entry]of setupViews){const hide=name!==key;entry.host.hidden=hide;if(hide)entry.context?.onHide?.();}
  if(!['network','fixtures','system','backup'].includes(key))return;
  let entry=setupViews.get(key);
  if(!entry){const host=document.createElement('div');host.dataset.setupView=key;host.textContent='Loading…';$('setupViews').append(host);entry={host};setupViews.set(key,entry);}
  entry.host.hidden=false;if(entry.ready){entry.context?.onShow?.();return;}if(entry.loading)return;
  entry.loading=true;try{await mountSetup(key,entry);}catch(error){const target=entry.host.shadowRoot||entry.host;target.replaceChildren();const message=document.createElement('p');message.setAttribute('role','alert');message.textContent=error.message;const retry=document.createElement('button');retry.textContent='Try again';retry.onclick=()=>void showSetupView(key);target.append(message,retry);}finally{entry.loading=false;}
}
// Bookmarks to the previous standalone pages now open the same app shell.
const legacySetup={'/settings':'network','/fixtures':'fixtures','/backup':'backup'};
if(legacySetup[location.pathname]){history.replaceState(null,'','/#setup/'+(location.pathname==='/settings'&&location.hash==='#admin-account'?'system':legacySetup[location.pathname]));restoreWorkspace();}
void showSetupView(workspace==='setup'?setupPage:null);
