// MapJump Popup Logic

document.getElementById('options-btn').addEventListener('click', () => {
  chrome.runtime.openOptionsPage();
});

// Check current active tab to show connection state
chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
  if (tabs.length === 0) return;
  const tab = tabs[0];
  const url = tab.url || '';
  
  const statusPulse = document.getElementById('status-pulse');
  const statusTitle = document.getElementById('status-title');
  const statusDesc = document.getElementById('status-desc');

  if (url.includes('google.com/maps') || url.includes('google.de/maps')) {
    statusPulse.classList.add('active');
    statusTitle.textContent = 'Aktiv auf Google Maps';
    statusDesc.textContent = 'Das Switcher-Widget steht bereit, um dich weiterzuleiten.';
    document.getElementById('link-google').classList.add('disabled');
    document.getElementById('link-google').addEventListener('click', (e) => e.preventDefault());
  } else if (url.includes('tim-online.nrw.de')) {
    statusPulse.classList.add('active');
    statusTitle.textContent = 'Aktiv auf TIM-online';
    statusDesc.textContent = 'Das Switcher-Widget steht bereit, um dich weiterzuleiten.';
    document.getElementById('link-tim').classList.add('disabled');
    document.getElementById('link-tim').addEventListener('click', (e) => e.preventDefault());
  } else if (url.includes('apple.com/maps') || url.includes('beta.maps.apple.com')) {
    statusPulse.classList.add('active');
    statusTitle.textContent = 'Aktiv auf Apple Maps';
    statusDesc.textContent = 'Das Switcher-Widget steht bereit, um dich weiterzuleiten.';
    document.getElementById('link-apple').classList.add('disabled');
    document.getElementById('link-apple').addEventListener('click', (e) => e.preventDefault());
  }
});
