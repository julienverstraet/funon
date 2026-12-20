/* reseau.js — le réseau, et l'éditeur qui permet de le refaire.

   ---- Pourquoi il est inventé ----

   Les plans de métro réels sont protégés : le tracé, les couleurs
   officielles, la numérotation, la typographie, les pictogrammes de
   correspondance forment une œuvre graphique et une identité visuelle
   qui appartiennent à leur exploitant. En reproduire un défairait le
   travail de remise au propre des licences de la suite. La règle tient
   en une phrase : ne reproduire aucun réseau identifiable, ni par son
   tracé, ni par sa charte, ni par un enchaînement de stations qui le
   désignerait.

   Un nom de lieu pris isolément, lui, n'est pas protégeable — il est
   trop court pour relever du droit d'auteur. Si « Pont de Tuile »
   coïncide avec l'arrêt de tramway d'une ville quelconque, et avec les
   centaines d'arrêts que comptent les réseaux français c'est probable,
   cela n'a aucune conséquence. Vérifier les noms un par un serait une
   corvée sans objet.

   ---- Et la solution est meilleure que le problème ----

   Tout est modifiable : renommer une station, renommer une ligne,
   changer sa couleur, ajouter une station, en retirer une, changer
   l'ordre. Un réseau qu'on a nommé soi-même vaut mieux qu'une copie
   d'un vrai — et c'est précisément ce qui reste entre deux visites,
   donc la raison de revenir que Calm'On n'a pas.

   ---- Le modèle, et ce qu'il économise ----

   Une ligne est une LISTE ORDONNÉE DE NOMS. Rien d'autre : pas de
   coordonnées, pas de géométrie, pas de plan en deux dimensions.

   Deux conséquences, et les deux sont des cadeaux :

   - une station est identifiée par son nom, donc une CORRESPONDANCE est
     simplement un nom qui apparaît dans deux lignes. Renommer une
     station pour qu'elle porte le nom d'une station d'une autre ligne
     crée la correspondance, sans rien d'autre à faire. C'est dit dans
     l'éditeur, parce que personne ne le devinerait ;
   - le plan affiché est un plan de ligne — les stations dans l'ordre,
     comme la bande au-dessus des portes d'une rame — et non une carte.
     Il n'y a donc aucun tracé à inventer, et par construction aucun
     tracé à ressembler.

   Les distances entre stations ne sont pas stockées non plus : elles
   sont tirées des deux noms. Voir « longueur » plus bas. */
(function (global) {
  'use strict';

  function $(id) { return document.getElementById(id); }

  var MAX_NOM = 30;
  var MIN_STATIONS = 2;
  var MAX_STATIONS = 24;

  /* Huit couleurs franches. Elles ne servent JAMAIS seules à identifier
     une ligne : la lettre est affichée partout où la couleur l'est. Ici
     cela compte double, puisque les couleurs sont modifiables et que
     rien n'empêche d'en donner deux fois la même. */
  var COULEURS = [
    '#D64541', '#E07B2A', '#D4A017', '#3E9B57',
    '#2E9AA8', '#2E7BC4', '#7A5BC4', '#B8477F'
  ];

  /* Le réseau livré : trois lignes, vingt stations distinctes, trois
     correspondances qui se referment en triangle — de n'importe quelle
     ligne on atteint les deux autres. Les noms sont plausibles en
     français et ne désignent aucun réseau. */
  function livre() {
    return {
      lignes: [
        {
          lettre: 'A', nom: 'Ligne A', couleur: '#D64541',
          stations: ['Trois Pigeons', 'Clos Mûrier', 'Pont de Tuile',
                     'Halle aux Grains', 'Les Charbonniers',
                     'Fontaine-aux-Cerfs', 'Vieux Lavoir', 'Haute-Garenne']
        },
        {
          lettre: 'B', nom: 'Ligne B', couleur: '#2E7BC4',
          stations: ['Carrière Blanche', 'Les Quatre Vents', 'Pont de Tuile',
                     'Jardin des Sables', 'Marché Couvert', 'Côte Saint-Roch',
                     'Les Peupliers', 'Bois Joli']
        },
        {
          lettre: 'C', nom: 'Ligne C', couleur: '#D4A017',
          stations: ['Pré aux Ânes', 'Grange Rouge', 'Halle aux Grains',
                     'Marché Couvert', 'Rue des Teinturiers',
                     'Fort de la Motte', 'Écluse Neuve']
        }
      ]
    };
  }

  var reseau = livre();
  var auChangement = null;
  var ligneEditee = 0;

  /* ---- Lecture et écriture ----
     On relit la mémoire en se méfiant de tout : une version précédente,
     une mémoire modifiée à la main, un réseau tronqué par un quota
     atteint en plein milieu. Un réseau douteux est remplacé par celui
     d'origine plutôt que de faire planter le jeu au premier trajet. */

  function nettoyerNom(n) {
    return String(n == null ? '' : n).replace(/\s+/g, ' ').trim().slice(0, MAX_NOM);
  }

  function valider(brut) {
    if (!brut || !Array.isArray(brut.lignes) || !brut.lignes.length) return null;
    var sortie = [];
    for (var i = 0; i < brut.lignes.length && i < 8; i++) {
      var l = brut.lignes[i];
      if (!l || !Array.isArray(l.stations)) return null;

      var stations = [], vus = {};
      for (var j = 0; j < l.stations.length && stations.length < MAX_STATIONS; j++) {
        var nom = nettoyerNom(l.stations[j]);
        /* Deux fois le même nom sur une même ligne ferait un trajet qui
           revient sur lui-même : la deuxième occurrence est écartée. */
        if (!nom || vus[nom.toLowerCase()]) continue;
        vus[nom.toLowerCase()] = true;
        stations.push(nom);
      }
      if (stations.length < MIN_STATIONS) return null;

      var lettre = nettoyerNom(l.lettre).slice(0, 2).toUpperCase() ||
                   String.fromCharCode(65 + i);
      var couleur = /^#[0-9A-Fa-f]{6}$/.test(String(l.couleur))
                    ? String(l.couleur).toUpperCase()
                    : COULEURS[i % COULEURS.length];

      sortie.push({
        lettre: lettre,
        nom: nettoyerNom(l.nom) || ('Ligne ' + lettre),
        couleur: couleur,
        stations: stations
      });
    }
    return sortie.length ? { lignes: sortie } : null;
  }

  function charger() {
    reseau = valider(Memoire.lireObjet('reseau')) || livre();
    return reseau;
  }

  function enregistrer() {
    return Memoire.ecrireObjet('reseau', reseau);
  }

  function lignes() { return reseau.lignes; }
  function ligne(i) { return reseau.lignes[Math.max(0, Math.min(reseau.lignes.length - 1, i | 0))]; }

  function indexDeLigne(lettre) {
    for (var i = 0; i < reseau.lignes.length; i++) {
      if (reseau.lignes[i].lettre === lettre) return i;
    }
    return -1;
  }

  /* Les lignes qui desservent cette station, hors celle qu'on indique.
     C'est toute la définition d'une correspondance, et c'est là que se
     trouve la vraie décision du joueur : continuer, ou changer. */
  function correspondances(nomStation, sauf) {
    var sortie = [];
    for (var i = 0; i < reseau.lignes.length; i++) {
      if (i === sauf) continue;
      if (reseau.lignes[i].stations.indexOf(nomStation) >= 0) {
        sortie.push({ index: i, ligne: reseau.lignes[i] });
      }
    }
    return sortie;
  }

  /* ---- La longueur d'un inter-station ----
     Elle n'est pas stockée : elle est CALCULÉE à partir des deux noms.
     Un réseau n'a ainsi aucune donnée de géométrie à enregistrer, et
     surtout : la même paire de stations donne toujours la même
     distance, d'une visite à l'autre et d'un appareil à l'autre. Un
     trajet qu'on refait est le même trajet.

     Les deux noms sont triés avant d'être hachés, pour que A→B et B→A
     mesurent la même chose — une ligne parcourue à l'envers doit faire
     la même longueur. */
  function longueur(a, b) {
    var cle = (a < b ? a + '\u0000' + b : b + '\u0000' + a);
    var h = 2166136261;
    for (var i = 0; i < cle.length; i++) {
      h ^= cle.charCodeAt(i);
      h = (h * 16777619) >>> 0;
    }
    return 430 + (h % 471);          /* de 430 à 900 mètres */
  }

  /* Il y avait ici un « coteQuai » qui tirait du nom le côté du quai,
     pour qu'une station présente toujours le même. Il n'a plus d'objet :
     le tunnel porte deux voies et chaque station a un quai de chaque
     côté. Ce n'est pas une suppression par propreté — une fonction qui
     renvoie un côté là où les deux en sont un finirait par être relue
     comme si elle disait quelque chose. */

  /* Blanc ou presque noir sur une couleur de ligne. Les couleurs sont
     modifiables, donc le contraste du texte ne peut pas être décidé une
     fois pour toutes dans la feuille de style : il se calcule. */
  function surCouleur(hex) {
    var r = parseInt(hex.slice(1, 3), 16) / 255;
    var v = parseInt(hex.slice(3, 5), 16) / 255;
    var b = parseInt(hex.slice(5, 7), 16) / 255;
    function lin(c) { return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
    var L = 0.2126 * lin(r) + 0.7152 * lin(v) + 0.0722 * lin(b);
    /* Le seuil où le contraste avec le blanc rejoint celui avec le
       presque-noir. En dessous, le blanc gagne. */
    return L > 0.34 ? '#15202B' : '#FFFFFF';
  }

  /* La pastille d'une ligne : sa couleur ET sa lettre, jamais l'une
     sans l'autre. */
  function pastille(l) {
    var e = document.createElement('span');
    e.className = 'ligne-pastille';
    e.style.background = l.couleur;
    var encre = surCouleur(l.couleur);
    e.style.color = encre;
    e.style.textShadow = encre === '#FFFFFF' ? '0 1px 2px rgba(0,0,0,.45)' : 'none';
    e.textContent = l.lettre;
    return e;
  }

  /* ===================================================================
     L'éditeur
     =================================================================== */

  function icone(d) {
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    var p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('d', d);
    p.setAttribute('fill', 'none');
    p.setAttribute('stroke', 'currentColor');
    p.setAttribute('stroke-width', '2.3');
    p.setAttribute('stroke-linecap', 'round');
    p.setAttribute('stroke-linejoin', 'round');
    svg.appendChild(p);
    return svg;
  }

  var D_HAUT  = 'M12 19V6M6 12l6-6 6 6';
  var D_BAS   = 'M12 5v13M6 12l6 6 6-6';
  var D_OTER  = 'M6 6l12 12M18 6L6 18';
  var D_PLUS  = 'M12 5v14M5 12h14';

  function bouton(classe, titre, d, action) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = classe;
    b.title = titre;
    b.setAttribute('aria-label', titre);
    b.appendChild(icone(d));
    b.addEventListener('click', action);
    return b;
  }

  function changer() {
    enregistrer();
    if (auChangement) auChangement(reseau);
  }

  function construireOnglets() {
    var hote = $('editeur-lignes');
    hote.textContent = '';
    reseau.lignes.forEach(function (l, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'choix-item';
      b.setAttribute('aria-pressed', i === ligneEditee ? 'true' : 'false');
      b.appendChild(pastille(l));
      var t = document.createElement('span');
      t.textContent = l.nom;
      b.appendChild(t);
      b.addEventListener('click', function () {
        ligneEditee = i;
        construire();
        hote.children[i].focus({preventScroll:true});
      });
      hote.appendChild(b);
    });
  }

  function construireIdentite() {
    var l = ligne(ligneEditee);
    var hote = $('editeur-identite');
    hote.textContent = '';

    var rang = document.createElement('div');
    rang.className = 'station-rang';

    var nom = document.createElement('input');
    nom.type = 'text';
    nom.className = 'champ';
    nom.value = l.nom;
    nom.maxLength = MAX_NOM;
    nom.setAttribute('aria-label', 'Nom de la ligne');
    nom.addEventListener('change', function () {
      var v = nettoyerNom(nom.value);
      /* Un nom vide n'est pas une erreur à signaler : on remet
         simplement l'ancien. Rien ne doit jamais se perdre ici. */
      if (!v) { nom.value = l.nom; return; }
      l.nom = v;
      nom.value = v;
      construireOnglets();
      changer();
    });

    var lettre = document.createElement('input');
    lettre.type = 'text';
    lettre.className = 'champ court';
    lettre.value = l.lettre;
    lettre.maxLength = 2;
    lettre.setAttribute('aria-label', 'Lettre ou numéro de la ligne');
    lettre.addEventListener('change', function () {
      var v = nettoyerNom(lettre.value).slice(0, 2).toUpperCase();
      if (!v) { lettre.value = l.lettre; return; }
      l.lettre = v;
      lettre.value = v;
      construireOnglets();
      construire();
      changer();
    });

    rang.appendChild(nom);
    rang.appendChild(lettre);
    hote.appendChild(rang);

    var couleurs = document.createElement('div');
    couleurs.className = 'couleurs';
    var noms = ['Rouge', 'Orange', 'Jaune', 'Vert', 'Turquoise', 'Bleu', 'Violet', 'Rose'];
    COULEURS.forEach(function (c, i) {
      var label = document.createElement('label');
      var r = document.createElement('input');
      r.type = 'radio';
      r.name = 'couleur-ligne';
      r.setAttribute('aria-label', noms[i]);
      r.value = c;
      r.checked = (c === l.couleur);
      r.addEventListener('change', function () {
        if (!r.checked) return;
        l.couleur = c;
        construireOnglets();
        changer();
      });
      var s = document.createElement('span');
      s.style.background = c;
      var encre = surCouleur(c);
      s.style.color = encre;
      s.style.textShadow = encre === '#FFFFFF' ? '0 1px 2px rgba(0,0,0,.45)' : 'none';
      s.title = noms[i];
      s.setAttribute('aria-hidden', 'true');
      label.appendChild(r);
      label.appendChild(s);
      couleurs.appendChild(label);
    });
    hote.appendChild(couleurs);
  }

  function construireStations() {
    var l = ligne(ligneEditee);
    var hote = $('editeur-stations');
    hote.textContent = '';

    l.stations.forEach(function (nom, i) {
      var rang = document.createElement('div');
      rang.className = 'station-rang';

      var numero = document.createElement('span');
      numero.className = 'rang';
      numero.textContent = (i + 1);
      rang.appendChild(numero);

      var champ = document.createElement('input');
      champ.type = 'text';
      champ.className = 'champ';
      champ.value = nom;
      champ.maxLength = MAX_NOM;
      champ.setAttribute('aria-label', 'Station ' + (i + 1));
      champ.addEventListener('change', function () {
        var v = nettoyerNom(champ.value);
        if (!v) { champ.value = l.stations[i]; return; }
        /* Le même nom deux fois sur une ligne ferait un trajet qui
           repasse par lui-même. Sur une AUTRE ligne, au contraire, c'est
           exactement comme ça qu'on fabrique une correspondance. */
        for (var k = 0; k < l.stations.length; k++) {
          if (k !== i && l.stations[k].toLowerCase() === v.toLowerCase()) {
            champ.value = l.stations[i];
            return;
          }
        }
        l.stations[i] = v;
        construireStations();
        changer();
      });
      rang.appendChild(champ);

      rang.appendChild(bouton('mini', 'Monter ' + nom, D_HAUT, function () {
        if (i === 0) return;
        var t = l.stations[i - 1]; l.stations[i - 1] = l.stations[i]; l.stations[i] = t;
        construireStations();
        changer();
      }));
      rang.lastChild.disabled = (i === 0);

      rang.appendChild(bouton('mini', 'Descendre ' + nom, D_BAS, function () {
        if (i >= l.stations.length - 1) return;
        var t = l.stations[i + 1]; l.stations[i + 1] = l.stations[i]; l.stations[i] = t;
        construireStations();
        changer();
      }));
      rang.lastChild.disabled = (i >= l.stations.length - 1);

      rang.appendChild(bouton('mini', 'Retirer ' + nom, D_OTER, function () {
        if (l.stations.length <= MIN_STATIONS) return;
        l.stations.splice(i, 1);
        construireStations();
        changer();
      }));
      rang.lastChild.disabled = (l.stations.length <= MIN_STATIONS);

      hote.appendChild(rang);

      /* Les correspondances sont montrées, pas déclarées : elles
         naissent du nom. C'est la seule façon de rendre la règle
         visible sans l'expliquer deux fois. */
      var autres = correspondances(nom, ligneEditee);
      if (autres.length) {
        var note = document.createElement('p');
        note.className = 'corresp';
        note.appendChild(document.createTextNode('correspondance '));
        autres.forEach(function (a) {
          note.appendChild(pastille(a.ligne));
          note.appendChild(document.createTextNode(' '));
        });
        hote.appendChild(note);
      }
    });

    var ajouter = document.createElement('button');
    ajouter.type = 'button';
    ajouter.className = 'btn petit';
    ajouter.appendChild(icone(D_PLUS));
    ajouter.firstChild.classList.add('ico');
    ajouter.appendChild(document.createTextNode('Ajouter une station'));
    ajouter.disabled = (l.stations.length >= MAX_STATIONS);
    ajouter.addEventListener('click', function () {
      if (l.stations.length >= MAX_STATIONS) return;
      var base = 'Nouvelle station', n = base, k = 2;
      while (l.stations.indexOf(n) >= 0) { n = base + ' ' + k; k++; }
      l.stations.push(n);
      construireStations();
      changer();
      /* Le champ s'ouvre prêt à être renommé : on vient d'ajouter une
         station pour lui donner un nom, pas pour la laisser ainsi. */
      var champs = $('editeur-stations').querySelectorAll('input.champ');
      var dernier = champs[champs.length - 1];
      if (dernier) { dernier.focus(); dernier.select(); }
    });
    hote.appendChild(ajouter);
  }

  function construire() {
    if (ligneEditee >= reseau.lignes.length) ligneEditee = 0;
    construireOnglets();
    construireIdentite();
    construireStations();
  }

  function ouvrir(index) {
    if (reseau.lignes[index]) ligneEditee = index;
    construire();
    $('panneau-editeur').querySelector('.panneau-corps').scrollTop = 0;
    $('panneau-editeur').showModal();
  }

  function brancher(quand) {
    auChangement = quand || null;

    $('btn-reseau-livre').addEventListener('click', function () {
      /* Revenir au réseau livré efface un travail : on demande. C'est
         la seule confirmation de toute l'application, et elle est là
         parce que c'est la seule action qui détruise quelque chose. */
      if (!global.confirm('Remplacer votre réseau par celui d\u2019origine ?')) return;
      reseau = livre();
      ligneEditee = 0;
      construire();
      changer();
    });

    $('btn-fermer-editeur').addEventListener('click', function () {
      $('panneau-editeur').close();
    });
  }

  global.Reseau = {
    charger: charger,
    enregistrer: enregistrer,
    lignes: lignes,
    ligne: ligne,
    indexDeLigne: indexDeLigne,
    correspondances: correspondances,
    longueur: longueur,
    surCouleur: surCouleur,
    pastille: pastille,
    brancher: brancher,
    ouvrir: ouvrir
  };
})(window);
