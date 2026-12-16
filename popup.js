const toggle = document.getElementById('toggle');
const status = document.getElementById('status');

function render(on) {
  toggle.checked = on;
  status.textContent = on ? 'The home feed is hidden.' : 'Filtering is off. The feed is shown.';
}

chrome.storage.local.get({ enabled: true }, (v) => render(v.enabled !== false));
toggle.addEventListener('change', () => {
  chrome.storage.local.set({ enabled: toggle.checked });
  render(toggle.checked);
});
