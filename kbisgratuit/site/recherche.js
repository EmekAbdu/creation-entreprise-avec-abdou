(function(){
  var form=document.getElementById('form'),q=document.getElementById('q'),out=document.getElementById('resultats');
  var FORMES={'1000':'Entrepreneur individuel','5499':'SARL','5498':'EURL','5710':'SAS','5720':'SASU','5599':'SA à conseil d\'administration','5699':'SA à directoire','5306':'SNC','5202':'SNC','6540':'SCI','6599':'Société civile','9220':'Association déclarée','5485':'SELARL','5785':'SELAS'};
  function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  function date(d){if(!d)return '';var p=d.split('-');return p.length===3?p[2]+'/'+p[1]+'/'+p[0]:d;}
  function siren(s){return String(s).replace(/(\d{3})(\d{3})(\d{3})/,'$1 $2 $3');}
  function forme(c){return FORMES[c]||('Catégorie juridique '+c);}
  function dirigeants(e){
    if(e.statut_diffusion!=='O'||!e.dirigeants||!e.dirigeants.length)return '';
    return e.dirigeants.slice(0,3).map(function(d){
      if(d.type_dirigeant==='personne morale')return esc(d.denomination)+(d.qualite?' ('+esc(d.qualite)+')':'');
      return esc([d.prenoms,d.nom].filter(Boolean).join(' '))+(d.qualite?' ('+esc(d.qualite)+')':'');
    }).join('<br>');
  }
  function card(e){
    var s=e.siege||{},actif=e.etat_administratif==='A',dir=dirigeants(e);
    var adr=e.statut_diffusion==='O'?(s.adresse||''):[s.code_postal,s.libelle_commune].filter(Boolean).join(' ');
    return '<li class="card"><h3>'+esc(e.nom_complet)+'<span class="etat '+(actif?'ok':'ko')+'">'+(actif?'Active':'Fermée')+'</span></h3>'+
      '<dl><dt>SIREN</dt><dd>'+siren(e.siren)+'</dd>'+
      (adr?'<dt>Siège</dt><dd>'+esc(adr)+'</dd>':'')+
      (e.nature_juridique?'<dt>Forme</dt><dd>'+esc(forme(e.nature_juridique))+'</dd>':'')+
      (e.date_creation?'<dt>Création</dt><dd>'+date(e.date_creation)+'</dd>':'')+
      (e.activite_principale?'<dt>Code NAF</dt><dd>'+esc(e.activite_principale)+'</dd>':'')+
      (dir?'<dt>Dirigeants</dt><dd>'+dir+'</dd>':'')+'</dl>'+
      '<div class="acts"><a class="main" href="https://annuaire-entreprises.data.gouv.fr/entreprise/'+esc(e.siren)+'" target="_blank" rel="noopener">Justificatif officiel gratuit</a>'+
      '<a href="https://www.infogreffe.fr/entreprise/'+esc(e.siren)+'" target="_blank" rel="noopener">Kbis sur Infogreffe (3,06 €)</a></div></li>';
  }
  form.addEventListener('submit',function(ev){
    ev.preventDefault();
    var v=q.value.trim(),digits=v.replace(/\s/g,'');
    if(v.length<3){out.innerHTML='<p class="status">Tapez au moins 3 caractères.</p>';return;}
    var term=/^\d{9}$|^\d{14}$/.test(digits)?digits:v;
    out.innerHTML='<p class="status">Recherche en cours…</p>';
    fetch('https://recherche-entreprises.api.gouv.fr/search?per_page=5&q='+encodeURIComponent(term))
      .then(function(r){if(!r.ok)throw r.status;return r.json();})
      .then(function(j){
        if(!j.results||!j.results.length){out.innerHTML='<p class="status">Aucune entreprise trouvée. Vérifiez l\'orthographe ou le numéro SIREN.</p>';return;}
        var n=j.total_results;
        out.innerHTML='<p class="status">'+(n>5?n.toLocaleString('fr-FR')+' résultats, voici les 5 premiers.':n+(n>1?' résultats.':' résultat.'))+'</p><ul class="res">'+j.results.map(card).join('')+'</ul>';
      })
      .catch(function(err){out.innerHTML='<p class="status">'+(err===429?'Trop de recherches en même temps. Réessayez dans quelques secondes.':'La recherche n\'a pas pu aboutir. Réessayez dans un instant.')+'</p>';});
  });
})();
