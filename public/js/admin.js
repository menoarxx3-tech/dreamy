/* Dreamy Decor — paneli i adminit */
(() => {
  // Konfirmim para fshirjes
  document.querySelectorAll('form[data-confirm]').forEach((f) => {
    f.addEventListener('submit', (e) => { if (!confirm(f.dataset.confirm)) e.preventDefault(); });
  });

  // Njoftimi zhduket vetë
  const toast = document.querySelector('[data-toast]');
  if (toast) setTimeout(() => { toast.classList.add('is-hidden'); setTimeout(() => toast.remove(), 500); }, 4200);

  // Parapamja e fotove + tërhiq e lësho
  const drop = document.querySelector('[data-drop]');
  const input = document.querySelector('[data-file]');
  const box = document.querySelector('[data-previews]');
  if (drop && input && box) {
    const show = () => {
      box.innerHTML = '';
      [...input.files].forEach((file) => {
        const fig = document.createElement('figure');
        const img = document.createElement('img');
        img.src = URL.createObjectURL(file);
        img.alt = '';
        const cap = document.createElement('figcaption');
        cap.textContent = file.name;
        fig.append(img, cap);
        box.append(fig);
      });
    };
    input.addEventListener('change', show);
    ['dragenter', 'dragover'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('is-over'); }));
    ['dragleave', 'drop'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove('is-over'); }));
    drop.addEventListener('drop', (e) => {
      if (!e.dataTransfer.files.length) return;
      const dt = new DataTransfer();
      [...e.dataTransfer.files].filter((f) => f.type.startsWith('image/')).slice(0, 8).forEach((f) => dt.items.add(f));
      input.files = dt.files;
      show();
    });
  }
})();
