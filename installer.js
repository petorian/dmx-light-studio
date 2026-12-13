'use strict';
const board = document.querySelector('#board');
const supported = window.isSecureContext && 'serial' in navigator;
let loaded = false;
const updateButtons = () => {
  document.querySelectorAll('button[slot="activate"]').forEach(button => {
    button.disabled = !board.checked || !supported || !loaded;
  });
};
document.querySelector('#browser').textContent = supported
  ? 'Browser ready. Connect the controller with a USB data cable.'
  : 'USB installation requires desktop Chrome or Edge over HTTPS.';
board.addEventListener('change', updateButtons);
customElements.whenDefined('esp-web-install-button').then(() => { loaded = true; updateButtons(); });
setTimeout(() => {
  if (!customElements.get('esp-web-install-button')) {
    document.querySelector('#browser').textContent = 'The installer could not load. Check your internet connection and reload this page.';
    document.querySelectorAll('button[slot="activate"]').forEach(button => { button.disabled = true; });
  }
}, 15000);
