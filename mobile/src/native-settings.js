(() => {
  const version = '__ELEC_VERSION__';
  const panel = document.createElement('details');
  panel.id = 'appSettings';
  panel.innerHTML = '<summary>⚙ Paramètres</summary><p>Elec Sims · Version ' + version + '</p><p>Mises à jour via App Store ou Google Play.</p><p role="status"></p>';
  document.body.appendChild(panel);
  const status = panel.querySelector('[role=status]');
  const gear = document.createElement('button');
  gear.type = 'button'; gear.id = 'versionBtn'; gear.textContent = '⚙';
  gear.setAttribute('aria-label', 'Paramètres, version ' + version);
  document.querySelector('#hdr .hbtns').append(gear);
  gear.onclick = () => { panel.open = !panel.open; };
  panel.ontoggle = () => { gear.setAttribute('aria-expanded', String(panel.open)); };
  document.addEventListener('keydown', e => { if (e.key === 'Escape') panel.open = false; });
  document.addEventListener('click', e => {
    if (panel.open && !panel.contains(e.target) && !gear.contains(e.target)) panel.open = false;
  }, true);
  function button(label, fn) {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = label; b.onclick = fn; panel.appendChild(b);
    return b;
  }
  button('Exporter la bibliothèque', async () => {
    try {
      const file = 'elec-backup-' + new Date().toISOString().slice(0, 10) + '.json';
      await window.elecNative.shareBlob(new Blob([JSON.stringify(window.elecBackup.exportData())], { type: 'application/json' }), file);
      status.textContent = 'Vérifiez que le fichier est bien enregistré.';
    } catch (e) { status.textContent = 'Export impossible : ' + e.message; }
  });
  const file = document.createElement('input');
  file.type = 'file'; file.accept = '.json,application/json'; file.hidden = true; panel.appendChild(file);
  button('Importer la bibliothèque', () => file.click());
  file.onchange = async () => {
    try {
      if (file.files[0]) status.textContent = window.elecBackup.restore(JSON.parse(await file.files[0].text())) + ' plan(s) ajouté(s).';
    } catch (e) { status.textContent = e.message; } finally { file.value = ''; }
  };
  button('Confidentialité et sécurité', () => {
    const details = document.createElement('div');
    details.textContent = 'Les plans sont enregistrés sur cet appareil. Exportez régulièrement une sauvegarde avant de désinstaller l’application. Elec Sims est un simulateur pédagogique : il ne valide pas la conformité d’une installation réelle.';
    details.style.cssText = 'padding:8px;line-height:1.45';
    if (!panel.querySelector('[data-privacy]')) { details.dataset.privacy = 'true'; panel.appendChild(details); }
  });
})();
