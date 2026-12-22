/* app.js — le cadre : le sélecteur de jeux, la boucle, le thème, et ce
   qui est commun à tous les jeux.

   Fun'On n'est pas « le jeu du métro », c'est l'application de jeux.
   Elle est à Fun'On ce que les trois jouets sont à Calm'On, et le métro
   n'en est que le premier. C'est pourquoi ce fichier existe dès la
   première version, avec un sélecteur qui ne contient qu'une vignette :
   un sélecteur ajouté après coup obligerait à tout réécrire.

   ---- Le contrat des jeux ----

   Chaque jeu se déclare dans le registre global Jeux, sous sa clé :

     nom          le libellé du sélecteur
     description  le nom accessible du jeu
     vignette(ctx, l, h)   dessine sa vignette, en pixels de canevas
     creer(hote)  -> une instance, qui expose :
         pas(dt)        avance la simulation d'un temps dt, en secondes
         dessiner()     dessine son image
         mesurer()      la place disponible a changé
         arreter()      fais taire ce qui sonne
         detruire()     facultatif : rends ce que tu as pris au document
         reseauChange() facultatif : le réseau a changé
         modeChange(m)  facultatif : le mode de conduite a changé

   Une différence assumée avec Calm'On, dont les trois jouets
   partageaient un seul canevas piloté par app.js : ici, c'est le JEU
   qui construit ce dont il a besoin dans l'élément qu'on lui donne.
   Le métro a un pare-brise, un plan et un tableau de bord fait de vrais
   boutons ; le jeu de briques a sa grille et sa palette. Imposer une
   forme unique coûterait plus cher que de donner une boîte vide.

   ---- Et ce qui ne change pas ----

   On ouvre toujours sur Dessin, comme Time'On ouvre sur son minuteur :
   même écran à chaque fois, et une feuille où le premier contact laisse
   déjà une trace. Ouvrir l'application ne doit pas commencer par un
   choix. Les autres jeux gardent leur place dans le sélecteur, et un
   lien direct (?jeu=metro) ouvre celui qu'il nomme. */
(function (global) {
  'use strict';

  function $(id) { return document.getElementById(id); }

  /* L'ordre du sélecteur, et il ne change jamais : même geste à chaque
     fois. Chaque jeu garde sa place. */
  var ORDRE = ['metro', 'briques', 'dessin', 'paires'];

  /* Le jeu d'ouverture est à part de l'ordre : le changer ne doit pas
     déplacer les boutons que l'on a appris à trouver. */
  var DEPART = 'dessin';

  var scene;
  var instance = null, cleCourante = '';
  var animation = 0, dernierTemps = 0;
  var enPause = false;
  var profondeurPause = 0;

  /* ============ Le rendu ============ */

  /* Un canevas plein écran rendu en 3× sur un téléphone, c'est neuf
     fois les pixels : c'est le premier tueur de performance, loin
     devant le reste. Et ici le tunnel est entièrement redessiné à
     chaque image. Deux suffit amplement. */
  function ratio() {
    return Math.min(2, global.devicePixelRatio || 1);
  }

  function ajuster() {
    if (instance) instance.mesurer();
  }

  /* ============ La boucle ============ */

  function image(t) {
    animation = requestAnimationFrame(image);

    var dt = (t - dernierTemps) / 1000;
    dernierTemps = t;
    if (!(dt > 0)) return;

    /* Un pas plafonné. Et c'est ici que Fun'On fait exactement
       L'INVERSE de Time'On, ce qu'il faut avoir en tête :

       un minuteur doit rattraper le temps perdu pendant que l'onglet
       était en arrière-plan — il se resynchronise sur l'horloge, sinon
       il ment. Une rame, non : rattraper trois secondes d'un coup la
       téléporterait au milieu de la station suivante. Elle reprend donc
       où elle en était, et le temps passé ailleurs n'a pas existé.

       Le plafond ci-dessous est le dernier filet : la mise en pause sur
       visibilitychange fait déjà le travail. */
    if (dt > 0.05) dt = 0.05;

    if (instance) {
      instance.pas(dt);
      instance.dessiner();
    }
  }

  function lancerBoucle() {
    if (animation || enPause || (instance && instance.statique)) return;
    dernierTemps = performance.now();
    animation = requestAnimationFrame(image);
  }

  function arreterBoucle() {
    if (animation) cancelAnimationFrame(animation);
    animation = 0;
  }

  /* On coupe tout quand l'onglet passe en arrière-plan : sinon la
     batterie se vide pour un tunnel que personne ne regarde.

     Les pauses se comptent plutôt que de se chevaucher : un panneau
     ouvert alors que la page passe en arrière-plan ne doit pas relancer
     la rame en se refermant. */
  function pause(oui) {
    profondeurPause += oui ? 1 : -1;
    if (profondeurPause < 0) profondeurPause = 0;

    var veut = profondeurPause > 0;
    if (veut === enPause) return;
    enPause = veut;

    if (enPause) {
      arreterBoucle();
      if (instance) instance.arreter();
      Son.suspendre();
    } else {
      if (Son.actif()) Son.reveiller();
      lancerBoucle();
    }
  }

  /* ============ Les jeux ============ */

  function choisir(cle, forcer) {
    if (!Jeux[cle]) cle = DEPART;
    if (cle === cleCourante && !forcer) return;

    if (instance) {
      instance.arreter();
      if (instance.detruire) instance.detruire();
    }
    arreterBoucle();
    cleCourante = cle;
    document.body.dataset.jeu = cle;
    document.querySelectorAll('[data-conduite]').forEach(function (e) { e.hidden = cle !== 'metro'; });
    instance = Jeux[cle].creer(scene);

    /* Les réglages propres à ce jeu-là, et eux seuls. Un jeu déclare ce
       qui le concerne ; le panneau masque le reste. Sans cela, le jour
       où un second jeu arrive, on proposerait de choisir la couleur des
       rames dans un jeu qui n'a pas de rames — et le panneau entier
       perdrait sa crédibilité. */
    Reglages.groupesDuJeu(Jeux[cle].reglages || []);

    var boutons = document.querySelectorAll('.jeu');
    for (var i = 0; i < boutons.length; i++) {
      boutons[i].setAttribute('aria-pressed', boutons[i].dataset.cle === cle ? 'true' : 'false');
    }

    lancerBoucle();
    ajuster();
  }

  function construireSelecteur() {
    var hote = $('jeux');
    hote.textContent = '';

    ORDRE.forEach(function (cle) {
      var jeu = Jeux[cle];
      if (!jeu) return;

      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'jeu';
      b.dataset.cle = cle;
      b.setAttribute('aria-pressed', 'false');

      /* Chaque vignette est dessinée par son jeu, et jamais ailleurs :
         aucune icône n'est téléchargée, et un deuxième jeu ne coûtera
         toujours qu'un fichier. */
      var cv = document.createElement('canvas');
      var taille = Math.round(32 * ratio());
      cv.width = taille; cv.height = taille;
      cv.setAttribute('aria-hidden', 'true');
      jeu.vignette(cv.getContext('2d'), taille, taille);
      b.appendChild(cv);

      var nom = document.createElement('span');
      nom.textContent = jeu.nom;
      b.appendChild(nom);

      b.addEventListener('click', function () { choisir(cle); });
      hote.appendChild(b);
    });
  }

  /* ============ Thème clair / sombre ============
     Par défaut on suit le réglage de l'appareil. Le bouton de l'en-tête
     est le geste rapide : il pose un choix explicite, qui l'emporte et
     qui est mémorisé. Le panneau des réglages, lui, sait aussi revenir
     à « comme l'appareil ». */

  function majBoutonTheme() {
    var clair = Reglages.themeActuel() === 'clair';
    $('icone-soleil').toggleAttribute('hidden', clair);    /* on montre l'icône du thème
                                            vers lequel on irait */
    $('icone-lune').toggleAttribute('hidden', !clair);
    $('btn-theme').setAttribute('aria-label',
      clair ? 'Passer en thème sombre' : 'Passer en thème clair');
  }

  /* ============ Plein écran ============
     Faire disparaître le navigateur change beaucoup l'expérience, et
     davantage encore pour un pare-brise. Mais requestFullscreen
     n'existe pas sur iPhone : Safari n'y autorise le plein écran que
     pour les vidéos, et document.fullscreenEnabled y renvoie false. On
     détecte donc, et on masque le bouton là où il ne marche pas plutôt
     que d'en livrer un sans effet. Le chemin de remplacement, là-bas,
     est « ajouter à l'écran d'accueil ». */

  function pleinEcranPossible() {
    return !!(document.fullscreenEnabled &&
      document.documentElement.requestFullscreen);
  }

  function majBoutonPlein() {
    var dedans = !!document.fullscreenElement;
    $('icone-plein').hidden = dedans;
    $('icone-reduit').hidden = !dedans;
    $('btn-plein').setAttribute('aria-label', dedans ? 'Quitter le plein écran' : 'Plein écran');
  }

  function basculerPlein() {
    try {
      if (document.fullscreenElement) document.exitFullscreen();
      else document.documentElement.requestFullscreen();
    } catch (e) {}
  }

  /* ============ Le bandeau de mémoire ============
     Les cinq applications de la suite partagent un seul localStorage et
     un seul quota. Si l'écriture échoue, le jeu continue — mais il le
     dit, parce que croire son réseau enregistré alors qu'il ne l'est
     pas serait la pire chose que cette application puisse faire. */

  function direMemoire(etat) {
    var bandeau = $('bandeau-memoire');
    if (etat === 'ok') { bandeau.hidden = true; return; }
    $('bandeau-texte').textContent = (etat === 'pleine')
      ? 'La mémoire de cet appareil est pleine : la dernière modification n’a pas pu être enregistrée. Le jeu continue, mais il oubliera en fermant.'
      : 'Cet appareil n’autorise pas l’enregistrement : le jeu marche, mais les changements seront perdus en fermant.';
    bandeau.hidden = false;
    ajuster();
  }

  /* On peut le masquer : il a dit ce qu'il avait à dire, et il reprend
     toute la largeur d'un écran de téléphone. Il reviendra à la
     prochaine écriture refusée. */
  function masquerBandeau() {
    $('bandeau-memoire').hidden = true;
    ajuster();
  }

  /* ============ Démarrage ============ */

  function demarrer() {
    scene = $('scene');

    Memoire.surEchec(direMemoire);
    Reseau.charger();
    Reglages.charger();
    majBoutonTheme();

    construireSelecteur();

    /* Un lien direct peut ouvrir un jeu. Sinon, commencer par Dessin. */
    const demandeJeu = new URLSearchParams(global.location.search).get('jeu');
    choisir(ORDRE.includes(demandeJeu) ? demandeJeu : DEPART, true);

    /* ResizeObserver plutôt que l'événement resize : il voit aussi le
       passage en plein écran, la rotation et l'apparition des barres
       système, que resize ne signale pas toujours. Et ici il compte
       double, puisque le plan passe du côté au-dessous. */
    if (global.ResizeObserver) {
      new ResizeObserver(function () { ajuster(); }).observe(scene);
    } else {
      global.addEventListener('resize', ajuster);
    }
    // Sur iPhone, les barres du navigateur changent encore après la rotation.
    // Recaler uniquement le jeu. Le zoom et les panneaux gardent leur défilement.
    var vue = global.visualViewport, demande = 0, finRotation;
    function recaler() {
      demande = 0;
      if (vue && Math.abs(vue.scale - 1) > 0.01) return;
      var h = Math.round(vue ? vue.height : global.innerHeight);
      if (h > 0) document.body.style.setProperty('--hauteur-visible', h + 'px');
      if (document.querySelector('dialog[open]')) return;
      if (global.scrollY || global.scrollX) global.scrollTo(0, 0);
      if (document.body.scrollTop) document.body.scrollTop = 0;
      if (!global.ResizeObserver) ajuster();
    }
    function planifier() {
      if (!demande) demande = requestAnimationFrame(recaler);
    }
    function rotation() {
      planifier();
      clearTimeout(finRotation);
      finRotation = setTimeout(planifier, 450);
    }
    global.addEventListener('orientationchange', rotation);
    global.addEventListener('resize', planifier);
    global.addEventListener('pageshow', planifier);
    if (vue) {
      vue.addEventListener('resize', planifier);
      vue.addEventListener('scroll', planifier);
    }
    document.addEventListener('close', rotation, true);
    planifier();

    /* « pause » compte les raisons de s'arrêter, et un compteur se
       nourrit de FRONTS, jamais d'états. Lui passer document.hidden tel
       quel était un défaut réel, et il se voyait : deux
       « visibilitychange » de suite annonçant la même chose — cela
       arrive, notamment dans une vue intégrée qui masque et réaffiche sa
       page — incrémentaient deux fois le compteur et ne le
       décrémentaient qu'une. La rame restait alors immobile pour
       toujours, sans la moindre erreur à lire nulle part.

       On ne transmet donc que les vrais changements. */
    var cachee = document.hidden;
    document.addEventListener('visibilitychange', function () {
      if (document.hidden === cachee) return;
      cachee = document.hidden;
      pause(cachee);
    });

    /* Le son ne démarre pas tout seul : un contexte audio créé sans
       geste de la personne reste endormi. Le premier contact avec la
       page, quel qu'il soit, est celui qui l'autorise. */
    /* Le son ne démarre pas tout seul, et la voix non plus : WebKit exige
       qu'un vrai geste ait amorcé la synthèse avant qu'elle puisse parler
       d'elle-même — or ici toutes les annonces partent d'elles-mêmes, en
       cours de trajet. Le premier contact avec la page, quel qu'il soit,
       est donc le seul moment où on peut les autoriser. */
    document.addEventListener('pointerdown', function () {
      if (Son.actif()) Son.reveiller();
      /* On amorce sur le RÉGLAGE, pas sur « une voix est-elle prête » :
         au premier contact, les voix du système ne sont pas toujours
         arrivées, et attendre qu'elles le soient ferait manquer le seul
         geste qu'iOS accepte. */
      if (cleCourante === 'metro' && Reglages.courant().annonces === 'voix') Voix.amorcer();
    }, { once: false, passive: true });

    $('bandeau-fermer').addEventListener('click', masquerBandeau);

    $('btn-theme').addEventListener('click', function () {
      Reglages.definirTheme(Reglages.themeActuel() === 'clair' ? 'sombre' : 'clair');
      majBoutonTheme();
    });

    if (pleinEcranPossible()) {
      $('btn-plein').hidden = false;
      majBoutonPlein();
      $('btn-plein').addEventListener('click', basculerPlein);
      document.addEventListener('fullscreenchange', function () {
        majBoutonPlein();
        /* La bascule redessine la page : on attend qu'elle soit posée
           avant de mesurer, sinon on mesure l'ancienne taille. */
        setTimeout(ajuster, 120);
      });
    }

    /* Les panneaux mettent le jeu en pause tant qu'ils sont ouverts :
       ils ne s'affichent jamais par-dessus une rame en marche, et on ne
       règle pas d'une main pendant qu'on conduit de l'autre. */
    $('suite-about').addEventListener('suite-open', function () { pause(true); });
    $('suite-about').addEventListener('close', function () { pause(false); });
    $('btn-reglages').addEventListener('click', function () {
      pause(true);
      Reglages.ouvrir();
    });

    ['panneau-reglages', 'panneau-trajet', 'panneau-editeur'].forEach(function (id) {
      $(id).addEventListener('close', function () { pause(false); });
    });

    var modeVu = Reglages.mode();
    Reglages.brancher(function () {
      majBoutonTheme();
      /* Le mode choisi dans le panneau est celui qu'on retrouve en
         ouvrant l'application — mais il serait absurde de le choisir
         ici et de ne pas le voir tout de suite.

         En revanche, on ne le pousse au jeu QUE s'il a changé : sans
         ce test, venir régler le son remettrait la rame en Promenade
         alors que la personne vient d'en prendre la main. */
      if (Reglages.mode() !== modeVu) {
        modeVu = Reglages.mode();
        if (instance && instance.modeChange) instance.modeChange(modeVu);
      }
    });

    Reseau.brancher(function () {
      if (instance && instance.reseauChange) instance.reseauChange();
    });

    lancerBoucle();
  }

  global.App = {
    ratio: ratio,
    pause: pause,
    ajuster: ajuster
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', demarrer);
  } else {
    demarrer();
  }
})(window);
