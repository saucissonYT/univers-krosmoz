(() => {
  const app=globalThis.KROSMOZ=globalThis.KROSMOZ||{};
  const validDate=value=>value==null||value===''||typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value+'T00:00:00Z'))&&new Date(value+'T00:00:00Z').toISOString().slice(0,10)===value;
  const problems=entry=>{
    if(!entry||typeof entry!=='object'||Array.isArray(entry))return ['Personnage invalide'];
    const errors=[];
    if(!/^[a-z0-9-]{1,80}$/.test(entry.slug||''))errors.push('Slug invalide');
    if(!['actif','a_verifier','inactif'].includes(entry.status||'actif'))errors.push('Statut invalide');
    if(!validDate(entry.availableFrom))errors.push('Date de disponibilité invalide');
    if(!Array.isArray(entry.region)||entry.region.length>40||entry.region.some(v=>typeof v!=='string'||!v.trim()||v.length>240))errors.push('Régions invalides');
    if(typeof entry.hint!=='string'||entry.hint.length>800)errors.push('Indice invalide ou trop long');
    if(!['actif','a_verifier','inactif'].includes(entry.hintStatus))errors.push('Statut de l’indice invalide');
    if(entry.hintStatus==='actif'&&!entry.hint.trim())errors.push('Indice validé mais vide');
    if(entry.status==='actif'&&entry.exceptionKind&&entry.exceptionKind!=='levee')errors.push('Exception non levée');
    return errors;
  };
  app.classicRules={validDate,problems};
})();
