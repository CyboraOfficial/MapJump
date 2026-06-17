// MapJump Options Logic

const timLabelToggle = document.getElementById('tim-label-toggle');
const resetPosBtn = document.getElementById('reset-pos-btn');
const saveToast = document.getElementById('save-toast');

function showToast() {
  saveToast.classList.add('show');
  setTimeout(() => {
    saveToast.classList.remove('show');
  }, 2000);
}

// Load current settings
chrome.storage.sync.get({
  timLabel: true
}, (items) => {
  timLabelToggle.checked = items.timLabel;
});

// Save settings on changes
timLabelToggle.addEventListener('change', () => {
  chrome.storage.sync.set({
    timLabel: timLabelToggle.checked
  }, () => {
    showToast();
  });
});

// Reset floating widget coordinates
resetPosBtn.addEventListener('click', () => {
  chrome.storage.local.remove([
    'mapjump_pos_google',
    'mapjump_pos_tim',
    'mapjump_pos_apple'
  ], () => {
    showToast();
  });
});
