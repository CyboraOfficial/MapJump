// MapJump Options Logic

const timLabelToggle = document.getElementById('tim-label-toggle');
const saveToast = document.getElementById('save-toast');

function showToast() {
  saveToast.classList.add('show');
  setTimeout(() => {
    saveToast.classList.remove('show');
  }, 2000);
}

// Load current settings
chrome.storage.sync.get({
  timLabel: false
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
