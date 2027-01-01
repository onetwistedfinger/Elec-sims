(()=>{const VERSION='__ELEC_VERSION__';
const panel=document.createElement('details');panel.id='appSettings';
panel.innerHTML='<summary></summary><p>Elec Sims · '+VERSION+'</p><p></p><p role="status"></p>';document.body.appendChild(panel);
const status=panel.querySelector('[role=status]');
const updates=document.createElement('button');
updates.type='button';updates.id='versionBtn';updates.textContent='↻ '+VERSION;
updates.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 2h4l.6 2.5 2 .9 2.3-1.2 2.8 3-1.4 2.2.7 2.1 2 1-.7 3.8-2.6.1-1.4 1.8.4 2.4-3.5 1.6-1.8-1.9h-2.8l-1.8 1.9-3.5-1.6.4-2.4-1.4-1.8-2.6-.1L1 12.5l2-1 .7-2.1-1.4-2.2 2.8-3 2.3 1.2 2-.9Z"/><circle cx="12" cy="12" r="3.6"/></svg>';document.querySelector('#hdr .hbtns').append(updates);
updates.onclick=()=>{panel.open=!panel.open};
panel.ontoggle=()=>{updates.setAttribute('aria-expanded',String(panel.open));if(panel.open)panel.scrollTop=0;};
document.addEventListener('keydown',e=>{if(e.key==='Escape')panel.open=false;});
document.addEventListener('click',e=>{if(panel.open&&!panel.contains(e.target)&&!updates.contains(e.target))panel.open=false;},true);
const backup=document.createElement('button');backup.id='backupAll';backup.textContent=uiText('Exporter la bibliothèque',"Export library");backup.type='button';panel.appendChild(backup);
backup.onclick=async()=>{
  try{
    const blob=new Blob([JSON.stringify(window.elecBackup.exportData())],{type:'application/json'});
    await window.elecNative.shareBlob(blob,'elec-backup-'+new Date().toISOString().slice(0,10)+'.json');
    status.textContent=uiText('Vérifie que le fichier est enregistré.','Check that your backup was saved.');
  }catch(e){status.textContent=uiText('Export impossible : ','Export failed ')+e.message}
};
const file=document.createElement('input');file.type='file';file.accept='.json,application/json';file.hidden=true;panel.appendChild(file);const restore=document.createElement('button');restore.type='button';restore.textContent=uiText('Importer la bibliothèque',"Import library");panel.appendChild(restore);restore.onclick=()=>file.click();file.onchange=async()=>{try{if(file.files[0])status.textContent=window.elecBackup.restore(JSON.parse(await file.files[0].text()))+uiText(' plan(s) ajouté(s).'," plan(s) added.");}catch(e){status.textContent=e.message;}finally{file.value='';}};
const languageField=document.createElement('label');
languageField.className='languageField';
languageField.innerHTML='<span></span><select id="appLanguage"><option value="auto"></option><option value="fr" lang="fr">Français</option><option value="en" lang="en">English</option></select>';
panel.querySelector('summary').after(languageField);
const languageSelect=languageField.lastChild;
languageSelect.onchange=()=>{
  if(!languages.set(languageSelect.value))status.textContent=uiText('Langue modifiée pour cette session seulement.','Language changed for this session only.');
};
languages.onChange(()=>{
  languageField.firstChild.textContent=uiText('Langue','Language');
  languageSelect.options[0].textContent=uiText('Automatique · Français','Automatic · English');
  languageSelect.value=languages.value;
  panel.querySelector('summary').textContent=uiText('⚙ Paramètres','⚙ Settings');
  panel.querySelectorAll('p')[1].textContent=uiText('Mises à jour via la boutique d’applications.','Updates are available through your app store.');
  updates.setAttribute('aria-label',uiText('Paramètres, version ','Settings, version ')+VERSION);
  backup.textContent=uiText('Exporter la bibliothèque','Export library');
  restore.textContent=uiText('Importer la bibliothèque','Import library');
  status.textContent='';
  panel.querySelectorAll('.supportAction').forEach(b=>b.remove());
  window.addSupport(panel,VERSION);
});

})();
