/* reglages.js — les réglages, communs à tous les jeux.

   Quatre, et pas davantage : le mode de conduite, le son, le mouvement,
   le thème. On les règle une fois, tranquillement, avant de tendre
   l'appareil — jamais pendant. C'est pourquoi app.js met le jeu en
   pause tant que ce panneau est ouvert.

   ---- Le mode de conduite, et pourquoi il est à part ----

   Le mode est le seul réglage qui se change aussi SANS passer par ici :
   poser le doigt sur le manipulateur en Promenade fait passer en
   Conduite immédiatement, et une flèche du clavier fait la même chose.
   C'est voulu, et c'est même le point le plus délicat de toute
   l'application.

   Fun'On s'ouvre en Promenade : personne ne doit buter sur la manette
   en arrivant. Mais le mode le plus accueillant est aussi celui qui
   cache la fonction centrale — si on ne découvre jamais qu'on peut
   conduire, l'application redevient une vidéo, et elle décrochera en
   cinq minutes comme tout le reste. Le geste naturel est donc le
   chemin : on prend la main en touchant la manette, pas en ouvrant un
   panneau.

   D'où la séparation, qui se lit dans la mémoire : « funon.mode » est
   le mode qu'on RETROUVE en ouvrant l'application, et seul ce panneau
   l'écrit. Le mode en cours, lui, vit dans le jeu et change sous les
   doigts sans rien enregistrer. Prendre la main doit pouvoir se
   regretter. */
(function (global) {
  'use strict';

  function $(id) { return document.getElementById(id); }

  var MODES = ['promenade', 'conduite', 'precision'];

  /* ---- Les valeurs de départ ----

     Le son démarre sur « doux » et les annonces sur « voix ». Un métro
     sans roulement ni nom de station annoncé n'est plus un métro, et le
     réglage qu'on ne découvre jamais est celui qui ne sert à rien :
     mieux vaut ouvrir avec le son et laisser l'éteindre que l'inverse.

     Ce n'est tenable que parce que rien ne se fait entendre avant que
     la personne ait touché la page : un contexte audio créé sans geste
     reste endormi, la synthèse vocale aussi, et app.js ne les réveille
     qu'au premier contact. Le chargement reste donc silencieux, quoi
     qu'il y ait ici. « Doux », de surcroît, c'est 0,38 avant un gain de
     sortie de 0,25 — de quoi s'entendre, pas de quoi surprendre — et
     deux touches suffisent à tout couper.

     Un réglage déjà enregistré l'emporte, toujours : qui a coupé le son
     une fois le retrouve coupé. */
  var reglages = {
    son: 'doux',
    annonces: 'voix',
    voixLocale: '',
    debit: 'normal',
    mouvement: 'normal',
    /* La couleur des rames est le PREMIER réglage qui n'appartient pas à
       toute l'application mais à un seul jeu. Il est ici quand même, et
       non dans le jeu, parce que c'est ici qu'on règle les choses une
       fois pour toutes avant de tendre l'appareil — et qu'un réglage
       caché dans un autre panneau ne se trouve pas.

       Le groupe est masqué quand le jeu affiché ne s'en sert pas : c'est
       app.js qui le dit, au moment où il change de jeu. Avec un seul
       jeu la question ne se pose pas encore, mais la mécanique est là
       pour le jour où elle se posera. */
    voyageurs: false,
    resonance: false,
    retroviseur: false,
    rame: 'bleu',
    theme: 'appareil'
  };

  var COULEURS_RAME = ['bleu', 'vert', 'rouge', 'jaune'];

  var modeInitial = 'promenade';   /* le mode par défaut, et c'est un choix */
  var auChangement = null;

  function mouvementReduitSysteme() {
    return !!(global.matchMedia &&
      global.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function valide(v, liste, defaut) {
    return liste.indexOf(v) >= 0 ? v : defaut;
  }

  function charger() {
    var garde = Memoire.lireObjet('reglages') || {};

    /* « Mouvement réduit » ne peut pas vouloir dire « enlève le
       mouvement » : un trajet est fait de mouvement, il ne resterait
       rien. On en fait donc un défaut, pas une interdiction — le
       réglage démarre sur « réduit », et la personne reste libre de le
       remonter. Un réglage déjà enregistré l'emporte : c'est un choix
       explicite, la préférence système ne l'est pas. */
    var mouvementDefaut = mouvementReduitSysteme() ? 'reduit' : 'normal';

    reglages.son       = valide(garde.son, ['eteint', 'doux', 'moyen'], 'doux');
    reglages.annonces  = valide(garde.annonces, ['eteintes', 'voix'], 'voix');
    reglages.voixLocale = typeof garde.voixLocale === 'string' ? garde.voixLocale : '';
    reglages.debit = valide(garde.debit, ['normal', 'pose'], 'normal');
    Voix.configurer(reglages.voixLocale, reglages.debit);
    reglages.mouvement = valide(garde.mouvement, ['normal', 'reduit'], mouvementDefaut);
    reglages.voyageurs = garde.voyageurs === true;
    reglages.resonance = garde.resonance === true;
    reglages.retroviseur = garde.retroviseur === true;
    reglages.rame      = valide(garde.rame, COULEURS_RAME, 'bleu');
    reglages.theme     = valide(garde.theme, ['appareil', 'clair', 'sombre'], 'appareil');

    modeInitial = valide(Memoire.lire('mode', ''), MODES, 'promenade');

    Son.regler(reglages.son);
    Voix.regler(reglages.annonces === 'voix');
    appliquerTheme(reglages.theme);
    return reglages;
  }

  function enregistrer() {
    Memoire.ecrireObjet('reglages', {
      son: reglages.son,
      annonces: reglages.annonces,
      voixLocale: reglages.voixLocale,
      debit: reglages.debit,
      mouvement: reglages.mouvement,
      voyageurs: reglages.voyageurs,
      resonance: reglages.resonance,
      retroviseur: reglages.retroviseur,
      rame: reglages.rame,
      theme: reglages.theme
    });
  }

  function courant() { return reglages; }
  function mouvementReduit() { return reglages.mouvement === 'reduit'; }

  /* Le mode trouvé en ouvrant l'application. Le jeu en fait son mode de
     départ, puis mène sa vie. */
  function mode() { return modeInitial; }

  function definirMode(m) {
    modeInitial = valide(m, MODES, 'promenade');
    Memoire.ecrire('mode', modeInitial);
  }

  /* ---- Le thème ----
     Trois états et non deux : « comme l'appareil » est le défaut, et il
     doit rester atteignable après coup — quelqu'un qui a essayé le
     thème clair une fois ne doit pas y être enfermé. Le bouton de
     l'en-tête, lui, ne fait que basculer entre clair et sombre : c'est
     le geste rapide, et il pose un choix explicite. */
  function themeActuel() {
    if (reglages.theme === 'clair' || reglages.theme === 'sombre') return reglages.theme;
    return (global.matchMedia && global.matchMedia('(prefers-color-scheme: light)').matches)
      ? 'clair' : 'sombre';
  }

  function appliquerTheme(choix) {
    reglages.theme = valide(choix, ['appareil', 'clair', 'sombre'], 'appareil');
    if (reglages.theme === 'appareil') delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = reglages.theme;

    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = themeActuel() === 'clair' ? '#EEF2F6' : '#1D2733';
  }

  function definirTheme(choix) {
    appliquerTheme(choix);
    enregistrer();
    cocher('theme', reglages.theme);
    if (auChangement) auChangement(reglages);
  }

  /* ---- Le panneau ---- */

  function cocher(nomGroupe, valeur) {
    var cases = document.querySelectorAll('input[name="' + nomGroupe + '"]');
    for (var i = 0; i < cases.length; i++) {
      cases[i].checked = (cases[i].value === valeur);
    }
  }

  function remplir() {
    cocher('mode', modeInitial);
    cocher('son', reglages.son);
    cocher('annonces', reglages.annonces);
    cocher('mouvement', reglages.mouvement);
    $('voyageurs').checked = reglages.voyageurs;
    $('resonance').checked = reglages.resonance;
    $('retroviseur').checked = reglages.retroviseur;
    cocher('rame', reglages.rame);
    cocher('theme', reglages.theme);

    remplirVoix();
  }

  function remplirVoix() {
    var options = Voix.liste(), possible = options.length > 0;
    var menu = $('voix-locale');
    menu.options.length = 0;
    if (possible) {
      menu.add(new Option('Automatique · ' + options[0].nom, ''));
      options.forEach(function (v) { menu.add(new Option(v.nom, v.id)); });
      menu.value = reglages.voixLocale;
      if (menu.selectedIndex === -1) menu.selectedIndex = 0;
    }
    $('debit-voix').value = reglages.debit;
    $('options-voix').hidden = !possible;
    $('annonces-absentes').hidden = possible;
    var cases = document.querySelectorAll('input[name="annonces"]');
    for (var i = 0; i < cases.length; i++) {
      cases[i].disabled = !possible && cases[i].value === 'voix';
    }
    cocher('annonces', possible ? reglages.annonces : 'eteintes');
  }

  function surChangement(e) {
    var cible = e.target;
    if (cible === $('voix-locale') || cible === $('debit-voix')) {
      Voix.taire();
      if (cible === $('voix-locale')) reglages.voixLocale = cible.value;
      else reglages.debit = cible.value;
      Voix.configurer(reglages.voixLocale, reglages.debit);
      enregistrer();
      return;
    }
    if (cible === $('voyageurs') || cible === $('resonance') || cible === $('retroviseur')) {
      reglages[cible.id] = cible.checked;
      enregistrer();
      return;
    }
    if (!cible || cible.tagName !== 'INPUT' || !cible.checked) return;

    if (cible.name === 'mode') {
      definirMode(cible.value);
    } else if (cible.name === 'son') {
      reglages.son = cible.value;
      /* Le geste qui coche « doux » est lui-même le geste qui autorise
         le son : c'est le bon moment pour réveiller le contexte audio. */
      Son.reveiller();
      Son.regler(reglages.son);
      enregistrer();
    } else if (cible.name === 'annonces') {
      reglages.annonces = cible.value;
      /* Le geste qui coche « voix » est un vrai geste de la personne :
         c'est le seul moment où iOS accepte qu'on amorce la synthèse. Les
         annonces, elles, partiront toutes seules en cours de trajet. */
      if (reglages.annonces === 'voix') Voix.amorcer();
      Voix.regler(reglages.annonces === 'voix');
      if (!Voix.enMarche()) Voix.taire();
      enregistrer();
    } else if (cible.name === 'mouvement') {
      reglages.mouvement = cible.value;
      enregistrer();
    } else if (cible.name === 'rame') {
      reglages.rame = cible.value;
      enregistrer();
    } else if (cible.name === 'theme') {
      appliquerTheme(cible.value);
      enregistrer();
    } else {
      return;
    }

    if (auChangement) auChangement(reglages);
  }

  /* Les groupes propres à un jeu. La liste est tenue ici et non dans le
     jeu : c'est le panneau qui sait ce qu'il contient. */
  var GROUPES_JEU = { briques: 'groupe-briques', station: 'groupe-station', rame: 'groupe-rame' };

  function groupesDuJeu(cles) {
    for (var k in GROUPES_JEU) {
      if (!Object.prototype.hasOwnProperty.call(GROUPES_JEU, k)) continue;
      var e = $(GROUPES_JEU[k]);
      if (e) e.hidden = !cles || cles.indexOf(k) < 0;
    }
  }

  function ouvrir() {
    remplir();
    $('panneau-reglages').showModal();
  }

  function brancher(quand) {
    auChangement = quand || null;

    var panneau = $('panneau-reglages');
    panneau.addEventListener('change', surChangement);

    $('btn-essai').addEventListener('click', function () {
      /* Si le son est éteint, l'essai ne doit pas le rallumer en
         douce : on n'a alors rien à faire entendre. */
      Son.reveiller();
      if (document.body.dataset.jeu === 'briques') Son.brique();
      else Son.essai();
    });

    Voix.auChangement(function () { if (panneau.open) remplirVoix(); });
    function arreterEssai() { if (panneau.open) Voix.taire(); }
    panneau.addEventListener('close', Voix.taire);
    document.addEventListener('visibilitychange', function () { if (document.hidden) arreterEssai(); });
    $('btn-essai-voix').addEventListener('click', function () {
      Voix.amorcer();
      Voix.prochaine('Fontaine-aux-Cerfs', true);
    });

    $('btn-fermer-reglages').addEventListener('click', function () { panneau.close(); });
  }

  global.Reglages = {
    charger: charger,
    courant: courant,
    mouvementReduit: mouvementReduit,
    mode: mode,
    definirMode: definirMode,
    themeActuel: themeActuel,
    definirTheme: definirTheme,
    /* Dire au panneau quels groupes concernent le jeu affiché. Un
       réglage qui ne sert à rien là où on est ne doit pas s'y
       proposer : il ferait douter de tous les autres. */
    groupesDuJeu: groupesDuJeu,
    brancher: brancher,
    ouvrir: ouvrir
  };
})(window);
