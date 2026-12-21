'use strict';
// Inline SVG works in Setup shadow roots and under the device's self-only image policy.
const iconPaths = {
  info: 'M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 1 0 0-19 M12 11v5 M12 7.5v.25',
  expand: 'M9 5l7 7-7 7',
  up: 'M12 20V4m-7 7 7-7 7 7',
  down: 'M12 4v16m-7-7 7 7 7-7',
  previous: 'M20 12H4m7-7-7 7 7 7',
  next: 'M4 12h16m-7-7 7 7-7 7',
  copy: 'M9 9h11v12H9z M5 15H3V3h11v2',
  remove: 'M6 6l12 12M6 18 18 6',
  reset: 'M4 4v6h6 M4 10a8 8 0 1 1 1 7'
};
function stageIcon(name) {
  const namespace = 'http://www.w3.org/2000/svg';
  const icon = document.createElementNS(namespace, 'svg');
  icon.setAttribute('viewBox', '0 0 24 24');
  icon.setAttribute('class', 'stage-icon');
  icon.setAttribute('aria-hidden', 'true');
  icon.setAttribute('focusable', 'false');
  const path = document.createElementNS(namespace, 'path');
  path.setAttribute('d', iconPaths[name]);
  icon.append(path);
  return icon;
}

function installHelpIcons(root) {
  for (const button of root.querySelectorAll('button.info')) {
    button.replaceChildren(stageIcon('info'));
    button.setAttribute('aria-haspopup', 'dialog');
  }
}

// Shared editor footer: changes, output, file actions, then destructive actions.
window.EditorActions=(root,groups)=>{
 const find=id=>root.getElementById(id),first=groups.edit.map(find).find(Boolean),old=first.closest('.studio-actions,.actions'),bar=document.createElement('div');bar.className='editor-actions';bar.setAttribute('aria-label','Editor actions');old.before(bar);
 for(const name of ['edit','output','transfer','danger']){const group=document.createElement('div');group.className='editor-action-group';group.dataset.actionGroup=name;
  for(const id of groups[name]||[]){const button=find(id);if(!button)continue;button.classList.remove('text-action','primary','secondary','danger');button.classList.add(name==='danger'?'danger':id===groups.edit[0]?'primary':'secondary');group.append(button);}bar.append(group);
 }
 if(!['output','transfer','danger'].some(name=>groups[name]?.length))bar.classList.add('is-simple');old.hidden=true;return bar;
};
