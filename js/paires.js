/* paires.js — retrouver les mêmes images, de trois façons.

   Paires  : des cartes retournées, on en montre deux à la fois.
   Loto    : un plateau visible, on tire une carte et on la glisse sur la
            même image.
   Trouver : trois images à chercher parmi beaucoup d'autres. Trois à la
            fois, pour ne jamais rester bloqué sur une seule.

   Les places, les pictogrammes et les mots sont ceux de Briques et de
   Dessin : les douze thèmes occupent la place des douze couleurs.

   ---- Pourquoi rien ne presse ----

   Deux cartes différentes restent visibles jusqu'au toucher suivant. Un
   minuteur les retournerait trop tôt pour qui a besoin de regarder
   longtemps. Ni score, ni nombre de coups, ni message d'erreur.

   ---- Pourquoi les images ne sont pas dans l'application ----

   Les pictogrammes viennent d'ARASAAC, comme dans Pictool, Com'On et
   Time'On. Seul leur numéro est écrit ici : une image pèse huit
   kilo-octets et n'est demandée que si son thème est ouvert. Sans
   connexion, le mot remplace l'image et le jeu reste possible.

   Les photos personnelles, elles, ne quittent jamais l'appareil. */
(function (global) {
  'use strict';

  const API='https://api.arasaac.org/v1/pictograms/fr/';
  const IMAGES='https://static.arasaac.org/pictograms/';

  /* « numéro mot », choisis en regardant chaque dessin : le mot d'ARASAAC
     ne dit pas toujours ce que montre l'image. La première image d'un
     thème lui sert de bouton. */
  const themes=[
    ['hygiene','Hygiène','2964 savon|2694 brosse à dents|2858 dentifrice|2699 shampoing|2852 peigne|2593 serviette|2370 douche|2272 baignoire|2441 lavabo|2430 toilettes|37261 papier toilette|2560 sèche-cheveux'],
    ['vetements','Vêtements','2309 tee-shirt|2565 pantalon|2436 pull|2613 robe|2391 jupe|2242 manteau|2622 chaussures|2298 chaussettes|2412 bonnet|2290 écharpe|2415 gants|2411 casquette'],
    ['nourriture','Nourriture','2494 pain|2541 fromage|2427 œuf|2573 soupe|2527 pizza|2419 hamburger|2618 yaourt|2502 gâteau|2420 glace|2445 lait|2334 chocolat|3383 sandwich'],
    ['fruits','Fruits et légumes','2462 pomme|2530 banane|2483 orange|2400 fraise|3247 raisin|2561 poire|8303 cerise|2525 ananas|2557 pastèque|2619 carotte|2594 tomate|3022 citron'],
    ['animaux','Animaux','7202 chien|7114 chat|2294 cheval|2609 vache|2351 lapin|28479 canard|2327 cochon|2489 mouton|2372 éléphant|2437 girafe|2449 lion|2596 tortue'],
    ['vehicules','Véhicules','2339 voiture|38090 bus|2277 vélo|2603 train|2264 avion|6932 bateau|6956 camion|2480 moto|7126 hélicoptère|2600 tracteur|4925 camion de pompiers|2508 trottinette'],
    ['maison','Maison','2304 lit|3129 table|3155 chaise|2571 canapé|4936 lampe|3244 porte|2611 fenêtre|2258 armoire|8153 clé|3272 réfrigérateur|2442 machine à laver|25498 télévision'],
    ['ecole','École','2475 sac à dos|2440 crayon|6664 ciseaux|2510 colle|2359 cahier|2450 livre|2815 règle|2409 gomme|9145 trousse|2553 taille-crayon|5419 calculatrice|2487 ordinateur'],
    ['corps','Corps','2928 main|2673 tête|6573 œil|2887 nez|2663 bouche|2871 oreille|2851 cheveux|10267 dent|2944 langue|2841 pied|2669 bras|8666 jambe'],
    ['emotions','Émotions','3245 content|2606 triste|35567 en colère|10261 peur|2574 surpris|2314 fatigué|31310 calme|8707 timide|31408 fier|11312 inquiet|3308 malade|7232 amoureux'],
    ['loisirs','Loisirs','2269 ballon|2540 puzzle|2731 dé|23891 trampoline|2417 guitare|2578 tambour|4759 toboggan|4608 balançoire|2350 cerf-volant|25904 appareil photo|30602 roller|5506 dessiner'],
    ['nature','Nature','2256 arbre|2798 soleil|3123 pluie|34892 orage|2986 arc-en-ciel|3131 bonhomme de neige|2933 lune|2752 étoile|3102 fleur|2909 montagne|2925 mer|5077 feuille']
  ].map(([cle,nom,liste])=>({cle,nom,images:liste.split('|').map(t=>{
    const i=t.indexOf(' ');return {p:Number(t.slice(0,i)),m:t.slice(i+1)};
  })}));
  const tailles=[2,3,4,6,8,12];
  const plateaux=[12,20,30,42,56,72];
  const MAX_IMAGES=24, MAX_JEUX=12;

  /* ============ Les pictogrammes des commandes ============
     Ceux qui existent dans Briques et Dessin sont repris au trait près. */
  const formes={
    galerie:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
    ajouter:'M12 5v14M5 12h14', grille:'M4 4h16v16H4z M4 12h16 M12 4v16',
    taille:'M3 9h6v12H3z M12 3h9v18h-9z',
    aide:'M9 9a3 3 0 1 1 4 2.8c-1 .4-1 1-1 2.2M12 18v.1 M22 12a10 10 0 1 0-20 0 10 10 0 0 0 20 0',
    fermer:'M6 6l12 12M6 18 18 6', conserver:'M4 12l5 5L20 6',
    effacer:'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
    avant:'M9 5 3 11l6 6 M3 11h11a6 6 0 0 1 6 6v2',
    crayon:'M4 20l1.2-4.8L16.3 4.1a2 2 0 0 1 2.8 0l.8.8a2 2 0 0 1 0 2.8L8.8 18.8z M13.8 6.6l3.6 3.6',
    image:'M3 4h18v16H3z M3 16l5-5 4 4 3-3 6 6 M16 8h.1',
    paires:'M3 5h8v14H3z M13 5h8v14h-8z M5.5 12l1.2 1.3 2-2.6 M15.5 12l1.2 1.3 2-2.6',
    loto:'M3 3h7v7H3z M3 14h7v7H3z M14 14h7v7h-7z M20 3l-5 5 M15 4v4h4',
    trouver:'M2 12c4.5-8 15.5-8 20 0-4.5 8-15.5 8-20 0z M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
    mots:'M3 19 8 6l5 13 M4.8 14.5h6.4 M21 19v-7 M21 15.5a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
    chercher:'M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0 M15.3 15.3 21 21',
    photo:'M3 7h4l2-3h6l2 3h4v13H3z M16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0'
  };
  function icone(nom){
    return '<svg class="ico" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+formes[nom]+'"/></svg>';
  }
  function bouton(id,nom,picto,texte=true){
    return '<button type="button" class="bt" data-action="'+id+'" aria-label="'+nom+'" title="'+nom+'">'+icone(picto)+(texte?'<span>'+nom+'</span>':'')+'</button>';
  }
  function creerEl(nom,classe,texte){
    const e=document.createElement(nom);
    if(classe)e.className=classe;
    if(texte!==undefined)e.textContent=texte;
    return e;
  }
  function melanger(liste){
    const l=liste.slice();
    for(let i=l.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[l[i],l[j]]=[l[j],l[i]];}
    return l;
  }

  /* ============ Les photos, sur cet appareil seulement ============

     Dans IndexedDB comme dans Com'On : le petit stockage partagé par
     toute la suite se remplirait en quelques photos. */
  const photos=new Map();
  let base=null;
  function ouvrirBase(){
    if(!base){
      base=new Promise((ok,non)=>{
        const d=indexedDB.open('funon',1);
        d.onupgradeneeded=()=>d.result.createObjectStore('photos');
        d.onsuccess=()=>ok(d.result);
        d.onerror=()=>non(d.error);
      });
      base.catch(()=>{base=null;});
    }
    return base;
  }
  async function rayon(mode,faire){
    const db=await ouvrirBase();
    return new Promise((ok,non)=>{
      const t=db.transaction('photos',mode),r=faire(t.objectStore('photos'));
      t.oncomplete=()=>ok(r.result);
      t.onabort=t.onerror=()=>non(t.error);
    });
  }
  async function lirePhoto(cle){
    if(!photos.has(cle)){
      const v=await rayon('readonly',s=>s.get(cle));
      if(typeof v!=='string')throw Error('photo absente');
      photos.set(cle,v);
    }
    return photos.get(cle);
  }
  /* Une photo de téléphone pèse plusieurs méga-octets. Réduite dans la
     page à la taille d'une carte, il en reste quelques dizaines de Ko. */
  function reduire(fichier){
    return new Promise((ok,non)=>{
      const url=URL.createObjectURL(fichier),img=new Image();
      img.onerror=()=>{URL.revokeObjectURL(url);non(Error('photo illisible'));};
      img.onload=()=>{
        const k=Math.min(1,420/Math.max(img.width,img.height)),cv=document.createElement('canvas');
        cv.width=Math.max(1,Math.round(img.width*k));cv.height=Math.max(1,Math.round(img.height*k));
        const c=cv.getContext('2d');
        c.fillStyle='#fff';c.fillRect(0,0,cv.width,cv.height);c.drawImage(img,0,0,cv.width,cv.height);
        URL.revokeObjectURL(url);ok(cv.toDataURL('image/jpeg',.85));
      };
      img.src=url;
    });
  }

  /* L'image d'une carte. En cas d'échec, « sans-image » fait apparaître
     le mot à sa place. */
  function dessinDe(im,parent){
    const i=new Image();
    i.alt='';i.draggable=false;i.decoding='async';i.referrerPolicy='no-referrer';
    const echec=()=>parent.classList.add('sans-image');
    i.onerror=echec;
    if(im.f)lirePhoto(im.f).then(v=>{i.src=v;},echec);
    else i.src=IMAGES+im.p+'/'+im.p+'_300.png';
    parent.append(i);
    return i;
  }
  const cleDe=im=>im.f||im.p;

  /* La recherche de Time'On : les correspondances exactes d'abord. */
  async function chercherPictos(q){
    const sortie=[],vus=new Set();
    let joint=false;
    for(const type of ['bestsearch/','search/']){
      let liste;
      try{
        const r=await fetch(API+type+encodeURIComponent(q),{credentials:'omit',referrerPolicy:'no-referrer'});
        joint=true;
        if(!r.ok)continue;
        liste=await r.json();
      }catch(e){continue;}
      if(!Array.isArray(liste))continue;
      for(const p of liste){
        if(!p||!Number.isSafeInteger(p._id)||vus.has(p._id))continue;
        vus.add(p._id);
        const mots=(p.keywords||[]).map(k=>k&&k.keyword).filter(Boolean);
        sortie.push({p:p._id,m:String(mots.find(m=>m.toLowerCase()===q.toLowerCase())||mots[0]||q).slice(0,40)});
        if(sortie.length>=24)return sortie;
      }
    }
    if(!joint)throw Error('ARASAAC injoignable');
    return sortie;
  }

  function valide(g){
    return !!g&&typeof g.id==='string'&&typeof g.nom==='string'&&Array.isArray(g.images)&&
      g.images.length>=2&&g.images.length<=MAX_IMAGES&&g.images.every(im=>im&&typeof im.m==='string'&&
        (Number.isSafeInteger(im.p)&&im.p>0||typeof im.f==='string'&&/^[a-z0-9]+$/.test(im.f)));
  }

  function vignette(c,w,h){
    c.save();c.scale(w/32,h/32);
    c.lineJoin='round';
    const carte=(x,y,a,fond)=>{
      c.save();c.translate(x,y);c.rotate(a);c.fillStyle=fond;c.strokeStyle='#36475a';c.lineWidth=1;
      c.beginPath();if(c.roundRect)c.roundRect(-6.5,-8.5,13,17,2.4);else c.rect(-6.5,-8.5,13,17);c.fill();c.stroke();
      c.fillStyle='#ec504b';c.beginPath();c.moveTo(0,4);c.bezierCurveTo(-7,-1,-3.4,-5.4,0,-2);c.bezierCurveTo(3.4,-5.4,7,-1,0,4);c.fill();
      c.restore();
    };
    carte(11.2,16.5,-.17,'#ffe3a3');carte(21,15.5,.13,'#ffffff');
    c.restore();
  }

  /* La partie reste en mémoire pendant les changements de jeu. */
  let session=null;

  function creer(hote){
    const sauve=Memoire.lireObjet('paires-v1');
    const donnees=sauve&&Array.isArray(sauve.jeux)&&sauve.jeux.length<=MAX_JEUX&&sauve.jeux.every(valide)?sauve:{jeux:[]};
    const jeux=donnees.jeux;
    const prefs=Memoire.lireObjet('paires-options')||{};
    const options={
      theme:typeof prefs.theme==='string'?prefs.theme:'animaux',
      taille:tailles.includes(prefs.taille)?prefs.taille:4,
      nombre:plateaux.includes(prefs.nombre)?prefs.nombre:20,
      jeu:['loto','trouver'].includes(prefs.jeu)?prefs.jeu:'paires',
      mots:prefs.mots!==false,reperes:prefs.reperes===true
    };
    function garderOptions(){Memoire.ecrireObjet('paires-options',options);}

    hote.innerHTML=`
      <div class="paires">
        <div class="atelier-p">
          <div class="barre-p">
            ${bouton('galerie','Mes jeux','galerie')}
            ${bouton('nouveau','Nouveau','ajouter')}
            ${bouton('taille','Taille','taille')}
            <span class="espace-p"></span>
            ${bouton('aide','Aide','aide',false)}
          </div>
          <div class="table-p"><div class="cartes-p" role="group"></div>
            <div class="pioche-p" hidden><button type="button" class="carte-p pile-p"></button><small></small></div>
            <div class="main-p" role="group" aria-label="Images à trouver" hidden><small>À trouver</small></div>
          </div>
          <div class="info-p"><strong></strong><span role="status"></span></div>
        </div>
        <aside class="boite-p" aria-label="Choix du jeu">
          <div class="titre-p"><strong>Thème</strong><span></span></div>
          <div class="themes-p" role="group" aria-label="Thème"></div>
          <div class="outils-p" role="group" aria-label="Façon de jouer">
            ${bouton('paires','Paires','paires')}
            ${bouton('loto','Loto','loto')}
            ${bouton('trouver','Trouver','trouver')}
          </div>
          <div class="guides-p">
            ${bouton('mots','Mots','mots')}
            ${bouton('reperes','Repères','grille')}
          </div>
        </aside>
        <dialog class="panneau choix-p" aria-labelledby="titre-p"><div class="panneau-corps"></div>
          <div class="panneau-pied"><button type="button" class="btn pousse" data-action="fermer">${icone('fermer')}Fermer</button></div>
        </dialog>
      </div>`;
    const $=q=>hote.querySelector(q),btn=id=>$('[data-action="'+id+'"]');
    const cadre=$('.paires'),table=$('.table-p'),cartes=$('.cartes-p'),pioche=$('.pioche-p'),pile=$('.pile-p'),main=$('.main-p');
    const dialogue=$('dialog'),corps=$('.panneau-corps'),pied=$('.panneau-pied'),message=$('.info-p span');
    const boutonsTheme=$('.themes-p');

    themes.forEach(t=>{
      const b=creerEl('button','carte-theme-p');
      b.type='button';b.title=t.nom;b.setAttribute('aria-label',t.nom);
      dessinDe(t.images[0],b);b.append(creerEl('span','',t.nom));
      b.onclick=()=>choisir(t.cle);
      boutonsTheme.append(b);
    });

    /* ---- La partie ---- */

    let partie=null,brouillon=null;
    if(session){partie=session.partie;Object.assign(options,session.options);session=null;}
    function source(){
      const g=jeux.find(x=>x.id===options.theme);
      return g||themes.find(t=>t.cle===options.theme)||themes[4];
    }
    function jouer(jeu){options.jeu=jeu;garderOptions();distribuer();}
    function choisir(cle){options.theme=cle;garderOptions();distribuer();}
    function distribuer(){
      terminerGlisse();
      const s=source();
      if(options.jeu==='trouver'){preparerTrouver(s);construire();maj();mesurer();return;}
      const images=melanger(s.images).slice(0,options.taille);
      const rangs=images.map((_,i)=>i);
      partie={jeu:options.jeu,nom:s.nom,images,
        ordre:options.jeu==='loto'?rangs:melanger(rangs.concat(rangs)),
        faites:[],ouvertes:[],pile:options.jeu==='loto'?melanger(rangs):[],tiree:false};
      construire();maj();mesurer();
    }
    /* Les images à chercher viennent du thème choisi, les autres des
       thèmes voisins : un jeu fait de photos peut ainsi se cacher parmi
       des pictogrammes. */
    function preparerTrouver(s){
      /* Le nombre choisi sur un grand écran peut être trop grand ici. */
      const nombre=plateaux.filter(n=>n<=options.nombre&&(n===12||disposer(n).t>=34)).pop();
      const cibles=melanger(s.images).slice(0,Math.ceil(nombre*.6)),vus=new Set(cibles.map(cleDe));
      const autres=melanger(themes.filter(t=>t!==s).flatMap(t=>t.images).filter(im=>!vus.has(cleDe(im))));
      const images=melanger(cibles.concat(autres.slice(0,nombre-cibles.length)));
      const pile=melanger(cibles.map(im=>images.indexOf(im)));
      partie={jeu:'trouver',nom:s.nom,images,ordre:images.map((_,i)=>i),faites:[],ouvertes:[],
        main:[0,1,2].map(()=>pile.length?pile.shift():-1),pile,tiree:false};
    }
    /* Deux faces dans chaque carte : l'image est chargée d'avance, et la
       retourner se voit comme un geste plutôt qu'un remplacement. */
    function remplir(b,im){
      b.textContent='';b.classList.remove('sans-image');
      const face=creerEl('span','face-p');
      b.append(creerEl('span','dos-p'),face);
      if(im){dessinDe(im,face).addEventListener('error',()=>b.classList.add('sans-image'));face.append(creerEl('span','mot-p',im.m));}
    }
    function construire(){
      cartes.textContent='';
      partie.ordre.forEach((i,k)=>{
        const b=creerEl('button','carte-p');
        b.type='button';remplir(b,partie.images[i]);
        if(partie.jeu!=='paires')b.classList.add('visible-p');
        b.onclick=e=>toucher(k,e.detail===0);
        cartes.append(b);
      });
      remplir(pile,partie.jeu==='loto'&&partie.pile.length?partie.images[partie.pile[0]]:null);
      main.querySelectorAll('.carte-p').forEach(e=>e.remove());
      if(partie.main)partie.main.forEach((_,k)=>{
        const e=creerEl('div','carte-p visible-p');
        e.setAttribute('role','img');main.append(e);garnirMain(k);
      });
    }
    /* La nouvelle image prend la place de celle qu'on vient de trouver :
       les deux autres ne bougent pas pendant qu'on les cherche. */
    function garnirMain(k){
      const e=main.querySelectorAll('.carte-p')[k],im=partie.images[partie.main[k]];
      remplir(e,im);
      e.style.visibility=im?'':'hidden';
      e.setAttribute('aria-label',im?im.m||'image':'');
    }
    function fini(){return partie.main?partie.main.every(i=>i<0):partie.faites.length===partie.ordre.length;}
    function consigne(){
      const p=partie;
      if(p.jeu==='loto'){
        if(fini())return 'Toutes les cartes sont posées ! Choisis Nouveau pour rejouer.';
        return p.tiree?'Glisse la carte sur la même image, ou touche l’image.':'Touche la pile pour tirer une carte.';
      }
      if(p.main)return fini()?'Toutes les images sont trouvées ! Choisis Nouveau pour rejouer.':'Cherche une des images à trouver, puis touche-la.';
      if(fini())return 'Toutes les paires sont trouvées ! Choisis Nouveau pour rejouer.';
      if(p.ouvertes.length===2)return 'Deux images différentes. Regarde-les, puis touche une carte.';
      return p.ouvertes.length?'Cherche la même image.':options.reperes?'Touche deux images identiques.':'Retourne une carte.';
    }
    function maj(texte){
      const p=partie,loto=p.jeu==='loto',trouver=p.jeu==='trouver',s=source();
      cadre.classList.toggle('avec-mots',options.mots);
      cartes.setAttribute('aria-label',loto||trouver?'Plateau':'Cartes');
      cartes.classList.toggle('plateau-p',loto);
      cartes.classList.toggle('foule-p',trouver);
      [...cartes.children].forEach((b,k)=>{
        const im=partie.images[p.ordre[k]],faite=p.faites.includes(k),ouverte=p.ouvertes.includes(k);
        const visible=loto||trouver||faite||ouverte||options.reperes;
        b.classList.toggle('visible-p',visible);
        b.classList.toggle('faite-p',faite);
        b.classList.toggle('ouverte-p',ouverte);
        b.classList.toggle('indice-p',options.reperes&&(loto?p.tiree&&p.ordre[k]===p.pile[0]:trouver&&p.main.includes(p.ordre[k])));
        b.setAttribute('aria-label',(loto?'Case ':trouver?'Image ':'Carte ')+(k+1)+(visible?', '+(im.m||'image'):'')+
          (faite?loto?', carte posée':trouver?', trouvée':', paire trouvée':''));
      });
      pioche.hidden=!loto;main.hidden=!trouver;
      pile.classList.toggle('visible-p',p.tiree);
      pile.disabled=loto&&!p.pile.length;
      const reste=p.pile.length;
      pile.setAttribute('aria-label',p.tiree?'Carte tirée, '+(p.images[p.pile[0]].m||'image'):'Tirer une carte');
      pioche.lastElementChild.textContent=!reste?'':p.tiree?'Ta carte':'Tirer';
      ['paires','loto','trouver'].forEach(j=>btn(j).setAttribute('aria-pressed',String(p.jeu===j)));
      btn('mots').setAttribute('aria-pressed',String(options.mots));
      btn('reperes').setAttribute('aria-pressed',String(options.reperes));
      [...boutonsTheme.children].forEach((b,k)=>b.setAttribute('aria-pressed',String(s===themes[k])));
      btn('galerie').setAttribute('aria-pressed',String(jeux.includes(s)));
      $('.titre-p span').textContent=$('.info-p strong').textContent=s.nom;
      const t=texte||consigne();
      if(message.textContent!==t)message.textContent=t;
    }

    /* ---- Jouer ---- */

    function toucher(k,clavier){
      const p=partie;
      if(p.jeu==='loto'){poser(k,clavier);return;}
      if(p.main){montrerDuDoigt(k);return;}
      if(p.faites.includes(k)||p.ouvertes.length===1&&p.ouvertes[0]===k)return;
      if(p.ouvertes.length===2)p.ouvertes=[];
      p.ouvertes.push(k);
      let texte;
      if(p.ouvertes.length===2&&p.ordre[p.ouvertes[0]]===p.ordre[k]){
        p.faites.push(...p.ouvertes);p.ouvertes=[];
        const mot=p.images[p.ordre[k]].m;
        if(!fini())texte='Une paire !'+(mot?' '+mot[0].toUpperCase()+mot.slice(1)+'.':'');
      }
      maj(texte);
    }
    function montrerDuDoigt(k){
      const p=partie,place=p.main.indexOf(p.ordre[k]);
      if(p.faites.includes(k))return;
      if(place<0){maj('Cette image n’est pas à trouver maintenant. Regarde les images à trouver.');return;}
      const mot=p.images[p.ordre[k]].m;
      p.faites.push(k);
      p.main[place]=p.pile.length?p.pile.shift():-1;
      garnirMain(place);
      maj(fini()?'':'Trouvée !'+(mot?' '+mot[0].toUpperCase()+mot.slice(1)+'.':''));
    }
    function tirer(){
      if(partie.tiree||!partie.pile.length)return;
      partie.tiree=true;maj();
    }
    function poser(k,clavier){
      const p=partie;
      if(p.faites.includes(k))return;
      if(!p.tiree){maj('Tire d’abord une carte.');return;}
      if(p.ordre[k]!==p.pile[0]){maj('Cette image est différente. Cherche la même que ta carte.');return;}
      p.faites.push(k);p.pile.shift();p.tiree=false;
      /* La carte suivante est déjà dans la pile, face cachée : la changer
         sans animation, sinon on l'apercevrait pendant le retournement. */
      pile.classList.add('fixe-p');
      remplir(pile,p.pile.length?p.images[p.pile[0]]:null);
      maj();
      void pile.offsetWidth;pile.classList.remove('fixe-p');
      if(clavier&&p.pile.length)pile.focus();
    }

    /* ---- Glisser la carte tirée ----
       Un seul pointeur. Tirer et glisser peuvent se faire d'un même
       geste, et toucher la case reste toujours possible. */

    let glisse=null;
    function caseSous(e){
      const r=pile.getBoundingClientRect(),cx=(r.left+r.right)/2,cy=(r.top+r.bottom)/2;
      let mieux=-1,distance=r.width*.6;
      [...cartes.children].forEach((b,k)=>{
        const q=b.getBoundingClientRect();
        if(e.clientX>=q.left&&e.clientX<=q.right&&e.clientY>=q.top&&e.clientY<=q.bottom){mieux=k;distance=-1;}
        const d=Math.hypot((q.left+q.right)/2-cx,(q.top+q.bottom)/2-cy);
        if(d<distance){mieux=k;distance=d;}
      });
      return mieux;
    }
    function viser(k){[...cartes.children].forEach((b,i)=>b.classList.toggle('cible-p',i===k));}
    function terminerGlisse(e){
      if(!glisse)return;
      const g=glisse;glisse=null;
      const k=e&&g.bouge?caseSous(e):-1;
      viser(-1);
      pile.classList.remove('prise-p');pile.style.transform='';
      if(pile.hasPointerCapture(g.id))pile.releasePointerCapture(g.id);
      if(k>=0)poser(k);
    }
    pile.onpointerdown=e=>{
      if(e.button!==0||glisse||!partie.pile.length)return;
      tirer();
      glisse={id:e.pointerId,x:e.clientX,y:e.clientY,bouge:false};
      pile.setPointerCapture(e.pointerId);
    };
    pile.onpointermove=e=>{
      if(!glisse||glisse.id!==e.pointerId)return;
      const x=e.clientX-glisse.x,y=e.clientY-glisse.y;
      if(!glisse.bouge){
        if(Math.hypot(x,y)<6)return;
        glisse.bouge=true;pile.classList.add('prise-p');
      }
      pile.style.transform='translate('+x+'px,'+y+'px)';
      viser(caseSous(e));
    };
    pile.onpointerup=e=>{if(glisse&&glisse.id===e.pointerId)terminerGlisse(e);};
    pile.onpointercancel=pile.onlostpointercapture=e=>{if(glisse&&glisse.id===e.pointerId)terminerGlisse();};
    /* Au clavier, le clic arrive seul. Après un contact, il est déjà traité. */
    pile.onclick=e=>{if(e.detail===0)tirer();};
    table.oncontextmenu=e=>e.preventDefault();

    cartes.onkeydown=e=>{
      const k=[...cartes.children].indexOf(document.activeElement);
      const pas={ArrowLeft:-1,ArrowRight:1,ArrowUp:-colonnes,ArrowDown:colonnes}[e.key];
      if(k<0||!pas)return;
      e.preventDefault();
      const suivant=cartes.children[k+pas];
      if(suivant)suivant.focus();
    };

    /* ---- La taille des cartes ----
       La plus grande qui montre tout sans défiler. La pile du loto et les
       images à trouver se rangent sur le côté ou dessous, selon ce qui
       laisse les cartes les plus grandes. */

    let colonnes=4;
    function disposer(n){
      const r=table.getBoundingClientRect(),loto=options.jeu==='loto',trouver=options.jeu==='trouver';
      const ecart=trouver?5:Math.max(5,Math.min(12,r.width*.014)),haut=options.mots?1.24:1;
      /* Dans la foule, le mot n'accompagne que les images à trouver :
         répété sur soixante-douze cartes, il serait illisible. */
      const rapport=trouver?1:haut,mieux={t:0,c:1,cote:true,note:0,ecart,rapport,haut};
      mieux.main=Math.max(56,Math.min(118,Math.min(r.width,r.height)*.2));
      for(const cote of loto||trouver?[true,false]:[true]){
        if(trouver&&cote&&3*mieux.main*haut+3*ecart+20>r.height)continue;
        const dx=loto&&cote?1.3:0,dy=loto&&!cote?1.3:0;
        const lx=trouver&&cote?mieux.main+3*ecart:0,ly=trouver&&!cote?mieux.main*haut+3*ecart:0;
        for(let c=1;c<=n;c++){
          const l=Math.ceil(n/c);
          const t=Math.min((r.width-lx-ecart*(c-1+dx*2))/(c+dx),(r.height-ly-ecart*(l-1+dy*2))/((l+dy)*rapport),210);
          /* À taille proche, préférer des rangées pleines. */
          const note=t*(n%c?.7:1);
          if(note>mieux.note)Object.assign(mieux,{t,c,cote,note});
        }
      }
      return mieux;
    }
    function mesurer(){
      if(!partie||!table.clientWidth||!table.clientHeight)return;
      const m=disposer(partie.ordre.length);
      colonnes=m.c;
      for(const [nom,v] of [['--t',m.t],['--h',m.t*m.rapport],['--e',m.ecart],['--m',m.main],['--mh',m.main*m.haut]])
        table.style.setProperty(nom,Math.floor(v)+'px');
      table.style.setProperty('--c',colonnes);
      table.classList.toggle('dessous-p',!m.cote);
    }

    /* ---- Les fenêtres ---- */

    let fermeture=null;
    function ouvrir(titre,aide){
      fermeture=null;
      pied.querySelectorAll('.extra-p').forEach(b=>b.remove());
      corps.textContent='';
      const h=creerEl('h2','',titre);h.id='titre-p';
      const p=creerEl('p','aide',aide);p.hidden=!aide;p.setAttribute('role','status');
      const grille=creerEl('div','grille-p');
      corps.append(h,p,grille);corps.scrollTop=0;
      if(!dialogue.open)dialogue.showModal();
      return grille;
    }
    function carte(parent,nom,action,{actif,visuel,picto,legende}={}){
      const b=creerEl('button','bt');b.type='button';
      if(visuel)b.append(visuel);
      if(picto)b.insertAdjacentHTML('beforeend',icone(picto));
      b.append(creerEl('span','',nom));
      if(legende)b.append(creerEl('small','',legende));
      if(actif!==undefined)b.setAttribute('aria-pressed',String(!!actif));
      b.onclick=action;parent.append(b);
      return b;
    }
    function fermer(){
      if(fermeture)fermeture();else dialogue.close();
    }
    dialogue.oncancel=e=>{e.preventDefault();fermer();};

    function choisirTaille(){
      const paires=options.jeu==='paires',trouver=options.jeu==='trouver',cle=trouver?'nombre':'taille';
      const possible=source().images.length;
      const grille=ouvrir('Taille du jeu',paires?'Choisis le nombre de cartes à poser.':trouver?'Choisis le nombre d’images affichées. Les plus grands nombres demandent un grand écran.':'Choisis le nombre d’images sur le plateau.');
      (trouver?plateaux:tailles).forEach(n=>{
        const total=paires?n*2:n,v=creerEl('span','mini-p');
        v.style.setProperty('--c',Math.ceil(Math.sqrt(total*1.2)));
        for(let i=0;i<total;i++)v.append(creerEl('i'));
        carte(grille,total+(paires?' cartes':' images'),()=>{
          options[cle]=n;garderOptions();distribuer();dialogue.close();
        },{actif:(trouver?partie.ordre.length:Math.min(options.taille,possible))===n,visuel:v}).disabled=trouver?disposer(n).t<34:n>possible;
      });
    }

    /* ---- Mes jeux ---- */

    function ecrire(liste,compteur=donnees.compteur){
      // Ne pas écraser une collection modifiée dans un autre onglet.
      const actuel=Memoire.lireObjet('paires-v1');
      if(JSON.stringify(actuel?.jeux||[])!==JSON.stringify(jeux))
        return 'Ta collection a changé. Recharge la page avant d’enregistrer.';
      if(!Memoire.ecrireObjet('paires-v1',{...donnees,jeux:liste,compteur}))
        return 'Enregistrement impossible dans ce navigateur.';
      jeux.splice(0,jeux.length,...liste);donnees.compteur=compteur;
      return '';
    }
    /* Une photo retirée de tous les jeux ne doit pas rester sur l'appareil. */
    function oublierPhotos(images){
      images.filter(im=>im.f&&!jeux.some(g=>g.images.some(x=>x.f===im.f))).forEach(im=>{
        photos.delete(im.f);
        rayon('readwrite',s=>s.delete(im.f)).catch(()=>{});
      });
    }
    function apercu(images){
      const v=creerEl('span','apercu-p');
      images.slice(0,4).forEach(im=>{const s=creerEl('span');dessinDe(im,s);v.append(s);});
      return v;
    }
    function galerie(){
      const grille=ouvrir('Mes jeux',jeux.length?'Tes jeux sont enregistrés dans ce navigateur sur cet appareil.':'Crée un jeu avec tes images : des pictogrammes ou tes photos.');
      jeux.forEach(g=>{
        const item=creerEl('div','creation-p');grille.append(item);
        carte(item,g.nom,()=>{choisir(g.id);dialogue.close();},
          {actif:options.theme===g.id,visuel:apercu(g.images),legende:g.images.length+' images'});
        const actions=creerEl('div','actions-p');item.append(actions);
        [['Modifier','crayon',()=>editer(g)],['Supprimer','effacer',()=>supprimer(g)]].forEach(([nom,picto,action])=>{
          const b=creerEl('button','bt');b.type='button';b.innerHTML=icone(picto);
          b.title=nom;b.setAttribute('aria-label',nom+' « '+g.nom+' »');b.onclick=action;actions.append(b);
        });
      });
      carte(grille,'Nouveau',()=>{
        if(jeux.length>=MAX_JEUX)corps.querySelector('.aide').textContent='Les 12 places sont prises. Supprime un jeu pour en créer un autre.';
        else editer();
      },{picto:'ajouter'});
    }
    function supprimer(g){
      const grille=ouvrir('Supprimer « '+g.nom+' » ?','Ce jeu et ses photos seront retirés de cet appareil.');
      carte(grille,'Conserver',galerie,{picto:'conserver'}).focus();
      carte(grille,'Supprimer',()=>{
        const erreur=ecrire(jeux.filter(x=>x!==g));
        if(erreur){corps.querySelector('.aide').textContent=erreur;return;}
        oublierPhotos(g.images);
        if(options.theme===g.id){options.theme='animaux';garderOptions();distribuer();}
        galerie();
      },{picto:'effacer'});
    }

    /* ---- Créer ou modifier un jeu ---- */

    const etatBrouillon=()=>JSON.stringify([brouillon.nom,brouillon.images]);
    function prevenirFermeture(e){e.preventDefault();e.returnValue=true;}
    function surveiller(){
      const change=brouillon&&etatBrouillon()!==brouillon.depart;
      global[change?'addEventListener':'removeEventListener']('beforeunload',prevenirFermeture);
      return change;
    }
    function editer(g){
      brouillon={id:g?g.id:'',nom:g?g.nom:'',images:g?g.images.map(im=>({...im})):[],onglet:'themes',theme:'animaux'};
      brouillon.depart=etatBrouillon();
      afficherEditeur();
    }
    function quitterEditeur(){brouillon=null;surveiller();}
    function afficherEditeur(){
      const b=brouillon,choisies=ouvrir(b.id?'Modifier le jeu':'Nouveau jeu','');
      const info=corps.querySelector('.aide');
      const dire=t=>{info.textContent=t;info.hidden=!t;if(t)info.scrollIntoView({block:'nearest'});};
      fermeture=()=>{
        if(!surveiller()){quitterEditeur();galerie();return;}
        const grille=ouvrir('Garder ce jeu ?','Veux-tu garder tes changements dans Mes jeux ?');
        grille.classList.add('destinations-p');
        fermeture=afficherEditeur;
        carte(grille,'Enregistrer dans Mes jeux',()=>afficherEditeur()(),{picto:'galerie'}).focus();
        carte(grille,'Continuer sans enregistrer',()=>{quitterEditeur();galerie();},{picto:'avant'});
      };

      const nom=creerEl('label','champ-p','Nom du jeu'),champ=creerEl('input');
      champ.value=b.nom;champ.maxLength=40;champ.autocomplete='off';champ.placeholder='Jeu '+(donnees.compteur||1);
      champ.oninput=()=>{b.nom=champ.value.trim();surveiller();};
      nom.append(champ);
      const titre=creerEl('h3');
      corps.insertBefore(nom,choisies);corps.insertBefore(titre,choisies);
      choisies.className='choisies-p';

      function montrer(){
        titre.textContent='Images choisies : '+b.images.length;
        choisies.textContent='';
        if(!b.images.length)choisies.append(creerEl('p','aide','Ajoute au moins deux images ci-dessous.'));
        b.images.forEach(im=>{
          const t=creerEl('div'),mot=creerEl('input'),x=creerEl('button','bt');
          dessinDe(im,t);
          mot.value=im.m;mot.maxLength=40;mot.placeholder='Mot';mot.autocomplete='off';
          mot.setAttribute('aria-label','Mot de l’image');
          mot.oninput=()=>{im.m=mot.value.trim();surveiller();};
          x.type='button';x.innerHTML=icone('fermer');x.setAttribute('aria-label','Retirer '+(im.m||'cette image'));
          x.onclick=()=>basculer(im);
          t.append(x,mot);choisies.append(t);
        });
        surveiller();
      }
      function basculer(im){
        const k=b.images.findIndex(x=>cleDe(x)===cleDe(im));
        if(k>=0)b.images.splice(k,1);
        else if(b.images.length>=MAX_IMAGES){dire('Un jeu contient au plus '+MAX_IMAGES+' images.');return;}
        else b.images.push({...im});
        dire('');montrer();marquer();
      }
      const marquer=()=>zone.querySelectorAll('[data-cle]').forEach(e=>e.setAttribute('aria-pressed',String(b.images.some(x=>String(cleDe(x))===e.dataset.cle))));
      function proposer(liste,parent){
        parent.textContent='';
        liste.forEach(im=>{
          const e=creerEl('button','bt');e.type='button';e.dataset.cle=cleDe(im);
          dessinDe(im,e).onerror=()=>e.remove();
          e.append(creerEl('span','',im.m));e.onclick=()=>basculer(im);parent.append(e);
        });
        marquer();
      }

      const onglets=creerEl('div','onglets-p'),zone=creerEl('div','ajout-p');
      onglets.setAttribute('role','group');onglets.setAttribute('aria-label','Ajouter des images');
      corps.append(onglets,zone);
      const vues={
        themes(){
          const liste=creerEl('select'),grille=creerEl('div','proposees-p');
          liste.setAttribute('aria-label','Thème');
          themes.forEach(t=>liste.add(new Option(t.nom,t.cle)));
          liste.value=b.theme;
          liste.onchange=()=>{b.theme=liste.value;proposer(themes.find(t=>t.cle===b.theme).images,grille);};
          zone.append(liste,grille);liste.onchange();
        },
        chercher(){
          const f=creerEl('form'),mot=creerEl('input'),ok=creerEl('button','bt'),note=creerEl('p','aide'),grille=creerEl('div','proposees-p');
          let demande=0;
          mot.type='search';mot.placeholder='Mot à chercher';mot.autocomplete='off';mot.enterKeyHint='search';
          mot.setAttribute('aria-label','Mot à chercher dans ARASAAC');
          ok.type='submit';ok.innerHTML=icone('chercher')+'<span>Chercher</span>';note.setAttribute('role','status');
          f.append(mot,ok);
          f.onsubmit=async e=>{
            e.preventDefault();
            const q=mot.value.trim(),numero=++demande;
            if(!q){mot.focus();return;}
            grille.textContent='';note.textContent='Recherche…';
            try{
              const r=await chercherPictos(q);
              if(numero!==demande)return;
              note.textContent=r.length?'Touche une image pour l’ajouter.':'Aucun résultat. Essaie un mot plus simple.';
              proposer(r,grille);
            }catch(err){if(numero===demande)note.textContent='ARASAAC indisponible. Réessaie avec une connexion Internet.';}
          };
          zone.append(creerEl('p','aide','Le mot recherché est envoyé à ARASAAC. Évite les noms et les adresses.'),f,note,grille);
        },
        photo(){
          const fichier=creerEl('input'),ok=creerEl('button','bt');
          fichier.type='file';fichier.accept='image/*';fichier.multiple=true;fichier.hidden=true;
          ok.type='button';ok.innerHTML=icone('photo')+'<span>Choisir des photos</span>';
          ok.onclick=()=>fichier.click();
          fichier.onchange=async()=>{
            const liste=[...fichier.files];fichier.value='';
            let rate=0;
            for(const f of liste){
              if(b.images.length>=MAX_IMAGES){dire('Un jeu contient au plus '+MAX_IMAGES+' images.');break;}
              try{
                const v=await reduire(f),cle='f'+Date.now().toString(36)+Math.random().toString(36).slice(2,8);
                photos.set(cle,v);b.images.push({f:cle,m:''});
              }catch(e){rate++;}
            }
            /* La fenêtre a pu se fermer pendant la lecture d'une grande photo. */
            if(brouillon!==b||!choisies.isConnected)return;
            montrer();
            if(rate)dire(rate>1?rate+' images n’ont pas pu être lues.':'Une image n’a pas pu être lue.');
          };
          zone.append(creerEl('p','aide','Tes photos restent sur cet appareil. Demande l’accord des personnes photographiées.'),ok,fichier);
        }
      };
      function montrerOnglet(focus){
        onglets.textContent='';zone.textContent='';
        [['themes','Thèmes','galerie'],['chercher','Chercher','chercher'],['photo','Photos','photo']].forEach(([cle,n,picto])=>{
          const e=carte(onglets,n,()=>{b.onglet=cle;montrerOnglet(true);},{actif:b.onglet===cle,picto});
          if(focus&&b.onglet===cle)e.focus();
        });
        vues[b.onglet]();
      }

      const ok=creerEl('button','btn extra-p');
      ok.type='button';ok.innerHTML=icone('conserver')+'Enregistrer';
      async function valider(){
        if(b.images.length<2){dire('Ajoute au moins deux images.');return;}
        ok.disabled=true;
        const ancien=jeux.find(g=>g.id===b.id),avant=ancien?ancien.images:[];
        const neuves=b.images.filter(im=>im.f&&!avant.some(x=>x.f===im.f));
        const g={id:b.id||'j'+Date.now().toString(36),nom:b.nom||'Jeu '+(donnees.compteur||1),images:b.images.map(im=>({...im}))};
        let erreur='';
        /* Les photos d'abord : un jeu enregistré ne doit jamais désigner
           une photo qui ne l'est pas. */
        try{
          if(neuves.length)await rayon('readwrite',s=>{let r;neuves.forEach(im=>{r=s.put(photos.get(im.f),im.f);});return r;});
        }catch(e){erreur='Les photos n’ont pas pu être enregistrées dans ce navigateur.';}
        if(!erreur){
          erreur=ecrire(ancien?jeux.map(x=>x===ancien?g:x):jeux.concat(g),(donnees.compteur||1)+(ancien?0:1));
          if(erreur&&neuves.length)rayon('readwrite',s=>{let r;neuves.forEach(im=>{r=s.delete(im.f);});return r;}).catch(()=>{});
        }
        ok.disabled=false;
        if(erreur){dire(erreur);return;}
        oublierPhotos(avant);
        quitterEditeur();choisir(g.id);
        if(dialogue.open)dialogue.close();
      }
      ok.onclick=valider;
      pied.insertBefore(ok,pied.firstChild);
      montrerOnglet();montrer();
      return valider;
    }

    function aide(){
      ouvrir('Jouer à Paires','Retrouve les images identiques, sans limite de temps.');
      for(const [picto,titre,texte] of [
        ['paires','Paires','Retourne deux cartes. Les mêmes images restent visibles. Sinon, regarde-les autant que tu veux, puis touche une carte.'],
        ['loto','Loto','Touche la pile pour tirer une carte. Glisse-la sur la même image, ou touche l’image.'],
        ['trouver','Trouver','Trois images sont à trouver sur le plateau. Commence par celle que tu veux et touche-la. Une nouvelle image prend sa place.'],
        ['grille','Repères','Dans Paires, toutes les cartes sont visibles. Dans Loto et Trouver, les bonnes images sont entourées.']]){
        const l=creerEl('div','geste-p'),v=creerEl('span'),p=creerEl('p');
        v.innerHTML=icone(picto);p.append(creerEl('strong','',titre),texte);l.append(v,p);corps.append(l);
      }
      for(const t of ['Choisis un thème et le nombre de cartes avec Taille. Mots affiche ou cache le nom des images.',
        'Dans Mes jeux, crée un jeu avec des pictogrammes ou tes photos. Il est enregistré dans ce navigateur.',
        'Les pictogrammes viennent d’ARASAAC et demandent une connexion Internet. Sans connexion, le mot remplace l’image.',
        'Au clavier, utilise les flèches pour changer de carte et Entrée pour la choisir.'])corps.append(creerEl('p','',t));
    }

    const actions={
      galerie,aide,fermer,nouveau:distribuer,taille:choisirTaille,
      paires:()=>jouer('paires'),loto:()=>jouer('loto'),trouver:()=>jouer('trouver'),
      mots:()=>{options.mots=!options.mots;garderOptions();mesurer();maj();},
      reperes:()=>{options.reperes=!options.reperes;garderOptions();maj();}
    };
    cadre.onclick=e=>{
      const b=e.target.closest('[data-action]');
      if(!b)return;
      terminerGlisse();
      /* Retoucher la façon de jouer en cours ne doit pas tout redistribuer. */
      if(b.dataset.action===partie.jeu)return;
      actions[b.dataset.action]();
    };

    const observation=global.ResizeObserver&&new ResizeObserver(()=>{terminerGlisse();mesurer();});
    if(observation)observation.observe(table);
    if(partie){construire();maj();mesurer();}else distribuer();
    return {statique:true,mesurer,arreter:()=>terminerGlisse(),detruire(){
      terminerGlisse();
      session={partie,options};
      global.removeEventListener('beforeunload',prevenirFermeture);
      if(observation)observation.disconnect();
    }};
  }
  global.Jeux.paires={nom:'Paires',reglages:[],description:'Retrouver les images identiques : paires, loto ou images à trouver',vignette,creer};
})(window);
