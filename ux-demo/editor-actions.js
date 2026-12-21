'use strict';
// Shared editor footer: changes, output, file actions, then destructive actions.
window.EditorActions=(root,groups)=>{
 const find=id=>root.getElementById(id),first=groups.edit.map(find).find(Boolean),old=first.closest('.studio-actions,.actions'),bar=document.createElement('div');bar.className='editor-actions';bar.setAttribute('aria-label','Editor actions');old.before(bar);
 for(const name of ['edit','output','transfer','danger']){const group=document.createElement('div');group.className='editor-action-group';group.dataset.actionGroup=name;
  for(const id of groups[name]||[]){const button=find(id);if(!button)continue;button.classList.remove('text-action','primary','secondary','danger');button.classList.add(name==='danger'?'danger':id===groups.edit[0]?'primary':'secondary');group.append(button);}bar.append(group);
 }
 if(!['output','transfer','danger'].some(name=>groups[name]?.length))bar.classList.add('is-simple');old.hidden=true;return bar;
};
