/* metro.js — conduire une rame sur le réseau.

   Le premier jeu de Fun'On, et celui qui porte le raisonnement de toute
   l'application. Calm'On a été testé : ses jouets intriguent cinq
   minutes puis relâchent, parce qu'ils n'ont ni but, ni progression, ni
   mémoire. Ce jeu-ci a les trois — arriver au terminus, voir qu'il
   reste n stations, retrouver le réseau qu'on a nommé.

   ---- La règle qui commande tout le reste ----

   ON NE PEUT PAS PERDRE. Ni score, ni chronomètre, ni échec, ni message
   d'erreur. C'est ce qui sépare ce jeu de tous les jeux de métro
   existants, et c'est la propriété qu'il ne faut jamais négocier « pour
   ajouter un peu d'enjeu ». Elle se lit partout dans ce fichier :

   - les portes s'ouvrent même mal arrêté. La précision se récompense
     — un voyant, et le repère qui change de couleur — elle ne se
     sanctionne jamais ;
   - dépasser une limitation ne fait qu'allumer un voyant ;
   - on ne peut pas tamponner le heurtoir : le frein d'arrivée reprend
     la main dans les derniers mètres du terminus, et il le dit ;
   - rien ne se déverrouille, rien ne se gagne.

   ---- Et la main sur la rame ----

   Si on regarde seulement le train passer, c'est une vidéo, et ça
   décrochera en cinq minutes pour la même raison que les bulles. D'où
   le manipulateur, et d'où le soin apporté au §8 du cahier des charges :
   le mode d'accueil est Promenade, donc le mode d'accueil est aussi
   celui qui pourrait cacher la fonction centrale. La manette reste donc
   visible, elle bouge toute seule en Promenade — on voit ce qu'elle
   fait — et la toucher prend la main sans rien à confirmer.

   ---- Ce que ce fichier contient ----

   Tout le jeu, et lui seul : app.js ne sait rien du métro. C'est ce qui
   fera que le jeu de briques ne coûtera qu'un fichier de plus. */
(function (global) {
  'use strict';

  var Jeux = global.Jeux = global.Jeux || {};

  /* ============ La rame et la voie ============
     Des valeurs de métro, pas de TGV : une rame urbaine accélère autour
     de 1 m/s², freine un peu plus fort, et plafonne vers 70 km/h. */

  var VMAX      = 19.4;   /* m/s, soit 70 km/h */
  var VMAX_PROM = 16.7;   /* 60 km/h : la Promenade ne court pas */
  var ACC       = 1.10;   /* m/s² à plein cran de traction */
  var FREIN     = 1.35;   /* m/s² à plein cran de freinage */
  var CRANS     = 4;      /* crans de chaque côté du point mort */

  var QUAI      = 106;    /* longueur d'un quai, en mètres */
  /* Le nez s'arrête à vingt-deux mètres du bout du quai. Une rame
     réelle s'avance davantage, mais ces vingt-deux mètres sont ce qui
     reste de quai DEVANT le pare-brise une fois arrêté : sans eux, on
     s'immobilise face à un tunnel noir et le nom de la station n'est
     plus nulle part dans la vue. */
  var MARGE_NEZ = 22;
  var DEPART_QUAI = QUAI - MARGE_NEZ;   /* du repère au début du quai */
  var APRES_QUAI = 48;    /* au-delà, le quai est derrière nous */

  var TOLERANCE = { promenade: 14, conduite: 12, precision: 3 };
  var DECEL_AUTO = 0.78;  /* le freinage que la Promenade s'impose */

  var PORTES_DUREE = 1.3; /* secondes, ouverture comme fermeture */

  /* ---- L'avertissement de fermeture ----
     Les portes ne se ferment pas sur l'appui : une sonnerie prévient
     pendant cinq secondes, une note par seconde, et le bouton bat au même
     rythme. C'est ce que fait un vrai métro, et ici cela sert deux choses
     de plus — on entend que quelque chose arrive avant de le voir, et on a
     le temps de changer d'avis, puisque appuyer de nouveau pendant
     l'avertissement rouvre au lieu de fermer.

     Une note par seconde, donc un battement à 1 Hz : très loin des trois
     éclats par seconde du seuil photosensible, pour le son comme pour le
     clignotement du bouton. */
  var PORTES_AVERTISSEMENT = 5;
  var PORTES_BATTEMENT = 1;

  /* ---- La desserte d'un quai, en Promenade ----

     Les portes s'ouvrent D'ELLES-MÊMES. La première version ne le
     faisait pas, et c'était un trou : une Promenade entière ne montrait
     jamais la seule chose qu'on fasse vraiment à une station. La rame
     s'arrêtait portes closes, attendait six secondes et repartait — ni
     sonnerie, ni souffle d'air, ni personne qui descend.

     Quatre temps, dans cet ordre : la rame se pose, les portes
     s'ouvrent, elles restent ouvertes le temps qu'on descende, la
     sonnerie prévient et elles se referment, puis la rame repart.

     Le temps d'arrêt est désormais celui des PORTES OUVERTES, et non
     plus celui d'une rame immobile toutes portes closes : c'est ce
     qu'est un temps d'arrêt. */
  var POSE_QUAI = 1.5;    /* arrêtée, avant que les portes ne s'ouvrent */
  var ATTENTE_QUAI = 6;   /* portes ouvertes : le temps qu'on descende */
  /* À une correspondance, bien plus long. C'est là que se trouve la
     seule vraie décision du jeu — changer de ligne ou continuer — et
     six secondes ne suffisent pas à lire deux noms de terminus, à se
     décider et à appuyer. Repartir avant que la personne ait choisi
     revient à ne pas lui avoir proposé. */
  var ATTENTE_CORRESP = 15;
  var REPRISE_QUAI = 1.4; /* portes refermées, avant de repartir */
  var ATTENTE_TERMINUS = 6;

  /* ============ Le tunnel ============

     ---- Deux voies, et pourquoi la cabine n'est pas au milieu ----

     La première version avait un tube à voie unique, avec un quai d'un
     seul côté qui changeait de station en station. C'était faux de deux
     manières : un métro a deux voies, et un voyageur sur le quai d'en
     face fait partie de ce qu'on voit par le pare-brise.

     Le tunnel porte donc les deux voies. Les métros français roulent à
     DROITE — c'est l'inverse des lignes SNCF, héritées des Anglais — donc
     la voie d'en face est à notre gauche, et notre quai à notre droite.
     Rien ne varie d'une station à l'autre : ce qui change de côté, c'est
     le trajet quand il repart dans l'autre sens, et la rame est alors sur
     l'autre voie, ce qui revient au même dessin.

     La cabine reste à l'origine (X = 0), sur l'axe de NOTRE voie : c'est
     la seule façon de garder une projection simple. L'axe du tube, lui,
     est décalé à gauche, donc la voûte n'est pas centrée sur l'écran de
     près — elle s'y recentre avec la distance, exactement comme pour un
     vrai conducteur assis d'un côté. */

  var W   = 2.45;   /* du centre d'une voie à son piédroit, mètres */
  var ENTREVOIE = 3.15;        /* d'un axe de voie à l'autre */
  var XD  = W;                 /* le piédroit de droite : notre côté */
  var XG  = -(ENTREVOIE + W);  /* celui de gauche, derrière l'autre voie */
  var XC  = -ENTREVOIE / 2;    /* l'axe du tube, entre les deux voies */
  var RX  = (XD - XG) / 2;     /* sa demi-largeur */
  var HM  = 2.62;   /* hauteur des piédroits : au-dessus, la voûte */
  var HV  = 4.30;   /* hauteur de la clé de voûte */
  var HQ  = 1.05;   /* hauteur du quai au-dessus du rail */
  var HQT = 2.62;   /* hauteur de l'ouverture sur le quai */
  var PQ  = 4.40;   /* profondeur du quai */
  var VOIE = 0.7175;/* demi-écartement des rails */

  var OEIL = 2.05;  /* hauteur de l'œil du conducteur */
  var PRES = 1.25;  /* plan rapproché : en deçà, on ne projette pas */

  var ECART_VOUSSOIR = 9;    /* les anneaux du tunnel */
  var ECART_TRAVERSE = 2.4;  /* les traverses sous les rails */

  /* ---- Les lampes de service, et le seul vrai danger de ce jeu ----

     Des lampes qui défilent, c'est un clignotement. Au-delà de trois
     éclats par seconde on entre dans le seuil photosensible de la règle
     WCAG 2.3.1, avec un risque réel de crise.

     Le piège : un espacement qui va très bien à 20 km/h devient
     dangereux à 70. Un espacement fixe en mètres NE SUFFIT DONC PAS à
     garantir quoi que ce soit — il faut raisonner en temps.

     Deux garde-fous, et les deux comptent :

     - le plancher en mètres borne le cas le plus rapide. À 19,4 m/s et
       22 m d'écart, cela fait 0,88 éclat par seconde, très en dessous
       du seuil ;
     - l'écart visé est en TEMPS : la rame ne doit pas croiser deux
       lampes à moins de 1,1 s d'intervalle. Aujourd'hui, c'est le
       plancher qui mord, parce que la vitesse maximale est basse. Mais
       le jour où quelqu'un montera VMAX, c'est ce terme-là qui tiendra
       tout seul. Il n'est pas décoratif : il est là pour la version
       qu'on n'a pas encore écrite.

     À vérifier en comptant, jamais à l'œil. */
  var LAMPE_ECART_S = 1.1;
  var LAMPE_ECART_M = 22;
  var LAMPE_HAUTEUR = 2.30;

  /* La portée des phares, par position. Éclairer plus loin est la seule
     vraie différence qu'ils font, et elle se voit tout de suite. */
  var PORTEE = [52, 92, 148];

  /* ============ La rame d'en face ============

     ---- La règle, puisqu'il fallait en choisir une ----

     Deux possibilités se valaient : faire passer une rame à intervalles
     réguliers, ou lui donner sa propre petite conduite. C'est la seconde
     qui est retenue, et pour une raison précise : une rame qui ne fait
     que filer dans le tunnel ne se voit jamais. Elle passe en deux
     secondes, de nuit, et on n'en garde rien. Une rame qui S'ARRÊTE aux
     stations se voit arrêtée, éclairée, desservant son quai, de l'autre
     côté des voies — et c'est là qu'on la regarde vraiment.

     Elle dessert donc toutes les stations, comme la nôtre, avec la même
     courbe de freinage. Cela coûte une vingtaine de lignes de conduite
     automatique, et cela donne en prime des croisements à des endroits
     variés au lieu d'un croisement toujours au même tiers du tunnel.

     Une seule à la fois : deux rames en vue coûteraient le double et ne
     se verraient pas mieux. Elle naît loin devant, bien au-delà de ce
     que les phares atteignent — personne ne doit la voir apparaître —
     puis elle vient à nous, et elle est oubliée dès qu'elle est passée.

     ---- Les teintes ----

     Les feux d'une rame croisée sont bleu azur ou rose violet, À TOUR DE
     RÔLE et non au hasard : une alternance se remarque, un tirage au sort
     donne deux fois la même couleur une fois sur deux et ne se lit plus
     comme une intention. */
  var LONG_VOITURE = 16.4;   /* une voiture, mètres */
  var VOITURES = 5;
  var LONG_RAME = LONG_VOITURE * VOITURES;
  var LARG_RAME = 1.30;      /* demi-largeur de caisse */
  var BAS_RAME = 0.42;       /* le bas de la caisse au-dessus du rail */
  var HAUT_RAME = 3.05;      /* le pavillon */
  var VMAX_CROISE = 15.5;    /* 56 km/h : elle non plus ne court pas */
  var DECEL_CROISE = 0.85;
  var ARRET_CROISE = 7;      /* son temps d'arrêt à quai */
  /* L'attente avant la suivante. Mesuré en jeu, cela donne un croisement
     toutes les cinquante à soixante-dix secondes : à peu près un par
     interstation, puisqu'elle s'arrête aux mêmes quais que nous et que
     ce sont ses arrêts, et non cette attente, qui font l'essentiel du
     délai. */
  var REPOS_CROISE = [8, 26];
  var LOIN_CROISE = 430;     /* où elle naît, devant nous */

  /* ---- La livrée des rames ----

     Deux bandeaux et la face avant, le reste de la caisse restant gris.
     C'est la demande, et c'est aussi ce qui marche : une rame
     entièrement colorée écraserait le tunnel, qui est la chose qu'on
     regarde — et le gris de la tôle est ce qui fait qu'on lit « métro »
     plutôt que « jouet ».

     Les teintes sont pastel ET elles passent quand même par la lumière
     du tunnel, comme tout le reste : à quatre-vingts mètres, un bandeau
     bleu pastel est un bandeau gris sombre, et il ne s'éclaire qu'en
     approchant. C'est ce qui l'empêche de flotter devant la scène.

     Le filet est une teinte plus claire de la même famille, posée en
     bordure du bandeau : sans lui, une bande de couleur sur du gris
     reste un aplat ; avec lui, elle devient une bande PEINTE, avec son
     épaisseur. Deux quadrilatères au lieu d'un, pour tout le train. */
  var LIVREES = {
    bleu:  { bande: [156, 196, 228], filet: [201, 223, 241] },
    vert:  { bande: [166, 210, 178], filet: [207, 230, 214] },
    rouge: { bande: [230, 171, 171], filet: [242, 208, 208] },
    jaune: { bande: [232, 219, 158], filet: [243, 235, 201] }
  };

  /* Le feu, son halo, et la vitre : la même teinte décline les trois,
     sinon les feux ont une couleur et la rame une autre.

     Le CŒUR du feu est teinté, et c'est la correction qui compte : un
     cœur blanc cerné d'un halo coloré se lit comme une lampe blanche de
     plus dès qu'il devient petit — et à deux cents mètres, le cœur est
     tout ce qui reste. La couleur doit être dans le point lui-même, pas
     seulement autour. Les halos, eux, sont remontés en saturation :
     teintés plus franchement, ils ne se confondent plus avec le jaune
     des lampes de service du tunnel. */
  var TEINTES = [
    { feu: '#7FCCFF', halo: '58,172,255', vitre: '198,230,255' },
    { feu: '#EE8CFF', halo: '222,94,255', vitre: '240,208,255' }
  ];

  /* Le découpage d'un flanc de voiture, en fractions de sa longueur :
     trois portes, et les quatre baies entre elles. Des fractions et non
     des mètres, pour qu'allonger une voiture ne déplace rien d'autre.
     Calculé une fois — c'est une constante, et la recalculer vingt-cinq
     fois par image ferait travailler le ramasse-miettes pour rien. */
  var PORTES_V = [0.18, 0.50, 0.82];
  var DEMI_PORTE = 0.043;
  var BAIES = (function () {
    var b = [0.045];
    for (var i = 0; i < PORTES_V.length; i++) {
      b.push(PORTES_V[i] - DEMI_PORTE);
      b.push(PORTES_V[i] + DEMI_PORTE);
    }
    b.push(0.955);
    return b;
  })();

  function borne(v, a, b) { return v < a ? a : (v > b ? b : v); }

  /* ============ La vignette du sélecteur ============
     Dessinée par le jeu lui-même, comme les jouets de Calm'On dessinent
     les leurs : aucune icône n'est téléchargée, et un deuxième jeu
     n'aura rien à déclarer ailleurs. */
  function vignette(c, l, h) {
    c.clearRect(0, 0, l, h);
    c.fillStyle = '#121A24';
    c.fillRect(0, 0, l, h);

    var cx = l / 2, cy = h * 0.52;
    var Yf = cy + h * 0.02;          /* la hauteur des feux */

    /* Trois anneaux de tunnel, le plus proche en premier.

       La première version les traçait fins et presque transparents, et
       la vignette paraissait éteinte. Elle est dessinée dans un carré de
       trente-deux pixels de côté : à cette taille, un trait d'un pixel à
       seize pour cent d'opacité ne se voit tout bonnement pas. Les
       traits sont donc épais et clairs, et le plus proche est le plus
       net — c'est lui que le phare éclaire. */
    for (var i = 3; i >= 1; i--) {
      var k = i / 3;
      var ww = l * 0.42 * k, hh = h * 0.35 * k;
      c.strokeStyle = 'rgba(208,224,246,' + (0.34 + 0.44 * k) + ')';
      c.lineWidth = Math.max(1.5, l * 0.055 * k);
      c.beginPath();
      c.moveTo(cx - ww, cy + hh);
      c.lineTo(cx - ww, cy - hh * 0.25);
      c.quadraticCurveTo(cx, cy - hh * 1.25, cx + ww, cy - hh * 0.25);
      c.lineTo(cx + ww, cy + hh);
      c.stroke();
    }

    /* Les rails, aussi épais que l'anneau le plus proche : ils partent
       du bas de l'image, donc de l'endroit le plus éclairé. */
    c.strokeStyle = 'rgba(198,212,234,.88)';
    c.lineWidth = Math.max(1.5, l * 0.050);
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(cx - l * 0.30, h); c.lineTo(cx - l * 0.035, Yf + h * 0.05);
    c.moveTo(cx + l * 0.30, h); c.lineTo(cx + l * 0.035, Yf + h * 0.05);
    c.stroke();

    /* Le halo : c'est lui qui fait d'une tache claire une lumière. */
    var g = c.createRadialGradient(cx, Yf, 0, cx, Yf, l * 0.30);
    g.addColorStop(0, 'rgba(255,226,170,.60)');
    g.addColorStop(0.5, 'rgba(255,212,140,.22)');
    g.addColorStop(1, 'rgba(255,200,120,0)');
    c.fillStyle = g;
    c.beginPath();
    c.arc(cx, Yf, l * 0.30, 0, 6.2832);
    c.fill();

    c.fillStyle = '#FFEFD2';
    for (var s = -1; s <= 1; s += 2) {
      c.beginPath();
      c.arc(cx + s * l * 0.090, Yf, l * 0.068, 0, 6.2832);
      c.fill();
    }
  }

  /* ============ Le jeu ============ */

  /* ============ La matière ============

     Jusqu'ici, chaque surface du tunnel était un aplat : une couleur,
     multipliée par la distance. C'est juste, c'est rapide, et c'est
     exactement ce qui faisait « dessin vectoriel » plutôt que
     « tunnel ». Ce qui manquait n'était pas de la géométrie — il y en a
     déjà beaucoup — mais deux choses qu'un aplat ne sait pas dire : la
     matière, et la forme de la lumière.

     ---- Pourquoi rien, ici, n'est une image ----

     La tentation, pour texturer, c'est d'embarquer une image — un SVG
     en base64, par exemple. Trois raisons de ne pas le faire, écrites
     ici parce que la tentation reviendra :

     1. Le canevas 2D ne sait pas poser une image en perspective.
        drawImage est affine ; une paroi vue en fuite est une
        homographie. C'est le mur sur lequel on a déjà buté pour le nom
        des stations peint sur le quai, qu'il a fallu écrire lettre par
        lettre.

     2. Tout ici est multiplié par lumiere(distance) : la même paroi
        passe de cent pour cent à cinq en deux cents mètres. Une image
        doit être reteintée à chaque tranche ; du code qui dessine n'a
        qu'un nombre à changer.

     3. Le poids. L'application entière fait deux cent soixante-dix
        kilo-octets. Une seule texture de béton en base64 en coûterait
        la moitié à elle seule, et le base64 ajoute un tiers par-dessus.
        Ce qui suit coûte quelques kilo-octets de code, et fabrique
        n'importe quelle taille dans n'importe quelle teinte.

     Le SVG reste le bon outil pour les icônes — et elles sont déjà en
     SVG EN LIGNE, ce qui vaut mieux que du base64 : lisible, modifiable,
     et qui suit le thème.

     ---- Le mouchetis ----

     Une tuile de taches douces, claires et sombres en nombre égal,
     fabriquée une seule fois. Elle ne coûte rien au téléchargement et
     une poignée de kilo-octets en mémoire.

     Elle est volontairement NEUTRE en moyenne : autant de clair que de
     sombre, pour qu'elle ajoute du grain sans éclaircir ni assombrir ce
     qu'elle couvre. Et elle est faite de taches de quelques dizaines de
     pixels, pas de bruit pixel par pixel : ce qui fait lire « béton »,
     c'est la marbrure, pas le fourmillement — lequel ne ferait que
     ressembler à une vieille photo poussée en sensibilité. */
  var MOUCHETIS = 256;        /* côté de la tuile, en pixels */
  var TACHES = 230;
  var grainTuile = null;

  function fabriquerGrain() {
    var t = document.createElement('canvas');
    t.width = MOUCHETIS; t.height = MOUCHETIS;
    var g = t.getContext('2d');
    for (var i = 0; i < TACHES; i++) {
      var cx = Math.random() * MOUCHETIS, cy = Math.random() * MOUCHETIS;
      var r = MOUCHETIS * (0.025 + Math.random() * 0.115);
      var clair = (i % 2) === 0;        /* strictement un sur deux */
      /* Des taches FRANCHES. La tuile est posée en « overlay », mode qui
         divise par deux l'écart au gris : une marbrure déjà timide dans
         la tuile ne se voit plus du tout à l'écran. On fabrique donc le
         contraste ici, où il est visible et réglable d'un seul nombre,
         plutôt qu'en remontant l'opacité de la couche — laquelle ferait
         aussi remonter les raccords entre les deux exemplaires. */
      var a = 0.12 + Math.random() * 0.22;
      var teinte = clair ? '255,250,242' : '0,0,0';
      var d = g.createRadialGradient(cx, cy, 0, cx, cy, r);
      d.addColorStop(0, 'rgba(' + teinte + ',' + a.toFixed(3) + ')');
      d.addColorStop(1, 'rgba(' + teinte + ',0)');
      g.fillStyle = d;
      g.fillRect(cx - r, cy - r, r * 2, r * 2);
    }
    return t;
  }

  function creer(hote) {
    var jeu = {};

    /* ---- Les éléments de page ----
       Le pare-brise et le plan sont des canevas ; le tableau de bord
       est en HTML. Ce n'est pas une inconséquence : un bouton dessiné
       dans un canevas devrait réinventer le focus clavier, le nom
       accessible et la cible de 44 px, et les réinventerait moins
       bien. */
    var toile, ctx, plan, pctx, pupitre;
    var manip, poignee, elVitesse, elLimite, elJauge, elNez, elCible, elRepereTexte;
    var vAutorise, vPortes, vQuai, vFrein, vTrop, elVoyants;
    var btnPortes, btnKlaxon, btnPhares;
    var zoneChoix, planEtiquette, planStation, planReste;

    /* ---- L'état ---- */
    var ligneIdx = 0;
    var arrets = [];        /* du départ à la destination */
    var iDepart = 0, iDestination = 0;

    var x = 0;              /* position du nez, en mètres depuis le départ */
    var v = 0;              /* vitesse, m/s */
    var cran = 0;           /* -4 (frein) à +4 (traction) */
    var cranAffiche = 0;    /* lissé, pour que la poignée glisse */
    /* Deux indices, et il faut les deux. « cible » est la station vers
       laquelle on roule ; « iQuai » est celle le long de laquelle la
       rame est arrêtée, ou -1 si elle est en ligne. Au tout début du
       trajet les deux diffèrent — on est à quai à la première station
       et l'on roule vers la deuxième — et c'est exactement le cas qu'un
       seul indice ferait mentir. */
    var cible = 1;
    var iQuai = 0;
    var terminus = false;
    var portes = 'fermees';
    var portesT = 0;
    var phares = 1;
    var attente = 0;
    /* Où en est la desserte du quai sous la rame :
         « rien »    — à quai, les portes n'ont pas encore servi ;
         « encours » — elles sont ouvertes, ou en train de s'ouvrir ou de
                       se refermer ;
         « faite »   — le cycle a eu lieu : la rame peut repartir ;
         « sautee »  — il n'y en aura pas ici. C'est le cas de la station
                       de départ, où l'on vient d'appuyer sur « Partir » :
                       faire regarder un quai pendant quinze secondes
                       répondrait à côté de la question posée. */
    var desserte = 'sautee';
    var freinArrivee = false;
    var mode = 'promenade';
    var doigtManip = false;

    /* La rame d'en face : une seule à la fois, décrite en tête de
       fichier. « repos » est le temps qui reste avant la suivante. */
    var croise = null;
    var croiseRepos = 0;
    var croiseN = 0;

    var sons = null;
    var bruitCroise = null;
    var horlogeSon = 0;
    var derniereAnnonce = -1;

    /* ---- Les annonces différées ----
       Une annonce part toujours un peu après l'événement qui la déclenche,
       le temps que le carillon finisse ou que la rame se pose. Entre-temps
       on peut avoir changé de ligne, choisi un autre trajet ou mis le jeu
       en pause : la voix dirait alors le nom d'une station où l'on n'est
       plus. Le jeton rend caduque toute annonce préparée avant le
       changement. */
    var jeton = 0;
    var differees = [];

    function parlerBientot(delai, quoi) {
      if (!Voix.enMarche()) return;
      var mien = jeton;
      var t = setTimeout(function () {
        if (mien === jeton && !enSommeil) quoi();
      }, delai);
      differees.push(t);
      if (differees.length > 8) clearTimeout(differees.shift());
    }

    /* Le trajet a changé : tout ce qui était préparé ne vaut plus rien. */
    function annulerAnnonces() {
      jeton++;
      differees.forEach(clearTimeout);
      differees.length = 0;
      Voix.taire();
    }

    /* Le jeu s'endort : on fait taire ce qui parle, sans invalider le
       trajet — c'est « enSommeil » qui retient les annonces préparées, et
       elles redeviendront valables au réveil si elles le sont encore. */
    function taireAnnonces() { Voix.taire(); }

    var enSommeil = false;
    var majCadrans = 0;
    var dernierePhrase = '';

    /* Les lampes vivent en coordonnées de voie, pas d'écran : on les
       sème devant, on les oublie derrière. Chacune garde son côté, qui
       ne doit surtout pas dépendre de sa place dans le tableau — sinon
       elles changent de paroi au fur et à mesure qu'on en retire. */
    var lampes = [];
    var prochaineLampe = 0;
    var compteurLampe = 0;

    /* ================================================================
       Construction de la page
       ================================================================ */

    function svg(d, remplir) {
      var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      s.setAttribute('viewBox', '0 0 24 24');
      s.setAttribute('aria-hidden', 'true');
      s.setAttribute('focusable', 'false');
      (Array.isArray(d) ? d : [d]).forEach(function (dd) {
        var p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        p.setAttribute('d', dd);
        if (remplir) {
          p.setAttribute('fill', 'currentColor');
        } else {
          p.setAttribute('fill', 'none');
          p.setAttribute('stroke', 'currentColor');
          p.setAttribute('stroke-width', '2.1');
          p.setAttribute('stroke-linecap', 'round');
          p.setAttribute('stroke-linejoin', 'round');
        }
        s.appendChild(p);
      });
      return s;
    }

    function commande(classe, etiquette, d, action) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'cmd' + (classe ? ' ' + classe : '');
      b.appendChild(svg(d, false));
      var t = document.createElement('span');
      t.textContent = etiquette;
      b.appendChild(t);
      b.addEventListener('click', action);
      return b;
    }

    /* Un voyant porte DEUX mots, pas un : allumé, il change de couleur
       et de libellé. La couleur seule ne dit jamais rien ici — ni pour
       qui ne la distingue pas, ni dans les deux thèmes. */
    function voyant(motEteint, motAllume) {
      var e = document.createElement('span');
      e.className = 'voyant';
      e.appendChild(document.createElement('i'));
      var t = document.createElement('span');
      t.textContent = motEteint;
      e.appendChild(t);
      e.dataset.eteint = motEteint;
      e.dataset.allume = motAllume;
      return e;
    }

    function allumer(el, oui, attention) {
      var mot = oui ? el.dataset.allume : el.dataset.eteint;
      if (el.lastChild.textContent !== mot) el.lastChild.textContent = mot;
      el.classList.toggle('allume', !!oui && !attention);
      el.classList.toggle('attention', !!(oui && attention));
    }

    function construire() {
      hote.textContent = '';

      var cabine = document.createElement('div');
      cabine.className = 'cabine';

      toile = document.createElement('canvas');
      toile.id = 'toile';
      /* Un canevas n'est pas navigable par un lecteur d'écran, et il
         n'y a rien à y lire. On lui donne un nom qui dit l'état — la
         ligne, la prochaine station, le nombre restant — et on le met à
         jour à chaque station, pas à chaque image. */
      toile.setAttribute('role', 'img');
      toile.setAttribute('aria-label', 'Vue depuis la cabine');
      cabine.appendChild(toile);

      pupitre = document.createElement('div');
      pupitre.className = 'pupitre';
      cabine.appendChild(pupitre);

      construireManip();
      construireCadrans();
      construireCommandes();
      pupitre.appendChild(elVoyants);

      zoneChoix = document.createElement('div');
      zoneChoix.className = 'choix';
      pupitre.appendChild(zoneChoix);

      var panneau = document.createElement('div');
      panneau.className = 'plan-panneau';

      var tete = document.createElement('div');
      tete.className = 'plan-tete';
      planEtiquette = document.createElement('span');
      planEtiquette.className = 'etiquette';
      planStation = document.createElement('span');
      planStation.className = 'station';
      planReste = document.createElement('span');
      planReste.className = 'reste';
      tete.appendChild(planEtiquette);
      tete.appendChild(planStation);
      tete.appendChild(planReste);
      panneau.appendChild(tete);

      plan = document.createElement('canvas');
      plan.id = 'plan';
      plan.setAttribute('role', 'img');
      plan.setAttribute('aria-label', 'Plan de la ligne');
      panneau.appendChild(plan);

      hote.appendChild(cabine);
      hote.appendChild(panneau);

      ctx = toile.getContext('2d');
      pctx = plan.getContext('2d');
    }

    /* ---- Le manipulateur ----
       Une seule manette, crantée des deux côtés, point mort au centre.
       C'est un curseur au sens des lecteurs d'écran : role="slider",
       une valeur, un texte qui la dit en français. Les flèches
       marchent donc sans qu'on écrive quoi que ce soit de particulier,
       et elles marchent aussi en Promenade — où elles prennent la main,
       exactement comme le doigt. */
    function construireManip() {
      manip = document.createElement('div');
      manip.className = 'manip';
      manip.tabIndex = 0;
      manip.setAttribute('role', 'slider');
      manip.setAttribute('aria-label', 'Manipulateur : traction et frein');
      manip.setAttribute('aria-valuemin', String(-CRANS));
      manip.setAttribute('aria-valuemax', String(CRANS));

      var piste = document.createElement('div');
      piste.className = 'manip-piste';
      manip.appendChild(piste);

      for (var i = -CRANS; i <= CRANS; i++) {
        var t = document.createElement('div');
        t.className = 'manip-cran' + (i === 0 ? ' zero' : '');
        t.style.top = positionCran(i) + '%';
        manip.appendChild(t);
      }

      var haut = document.createElement('div');
      haut.className = 'manip-bout haut';
      haut.textContent = 'TRACTION';
      manip.appendChild(haut);

      var bas = document.createElement('div');
      bas.className = 'manip-bout bas';
      bas.textContent = 'FREIN';
      manip.appendChild(bas);

      poignee = document.createElement('div');
      poignee.className = 'manip-poignee';
      manip.appendChild(poignee);

      manip.addEventListener('pointerdown', surManipAppui);
      manip.addEventListener('pointermove', surManipMouvement);
      manip.addEventListener('pointerup', surManipRelache);
      manip.addEventListener('pointercancel', surManipRelache);
      manip.addEventListener('keydown', surManipClavier);

      pupitre.appendChild(manip);
    }

    /* La position d'un cran, en pourcentage de la hauteur : +4 en haut,
       -4 en bas, 0 au milieu. */
    function positionCran(c) {
      return 14 + (CRANS - c) * (72 / (2 * CRANS));
    }

    function construireCadrans() {
      var cadrans = document.createElement('div');
      cadrans.className = 'cadrans';

      var vit = document.createElement('div');
      vit.className = 'vitesse';
      elVitesse = document.createElement('span');
      elVitesse.className = 'nombre';
      elVitesse.textContent = '0';
      var unite = document.createElement('span');
      unite.className = 'unite';
      unite.textContent = 'km/h';
      elLimite = document.createElement('span');
      elLimite.className = 'limite';
      elLimite.setAttribute('aria-label', 'Vitesse limitée');
      vit.appendChild(elVitesse);
      vit.appendChild(unite);
      vit.appendChild(elLimite);
      cadrans.appendChild(vit);

      var jauge = document.createElement('div');
      jauge.className = 'jauge';
      elJauge = document.createElement('i');
      jauge.appendChild(elJauge);
      cadrans.appendChild(jauge);

      /* Le repère d'arrêt. Sans lui, s'arrêter juste relèverait du
         hasard : depuis la cabine, on ne voit pas le nez de sa propre
         rame. La règle montre où il est par rapport à la marque, en
         clair et en chiffres. */
      var rep = document.createElement('div');
      rep.className = 'repere';
      var mot = document.createElement('span');
      mot.textContent = 'repère';
      var regle = document.createElement('span');
      regle.className = 'regle';
      /* La cible porte le MÊME triangle, et la même couleur, que le
         repère peint sur le quai. C'est ce qui fait qu'on n'a pas deux
         choses à apprendre mais une seule, vue de deux endroits. */
      elCible = document.createElement('i');
      elCible.className = 'cible';
      regle.appendChild(elCible);
      elNez = document.createElement('i');
      elNez.className = 'nez';
      regle.appendChild(elNez);
      elRepereTexte = document.createElement('span');
      elRepereTexte.className = 'valeur';
      elRepereTexte.textContent = '—';
      rep.appendChild(mot);
      rep.appendChild(regle);
      rep.appendChild(elRepereTexte);
      cadrans.appendChild(rep);

      pupitre.appendChild(cadrans);

      /* Les voyants prennent leur propre rangée, sur toute la largeur,
         plutôt que de tenir dans la colonne des cadrans : sur un
         téléphone, quatre libellés dans cent trente pixels se
         replieraient en quatre lignes et pousseraient le pare-brise
         hors de l'écran. */
      var vs = document.createElement('div');
      vs.className = 'voyants';
      vQuai = voyant('en ligne', 'à quai');
      vAutorise = voyant('repère', 'au repère');
      vPortes = voyant('portes fermées', 'portes ouvertes');
      vFrein = voyant('frein d’arrivée', 'frein d’arrivée');
      vTrop = voyant('au-dessus', 'au-dessus');
      vs.appendChild(vQuai);
      vs.appendChild(vAutorise);
      vs.appendChild(vPortes);
      vs.appendChild(vFrein);
      vs.appendChild(vTrop);
      vFrein.hidden = true;
      vTrop.hidden = true;
      elVoyants = vs;
    }

    function construireCommandes() {
      var cmds = document.createElement('div');
      cmds.className = 'commandes';

      btnPortes = commande('', 'ouvrir',
        ['M4 4h7v16H4zM13 4h7v16h-7z', 'M8.2 11.4v1.2M15.8 11.4v1.2'],
        basculerPortes);
      btnPortes.setAttribute('aria-pressed', 'false');

      /* L'avertisseur mérite sa justification, parce qu'un relecteur
         pressé le supprimera comme inutile. Un bouton dont l'effet est
         immédiat, sonore, sans conséquence et entièrement à la main du
         joueur est souvent le premier élément appropriable d'une
         interface. Il ne sert à rien dans le trajet ; il sert à
         découvrir qu'on a prise sur la machine. */
      btnKlaxon = commande('klaxon', 'avertisseur',
        ['M4 9.5h3.2L12 5.6v12.8L7.2 14.5H4z',
         'M15.6 9.2a4 4 0 0 1 0 5.6M18.6 6.6a7.8 7.8 0 0 1 0 10.8'],
        klaxonner);

      btnPhares = commande('', 'phares',
        ['M4 12a5 5 0 0 1 5-5h1.5a5 5 0 0 1 0 10H9a5 5 0 0 1-5-5z',
         'M16.5 8.5l4-2M16.5 12h4.5M16.5 15.5l4 2'],
        changerPhares);

      cmds.appendChild(btnPortes);
      cmds.appendChild(btnKlaxon);
      cmds.appendChild(btnPhares);
      pupitre.appendChild(cmds);
    }

    /* ================================================================
       Le trajet
       ================================================================ */

    function construireTrajet(idxLigne, depart, destination) {
      var l = Reseau.ligne(idxLigne);
      var sens = destination >= depart ? 1 : -1;
      ligneIdx = idxLigne;
      iDepart = depart;
      iDestination = destination;

      arrets = [];
      var pos = 0, precedent = null;
      for (var i = depart; ; i += sens) {
        var nom = l.stations[i];
        if (precedent !== null) pos += Reseau.longueur(precedent, nom);
        arrets.push({
          nom: nom,
          pos: pos,
          index: i,
          corresp: Reseau.correspondances(nom, idxLigne),
          limite: 0
        });
        precedent = nom;
        if (i === destination) break;
      }

      /* Les limitations : annoncées en Précision seulement, mais
         décidées ici une fois pour toutes et tirées des noms — donc
         stables d'une visite à l'autre. Deux approches sur cinq
         environ sont limitées. */
      for (var k = 1; k < arrets.length; k++) {
        var h = 0, s = arrets[k - 1].nom + arrets[k].nom;
        for (var m = 0; m < s.length; m++) h = ((h << 5) - h + s.charCodeAt(m)) >>> 0;
        arrets[k].limite = (h % 5 < 2) ? ((h % 2) ? 30 : 40) : 0;
      }

      x = 0; v = 0; cran = 0; cranAffiche = 0;
      cible = arrets.length > 1 ? 1 : 0;
      iQuai = 0;
      terminus = arrets.length <= 1;
      portes = 'fermees'; portesT = 0;
      attente = 0;
      desserte = 'sautee';
      freinArrivee = false;
      /* La rame d'en face appartenait à l'ancien trajet : ses arrêts
         étaient calés sur des positions qui n'existent plus. La première
         du nouveau trajet arrive assez tôt pour être rencontrée pendant
         le premier interstation, et assez tard pour qu'on soit parti. */
      croise = null;
      croiseRepos = 7;
      lampes = [];
      compteurLampe = 0;
      prochaineLampe = -40;
      derniereAnnonce = -1;
      planDefile = 0;
      annulerAnnonces();

      majChoix();
      majPlanTexte(true);
    }

    function trajetParDefaut() {
      var l = Reseau.ligne(0);
      construireTrajet(0, 0, l.stations.length - 1);
    }

    /* Repartir dans l'autre sens : ce que fait une rame à son terminus,
       et le prolongement naturel d'un trajet fini. */
    function repartirInverse() {
      construireTrajet(ligneIdx, iDestination, iDepart);
    }

    /* Changer de ligne à une correspondance. C'est là que se trouve la
       vraie décision du joueur, et donc le cœur de l'intérêt pour le
       système : on choisit de changer ou de continuer. */
    function changerDeLigne(idxLigne, versFin) {
      if (iQuai < 0) return;
      var l = Reseau.ligne(idxLigne);
      var ici = l.stations.indexOf(arrets[iQuai].nom);
      if (ici < 0) return;
      construireTrajet(idxLigne, ici, versFin ? l.stations.length - 1 : 0);
    }

    /* ================================================================
       Les commandes
       ================================================================ */

    /* Prendre la main. Le geste naturel est le chemin : poser le doigt
       sur la manette, ou appuyer sur une flèche, suffit. Pas de
       confirmation à valider, pas de réglage à aller chercher. */
    function prendreLaMain() {
      if (mode !== 'promenade') return;
      mode = 'conduite';
      majChoix();
    }

    function rendreLaMain() {
      mode = 'promenade';
      /* « attente » n'est délibérément PAS remis à zéro, et c'est le
         correctif d'un défaut qui se voyait : en rendant la main à une
         rame dont on avait laissé les portes ouvertes, on repartait pour
         une vingtaine de secondes d'immobilité — le temps d'arrêt
         redémarrait de zéro, puis venaient les cinq secondes
         d'avertissement et la fermeture.

         Ce compteur mesure le temps passé à CE quai-ci. Rendre la main
         n'est pas un événement du quai : cela ne doit donc rien effacer,
         et la rame repart aussitôt si elle avait déjà fini d'attendre. */
      majChoix();
    }

    function surManipAppui(e) {
      try { manip.setPointerCapture(e.pointerId); } catch (err) {}
      doigtManip = true;
      prendreLaMain();
      Son.reveiller();
      poserCran(e);
      e.preventDefault();
      /* preventDefault empêche aussi le navigateur de donner le focus à
         la manette. Sans cette ligne, on la prend au doigt puis les
         flèches ne répondent plus : la main passée du doigt au clavier
         retomberait dans le vide. */
      try { manip.focus({ preventScroll: true }); } catch (err) { manip.focus(); }
    }

    function surManipMouvement(e) {
      if (!doigtManip) return;
      poserCran(e);
      e.preventDefault();
    }

    function surManipRelache(e) {
      doigtManip = false;
      try { manip.releasePointerCapture(e.pointerId); } catch (err) {}
    }

    function poserCran(e) {
      var b = manip.getBoundingClientRect();
      var haut = b.top + b.height * 0.14;
      var bas = b.top + b.height * 0.86;
      var t = borne((e.clientY - haut) / Math.max(1, bas - haut), 0, 1);
      definirCran(Math.round(CRANS - t * 2 * CRANS));
    }

    function surManipClavier(e) {
      var pas = 0;
      if (e.key === 'ArrowUp' || e.key === 'ArrowRight') pas = 1;
      else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') pas = -1;
      else if (e.key === 'PageUp') pas = 2;
      else if (e.key === 'PageDown') pas = -2;
      else if (e.key === 'Home') { prendreLaMain(); definirCran(CRANS); e.preventDefault(); return; }
      else if (e.key === 'End') { prendreLaMain(); definirCran(-CRANS); e.preventDefault(); return; }
      else if (e.key === '0') { prendreLaMain(); definirCran(0); e.preventDefault(); return; }
      else return;

      /* La même règle qu'au toucher : en Promenade, une flèche prend la
         main au lieu de rester sans effet. La prise en main ne doit pas
         être réservée au doigt. */
      prendreLaMain();
      definirCran(cran + pas);
      e.preventDefault();
    }

    function definirCran(c) {
      cran = borne(Math.round(c), -CRANS, CRANS);
      majManip();
    }

    function motCran(c) {
      if (c === 0) return 'point mort';
      return (c > 0 ? 'traction ' : 'freinage ') + Math.abs(c);
    }

    /* En Promenade, la conduite automatique pose un cran à chaque
       image : réécrire les attributs soixante fois par seconde ferait
       bavarder un lecteur d'écran sans fin. On n'écrit que si la valeur
       a changé. */
    var cranDit = null;
    function majManip() {
      poignee.style.top = positionCran(cranAffiche) + '%';
      if (cran === cranDit) return;
      cranDit = cran;
      manip.setAttribute('aria-valuenow', String(cran));
      manip.setAttribute('aria-valuetext', motCran(cran));
    }

    function basculerPortes() {
      if (!peutManoeuvrerPortes()) return;
      Son.reveiller();
      if (portes === 'fermees') {
        portes = 'ouverture'; portesT = 0;
        desserte = 'encours';
        Son.portes(true);
      } else if (portes === 'ouvertes') {
        annoncerFermeture();
      } else if (portes === 'avertissement') {
        /* On change d'avis, et il ne se passe rien d'autre. Rien ne se
           perd jamais ici : un appui de trop ne doit pas condamner à
           attendre que les portes se ferment puis se rouvrent. */
        portes = 'ouvertes'; portesT = 0;
      }
      attente = 0;
      majCommandes();
    }

    /* La fermeture passe toujours par ici, qu'elle vienne du bouton ou de
       la Promenade qui referme d'elle-même : la sonnerie fait partie de la
       fermeture, pas du bouton. Deux chemins pour le même geste finiraient
       par diverger, et c'est l'un des deux qui serait muet. */
    function annoncerFermeture() {
      portes = 'avertissement';
      portesT = 0;
      Son.sonnerie();          /* la première des cinq notes, tout de suite */
    }

    /* Les portes ne manœuvrent qu'à l'arrêt, le long d'un quai. Hors
       d'un quai elles s'ouvriraient sur le tunnel : ce n'est pas une
       sanction, c'est la seule chose qui n'ait aucun sens. Le bouton
       reste visible, désactivé — une commande qui disparaît laisse
       croire qu'elle n'existe pas. */
    function peutManoeuvrerPortes() {
      if (portes === 'ouverture' || portes === 'fermeture') return false;
      if (v >= 0.12) return false;
      return stationSousLaRame() >= 0;
    }

    /* Le long de quel quai la rame se trouve-t-elle ? Deux candidates
       seulement : celle qu'on vient de quitter et celle qu'on vise. Les
       stations sont à plus de quatre cents mètres l'une de l'autre,
       jamais deux quais à la fois. */
    function longeLeQuai(i) {
      var a = arrets[i];
      if (!a) return false;
      return x > a.pos - DEPART_QUAI - 26 && x < a.pos + MARGE_NEZ + APRES_QUAI;
    }

    function stationSousLaRame() {
      if (longeLeQuai(cible)) return cible;
      if (cible > 0 && longeLeQuai(cible - 1)) return cible - 1;
      return -1;
    }

    function klaxonner() {
      Son.reveiller();
      Son.avertisseur();
    }

    function changerPhares() {
      phares = (phares + 1) % 3;
      majCommandes();
    }

    /* ================================================================
       La simulation
       ================================================================ */

    function tolerance() { return TOLERANCE[mode] || 12; }

    /* La rame est-elle arrêtée au repère de son quai ? Une seule réponse
       pour les trois choses qui l'affichent — le voyant, la cible de la
       règle et le triangle peint sur le quai. Trois calculs séparés
       finiraient par se contredire d'un demi-mètre, et c'est justement le
       demi-mètre qui intéresse celui qui vise. */
    function auRepere() {
      if (iQuai < 0) return false;
      var a = arrets[iQuai];
      return !!a && Math.abs(a.pos - x) <= tolerance();
    }

    /* ---- Quitter un quai ----

       « cible » est la station vers laquelle la rame roule. La règle
       d'origine ne la faisait basculer qu'une fois le quai franchi,
       soixante-dix mètres au-delà du point d'arrêt. C'était un
       enfermement, et il se voyait : à quai, « cible » désignait encore
       la station où l'on se trouve, donc la conduite automatique visait
       le point qu'elle occupait déjà, donc elle restait immobile, donc
       elle ne franchissait jamais les soixante-dix mètres qui auraient
       fait basculer la cible. La Promenade ne quittait jamais la
       DEUXIÈME station du trajet — la première marchait, et seulement
       elle, parce que le trajet s'ouvre avec la cible déjà posée sur la
       suivante.

       La bascule a donc lieu au moment où la rame est AUTORISÉE à
       partir, et non quand elle est partie. La règle des soixante-dix
       mètres reste quand même en place, un peu plus bas : elle couvre
       le cas où l'on traverse une station sans s'y arrêter, où aucun
       départ de quai n'a lieu. */
    function viserLaSuivante() {
      if (iQuai < 0 || cible > iQuai || iQuai + 1 >= arrets.length) return false;
      cible = iQuai + 1;
      majChoix();
      majPlanTexte(true);
      return true;
    }

    /* Le temps d'arrêt à ce quai-ci : les portes ouvertes, le temps
       qu'on descende. */
    function patience() {
      var ici = arrets[iQuai];
      return (ici && ici.corresp.length) ? ATTENTE_CORRESP : ATTENTE_QUAI;
    }

    /* La Promenade peut-elle repartir ? Deux cas, et il faut les deux.

       Après un cycle de portes, la rame ne doit plus qu'une courte pose :
       le temps d'arrêt a eu lieu, portes ouvertes, et le refaire
       attendre serait l'immobiliser deux fois pour la même raison.

       À la station de départ il n'y a pas eu de cycle, et la rame doit
       alors le temps d'arrêt entier : sans cela, appuyer sur « Partir »
       ferait s'ébranler la rame avant qu'on ait eu le temps de regarder
       le quai où l'on se trouve. */
    function pretAPartir() {
      if (desserte === 'faite') return attente >= REPRISE_QUAI;
      if (desserte === 'sautee') return attente >= patience();
      return false;          /* à faire, ou en cours : on ne part pas */
    }

    function limiteCourante() {
      var a = arrets[cible];
      if (!a || mode !== 'precision' || !a.limite) return 0;
      var d = a.pos - x;
      /* Le cadran s'allume en même temps que le premier panneau entre
         dans le champ, et pas à l'entrée de la zone : une limitation
         qu'on découvre une fois dedans ne sert à rien. */
      return (d < 280 && d > -MARGE_NEZ) ? a.limite : 0;
    }

    function pas(dt) {
      /* L'horloge des effets, et la phase de la matière. Celle-ci avance
         avec les mètres et non avec les secondes : c'est ce qui fait
         que la paroi s'immobilise quand la rame s'immobilise. */
      horlogeImage += dt;
      phaseGrain += (v * dt) / CYCLE_MOUCHETIS;
      if (phaseGrain >= 1) phaseGrain -= Math.floor(phaseGrain);
      majPoussiere(dt);

      majPortes(dt);

      if (mode === 'promenade') conduireSeule();
      physique(dt);
      semerLampes();
      majCroisement(dt);
      majArrivee(dt);
      majPlanDefile(dt);

      /* Le son suit la rame, mais vingt fois par seconde et non
         soixante : chaque appel programme une automation sur le graphe
         audio, et il n'y a rien à gagner à en poser trois fois trop. */
      horlogeSon -= dt;
      if (horlogeSon <= 0) {
        horlogeSon = 0.05;
        if (sons) sons.viser(v, cran < 0 ? -cran / CRANS : 0);
        if (bruitCroise) {
          /* Deux rames arrêtées côte à côte ne font aucun bruit d'air :
             le niveau suit la proximité ET la vitesse de rapprochement.
             C'est la somme des deux vitesses qui compte, pas la nôtre. */
          var p = proximiteCroise();
          var vr = croise ? (v + croise.v) : 0;
          bruitCroise.viser(p * Math.min(1, vr / 9), p * Math.min(1, vr / 26));
        }
      }

      /* La poignée glisse au lieu de sauter : en Promenade elle bouge
         toute seule, et c'est précisément ce qui montre qu'il y a une
         manette et qu'elle fait quelque chose. */
      cranAffiche += (cran - cranAffiche) * Math.min(1, dt * 11);
      if (Math.abs(cranAffiche - cran) < 0.01) cranAffiche = cran;
      poignee.style.top = positionCran(cranAffiche) + '%';

      majCadrans -= dt;
      if (majCadrans <= 0) { majCadrans = 0.1; rafraichirCadrans(); }
    }

    /* ---- La conduite automatique ----
       Elle ne fait rien d'autre que manœuvrer la manette : même
       physique, même rame, même tout. C'est ce qui permet de prendre la
       main au milieu d'un freinage sans que rien ne saute. */
    function conduireSeule() {
      /* C'est ICI que la station suivante devient la cible — à l'instant
         où la rame est autorisée à quitter son quai, et non plus
         soixante-dix mètres après l'avoir quitté. Voir « viserLaSuivante »
         : c'est le défaut qui immobilisait la Promenade dès la deuxième
         station du trajet. */
      if (iQuai >= 0 && portes === 'fermees' && pretAPartir()) viserLaSuivante();

      var a = arrets[cible];
      var vCible;

      if (!a || terminus || portes !== 'fermees' ||
          (iQuai >= 0 && !pretAPartir())) {
        vCible = 0;
      } else {
        /* Les limitations ne sont pas prises en compte ici, et c'est
           volontaire : elles ne sont signalées qu'en Précision, et la
           conduite automatique n'existe qu'en Promenade. Les respecter
           sans rien montrer ne ferait que ralentir le trajet pour une
           raison invisible. */
        vCible = Math.min(VMAX_PROM,
                          Math.sqrt(2 * DECEL_AUTO * Math.max(0, a.pos - x)));
      }

      /* Un simple proportionnel sur l'écart de vitesse : il suffit, et
         il donne à la manette des mouvements lisibles plutôt que des
         crans qui claquent. */
      var voulu = borne(Math.round((vCible - v) * 2.4), -CRANS, CRANS);
      if (vCible === 0 && v < 0.25) voulu = -1;   /* maintenue au frein */
      cran = voulu;
      majManip();
    }

    function physique(dt) {
      var a = 0;

      if (cran > 0) {
        /* Traction interdite portes non fermées. Ce n'est pas une
           punition : c'est un enclenchement, et le voyant le dit. */
        if (portes === 'fermees') a = (cran / CRANS) * ACC;
      } else if (cran < 0) {
        a = (cran / CRANS) * FREIN;
      }

      /* Résistance à l'avancement : au point mort, la rame ralentit
         d'elle-même. Sans elle, lâcher la manette la laisserait filer
         indéfiniment, ce qui ne ressemble à rien. */
      if (v > 0) a -= 0.10 + 0.0016 * v * v;

      v += a * dt;
      if (v < 0) v = 0;                 /* pas de marche arrière */
      var vm = (mode === 'promenade') ? VMAX_PROM : VMAX;
      if (v > vm) v = vm;

      /* ---- Le frein d'arrivée ----
         Au terminus, la voie s'arrête. On ne peut pas tamponner le
         heurtoir : à l'approche, une courbe de freinage reprend la main
         si la rame va trop vite pour s'arrêter à temps, et le voyant le
         dit plutôt que de laisser croire à une panne. Ce n'est pas un
         échec — rien ne se perd — c'est la fin du rail. */
      freinArrivee = false;
      var fin = arrets[arrets.length - 1];
      if (fin && cible === arrets.length - 1) {
        var vMax = Math.sqrt(2 * 1.45 * Math.max(0, (fin.pos + 11) - x));
        if (v > vMax) { v = vMax; freinArrivee = v > 0.3; }
      }

      x += v * dt;

      /* L'immobilisation franche : en dessous de ce seuil, une rame
         freinée est arrêtée. Sinon elle glisse d'un millimètre par
         seconde et le voyant du repère papillote sans fin. */
      if (v < 0.06 && cran <= 0) v = 0;
    }

    function majPortes(dt) {
      if (portes === 'avertissement') {
        /* Une note par seconde. On compte les secondes franchies plutôt
           que d'accumuler un minuteur à part : à dt variable, un compteur
           séparé dérive, et la sonnerie finit par ne plus tomber avec le
           clignotement du bouton. */
        var avant = Math.floor(portesT / PORTES_BATTEMENT);
        portesT += dt;
        if (Math.floor(portesT / PORTES_BATTEMENT) > avant &&
            portesT < PORTES_AVERTISSEMENT) {
          Son.sonnerie();
        }
        if (portesT >= PORTES_AVERTISSEMENT) {
          portes = 'fermeture';
          portesT = 0;
          Son.portes(false);
          majCommandes();
        }
        return;
      }

      if (portes !== 'ouverture' && portes !== 'fermeture') return;
      portesT += dt;
      if (portesT < PORTES_DUREE) return;
      var fermait = (portes === 'fermeture');
      portes = fermait ? 'fermees' : 'ouvertes';
      portesT = 0;
      if (fermait && desserte === 'encours') {
        /* La desserte est faite, et le compteur repart d'ici. Ce qui
           reste à attendre est le temps de pose avant de s'ébranler, et
           non un temps d'arrêt qui vient d'avoir lieu. */
        desserte = 'faite';
        attente = 0;
      }
      majCommandes();
    }

    function majArrivee(dt) {
      var a = arrets[cible];
      if (!a) return;

      /* L'annonce de station : une fois par approche, pas une fois par
         image. Le carillon d'abord, la voix ensuite — dans cet ordre et
         avec ce délai, parce qu'une annonce qui commence en même temps
         que son carillon ne s'entend pas. */
      if (iQuai < 0 && derniereAnnonce !== cible) {
        var reste = a.pos - x;
        if (reste < 170 && reste > 0) {
          derniereAnnonce = cible;
          Son.annonce();
          parlerBientot(750, function () { Voix.prochaine(a.nom); });
        }
      }

      var sous = stationSousLaRame();

      /* Arrivée : immobile le long d'un quai. Et départ : dès que la
         rame bouge, ou dès que le quai n'est plus sous elle. */
      if (v < 0.08 && sous >= 0) {
        if (iQuai !== sous) {
          iQuai = sous;
          attente = 0;
          desserte = 'rien';      /* les portes n'ont pas encore servi */
          terminus = (sous === arrets.length - 1);
          var ici = arrets[sous];
          /* L'annonce d'arrivée dit le nom, et les correspondances quand
             il y en a. C'est le moment où le réseau qu'on a nommé se fait
             entendre : la voix lit du texte, donc elle prononce aussi bien
             « Haute-Garenne » qu'un nom inventé ce matin.

             Dite tout de suite, et non après un délai d'effet : une
             annonce confiée à un minuteur de quelques centaines de
             millisecondes disparaît si le jeu se met en pause entre-temps
             — ce qui arrive dès qu'on passe à une autre fenêtre pendant
             que la rame s'immobilise. C'est exactement l'annonce qu'il ne
             faut pas perdre. */
          if (terminus) Voix.terminus(ici.nom);
          else Voix.arrivee(ici.nom, ici.corresp);
          majChoix();
          majPlanTexte(true);
        }
      } else if (iQuai >= 0 && (v > 0.3 || sous < 0)) {
        /* La rame s'ébranle : si la cible n'a pas déjà basculé, elle le
           fait maintenant. En conduite manuelle, c'est ce passage-ci qui
           s'en charge — la personne appuie sur la manette, et rien ne
           l'en empêche, alors que la conduite automatique, elle, ne peut
           pas partir vers un point qu'elle occupe déjà. */
        viserLaSuivante();
        iQuai = -1;
        attente = 0;
        majChoix();
        majPlanTexte(true);
      }

      if (iQuai >= 0) {
        attente += dt;

        if (mode === 'promenade') {
          /* La Promenade DESSERT le quai : elle pose la rame, ouvre les
             portes, attend, fait sonner l'avertissement, referme, puis
             repart. Les quatre temps sont décrits en tête de fichier.

             Rouvrir les portes à la main annule le départ, et c'est
             voulu : ce mode est fait pour qui veut le trajet sans la
             charge, pas pour qui veut être pressé. Les temporisations
             sont des rythmes de métro et non des chronomètres — on ne
             perd rien à les laisser filer. */
          if (desserte === 'rien') {
            if (portes === 'fermees' && attente > POSE_QUAI) basculerPortes();
            /* Le garde-fou. Rien ne doit pouvoir immobiliser la rame
               pour toujours : si les portes n'ont pas pu s'ouvrir — et
               je ne vois pas par quel chemin, ce qui est précisément la
               raison de ces trois lignes — la desserte est déclarée
               sautée, et le trajet continue. */
            if (attente > POSE_QUAI + 8) desserte = 'sautee';
          } else if (desserte === 'encours' && portes === 'ouvertes' &&
                     attente > patience()) {
            annoncerFermeture();
            attente = 0;
            majCommandes();
          }

          /* Au terminus, la rame repart dans l'autre sens — mais une fois
             le quai desservi, pas pendant. */
          if (terminus && (desserte === 'faite' || desserte === 'sautee') &&
              attente > ATTENTE_TERMINUS && portes === 'fermees') {
            repartirInverse();
            return;
          }
        }

      }

      /* Le quai est derrière : la station suivante devient la cible. */
      if (!terminus && x > a.pos + MARGE_NEZ + APRES_QUAI && cible < arrets.length - 1) {
        cible++;
        majChoix();
        majPlanTexte(true);
      }
    }

    /* ---- Les lampes ----
       Semées devant la rame, à un écart qui est le plus grand des deux
       garde-fous décrits en tête de fichier. Voir ce commentaire : c'est
       la partie de ce jeu qui peut faire mal. */
    function semerLampes() {
      var fin = x + PORTEE[2] + 40;
      var garde = 0;
      while (prochaineLampe < fin && garde++ < 40) {
        lampes.push({ z: prochaineLampe, cote: (compteurLampe++ % 2) ? 1 : -1 });
        prochaineLampe += Math.max(LAMPE_ECART_M, v * LAMPE_ECART_S);
      }
      while (lampes.length && lampes[0].z < x - 10) lampes.shift();
    }

    /* ---- La conduite de la rame d'en face ----
       La même forme que la Promenade, en plus court : viser la vitesse
       que permet la distance au prochain quai, s'y arrêter, attendre,
       repartir. Elle ignore les portes, les annonces et les limitations —
       rien de tout cela ne se voit depuis notre cabine. */

    function arretCroise(a) {
      /* Elle roule dans l'autre sens, donc son point d'arrêt est à
         l'autre bout du quai, avec la même marge de nez que le nôtre. */
      return a.pos - DEPART_QUAI + MARGE_NEZ;
    }

    function lancerCroisement() {
      croise = {
        z: x + LOIN_CROISE + Math.random() * 240,
        v: VMAX_CROISE,
        pause: 0,
        teinte: croiseN % TEINTES.length,
        /* Son numéro, porté en plaque sur le nez. Il tourne de M1 à M8 :
           au-delà, le nombre cesse d'être un nom et redevient un
           compteur — et un compteur qui afficherait M137 raconterait
           qu'on a croisé cent trente-sept rames, ce qui n'intéresse
           personne. Huit suffisent pour qu'on ne revoie jamais le même
           deux fois de suite. */
        numero: 'M' + ((croiseN % 8) + 1),
        i: -1
      };
      croiseN++;
      /* Le quai qu'elle desservira ensuite. Les arrêts sont rangés dans
         NOTRE sens : elle les parcourt donc à l'envers, en partant du
         dernier dont le point d'arrêt soit encore devant elle. */
      for (var k = arrets.length - 1; k >= 0; k--) {
        if (arretCroise(arrets[k]) < croise.z - 30) { croise.i = k; break; }
      }
    }

    function majCroisement(dt) {
      if (!croise) {
        croiseRepos -= dt;
        if (croiseRepos <= 0) lancerCroisement();
        return;
      }

      if (croise.pause > 0) {
        croise.pause -= dt;
        croise.v = 0;
      } else {
        /* Plus de quai devant elle : elle file. Le tunnel continue
           au-delà du terminus, et de toute façon personne ne peut voir
           d'où elle vient. */
        var but = (croise.i >= 0) ? arretCroise(arrets[croise.i]) : -1e9;
        var reste = croise.z - but;
        var vc = Math.min(VMAX_CROISE,
                          Math.sqrt(2 * DECEL_CROISE * Math.max(0, reste)));
        croise.v += (vc - croise.v) * Math.min(1, dt * 1.7);
        croise.z -= croise.v * dt;
        /* Elle dépasse son point d'arrêt de vingt centimètres, parce que
           la vitesse suit la consigne avec un retard. Personne ne peut le
           vérifier de l'autre côté des voies, et corriger la position
           d'un coup se verrait, lui. */
        if (reste <= 0.45 && croise.v < 0.6) {
          croise.v = 0;
          croise.pause = ARRET_CROISE;
          croise.i--;
        }
      }

      /* Passée, oubliée : on ne fait pas marche arrière, donc personne
         ne la reverra jamais. */
      if (croise.z + LONG_RAME < x - 25) {
        croise = null;
        croiseRepos = REPOS_CROISE[0] +
                      Math.random() * (REPOS_CROISE[1] - REPOS_CROISE[0]);
      }
    }

    /* De combien la rame d'en face est-elle proche, de 0 à 1 ? Les deux
       rames sont des segments de voie : elles se frôlent dès que ces
       segments se chevauchent, et la cabine est à l'origine du nôtre. */
    function proximiteCroise() {
      if (!croise) return 0;
      var dN = croise.z - x, dQ = dN + LONG_RAME;
      var ecart = (dN <= 0 && dQ >= -LONG_RAME) ? 0
                : (dN > 0 ? dN : -(dQ + LONG_RAME));
      var p = 1 - ecart / 60;
      return p > 0 ? p * p : 0;
    }

    /* ================================================================
       Le tableau de bord
       ================================================================ */

    function rafraichirCadrans() {
      var kmh = Math.round(v * 3.6);
      var limite = limiteCourante();
      var trop = !!limite && kmh > limite;

      if (elVitesse.textContent !== String(kmh)) elVitesse.textContent = String(kmh);
      elVitesse.classList.toggle('trop', trop);
      elJauge.style.width = Math.min(100, (v / VMAX) * 100) + '%';

      if (limite) {
        elLimite.classList.add('vue');
        if (elLimite.textContent !== String(limite)) elLimite.textContent = String(limite);
      } else {
        elLimite.classList.remove('vue');
      }

      /* Le repère : où le nez est par rapport à la marque. Devant,
         derrière, ou dessus. À quai, c'est la marque de CE quai qui
         compte, et non celle de la station suivante. */
      var a = arrets[iQuai >= 0 ? iQuai : cible];
      var d = a ? a.pos - x : null;
      if (d !== null && d < DEPART_QUAI + 30 && d > -60) {
        elNez.hidden = false;
        elNez.style.left = (borne(0.5 - d / 60, 0, 1) * 100) + '%';
        var abs = Math.abs(d);
        elRepereTexte.textContent = abs < 0.6 ? 'au repère'
          : (d > 0 ? '−' : '+') + abs.toFixed(abs < 10 ? 1 : 0) + ' m';
      } else {
        elNez.hidden = true;
        elRepereTexte.textContent = '—';
      }

      /* La cible de la règle et le repère peint sur le quai changent de
         couleur ENSEMBLE, parce qu'ils disent la même chose. C'est tout
         le propos de leur ressemblance : on apprend le triangle une fois,
         sur le tableau de bord ou dans la cabine, et on le reconnaît dans
         l'autre. */
      elCible.classList.toggle('atteint', auRepere());

      /* Le bouton bat à la même seconde que la sonnerie. En mouvement
         réduit il reste allumé au lieu de clignoter : la personne a
         demandé moins d'animations, pas moins d'avertissement. */
      if (portes === 'avertissement') {
        btnPortes.classList.toggle('alerte',
          Reglages.mouvementReduit() || (portesT % PORTES_BATTEMENT) < PORTES_BATTEMENT / 2);
      }

      allumer(vQuai, iQuai >= 0, false);
      allumer(vAutorise, auRepere(), false);
      allumer(vPortes, portes !== 'fermees', true);
      allumer(vFrein, freinArrivee, true);
      allumer(vTrop, trop, true);
      vFrein.hidden = !freinArrivee;
      vTrop.hidden = !trop;

      var ouvrable = peutManoeuvrerPortes();
      if (btnPortes.disabled !== !ouvrable) btnPortes.disabled = !ouvrable;
    }

    function majCommandes() {
      var ouvertes = (portes === 'ouvertes' || portes === 'ouverture');
      var alerte = (portes === 'avertissement');
      btnPortes.setAttribute('aria-pressed', (ouvertes || alerte) ? 'true' : 'false');
      /* Le mot dit ce que l'appui fera, pas où l'on en est : pendant
         l'avertissement, appuyer annule. */
      btnPortes.lastChild.textContent = alerte ? 'annuler' : (ouvertes ? 'fermer' : 'ouvrir');
      if (!alerte) btnPortes.classList.remove('alerte');
      btnPhares.lastChild.textContent = ['veilleuse', 'phares', 'route'][phares];
      btnPhares.classList.toggle('actif', phares > 0);
    }

    /* La rangée du bas ne montre que ce qui a un sens maintenant : le
       mode, le terminus, les correspondances. Un bouton qui ne sert à
       rien à cet instant n'y est pas. */
    function majChoix() {
      zoneChoix.textContent = '';

      var mot = document.createElement('span');
      mot.className = 'mot';
      var cle = document.createElement('span');
      cle.className = 'mot-cle';
      cle.textContent = 'Mode : ';
      mot.appendChild(cle);
      var fort = document.createElement('strong');
      fort.textContent = { promenade: 'Promenade', conduite: 'Conduite', precision: 'Précision' }[mode];
      mot.appendChild(fort);
      zoneChoix.appendChild(mot);

      var bascule = document.createElement('button');
      bascule.type = 'button';
      bascule.className = 'btn petit' + (mode === 'promenade' ? ' marque' : '');
      bascule.textContent = (mode === 'promenade') ? 'Conduire' : 'Promenade';
      bascule.addEventListener('click', function () {
        if (mode === 'promenade') { prendreLaMain(); manip.focus(); }
        else rendreLaMain();
      });
      zoneChoix.appendChild(bascule);

      /* Au terminus, et seulement là : repartir dans l'autre sens. */
      var suite = document.createDocumentFragment();
      if (terminus && iQuai >= 0 && arrets.length > 1) {
        var inv = document.createElement('button');
        inv.type = 'button';
        inv.className = 'btn petit marque';
        inv.textContent = 'Repartir vers ' + arrets[0].nom;
        inv.addEventListener('click', repartirInverse);
        suite.appendChild(inv);
      }

      /* À une correspondance, à l'arrêt : changer de ligne. Chaque
         bouton dit la ligne ET sa destination, comme un quai. */
      var a = arrets[iQuai];
      if (iQuai >= 0 && a && a.corresp.length) {
        a.corresp.forEach(function (c) {
          var ici = c.ligne.stations.indexOf(a.nom);
          [false, true].forEach(function (versFin) {
            var but = versFin ? c.ligne.stations.length - 1 : 0;
            if (but === ici) return;      /* on y est déjà */
            var b = document.createElement('button');
            b.type = 'button';
            b.className = 'btn petit';
            b.appendChild(Reseau.pastille(c.ligne));
            b.appendChild(document.createTextNode('vers ' + c.ligne.stations[but]));
            b.addEventListener('click', function () { changerDeLigne(c.index, versFin); });
            suite.appendChild(b);
          });
        });
      }

      var trajet = document.createElement('button');
      trajet.type = 'button';
      trajet.className = 'btn petit';
      trajet.style.marginLeft = 'auto';
      trajet.textContent = 'Trajet';
      trajet.addEventListener('click', ouvrirTrajet);
      zoneChoix.appendChild(trajet);

      var reseau = document.createElement('button');
      reseau.type = 'button';
      reseau.className = 'btn petit';
      reseau.textContent = 'Réseau';
      reseau.addEventListener('click', function () {
        if (global.App) App.pause(true);
        Reseau.ouvrir();
      });
      zoneChoix.appendChild(reseau);
      zoneChoix.appendChild(suite);
      zoneChoix.scrollTop = 0;

      majCommandes();
    }

    /* ================================================================
       Le texte du plan — et le nom accessible des canevas
       ================================================================ */

    function motReste(n) {
      if (n <= 0) return 'terminus';
      if (n === 1) return 'encore une station';
      return 'encore ' + n + ' stations';
    }

    function majPlanTexte(force) {
      var l = Reseau.ligne(ligneIdx);
      var fin = arrets[arrets.length - 1];
      if (!fin) return;

      /* « Il reste n stations » veut dire : n arrêts encore à faire. À
         quai à la station k, il en reste (dernière − k). En ligne vers
         la station « cible », celle-ci compte encore, donc un de plus.
         C'est ce compte-là qui est le lien honnête avec Time'On : la
         structure maintenant / après, sous une forme qu'on a envie de
         regarder. */
      var etiquette, station, sous;
      if (iQuai >= 0) {
        var ici = arrets[iQuai];
        var reste = (arrets.length - 1) - iQuai;
        station = ici.nom;
        if (terminus) {
          etiquette = 'Terminus';
          sous = 'Trajet terminé.';
        } else {
          etiquette = 'Vous êtes à';
          var suivante = arrets[iQuai + 1];
          sous = suivante ? 'Puis ' + suivante.nom + ' — ' + motReste(reste)
                          : motReste(reste);
        }
      } else {
        var a = arrets[cible];
        if (!a) return;
        etiquette = 'Prochaine station';
        station = a.nom;
        /* Quand la prochaine station EST la destination, « encore une
           station avant Clos Mûrier » se mord la queue. On dit alors ce
           que c'est. */
        sous = (cible === arrets.length - 1)
          ? 'Dernier arrêt de ce trajet.'
          : motReste(arrets.length - cible) + ' avant ' + fin.nom;
      }

      var phrase = etiquette + '|' + station + '|' + sous;
      if (!force && phrase === dernierePhrase) return;
      dernierePhrase = phrase;

      planEtiquette.textContent = etiquette;
      planStation.textContent = station;
      planReste.textContent = sous;

      /* Le nom accessible du canevas dit la même chose, en une phrase,
         et change à chaque station — pas à chaque image. */
      toile.setAttribute('aria-label',
        l.nom + ', ' + etiquette.toLowerCase() + ' ' + station + '. ' + sous);
      plan.setAttribute('aria-label', 'Plan de la ' + l.nom + '. ' + sous);
    }

    /* ================================================================
       Le choix du trajet
       ================================================================ */

    var trajetLigne = 0, trajetDepart = 0, trajetBut = -1;

    function ouvrirTrajet() {
      if (global.App) App.pause(true);
      trajetLigne = ligneIdx;
      /* On propose de repartir d'où l'on est : la station à quai si la
         rame y est, sinon celle vers laquelle elle roule. */
      var ici = arrets[iQuai >= 0 ? iQuai : cible];
      trajetDepart = ici ? ici.index : 0;
      trajetBut = -1;
      construireChoixTrajet();
      document.getElementById('panneau-trajet').showModal();
    }

    function listeBoutons(hoteId, items, choisi, action) {
      var h = document.getElementById(hoteId);
      h.textContent = '';
      items.forEach(function (it) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'choix-item';
        b.setAttribute('aria-pressed', it.cle === choisi ? 'true' : 'false');
        if (it.pastille) b.appendChild(Reseau.pastille(it.pastille));
        var t = document.createElement('span');
        t.appendChild(document.createTextNode(it.texte));
        if (it.sous) {
          var s = document.createElement('span');
          s.className = 'sous';
          s.textContent = it.sous;
          t.appendChild(s);
        }
        b.appendChild(t);
        b.addEventListener('click', function () { action(it.cle); });
        h.appendChild(b);
      });
    }

    function construireChoixTrajet() {
      listeBoutons('trajet-lignes', Reseau.lignes().map(function (l, i) {
        return { cle: i, texte: l.nom, pastille: l, sous: l.stations.length + ' stations' };
      }), trajetLigne, function (i) {
        trajetLigne = i; trajetDepart = 0; trajetBut = -1;
        construireChoixTrajet();
      });

      var l = Reseau.ligne(trajetLigne);

      listeBoutons('trajet-departs', l.stations.map(function (n, i) {
        return { cle: i, texte: n };
      }), trajetDepart, function (i) {
        trajetDepart = i; trajetBut = -1;
        construireChoixTrajet();
      });

      /* La destination : n'importe quelle autre station de la ligne. Le
         sens s'en déduit — il n'y a donc pas de notion de direction à
         comprendre en plus. */
      var buts = [];
      l.stations.forEach(function (n, i) {
        if (i === trajetDepart) return;
        var n2 = Math.abs(i - trajetDepart);
        buts.push({
          cle: i, texte: n,
          sous: ((i === 0 || i === l.stations.length - 1) ? 'terminus — ' : '') +
                (n2 === 1 ? 'une station' : n2 + ' stations')
        });
      });
      listeBoutons('trajet-buts', buts, trajetBut, function (i) {
        trajetBut = i;
        construireChoixTrajet();
      });

      document.getElementById('btn-partir').disabled = (trajetBut < 0);
    }

    function partir() {
      if (trajetBut < 0) return;
      construireTrajet(trajetLigne, trajetDepart, trajetBut);
      document.getElementById('panneau-trajet').close();
    }

    /* ================================================================
       Le dessin — la cabine
       ================================================================ */

    var L = 1, H = 1, cx = 0, cy = 0, f = 1, portee = 92;

    function ratio() {
      return global.App ? App.ratio() : Math.min(2, global.devicePixelRatio || 1);
    }

    function mesurer() {
      var r = ratio();

      var b = toile.getBoundingClientRect();
      var l = Math.max(1, Math.round(b.width * r));
      var h = Math.max(1, Math.round(b.height * r));
      /* Écrire width ou height efface le canevas, même pour la même
         valeur : on ne le fait donc que si la taille a changé. */
      if (toile.width !== l || toile.height !== h) { toile.width = l; toile.height = h; }
      L = toile.width; H = toile.height;
      cx = L / 2;
      cy = H * 0.50;
      /* La focale est tirée de la HAUTEUR, pas de la largeur : sinon un
         écran très large ouvrirait un champ vertical absurde et le
         tunnel paraîtrait écrasé. */
      f = H * 0.95;

      var pb = plan.getBoundingClientRect();
      var pl = Math.max(1, Math.round(pb.width * r));
      var ph = Math.max(1, Math.round(pb.height * r));
      if (plan.width !== pl || plan.height !== ph) { plan.width = pl; plan.height = ph; }
    }

    /* ================================================================
       La courbe
       ================================================================

       Un tunnel droit se reconnaît à ceci qu'on en voit le bout. C'est
       ce qui manquait le plus : quatre-vingts mètres de couloir
       rectiligne, répétés d'une station à l'autre, et le trajet devient
       une seule image qu'on regarde pendant dix minutes.

       ---- Ce qu'on calcule, et ce qu'on ne calcule pas ----

       On ne construit PAS une ligne courbe. Tout le jeu — les stations,
       les quais, la rame d'en face, les distances — vit sur un axe droit
       repéré par une seule cote z, et il n'était pas question d'y
       toucher pour un effet d'image. Ce qui est calculé, c'est
       uniquement le DÉCALAGE LATÉRAL de ce que l'on voit, par rapport à
       la direction où l'on regarde.

       Pour une courbure k(z) connue, l'écart latéral à la distance d
       vaut l'intégrale double de la courbure :

           ecart(d) = ∫₀^d (d−u) · k(x+u) du

       Avec une courbure sinusoïdale, cette intégrale a une forme close
       — trois cosinus, dont deux ne dépendent que de la position de la
       rame et se calculent une fois par image. C'est tout le calcul.
       Pas de table, pas de points mémorisés, rien à tenir à jour : la
       ligne n'existe nulle part, elle est une fonction.

       ---- Pourquoi le terme linéaire est juste ----

       L'écart contient un terme qui croît avec d. On pourrait le croire
       faux — une sinusoïde ne devrait pas dériver. Il est juste : il
       mesure l'écart par rapport à la tangente AU POINT OÙ L'ON EST.
       Quand on est au milieu d'une courbe, la voie devant s'écarte bel
       et bien régulièrement de la direction du regard. C'est ce terme
       qui fait que le tunnel fuit sur le côté au lieu de serpenter sur
       place, et c'est lui qui donne l'impression de tourner.

       ---- Pourquoi on ne voit plus le bout ----

       Rien n'a été ajouté pour fermer la vue : les tranches lointaines
       sont simplement poussées hors du cadre, et les tranches proches,
       peintes après, les recouvrent. L'occlusion vient toute seule de
       l'ordre du peintre. C'est exactement ce que fait une courbe
       réelle — la paroi intérieure masque la suite — et cela n'a coûté
       aucune géométrie. */
    /* Le réglage a demandé d'y revenir, et la raison mérite d'être
       écrite. Avec une longueur d'onde courte — cent quatre-vingts
       mètres, soit le double de la portée des phares —, la courbure
       changeait tellement vite dans le champ de vision que les deux
       termes de l'intégrale se compensaient presque : il restait six
       pixels d'écart au bout du tunnel. La courbe existait dans les
       nombres et pas dans l'image.

       Il faut donc que la courbure soit à peu près CONSTANTE sur la
       distance qu'on voit : quatre cents mètres de longueur d'onde pour
       cent cinquante de portée. On retrouve alors le cas d'école — un
       écart qui croît comme le carré de la distance, donc un décalage
       à l'écran qui croît linéairement — et le tunnel fuit visiblement
       sur le côté.

       Le rayon le plus serré est de deux cent trente-cinq mètres. C'est
       une vraie valeur de métro, et elle donne au bout du tunnel un
       écart d'environ un cinquième de la largeur de l'image. */
    var COURBE_L = 420;                    /* longueur d'onde de la courbure */
    var COURBE_A = 1 / 235;                /* courbure maximale : 1 / rayon */
    var courbeCos = 1, courbeSin = 0;

    /* À appeler une fois par image, avant tout dessin : les deux termes
       qui ne dépendent que de la position de la rame. */
    function majCourbe() {
      courbeCos = Math.cos(x / COURBE_L);
      courbeSin = Math.sin(x / COURBE_L);
    }

    function devers(d) {
      return COURBE_A * (COURBE_L * COURBE_L *
                         (courbeCos - Math.cos((x + d) / COURBE_L))
                         - COURBE_L * d * courbeSin);
    }

    function px(X, d) { return cx + ((X + devers(d)) * f) / d; }
    function py(Y, d) { return cy - ((Y - OEIL) * f) / d; }

    /* ---- Un ruban le long de la voie ----

       Tout ce qui court sur une grande longueur — un rail, le caniveau,
       un joint de carrelage — était dessiné d'un seul quadrilatère, du
       plan rapproché au bout de la portée. C'était juste tant que la
       voie était droite ; en courbe, un quadrilatère unique coupe à
       travers le tunnel comme une corde coupe un arc.

       On le découpe donc, en progression géométrique comme les tranches
       du tube : les segments proches sont courts, les lointains longs,
       et chacun couvre à l'écran à peu près la même longueur. Huit
       suffisent — au-delà, la corde est déjà plus fine que le trait. */
    function ruban(c, Xa, Ya, Xb, Yb, d1, d2, couleur, n) {
      if (d2 <= d1) return;
      var pas = Math.pow(d2 / d1, 1 / n);
      var u = d1;
      c.fillStyle = couleur;
      for (var i = 0; i < n; i++) {
        var v = (i === n - 1) ? d2 : u * pas;
        /* Segment par segment : en courbe, la moitié lointaine d'un rail
           est derrière la paroi quand sa moitié proche est encore en
           vue. Tester le ruban entier le ferait disparaître d'un bloc. */
        var m = (u + v) / 2;
        if (horsCouloir(px((Xa + Xb) / 2, m), m)) { u = v; continue; }
        c.beginPath();
        c.moveTo(px(Xa, u), py(Ya, u));
        c.lineTo(px(Xb, u), py(Yb, u));
        c.lineTo(px(Xb, v), py(Yb, v));
        c.lineTo(px(Xa, v), py(Ya, v));
        c.closePath();
        c.fill();
        u = v;
      }
    }

    function lumiere(d, quai) {
      var l = 1 - d / portee;
      if (l < 0) l = 0;
      l = 0.055 + 0.945 * l * l;
      if (quai > 0) {
        /* Une station est éclairée, et on la voit venir de loin : c'est
           la seule lumière du tunnel qui ne vienne pas des phares. */
        l = Math.max(l, (0.30 + 0.52 * Math.max(0, 1 - d / 210)) * quai);
      }
      return Math.min(1, l);
    }

    function gris(r, g, b, l) {
      return 'rgb(' + ((r * l) | 0) + ',' + ((g * l) | 0) + ',' + ((b * l) | 0) + ')';
    }

    /* Une face quelconque : quatre coins, chacun avec sa profondeur. La
       perspective s'applique coin par coin, donc une face dont la
       largeur change avec la distance — le quai qui s'évase — se dessine
       aussi bien qu'un mur droit. */
    function face(c, p, couleur) {
      c.fillStyle = couleur;
      c.beginPath();
      c.moveTo(px(p[0][0], p[0][2]), py(p[0][1], p[0][2]));
      for (var i = 1; i < 4; i++) c.lineTo(px(p[i][0], p[i][2]), py(p[i][1], p[i][2]));
      c.closePath();
      c.fill();
    }

    /* L'ouverture sur les quais, à une position donnée de la voie. Elle
       s'évase sur trois mètres au lieu de s'ouvrir d'un coup : on voit
       la bouche de la station arriver, et le polygone garde toujours le
       même nombre de points — donc la bande entre deux tranches se
       remplit sans cas particulier.

       Les deux côtés s'ouvrent ensemble, et de la même largeur : une
       station est une seule boîte, pas deux demi-stations qu'il faudrait
       tenir d'accord. */
    function quaiA(zAbs) {
      var a = aVue;
      if (!a) return null;
      var debut = a.pos - DEPART_QUAI, fin = a.pos + MARGE_NEZ;
      if (zAbs < debut - 3 || zAbs > fin + 3) return null;
      var t = Math.min((zAbs - (debut - 3)) / 3, (fin + 3 - zAbs) / 3, 1);
      if (t <= 0) return null;
      return { t: t, arret: a };
    }

    /* La section du tube à une distance donnée, éventuellement ouverte
       sur les quais. Les points vont du pied gauche au pied droit, par
       la voûte ; le sol referme. La voûte est tracée autour de l'axe du
       TUBE et non de la cabine : c'est ce décalage qui fait qu'on se
       sent assis d'un côté. */
    function section(d, zAbs, sortie) {
      var q = quaiA(zAbs);
      var pw = q ? PQ * q.t : 0;
      sortie.length = 0;

      function pt(X, Y) { sortie.push(px(X, d), py(Y, d)); }

      pt(XG, 0);
      if (pw > 0.01) {
        pt(XG, HQ); pt(XG - pw, HQ); pt(XG - pw, HQT); pt(XG, HQT);
      }
      pt(XG, HM);
      for (var i = 0; i <= 10; i++) {
        var th = Math.PI * (1 - i / 10);
        pt(XC + RX * Math.cos(th), HM + (HV - HM) * Math.sin(th));
      }
      pt(XD, HM);
      if (pw > 0.01) {
        pt(XD, HQT); pt(XD + pw, HQT); pt(XD + pw, HQ); pt(XD, HQ);
      }
      pt(XD, 0);
      return { pw: pw, q: q };
    }

    function cheminSection(c, pts, inverse) {
      var n = pts.length / 2;
      if (inverse) {
        for (var i = n - 1; i >= 0; i--) c.lineTo(pts[i * 2], pts[i * 2 + 1]);
      } else {
        c.moveTo(pts[0], pts[1]);
        for (var j = 1; j < n; j++) c.lineTo(pts[j * 2], pts[j * 2 + 1]);
      }
    }

    var ptsA = [], ptsB = [], aVue = null;
    /* Les tranches de quai mises de côté pendant la boucle du tunnel,
       six nombres chacune. Un tableau réutilisé d'une image à l'autre
       plutôt qu'un tableau d'objets recréé soixante fois par seconde —
       le ramasse-miettes n'a rien à faire ici. */
    var quais = [];

    /* La station visible depuis la cabine — celle qu'on vise, ou celle
       qu'on n'a pas encore fini de quitter. Au tout début du trajet, la
       rame est à quai à la PREMIÈRE station alors qu'elle vise déjà la
       deuxième : s'en tenir à la cible ouvrirait la partie en plein
       tunnel, sans le quai sous les fenêtres. Calculée une fois par
       image, puis relue par tout le dessin. */
    function arretEnVue() {
      for (var i = Math.max(0, cible - 1); i <= cible; i++) {
        var a = arrets[i];
        if (!a) continue;
        if (x <= a.pos + MARGE_NEZ + 6 && x + portee >= a.pos - DEPART_QUAI - 3) return a;
      }
      return null;
    }

    function dessinerTunnel(c) {
      var reduit = Reglages.mouvementReduit();
      portee = PORTEE[phares];
      aVue = arretEnVue();
      majCourbe();
      majCouloir();

      /* Les tranches sont découpées en PROGRESSION GÉOMÉTRIQUE et non
         en mètres : une tranche lointaine couvre alors à l'écran la
         même hauteur qu'une tranche proche, et le dégradé du tunnel n'a
         pas de bandes. Elles sont fixes par rapport à la cabine — ce
         qui donne le mouvement, ce sont les anneaux, les traverses, les
         lampes et le quai, posés sur la voie. */
      var n = reduit ? 26 : 38;
      var pas = Math.pow(portee / PRES, 1 / n);

      for (var k = n; k >= 1; k--) {
        var d2 = PRES * Math.pow(pas, k);
        var d1 = PRES * Math.pow(pas, k - 1);
        var dm = (d1 + d2) / 2;

        var iB = section(d2, x + d2, ptsB);
        var iA = section(d1, x + d1, ptsA);
        var l = lumiere(dm, iA.q ? iA.q.t : 0);

        c.fillStyle = gris(58, 64, 74, l);
        c.beginPath();
        cheminSection(c, ptsB, false);
        cheminSection(c, ptsA, true);
        c.closePath();
        c.fill();

        /* Le ballast, plus sombre que les piédroits. Il couvre les deux
           voies d'un seul tenant : il n'y a qu'un radier. */
        face(c, [[XG, 0, d1], [XD, 0, d1], [XD, 0, d2], [XG, 0, d2]], gris(30, 33, 39, l));

        if (iA.pw > 0.01 || iB.pw > 0.01) {
          /* Les quais ne se dessinent PAS ici, et c'est la seconde
             moitié de la correction « on voyait la station à travers
             les parois ». La première ne couvrait que l'habillage —
             carrelage, noms, bancs ; il restait la structure elle-même,
             dalles, nez de quai et murs du fond, et elle se voyait
             encore par les bords du tunnel.

             La raison tient en une phrase : une tranche de tunnel n'est
             pas un disque, c'est un ANNEAU. Elle ne peint que la bande
             entre deux sections, donc elle ne recouvre rien de ce qui
             a été peint HORS de sa propre silhouette. Or un quai est
             quatre mètres plus large que le tube : projeté de loin, il
             déborde justement par là, dans les coins de l'image que
             plus aucune tranche ne viendra repeindre.

             On met donc de côté, et on dessine après, en une passe
             découpée à la bouche de la station. L'ordre du plus loin au
             plus près est conservé puisqu'on parcourt la même boucle. */
          var lq = Math.max(l, 0.5 * (iA.q ? iA.q.t : 0));
          quais.push(iA.pw, iB.pw, d1, d2, l, lq);
        }
      }

      /* La passe des quais, à l'abri de la découpe. */
      if (quais.length) {
        var dBouche = aVue ? (aVue.pos - DEPART_QUAI - 3) - x : -1;
        var coupe = dBouche > PRES;
        if (coupe) {
          c.save();
          /* Le couloir AUSSI, et c'est ce qui manquait : la bouche de
             la station seule suffisait en ligne droite, où elle est la
             section la plus étroite du trajet. En courbe elle est
             décalée et déborde des sections qu'on traverse pour y
             arriver — et la structure du quai repassait par-dessus les
             parois. Les deux découpes se cumulent. */
          bandeCouloir(c, dBouche);
          section(dBouche, aVue.pos - DEPART_QUAI - 3, ptsA);
          c.beginPath();
          cheminSection(c, ptsA, false);
          c.closePath();
          c.clip();
        }
        for (var iq = 0; iq < quais.length; iq += 6) {
          trancheDeQuai(c, 1, quais[iq], quais[iq + 1], quais[iq + 2],
                        quais[iq + 3], quais[iq + 4], quais[iq + 5]);
          trancheDeQuai(c, -1, quais[iq], quais[iq + 1], quais[iq + 2],
                        quais[iq + 3], quais[iq + 4], quais[iq + 5]);
        }
        if (coupe) c.restore();
        quais.length = 0;
      }

      /* ---- Tout ce qui vient après le tube, par tranches ----

         Et « tout » veut dire tout : la voie, les anneaux, les câbles,
         les panneaux, les lampes, la poussière. La première version ne
         faisait passer par le couloir que les objets posés — lampes et
         panneaux — en laissant la voie et les anneaux dehors. Ils
         traversaient donc les parois exactement comme le reste, et
         c'est ce qu'on voyait encore : deux rails et des anneaux qui
         continuaient tranquillement par-dessus le mur intérieur d'une
         courbe. Ce qui est dessiné après le tube doit TOUT passer par
         le couloir, sans exception — c'est la seule règle qui tienne.

         Les tranches vont du plus loin au plus près, comme les tranches
         du tube lui-même. Chacune reprend la découpe à zéro dans son
         propre save() : on ne peut pas élargir une découpe, seulement
         la resserrer, donc on ne peut pas aller du plus près au plus
         loin en la cumulant. Dix découpes par image au lieu de quatre,
         et c'est le prix de l'ordre juste. */
      dessinerCouche(c, PRES, 1e9);
      dessinerStation(c);

      /* ---- Ce qu'on ne voit pas parce que la paroi est devant ----

         Depuis que la ligne tourne, tout ce qui est dessiné APRÈS le
         tube se posait par-dessus lui : les lampes, les panneaux, la
         rame d'en face et jusqu'à la poussière traversaient les murs
         dans les courbes. Le tube, lui, se masque tout seul — ses
         tranches se peignent du plus loin au plus près. Ce qui vient
         ensuite n'a pas cette chance.

         La parade est le COULOIR : l'intersection des sections du tube
         traversées avant d'arriver à l'objet. D'ici, un objet à
         soixante mètres ne se voit que par le trou que laissent toutes
         les sections comprises entre lui et nous — et en courbe, ce
         trou se ferme. C'est aussi la raison pour laquelle on ne voit
         pas loin dans une courbe réelle.

         Les objets sont donc dessinés en TROIS GROUPES de profondeur,
         chacun derrière un couloir un peu plus étroit que le précédent,
         les découpes s'ajoutant les unes aux autres. Trois groupes et
         non trente : la découpe est ce qui coûte le plus cher ici, et
         au-delà de trois l'image ne change plus.

         Le premier groupe n'a pas de découpe du tout. En deçà d'une
         douzaine de mètres, aucune paroi ne s'interpose — et un objet
         proche est justement celui qu'une découpe trop zélée ferait
         disparaître sous le nez. */
      /* La rame d'en face passe en dernier : elle est plus près de nous
         que le quai d'en face, dont elle cache le bas quand elle est à
         quai. Dessinée plus tôt, elle disparaîtrait derrière un mur
         qu'elle masque en réalité. Elle est rangée d'après son NEZ, qui
         est son point le plus proche, et bornée au plan rapproché :
         quand elle nous dépasse, son nez est DERRIÈRE nous et sa
         distance devient négative. */
      dessinerCroisement(c);


      /* La matière et l'air, par-dessus tout ce qui est solide : le
         mouchetis marbre les parois comme la rame d'en face, et la
         poussière flotte devant les deux. Ils sont DANS le tunnel, donc
         ils tremblent avec lui — voir dessinerCabineVue. */
      mouchetis(c);
    }

    /* Les jalons du couloir : les profondeurs auxquelles on relève une
       section pour en faire une découpe. Géométriques, comme tout ce
       qui parle de profondeur ici. */
    /* Les jalons sont resserrés par rapport au premier essai, et le
       pourquoi se calcule. Le bord du tube à l'écran, à la profondeur s,
       vaut à peu près XD·f/s + k·s·f/2 : le premier terme décroît avec
       la distance, le second croît. La borne la plus serrée n'est donc
       NI tout près NI tout loin, elle est au minimum de cette somme —
       vers trente-cinq mètres pour une courbe de deux cent trente-cinq
       mètres de rayon. Un jalon posé juste là vaut mieux que trois
       posés ailleurs. */
    var JALONS = [10, 19, 34, 55, 90];
    var bordG = [], bordD = [];

    /* ---- Le couloir, et pourquoi ce n'est plus une découpe ----

       Première version : une découpe de canevas par tranche de
       profondeur, cumulées. C'était juste, et c'était inutilisable —
       dix découpes de polygone par image ont fait tomber la cadence de
       144 à 30. Une découpe oblige le navigateur à construire un
       masque ; ce n'est pas une opération de dessin parmi d'autres,
       c'est la plus chère de toutes.

       Deuxième version, celle-ci : pas de découpe du tout, un TEST. Ce
       qui ferme le couloir en courbe, c'est le décalage LATÉRAL — rien
       ne bouge en hauteur. Il suffit donc de retenir, pour chaque
       jalon, le bord gauche et le bord droit du tube à l'écran, et d'en
       garder le plus restrictif au fur et à mesure qu'on s'enfonce.
       Deux tableaux de quatre nombres, calculés une fois par image.

       Vérifier qu'un objet est visible devient alors deux comparaisons.
       Un lampadaire, un caillou, un grain de poussière, une traverse :
       chacun demande si son abscisse à l'écran tient dans le couloir à
       sa profondeur. C'est exact pour tout ce qui est petit, et c'est
       presque tout ; pour ce qui est long — un rail, un câble — on
       teste segment par segment, ce qui revient au même.

       Le seul endroit qui garde une vraie découpe est la station : sa
       structure est trop grande pour un test par point, et elle a de
       toute façon besoin de la découpe de sa bouche. */
    function majCouloir() {
      var g = -1e9, d = 1e9;
      for (var i = 0; i < JALONS.length; i++) {
        if (JALONS[i] < portee) {
          g = Math.max(g, px(XG, JALONS[i]));
          d = Math.min(d, px(XD, JALONS[i]));
        }
        bordG[i] = g;
        bordD[i] = d;
      }
    }

    /* Vrai si l'objet est derrière une paroi. « sx » est son abscisse à
       l'écran, « d » sa distance. */
    function horsCouloir(sx, d) {
      var i = -1;
      for (var k = 0; k < JALONS.length; k++) {
        if (d > JALONS[k]) i = k; else break;
      }
      if (i < 0) return false;          /* plus proche que le premier jalon */
      return sx < bordG[i] || sx > bordD[i];
    }

    /* ---- Et pour ce qui est LARGE ----

       Un test par point suffit à une lampe ou à un caillou. Il ne suffit
       pas à un anneau, qui fait toute la largeur du tube, ni à une
       traverse, qui en fait la moitié : leur CENTRE pouvait être dans le
       couloir pendant que leur bord dépassait tranquillement derrière la
       paroi. C'est ce qui restait à voir — un centimètre de structure en
       avance dans les virages, et un centimètre d'anneau, c'est tout
       l'anneau puisqu'il n'est qu'un trait.

       On exige donc des objets larges que leurs DEUX bords tiennent. Ils
       disparaissent un peu tôt plutôt qu'un peu tard, et c'est le bon
       sens de l'erreur : une structure qui s'arrête un mètre trop tôt au
       fond d'une courbe ne se remarque pas, une structure qui traverse
       un mur se remarque tout de suite. */
    function horsCouloirLarge(sxG, sxD, d) {
      return horsCouloir(sxG, d) || horsCouloir(sxD, d);
    }

    /* Pour la station, le couloir devient une simple BANDE VERTICALE
       posée en découpe. Un rectangle coûte à peu près rien là où quatre
       polygones coûtaient cher, et il dit la même chose : en courbe,
       c'est le décalage latéral qui ferme la vue, pas la hauteur. */
    function bandeCouloir(c, d) {
      var i = -1;
      for (var k = 0; k < JALONS.length; k++) {
        if (d > JALONS[k]) i = k; else break;
      }
      if (i < 0) return;
      c.beginPath();
      c.rect(bordG[i], 0, Math.max(0, bordD[i] - bordG[i]), H);
      c.clip();
    }

    /* Tout ce qui est posé dans le tunnel et qui n'est pas le tunnel.
       Rassemblé en une seule fonction pour que chaque groupe de
       profondeur en fasse un appel — et pour qu'on n'oublie pas, en
       ajoutant un objet un jour, de le faire passer par le couloir.

       La rame d'en face est rangée d'après son NEZ, qui est son point
       le plus proche : son arrière se trouve donc un peu moins découpé
       qu'il ne devrait. Elle fait quatre-vingts mètres et le couloir ne
       change guère sur cette longueur ; la découper voiture par voiture
       coûterait cinq découpes pour un pixel. */
    function dessinerCouche(c, dMin, dMax) {
      dessinerVoie(c, dMin, dMax);
      dessinerAnneaux(c, dMin, dMax);
      dessinerCables(c, dMin, dMax);
      dessinerPK(c, dMin, dMax);
      dessinerSecours(c, dMin, dMax);
      dessinerLimitation(c, dMin, dMax);
      dessinerLampes(c, dMin, dMax);
      dessinerPoussiere(c, dMin, dMax);
    }

    /* Une tranche de quai, d'un côté ou de l'autre du tube. Les deux
       quais d'une station passent par le même code : deux copies
       finiraient par ne plus avoir la même bande d'éveil. « s » est la
       direction vers l'extérieur — vers le mur du fond. */
    function trancheDeQuai(c, s, pw1, pw2, d1, d2, l, lq) {
      var bord = (s > 0) ? XD : XG;          /* le nez de quai */
      var w1 = bord + s * pw1, w2 = bord + s * pw2;

      // Dégradé en perspective. Les murs à gauche et à droite sont
      // éclairés depuis le plafond, avec une ombre au ras de la dalle.
      var dm = Math.sqrt(d1 * d2);
      var mur = gris(205, 211, 218, lq);
      if (dm < 75) {
        mur = c.createLinearGradient(0, py(HQT, dm), 0, py(HQ, dm));
        mur.addColorStop(0, gris(113, 127, 145, lq));
        mur.addColorStop(0.18, gris(237, 235, 219, lq));
        mur.addColorStop(0.58, gris(209, 218, 227, lq));
        mur.addColorStop(1, gris(136, 151, 164, lq));
      }

      /* la dalle */
      face(c, [[bord, HQ, d1], [w1, HQ, d1], [w2, HQ, d2], [bord, HQ, d2]],
           gris(150, 152, 158, lq));
      /* la bande d'éveil, au bord */
      face(c, [[bord, HQ, d1], [bord + s * 0.5, HQ, d1],
               [bord + s * 0.5, HQ, d2], [bord, HQ, d2]], gris(205, 170, 60, lq));
      /* le nez de quai, sous la dalle */
      face(c, [[bord, 0, d1], [bord, HQ, d1], [bord, HQ, d2], [bord, 0, d2]],
           gris(44, 47, 53, l));
      /* le mur du fond, carrelé */
      face(c, [[w1, HQ, d1], [w1, HQT, d1], [w2, HQT, d2], [w2, HQ, d2]],
           mur);
    }

    /* ---- Les irrégularités du ballast ----

       Le radier était une nappe unie, et une nappe unie n'est pas du
       ballast — c'est du bitume. On y sème donc une cinquantaine de
       taches, plus claires ou plus sombres que le fond, de tailles et
       de places irrégulières.

       Elles sont tirées d'un HASARD REPRODUCTIBLE : un sinus haché,
       fonction du numéro de la tache, qui redonne toujours le même
       nombre pour le même numéro. C'est la condition pour qu'elles
       restent clouées au sol — avec un Math.random() par image, elles
       grouilleraient, et un sol qui grouille est pire qu'un sol uni.
       Aucun tableau à garder non plus : la position se recalcule, elle
       ne se mémorise pas.

       Le pas est irrégulier À DESSEIN, et c'est aussi ce qui les rend
       sûres : des taches régulièrement espacées redeviendraient un
       motif qui bat à la vitesse de la rame. Leur contraste reste
       faible pour la même raison. */
    function alea(n) {
      var s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
      return s - Math.floor(s);
    }

    /* Petites et nombreuses plutôt que grosses et rares : c'est ce qui
       fait la différence entre du ballast et des flaques. Le pas est
       passé de quatre-vingt-dix à vingt-six centimètres et les tailles
       ont fondu d'autant — on en sème trois fois plus pour le même prix,
       parce que le coût est dans le nombre de CHEMINS ouverts et non
       dans le nombre de rectangles : quatre casiers, quatre chemins,
       qu'il y en ait cinquante ou deux cents.

       En contrepartie, la portée se raccourcit : une tache plus petite
       tombe sous le pixel plus tôt, et une tache d'un pixel qui se
       déplace scintille au lieu de texturer. Celles qui n'ont plus la
       taille d'être vues ne sont donc pas écrasées à un pixel — elles
       sont abandonnées. */
    var PAS_BALLAST = 0.26;
    var LOIN_BALLAST = 34;

    /* Cinquante taches, mais QUATRE appels de dessin. Chacune pour soi,
       c'était cinquante chemins ouverts et refermés par image, et cela
       se mesurait : la cadence tombait d'un bon tiers. Elles sont donc
       rangées en quatre casiers de clarté, et chaque casier part en un
       seul chemin et un seul remplissage.

       Un rectangle d'écran plutôt qu'un quadrilatère projeté, aussi :
       une tache de vingt centimètres vue à trente mètres fait trois
       pixels, et personne ne verra jamais que sa perspective a été
       arrondie. C'est le genre d'économie qu'on ne s'autorise que là où
       elle ne se voit pas — la même approximation sur une paroi se
       verrait tout de suite. */
    var CASIERS = 4;

    function ballast(c, dMin, dMax) {
      var fin = Math.min(portee, LOIN_BALLAST, dMax);
      var k0 = Math.floor((x + PRES) / PAS_BALLAST);
      var k1 = Math.floor((x + fin) / PAS_BALLAST);
      var casiers = [], i;
      for (i = 0; i < CASIERS; i++) casiers.push(null);

      for (var k = k1; k >= k0; k--) {
        var d = (k + alea(k)) * PAS_BALLAST - x;
        /* Rien en deçà de trois mètres : sous la rame, le radier n'est
           plus dans le champ, et c'est là que toute approximation de
           perspective coûte le plus cher. */
        if (d < 3 || d > fin || d < dMin) continue;
        var w = 0.035 + alea(k + 1700) * 0.085;
        /* Entre les deux piédroits, et pas un centimètre au-delà : le
           radier va de XG à XD, et une tache tirée hors de cet
           intervalle se posait sur le mur, à mi-hauteur, comme un
           timbre collé là. On a mis un moment à comprendre ce que
           faisaient ces petits rectangles sombres sur la paroi. */
        var Xc = XG + 0.35 + alea(k + 9001) * (XD - XG - 0.7);
        var lg = Math.min(1, lumiere(d, 0) * (0.70 + alea(k + 555) * 0.66));

        /* La hauteur du rectangle se PROJETTE, elle ne s'estime pas.
           Estimée — « la largeur, fois un facteur d'écrasement » —, elle
           tenait la route au loin et explosait de près : à deux mètres,
           une tache de trente centimètres se dessinait sur cent pixels
           de haut, c'est-à-dire un gros rectangle sombre posé en
           travers du bas de l'image, par-dessus le nez de quai et les
           piédroits. C'était ce que l'on voyait « à travers les parois
           du quai ».

           Deux soustractions donnent la vraie hauteur : le bord proche
           moins le bord lointain. Le raccourci ne valait rien et ne
           faisait rien gagner. */
        var len = w * 2.2;
        var yPres = py(0.035, d), yLoin = py(0.035, d + len);
        var sh = yPres - yLoin;
        var sw = px(Xc + w, d) - px(Xc - w, d);
        if (sw < 1.3 || sh < 0.7) continue;      /* trop petite : elle scintillerait */
        var sxc = px(Xc, d);
        if (horsCouloir(sxc, d)) continue;
        var r = [sxc - sw / 2, yLoin, sw, sh];
        var ic = Math.min(CASIERS - 1, (lg * CASIERS) | 0);
        if (!casiers[ic]) casiers[ic] = [];
        casiers[ic].push(r);
      }

      for (i = 0; i < CASIERS; i++) {
        var lot = casiers[i];
        if (!lot) continue;
        c.fillStyle = gris(38, 41, 48, (i + 0.5) / CASIERS);
        c.beginPath();
        for (var j = 0; j < lot.length; j++) {
          c.rect(lot[j][0], lot[j][1], lot[j][2], lot[j][3]);
        }
        c.fill();
      }
    }

    function dessinerVoie(c, dMin, dMax) {
      ballast(c, dMin, dMax);
      /* La nôtre, puis celle d'en face. Celle d'en face est plus sombre,
         et ce n'est pas un effet de style : le faisceau des phares est
         dirigé vers notre voie. Sans cet écart, les quatre rails se
         liraient comme une seule voie démesurément large. */
      uneVoie(c, 0, 1, dMin, dMax);
      uneVoie(c, -ENTREVOIE, 0.74, dMin, dMax);
      caniveau(c, dMin, dMax);
    }

    function uneVoie(c, axe, eclat, dMin, dMax) {
      /* Les traverses d'abord : elles passent sous les rails.

         Celles d'en face s'arrêtent à soixante mètres. Au-delà elles font
         moins d'un pixel de haut : les dessiner doublerait le coût de la
         voie sans rien ajouter à l'image. */
      var loin = (eclat < 1) ? Math.min(portee, 60) : portee;
      /* Combien de traverses passent par seconde, et donc combien de
         relief on a le droit de leur donner. Calculé une fois par voie
         et non par traverse : c'est la même vitesse pour toutes. */
      var relief = 1 - Math.min(1, Math.max(0, (v / ECART_TRAVERSE - 2) / 2));
      var z0 = Math.ceil((x + PRES) / ECART_TRAVERSE) * ECART_TRAVERSE;
      var zF = z0 + Math.floor(loin / ECART_TRAVERSE) * ECART_TRAVERSE;
      for (var z = zF; z >= z0; z -= ECART_TRAVERSE) {
        var d = z - x;
        if (d < PRES || d > loin) continue;
        if (d < dMin || d >= dMax) continue;
        if (horsCouloirLarge(px(axe - 1.3, d), px(axe + 1.3, d), d)) continue;
        /* Faible contraste, volontairement : une traverse qui passe
           huit fois par seconde doit rester une texture, et jamais un
           clignotement.

           Elle a maintenant une ÉPAISSEUR, et c'est ce qui la sort du
           sol. Une traverse posée à plat au ras du ballast n'était
           qu'un rectangle plus clair : rien, dans une image éclairée
           de face, ne venait dire qu'elle dépasse. Nos phares étant au
           niveau de l'œil, aucune ombre portée n'est jamais visible —
           c'est d'ailleurs la raison de fond pour laquelle tout
           paraissait plat ici.

           La parade est de donner à chaque objet une face qui nous
           regarde. Le petit tableau vertical de douze centimètres prend
           la lumière de plein fouet, le dessus la prend en rasant : la
           différence des deux fait le relief, sans une seule ombre.

           MAIS ce relief s'efface avec la vitesse, et c'est une règle
           de sécurité avant d'être une règle de dessin. Les traverses
           sont tous les 2,40 m : à soixante-dix à l'heure, il en passe
           huit par seconde. Des barres franches à cette cadence, ce
           n'est plus une texture, c'est un stroboscope — et la règle
           WCAG 2.3.1 se compte en éclats par seconde, pas en
           intentions. Au-delà de quatre par seconde, la face avant
           reprend donc exactement la teinte du dessus et la traverse
           redevient le rectangle plat qu'elle était : on retrouve mot
           pour mot le compromis d'origine, à ceci près qu'en dessous de
           deux par seconde — à l'arrêt, à l'approche d'un quai, en
           manœuvre — on voit enfin qu'elles dépassent. */
        var lt = lumiere(d, 0) * eclat;
        face(c, [[axe - 1.3, 0.12, d], [axe + 1.3, 0.12, d],
                 [axe + 1.3, 0.12, d + 0.55], [axe - 1.3, 0.12, d + 0.55]],
             gris(54, 57, 64, lt));
        /* La face avant ne se dessine qu'en deçà de trente mètres :
           au-delà, douze centimètres de haut font moins d'un pixel, et
           on paierait un quadrilatère par traverse pour rien. */
        if (relief > 0.02 && d < 30) {
          face(c, [[axe - 1.3, 0, d], [axe + 1.3, 0, d],
                   [axe + 1.3, 0.12, d], [axe - 1.3, 0.12, d]],
               gris(54 + 22 * relief, 57 + 23 * relief, 64 + 24 * relief, lt));
        }
      }

      /* Un rail droit se projette en segment droit : deux quadrilatères
         suffisent, du plan rapproché jusqu'au bout de la portée.

         Mais d'un gris CONSTANT, comme ils l'étaient, ils étaient la
         seule surface du tunnel à désobéir à la lumière : aussi clairs
         à cent mètres qu'à trois, parce qu'un quadrilatère unique n'a
         qu'une couleur. Un dégradé le long de leur projection coûte
         exactement le même quadrilatère et leur rend la distance.

         Le dégradé est tracé en coordonnées d'ÉCRAN, du point proche au
         point lointain. C'est permis ici, et seulement ici : un rail
         droit se projette en segment droit, donc l'axe du dégradé tombe
         pile sur l'axe du rail. Sur une surface courbe, il faudrait
         revenir aux tranches.

         Par-dessus, un filet plus étroit et plus clair, qui meurt vite :
         le champignon est poli par les roues, et c'est cette lueur qui
         file dans le noir — de tout le tunnel, c'est elle qui raconte
         le mieux qu'on avance. */
      /* Les rails sont bornés à la tranche de profondeur en cours : en
         courbe, un rail dessiné d'un bout à l'autre traverse les parois
         comme le reste. Le dégradé, lui, garde les deux VRAIS bouts du
         rail : chaque tranche y puise la part qui la concerne, et le
         rail reste d'une seule teinte continue d'un bout à l'autre. */
      var rd1 = Math.max(PRES, dMin), rd2 = Math.min(portee, dMax);
      if (rd2 <= rd1) return;
      for (var s = -1; s <= 1; s += 2) {
        var Xr = axe + s * VOIE;
        var xP = px(Xr, PRES), yP = py(0.16, PRES);
        var xL = px(Xr, portee), yL = py(0.16, portee);

        /* Le rail s'éteint PLUS LENTEMENT que les parois, et ce n'est
           pas une facilité : un acier poli vu en rasant renvoie la
           lumière bien au-delà de ce qu'une paroi mate en garde. Sans
           ce plancher, les rails disparaissaient à vingt mètres et le
           tunnel perdait ce qui le dit le mieux — deux traits qui
           convergent. */
        /* Le dégradé reste tracé entre les deux BOUTS du rail, même si
           le rail n'est plus droit : c'est une corde, et chaque segment
           y puise la part qui le recouvre. L'écart entre la corde et
           l'arc ne change que l'endroit exact où le rail s'assombrit,
           de quelques pour cent — personne ne peut le voir, et cela
           économise huit dégradés par rail. */
        var g = c.createLinearGradient(xP, yP, xL, yL);
        g.addColorStop(0, gris(158, 166, 180, lumiere(PRES, 0) * eclat));
        g.addColorStop(0.30, gris(132, 140, 152,
                       Math.max(0.46, lumiere(portee * 0.18, 0)) * eclat));
        g.addColorStop(1, gris(104, 112, 126,
                       Math.max(0.20, lumiere(portee, 0)) * eclat));
        ruban(c, Xr - 0.04, 0.16, Xr + 0.04, 0.16, rd1, rd2, g, 5);

        var h = c.createLinearGradient(xP, yP, xL, yL);
        h.addColorStop(0, 'rgba(238,244,252,' + (0.52 * eclat).toFixed(3) + ')');
        h.addColorStop(0.20, 'rgba(214,226,240,' + (0.15 * eclat).toFixed(3) + ')');
        h.addColorStop(1, 'rgba(196,210,228,0)');
        ruban(c, Xr - 0.017, 0.166, Xr + 0.017, 0.166, rd1, rd2, h, 5);
      }
    }

    /* Le caniveau à câbles, entre les deux voies. Un prisme droit, donc
       deux quadrilatères comme pour un rail — et le seul qui compte est
       celui de son flanc droit, le seul que la cabine voie.

       Il n'est pas décoratif : c'est lui qui sépare les deux voies à
       l'œil. Sans rien entre elles, le ballast forme une seule nappe et
       la voie d'en face n'a plus de bord. */
    function caniveau(c, dMin, dMax) {
      var Xb = XC + 0.34, Ht = 0.30;
      var l0 = lumiere(PRES, 0) * 0.8;
      var d1 = Math.max(PRES, dMin), d2 = Math.min(portee, dMax);
      if (d2 <= d1) return;
      ruban(c, XC - 0.34, Ht, Xb, Ht, d1, d2, gris(72, 76, 84, l0), 5);
      ruban(c, Xb, 0, Xb, Ht, d1, d2, gris(44, 47, 53, l0), 5);
    }

    function dessinerAnneaux(c, dMin, dMax) {
      var z0 = Math.ceil((x + PRES) / ECART_VOUSSOIR) * ECART_VOUSSOIR;
      var zF = z0 + Math.floor(portee / ECART_VOUSSOIR) * ECART_VOUSSOIR;
      for (var z = zF; z >= z0; z -= ECART_VOUSSOIR) {
        var d = z - x;
        if (d < PRES || d > portee) continue;
        if (d < dMin || d >= dMax) continue;
        if (horsCouloirLarge(px(XG, d), px(XD, d), d)) continue;
        var info = section(d, z, ptsA);
        c.strokeStyle = gris(88, 95, 106, lumiere(d, info.q ? info.q.t : 0));
        c.lineWidth = Math.max(1, (f / d) * 0.05);
        c.beginPath();
        cheminSection(c, ptsA, false);
        c.stroke();
      }
    }

    function dessinerCables(c, dMin, dMax) {
      var l = lumiere(portee * 0.3, 0);
      for (var s = -1; s <= 1; s += 2) {
        for (var h = 0; h < 2; h++) {
          /* Sous la hauteur de l'œil, et c'est délibéré : un câble posé
             juste à hauteur d'œil se projette en droite parfaitement
             horizontale, quelle que soit la distance, et ne ressemble
             plus à rien. */
          var Y = 1.45 + h * 0.28;
          var X = (s > 0) ? (XD - 0.10) : (XG + 0.10);
          c.strokeStyle = gris(70, 74, 82, l);
          c.lineWidth = Math.max(1, (f / (portee * 0.5)) * 0.02);
          c.beginPath();
          var premier = true;
          for (var z = Math.ceil((x + PRES) / 4) * 4; z < x + portee; z += 4) {
            var d = z - x;
            /* Un pas de marge de chaque côté : la ligne brisée est
               découpée en tranches comme le reste, et sans ce
               recouvrement il resterait un trou de quatre mètres à
               chaque frontière. */
            if (d < dMin - 4.5 || d > dMax + 4.5) { premier = true; continue; }
            /* Là où la paroi s'ouvre sur les quais, il n'y a plus de
               paroi pour porter un câble : le trait s'interrompt, puis
               reprend de l'autre côté de la station. Sans cela, les
               câbles traversent le carrelage comme deux rampes. Les deux
               parois s'ouvrant ensemble, les quatre câbles s'arrêtent
               ensemble. */
            var q = quaiA(z);
            if (q && q.t > 0.25) { premier = true; continue; }
            /* une flèche entre deux supports : un câble tendu droit ne
               ressemble à rien */
            var fl = 0.07 * Math.sin((z % ECART_VOUSSOIR) / ECART_VOUSSOIR * Math.PI);
            var sx = px(X, d), sy = py(Y - fl, d);
            if (horsCouloir(sx, d)) { premier = true; continue; }
            if (premier) { c.moveTo(sx, sy); premier = false; } else c.lineTo(sx, sy);
          }
          c.stroke();
        }
      }
    }

    /* ---- Les lampes de service ---- */
    function dessinerLampes(c, dMin, dMax) {
      var reduit = Reglages.mouvementReduit();
      var a = reduit ? 0.34 : 0.55;
      for (var i = lampes.length - 1; i >= 0; i--) {
        var d = lampes[i].z - x;
        if (d < PRES || d > portee * 1.6) continue;
        if (d < dMin || d >= dMax) continue;
        var sx = px(lampes[i].cote > 0 ? (XD - 0.14) : (XG + 0.14), d);
        if (horsCouloir(sx, d)) continue;
        var sy = py(LAMPE_HAUTEUR, d);
        var r = Math.max(1.2, (f / d) * (reduit ? 0.055 : 0.085));
        var g = c.createRadialGradient(sx, sy, 0, sx, sy, r * 4);
        g.addColorStop(0, 'rgba(255,228,180,' + a + ')');
        g.addColorStop(0.35, 'rgba(255,214,150,' + (a * 0.34) + ')');
        g.addColorStop(1, 'rgba(255,200,130,0)');
        c.fillStyle = g;
        c.beginPath();
        c.arc(sx, sy, r * 4, 0, 6.2832);
        c.fill();
        c.fillStyle = 'rgba(255,240,215,' + (a + 0.3) + ')';
        c.beginPath();
        c.arc(sx, sy, r, 0, 6.2832);
        c.fill();
      }
    }

    /* ---- Les quais : carrelage, nom, bancs, repère ----

       Deux quais, et ils ne portent pas la même chose.

       Le nôtre porte le repère d'arrêt : il ne s'adresse qu'à nous, et
       un repère peint en face ne voudrait rien dire.

       Celui d'en face porte le nom écrit plus grand et moins souvent.
       Plus grand parce qu'il est plus loin — cinq mètres de plus, donc
       des lettres plus petites à l'écran à taille égale. Moins souvent
       parce qu'une fois la rame arrêtée, c'est LUI qu'on lit : le nom de
       notre propre quai est alors à un mètre du pare-brise, étiré sur
       toute la largeur de l'écran et illisible. */
    function dessinerStation(c) {
      var a = aVue;
      if (!a) return;
      var debut = a.pos - DEPART_QUAI, fin = a.pos + MARGE_NEZ;

      /* ---- On ne voit une station qu'à travers la bouche du tunnel ----

         Le défaut, signalé en jeu : en approche, le carrelage de la
         station se voyait À TRAVERS les parois du tunnel, de part et
         d'autre. C'est le propre de l'algorithme du peintre, et cela
         n'avait rien d'un détail de réglage : les tranches de tunnel se
         peignent du plus loin au plus près, puis l'habillage du quai se
         peint PAR-DESSUS TOUT, y compris par-dessus des parois qui sont
         pourtant devant lui. Le mur de quai est à quatre mètres plus à
         droite que le piédroit : projeté, il déborde largement de
         l'ouverture, et ce débord se posait sur le tunnel.

         La parade coûte quatre lignes : on découpe la section du tube à
         l'entrée de la station, et on n'autorise l'habillage qu'à
         l'intérieur. C'est exactement ce que fait l'œil — d'ici, une
         station ne se voit que par le trou au bout du tunnel, et elle
         s'élargit à mesure qu'on s'en approche parce que ce trou
         s'élargit.

         Une fois la bouche franchie, plus de découpe : on est dedans,
         et il n'y a plus rien devant. */
      var dBouche = (debut - 3) - x;
      var decoupe = dBouche > PRES;
      if (decoupe) {
        c.save();
        /* Le couloir d'abord, la bouche ensuite. La bouche seule
           suffisait tant que la ligne était droite : elle est la
           section la plus étroite du trajet jusqu'à la station. En
           courbe elle ne l'est plus — elle est décalée, et elle déborde
           des sections qu'on traverse pour y arriver. Les deux
           découpes se cumulent, et c'est leur intersection qui est
           juste. */
        bandeCouloir(c, dBouche);
        section(dBouche, debut - 3, ptsA);
        c.beginPath();
        cheminSection(c, ptsA, false);
        c.closePath();
        c.clip();
      }

      /* Celui d'en face d'abord : il est plus loin. */
      habillerQuai(c, a, -1, debut, fin);
      habillerQuai(c, a, 1, debut, fin);

      /* Le repère est lui aussi DANS la station — mât planté sur le
         quai, à quatre-vingts centimètres au-delà du piédroit — donc il
         reste à l'intérieur de la découpe. Sorti de là, il traversait le
         tunnel comme le reste. */

      /* ---- Le repère d'arrêt ----
         Posé dix mètres DEVANT le point d'arrêt du nez, et non dessus :
         un repère à hauteur du nez serait à côté de la cabine, donc
         invisible au moment précis où l'on en a besoin. À dix mètres il
         reste dans le pare-brise, bien lisible, quand la rame est
         correctement arrêtée — et il n'écrase pas la vue. */
      var dr = (a.pos + 10) - x;
      if (dr > PRES && dr < portee) {
        var lr = Math.max(lumiere(dr, 1), 0.55);
        var juste = (arrets[iQuai] === a) && auRepere();
        var Xr = XD + 0.80;

        /* Le mât a maintenant DEUX faces, et c'est tout ce qui le
           sépare d'un trait. Il n'avait que son flanc, un plan parallèle
           au regard, qui ne prend la lumière qu'en rasant ; sa face
           avant, elle, est tournée vers nos phares et les prend de plein
           fouet. Deux quadrilatères, un montant rond — c'est la même
           règle que pour les traverses, et elle vaut pour tout ce qui
           est posé le long de la voie. */
        var Xr2 = Xr + 0.09;
        ombreAuSol(c, Xr - 0.08, Xr2 + 0.08, dr - 0.06, dr + 0.11, 1);
        face(c, [[Xr, HQ, dr], [Xr, HQ + 2.3, dr],
                 [Xr, HQ + 2.3, dr + 0.09], [Xr, HQ, dr + 0.09]],
             gris(74, 79, 88, lr));
        face(c, [[Xr, HQ, dr], [Xr2, HQ, dr],
                 [Xr2, HQ + 2.3, dr], [Xr, HQ + 2.3, dr]],
             gris(108, 114, 125, lr));
        /* Un socle : un mât qui sort du quai sans rien autour a l'air
           planté, pas fixé. */
        face(c, [[Xr - 0.08, HQ, dr - 0.06], [Xr2 + 0.08, HQ, dr - 0.06],
                 [Xr2 + 0.08, HQ + 0.11, dr - 0.06], [Xr - 0.08, HQ + 0.11, dr - 0.06]],
             gris(96, 102, 112, lr));

        /* Le panneau est tourné VERS LA CABINE, et il a rétréci de
           moitié en y gagnant. Dans le plan du mur, il fallait un mètre
           et demi de long pour qu'il reste lisible en fuite ; de face,
           soixante centimètres suffisent et se lisent mieux. Un repère
           d'arrêt réel est d'ailleurs monté comme cela, perpendiculaire
           à la paroi, face aux rames qui arrivent.

           Trois épaisseurs : un cadre clair, le fond sombre, puis le
           champ coloré. Le cadre ne fait que quatre centimètres et il
           change tout — c'est lui qui fait un objet accroché au mât
           plutôt qu'une tache peinte derrière. Le fond sombre, lui,
           reste indispensable : un triangle jaune posé sur un carrelage
           blanc très éclairé ne se détache pas, et c'est précisément
           contre ce mur-là qu'on le regarde. */
        var Xp = Xr + 0.045;           /* centré sur le mât */
        plaqueFace(c, Xp, HQ + 1.26, HQ + 2.04, dr, 0.33, '#9DA9B8', lr);
        plaqueFace(c, Xp, HQ + 1.30, HQ + 2.00, dr, 0.29, '#141C26', lr);
        plaqueFace(c, Xp, HQ + 1.34, HQ + 1.96, dr, 0.25,
                   juste ? '#13331F' : '#2A2412', lr);

        /* Le triangle, pointe en bas : il montre l'endroit. C'est la même
           forme et la même couleur que la cible de la règle du tableau de
           bord — on apprend le signe une fois. */
        triangleFace(c, Xp, dr, 0.19, HQ + 1.88, HQ + 1.42,
                     juste ? '#4FD08A' : '#F2C14E', lr);
      }

      if (decoupe) c.restore();
    }

    /* Un quai : le carrelage du mur du fond, les bancs, le nom. « s »
       donne le côté — 1 le nôtre, -1 celui d'en face. */
    function ombreAuSol(c, a, b, d1, d2, s) {
      if (d1 < PRES || d1 > 55) return;
      var z = Math.max(PRES, d1 - 0.10);
      face(c, [[a-s*0.06,HQ,z], [b,HQ,z], [b+s*0.22,HQ,d2+0.38],
               [a+s*0.12,HQ,d2+0.38]], 'rgba(15,24,40,.18)');
      face(c, [[a,HQ,d1], [b,HQ,d1], [b+s*0.12,HQ,d2+0.19],
               [a+s*0.10,HQ,d2+0.19]], 'rgba(10,18,30,.32)');
    }

    function habillerQuai(c, a, s, debut, fin) {
      var Xmur = (s > 0) ? (XD + PQ) : (XG - PQ);

      // Les bandes suivent la courbe dans la même découpe que le mobilier.
      // Aucun filtre plein écran, aucune texture ou lumière clignotante.
      var proche = Math.max(PRES, debut - x), loin = Math.min(portee, fin - x);
      var bord = s > 0 ? XD : XG;
      if (loin > proche) {
        ruban(c, Xmur, HQ, Xmur - s * 0.62, HQ, proche, loin, 'rgba(20,32,49,.11)', 9);
        ruban(c, Xmur, HQ, Xmur - s * 0.17, HQ, proche, loin, 'rgba(16,26,40,.22)', 9);
        ruban(c, bord, HQ - 0.13, bord, HQ, proche, loin, 'rgba(0,6,16,.5)', 9);
        ruban(c, bord, HQ, bord + s * 0.06, HQ, proche, loin, 'rgba(255,244,179,.53)', 9);
        ruban(c, bord + s * 0.52, HQ, bord + s * 0.57, HQ, proche, loin, 'rgba(37,34,32,.5)', 9);
        // Une corniche et son diffuseur continu. L'intensité décroît vers le tunnel.
        var Xl = bord + s * 0.84;
        var lum = c.createLinearGradient(px(Xl, proche), 0, px(Xl, loin), 0);
        lum.addColorStop(0, 'rgba(255,243,203,.94)');
        lum.addColorStop(1, 'rgba(217,222,215,.46)');
        ruban(c, Xl, HQT, Xl, HQT - 0.115, proche, loin, '#26303c', 10);
        ruban(c, Xl, HQT - 0.115, Xl + s * 0.32, HQT - 0.115, proche, loin, lum, 10);
        ruban(c, Xl, HQT - 0.065, Xl, HQT - 0.11, proche, loin, lum, 10);
        ruban(c, Xl + s * 0.32, HQT, Xmur, HQT, proche, loin, 'rgba(255,221,158,.16)', 10);
      }

      /* le carrelage : des joints verticaux tous les 1,2 m */
      var zd = Math.ceil(Math.max(debut, x + PRES) / 1.2) * 1.2;
      var zf = Math.floor(Math.min(fin, x + portee) / 1.2) * 1.2;
      for (var z = zf; z >= zd; z -= 1.2) {
        var d = z - x;
        if (d < PRES) continue;
        // Les joints au sol s'estompent dans la distance.
        if (d < 26 && !Reglages.mouvementReduit()) {
          c.strokeStyle = 'rgba(27,39,54,' + (0.32 * (1 - d / 26)) + ')';
          c.lineWidth = Math.max(0.7, f / d * 0.012);
          c.beginPath();
          c.moveTo(px(bord + s * 0.58, d), py(HQ, d));
          c.lineTo(px(Xmur, d), py(HQ, d));
          c.stroke();
        }
        c.strokeStyle = gris(160, 170, 182, lumiere(d, 1));
        c.lineWidth = Math.max(1, (f / d) * 0.012);
        c.beginPath();
        c.moveTo(px(Xmur, d), py(HQ, d));
        c.lineTo(px(Xmur, d), py(HQT, d));
        c.stroke();
      }

      /* Et les joints HORIZONTAUX, qui manquaient. Ce sont eux qui
         portent la profondeur : les verticaux se contentent de défiler,
         tandis que les horizontaux fuient vers le point de fuite, et
         c'est cette convergence qui dit au premier coup d'œil que le
         mur s'éloigne. Un mur n'ayant que ses joints verticaux se lit
         comme une palissade.

         Cinq traits suffisent pour tout le quai — un par assise — parce
         qu'un trait sur un plan parallèle au regard se projette en
         segment DROIT : le mur fait quatre-vingts mètres et coûte cinq
         traits, pas cinq cents. Leur clarté décroît par un dégradé posé
         entre les deux bouts, comme pour les rails, puisqu'un trait
         unique n'a qu'une couleur. */
      var zh1 = Math.max(debut, x + PRES), zh2 = Math.min(fin, x + portee);
      if (zh2 > zh1 + 0.6) {
        var dh1 = zh1 - x, dh2 = zh2 - x;
        for (var yj = HQ + 0.26; yj < HQT - 0.1; yj += 0.26) {
          var xa = px(Xmur, dh1), ya = py(yj, dh1);
          var xb = px(Xmur, dh2), yb = py(yj, dh2);
          var gj = c.createLinearGradient(xa, ya, xb, yb);
          gj.addColorStop(0, gris(172, 179, 188, lumiere(dh1, 1)));
          gj.addColorStop(1, gris(172, 179, 188, lumiere(dh2, 1)));
          c.strokeStyle = gj;
          c.lineWidth = Math.max(1, (f / Math.max(dh1, 4)) * 0.009);
          /* Une ligne brisée et non un segment : en courbe, le joint
             suit le mur, et un segment unique le traverserait. Dix
             points pour quatre-vingts mètres — le mur n'est pas un
             rail, il n'a pas besoin de plus. */
          c.beginPath();
          for (var ij = 0; ij <= 10; ij++) {
            var dj = dh1 + (dh2 - dh1) * (ij / 10);
            if (ij === 0) c.moveTo(px(Xmur, dj), py(yj, dj));
            else c.lineTo(px(Xmur, dj), py(yj, dj));
          }
          c.stroke();
        }
      }

      /* ---- Le mobilier se dessine du plus loin au plus près ----

         Tous objets confondus, et c'est la correction qui compte ici.
         Les bancs et les noms se dessinaient en deux passes séparées,
         les noms après : un nom posé quarante mètres DERRIÈRE un banc
         venait donc se peindre par-dessus lui, et le banc disparaissait.
         Signalé en jeu, et c'est exactement le même défaut que la
         station vue à travers les parois — l'algorithme du peintre ne
         connaît pas les catégories d'objets, il ne connaît que la
         profondeur.

         Une seule liste, triée, et le problème ne peut plus revenir
         quand on ajoutera une poubelle ou un distributeur : il suffira
         de les mettre dans la liste. Cinq noms et trois bancs au plus —
         le tri ne coûte rien, et il est refait à chaque image parce que
         l'ordre, lui, change à chaque mètre. */
      var meubles = [];
      for (var zb = debut + 14; zb < fin - 6; zb += 26) {
        meubles.push({ z: zb + 0.95, banc: true, z0: zb });
      }
      // Les faces de bout prennent plus de lumière que le bois côté voie.
      // Les détails de menuiserie disparaissent avant de devenir trop fins.
      function dessinerBanc(c, db) {
        if (db < PRES || db > portee) return;
        var lb = lumiere(db, 1);
        var Xa = Xmur - s * 1.10;      /* le bord, côté voie */
        var Xb = Xmur - s * 0.40;      /* contre le mur */
        var Ys = HQ + 0.45;
        var z1 = db, z2 = db + 1.9;

        // Double ombre de contact, dessinée avant les pieds.
        ombreAuSol(c, Xa, Xb, z1, z2, s);
        /* le dossier */
        face(c, [[Xb, Ys + 0.07, z1], [Xb, Ys + 0.56, z1],
                 [Xb, Ys + 0.56, z2], [Xb, Ys + 0.07, z2]], gris(112, 92, 68, lb));
        if (db < 26) {
          face(c, [[Xb, Ys + 0.53, z1], [Xb, Ys + 0.56, z1],
                   [Xb, Ys + 0.56, z2], [Xb, Ys + 0.53, z2]], gris(203, 169, 118, lb));
          face(c, [[Xb, Ys + 0.28, z1], [Xb, Ys + 0.31, z1],
                   [Xb, Ys + 0.31, z2], [Xb, Ys + 0.28, z2]], gris(58, 46, 37, lb));
        }
        // Deux supports métalliques, du plus lointain au plus proche.
        for (var p = 1; p >= 0; p--) {
          var zp = z1 + 0.18 + p * 1.4;
          var pied = Xa + s * 0.23, dos = Xb - s * 0.14;
          face(c, [[pied, HQ, zp], [dos, HQ, zp], [dos, Ys, zp], [pied, Ys, zp]],
               gris(100, 111, 121, lb));
          face(c, [[pied, HQ, zp], [pied, Ys, zp], [pied, Ys, zp + 0.13],
                   [pied, HQ, zp + 0.13]], gris(49, 56, 67, lb));
        }
        /* l'assise, vue de dessus, et son chant côté voie */
        face(c, [[Xa, Ys, z1], [Xb, Ys, z1], [Xb, Ys, z2], [Xa, Ys, z2]],
             gris(160, 128, 87, lb));
        face(c, [[Xa, Ys - 0.08, z1], [Xa, Ys, z1],
                 [Xa, Ys, z2], [Xa, Ys - 0.08, z2]], gris(94, 77, 58, lb));
        /* le bout : la tranche de l'assise et celle du dossier */
        face(c, [[Xa, Ys - 0.08, z1], [Xb, Ys - 0.08, z1],
                 [Xb, Ys, z1], [Xa, Ys, z1]], gris(158, 132, 100, lb));
        face(c, [[Xb, Ys + 0.07, z1], [Xb - s * 0.09, Ys + 0.07, z1],
                 [Xb - s * 0.09, Ys + 0.56, z1], [Xb, Ys + 0.56, z1]],
             gris(146, 121, 91, lb));
      }

      /* Le nom de la station, peint sur le mur du fond et répété le
         long du quai — comme partout, et pour la même raison : on
         arrive rarement en face d'une seule pancarte. Les positions
         sont comptées depuis le point d'arrêt, et non depuis le début
         du quai : la plus avancée doit tomber devant le pare-brise une
         fois la rame arrêtée.

         Douze mètres après le point d'arrêt pour le plus avancé.

         Le choix n'est pas libre : le repère est posé à dix mètres,
         plus près de la voie, et un nom placé autour de vingt mètres se
         projette exactement derrière lui — les deux effets, plus près
         mais moins loin, se compensent et les deux signes tombent au
         même endroit de l'écran. À douze mètres, le nom passe
         franchement à droite du repère. Ce sont les deux choses qu'on
         regarde en arrivant : elles ne doivent pas se disputer la même
         place. */
      /* Les lettres ont rapetissé en passant sur la plaque, et c'est le
         contraste qui le permet : crème sur bleu se lit de bien plus
         loin que gris sur carrelage. La plaque occupe donc les deux
         tiers du mur au lieu de le remplir, et il reste du carrelage à
         voir autour d'elle — ce qui était tout l'intérêt de le
         carreler. */
      var ecart = (s > 0) ? 26 : 36;
      var haut = (s > 0) ? 0.78 : 0.92;
      for (var jn = 0; jn < 5; jn++) {
        var zn = a.pos + 12 - jn * ecart;
        if (zn > debut + 4 && zn < fin - 2) meubles.push({ z: zn, nom: true });
      }

      /* La sortie : une seule par quai, bien avant le point d'arrêt,
         pour qu'on la voie en arrivant et non une fois dépassée. Elle
         n'est pas décorative — c'est ce qui fait d'un quai une station
         plutôt qu'un bout de couloir carrelé : une station est un
         endroit par où l'on SORT. */
      var zs = a.pos - 34;
      if (zs > debut + 6 && zs < fin - 6) meubles.push({ z: zs, sortie: true });

      meubles.sort(function (p, q) { return q.z - p.z; });
      for (var im = 0; im < meubles.length; im++) {
        var mb = meubles[im];
        if (mb.banc) dessinerBanc(c, mb.z0 - x);
        else if (mb.sortie) dessinerSortie(c, Xmur, s, mb.z - x);
        else texteSurMur(c, a.nom, Xmur, s, mb.z, haut);
      }
    }

    /* ---- La sortie d'une station ----

       Un trou sombre dans le carrelage, son encadrement, deux marches
       devinées dans l'ombre, et le panneau vert qui l'annonce.

       Le panneau est TOURNÉ VERS LA CABINE comme le repère, et il est
       éclairé de l'intérieur : sa couleur ne passe donc pas par
       lumiere(). C'est volontaire et c'est juste — un bloc de secours a
       sa propre batterie, c'est même toute sa raison d'être, et il reste
       aussi vert au fond d'un quai mal éclairé qu'à deux mètres. Dans
       l'image, cela lui donne exactement le rôle qu'il a dans la vie :
       on le voit avant de voir la porte. */
    /* Le vert d'un bloc de secours, et il est franc à dessein : c'est
       une couleur normalisée, la seule du tunnel qui veuille dire
       quelque chose de précis, et la seule qu'on doive reconnaître sans
       l'avoir cherchée. */
    var VERT_SORTIE = '#25B763';

    function dessinerSortie(c, Xmur, s, d) {
      if (d < PRES || d > portee) return;
      var l = Math.max(lumiere(d, 1), 0.30);
      var demi = 1.15;
      var d1 = Math.max(PRES, d - demi), d2 = d + demi;
      if (d2 <= d1) return;

      face(c, [[Xmur, HQ, d1], [Xmur - s * 0.66, HQ, d1 + 0.08],
               [Xmur - s * 0.66, HQ, d2 - 0.08], [Xmur, HQ, d2]], 'rgba(17,25,41,.25)');
      /* l'encadrement, puis la baie */
      face(c, [[Xmur, HQ, d1], [Xmur, HQT - 0.02, d1],
               [Xmur, HQT - 0.02, d2], [Xmur, HQ, d2]], gris(168, 174, 184, l));
      var e1 = Math.max(PRES, d - demi + 0.12), e2 = d + demi - 0.12;
      if (e2 > e1) {
        face(c, [[Xmur, HQ, e1], [Xmur, HQT - 0.1, e1],
                 [Xmur, HQT - 0.1, e2], [Xmur, HQ, e2]], gris(26, 30, 38, l));
        /* Deux marches : rien de plus, et c'est assez. Un rectangle noir
           est un trou ; deux lignes dedans en font un escalier. */
        face(c, [[Xmur, HQ + 0.14, e1], [Xmur, HQ + 0.20, e1],
                 [Xmur, HQ + 0.20, e2], [Xmur, HQ + 0.14, e2]], gris(78, 84, 94, l));
        face(c, [[Xmur, HQ + 0.34, e1], [Xmur, HQ + 0.40, e1],
                 [Xmur, HQ + 0.40, e2], [Xmur, HQ + 0.34, e2]], gris(62, 68, 78, l));
      }

      /* Le panneau, en avant du mur et face à nous. */
      var Xs = Xmur - s * 0.42;
      var Yc = HQT - 0.30;
      face(c, [[Xs - 0.66, Yc - 0.26, d], [Xs + 0.66, Yc - 0.26, d],
               [Xs + 0.66, Yc + 0.26, d], [Xs - 0.66, Yc + 0.26, d]],
           'rgba(12,30,20,.95)');
      face(c, [[Xs - 0.62, Yc - 0.22, d], [Xs + 0.62, Yc - 0.22, d],
               [Xs + 0.62, Yc + 0.22, d], [Xs - 0.62, Yc + 0.22, d]],
           VERT_SORTIE);
      texteFace(c, 'SORTIE', Xs, Yc, d, 0.25, 'rgba(255,255,255,.95)');
    }

    /* ---- La rame d'en face ----

       Deux faces, et deux seulement : son flanc droit, qui nous regarde,
       et sa face avant. Le pavillon est à trois mètres et l'œil à deux :
       on est dessous, donc il n'y a pas de toit à dessiner.

       Un flanc est un plan PARALLÈLE à la direction du regard, et sa
       projection est exactement un quadrilatère, arêtes comprises. C'est
       la seule grande surface de ce jeu qu'un quadrilatère rende juste —
       d'où le peu qu'une rame de quatre-vingts mètres finit par coûter.
       Il est découpé par voiture tout de même, mais pour la lumière :
       d'un bout à l'autre, quatre-vingts mètres de tunnel ne sont pas
       éclairés pareil.

       Les baies, elles, ne dépendent pas de nos phares : une rame est
       éclairée de l'intérieur. C'est ce qui fait que de loin, dans le
       noir, on n'en voit qu'un trait lumineux — et c'est exactement ce
       qu'on en voit en vrai. */
    function dessinerCroisement(c) {
      if (!croise) return;
      var t = TEINTES[croise.teinte];
      var liv = LIVREES[Reglages.courant().rame] || LIVREES.bleu;
      var axe = -ENTREVOIE;
      var Xf = axe + LARG_RAME;        /* le flanc tourné vers nous */
      var dN = croise.z - x;
      if (dN + LONG_RAME < PRES) return;
      var reduit = Reglages.mouvementReduit();

      /* À quai, elle est éclairée par la station et non par nous. */
      function eclat(d, z) {
        return Math.max(0.09, lumiere(d, quaiA(z) ? 1 : 0));
      }

      /* Ses portes, de ce côté-ci, ne s'ouvrent JAMAIS — pas même à
         quai, et c'était l'erreur de la première version. Une rame
         ouvre du côté de son quai ; son quai est de l'autre bord, et le
         flanc tourné vers nous donne sur l'entrevoie. Une porte ouverte
         là ouvrirait sur les deux mètres de vide qui séparent les voies.

         Ce qui dit qu'elle dessert la station, c'est donc la lumière et
         non le mouvement : portes ouvertes de l'autre côté, le quai
         éclaire l'intérieur de la voiture, et cela se voit d'ici par les
         baies. Les vitres des portes closes s'éclairent aussi, un peu
         moins — elles sont teintées, dans une rame comme dans l'autre. */
      var aQuai = croise.pause > 0.8;
      var vitre = 'rgba(' + t.vitre + ',' + (aQuai ? '.98' : '.90') + ')';
      var vitrePorte = 'rgba(' + t.vitre + ',' + (aQuai ? '.76' : '.62') + ')';

      for (var k = VOITURES - 1; k >= 0; k--) {
        var z0 = croise.z + k * LONG_VOITURE;
        var z1 = z0 + LONG_VOITURE;
        var d0 = z0 - x, d1 = z1 - x;
        if (d1 < PRES || d0 > 240) continue;
        var lv = eclat((Math.max(PRES, d0) + d1) / 2, (z0 + z1) / 2);
        /* Voiture par voiture : en courbe, l'arrière d'une rame de
           quatre-vingts mètres est derrière la paroi quand son nez est
           encore en vue. */
        var dmv = (Math.max(PRES, d0) + d1) / 2;
        if (horsCouloirLarge(px(axe - LARG_RAME, dmv), px(Xf, dmv), dmv)) continue;

        /* La caisse, en DÉGRADÉ et non en aplat. Un flanc de huit mètres
           de long sur trois de haut était la plus grande surface unie de
           toute l'image : une tôle peinte reçoit la lumière d'une lampe
           de tunnel par le haut, et le bas de caisse est toujours dans
           son ombre. Le dégradé est vertical en coordonnées d'écran,
           calculé à la profondeur du MILIEU de la voiture — une voiture
           fait huit mètres, et sur huit mètres la hauteur apparente ne
           change pas assez pour que l'approximation se voie. */
        var dm = (Math.max(PRES, d0) + d1) / 2;
        var gc = c.createLinearGradient(0, py(HAUT_RAME, dm), 0, py(BAS_RAME, dm));
        gc.addColorStop(0, gris(118, 125, 137, lv));
        gc.addColorStop(0.62, gris(99, 106, 117, lv));
        gc.addColorStop(1, gris(78, 84, 94, lv));
        quadFlanc(c, Xf, BAS_RAME, HAUT_RAME, d0, d1, gc);

        /* Le listel de pavillon : l'arête du toit prend la lumière,
           toujours, et c'est elle qui donne à une rame sa ligne. */
        quadFlanc(c, Xf, HAUT_RAME - 0.11, HAUT_RAME, d0, d1, gris(146, 154, 167, lv));
        /* le bas de caisse, plus sombre : il porte l'ombre du bogie */
        quadFlanc(c, Xf, BAS_RAME, BAS_RAME + 0.30, d0, d1, gris(46, 50, 57, lv));

        /* Les bogies, deux par voiture, au quart et aux trois quarts.
           Deux rectangles noirs sous la caisse, et la rame cesse de
           flotter : jusqu'ici elle glissait, posée sur rien. */
        for (var ig = 0; ig < 2; ig++) {
          var zg = z0 + (0.21 + ig * 0.58) * LONG_VOITURE;
          quadFlanc(c, Xf - 0.1, 0.18, BAS_RAME + 0.04, zg - x, zg - x + 2.6,
                    gris(22, 25, 31, lv));
        }

        /* Quatre baies, puis trois portes — chacune dans son encadrement.
           Une vitre posée à même la tôle est un trou ; le cadre sombre
           de six centimètres autour est ce qui en fait une fenêtre. */
        for (var ib = 0; ib < BAIES.length; ib += 2) {
          var zv1 = z0 + BAIES[ib] * LONG_VOITURE - x;
          var zv2 = z0 + BAIES[ib + 1] * LONG_VOITURE - x;
          quadFlanc(c, Xf, 1.56, 2.50, zv1 - 0.06, zv2 + 0.06, gris(54, 59, 68, lv));
          quadFlanc(c, Xf, 1.62, 2.44, zv1, zv2, vitre);
        }
        for (var jp = 0; jp < PORTES_V.length; jp++) {
          var za = z0 + (PORTES_V[jp] - DEMI_PORTE) * LONG_VOITURE - x;
          var zb = z0 + (PORTES_V[jp] + DEMI_PORTE) * LONG_VOITURE - x;
          quadFlanc(c, Xf, BAS_RAME + 0.30, 2.50, za - 0.05, zb + 0.05,
                    gris(58, 63, 72, lv));
          quadFlanc(c, Xf, BAS_RAME + 0.30, 2.44, za, zb, gris(80, 86, 96, lv));
          quadFlanc(c, Xf, 1.70, 2.38, za, zb, vitrePorte);
          /* la feuillure centrale : une porte de métro s'ouvre en deux */
          quadFlanc(c, Xf, BAS_RAME + 0.34, 2.40, (za + zb) / 2 - 0.015,
                    (za + zb) / 2 + 0.015, gris(44, 48, 56, lv));
        }

        /* Les deux bandeaux de livrée, posés APRÈS les portes et non
           avant : une bande qui s'interromprait à chaque porte serait
           une suite de rectangles, pas une livrée. Sur une rame réelle
           elle court d'un bout à l'autre, portes comprises, et c'est
           précisément ce qui la fait lire comme une seule rame plutôt
           que comme cinq voitures accrochées. */
        quadFlanc(c, Xf, 1.08, 1.12, d0, d1, gris(liv.filet[0], liv.filet[1], liv.filet[2], lv));
        quadFlanc(c, Xf, 1.12, 1.48, d0, d1, gris(liv.bande[0], liv.bande[1], liv.bande[2], lv));
        quadFlanc(c, Xf, 1.48, 1.52, d0, d1, gris(liv.filet[0], liv.filet[1], liv.filet[2], lv));
        quadFlanc(c, Xf, 2.58, 2.82, d0, d1, gris(liv.bande[0], liv.bande[1], liv.bande[2], lv));
        quadFlanc(c, Xf, 2.82, 2.86, d0, d1, gris(liv.filet[0], liv.filet[1], liv.filet[2], lv));

        /* ---- Et par-dessus la couleur, ce qu'elle ne doit pas effacer ----

           Signalé en jeu, et c'était vrai : les bandeaux, qui courent
           d'un bout à l'autre comme sur une vraie rame, recouvraient les
           montants des portes et l'intervalle entre deux voitures. On ne
           voyait plus qu'un long tube peint.

           Une livrée continue est pourtant juste — c'est précisément ce
           qui fait lire UNE rame et non cinq voitures accrochées. Ce
           qu'il fallait, ce n'était pas interrompre la bande, c'était
           redessiner les démarcations PAR-DESSUS elle, comme un joint de
           tôle reste visible sous la peinture.

           Les montants ne montent qu'à la hauteur du bandeau du bas :
           une porte s'arrête à deux mètres cinquante, elle n'a rien à
           faire dans le bandeau du haut. L'intervalle entre voitures,
           lui, traverse tout. */
        for (var jm = 0; jm < PORTES_V.length; jm++) {
          var zc = z0 + PORTES_V[jm] * LONG_VOITURE - x;
          var dp = DEMI_PORTE * LONG_VOITURE;
          quadFlanc(c, Xf, 1.08, 1.52, zc - dp - 0.05, zc - dp, gris(52, 57, 66, lv));
          quadFlanc(c, Xf, 1.08, 1.52, zc + dp, zc + dp + 0.05, gris(52, 57, 66, lv));
          quadFlanc(c, Xf, 1.08, 1.52, zc - 0.015, zc + 0.015, gris(44, 48, 56, lv));
        }

        /* l'intervalle entre deux voitures */
        if (k > 0) quadFlanc(c, Xf, BAS_RAME, HAUT_RAME, d0 - 0.55, d0, gris(16, 19, 24, lv));
      }

      /* La face avant, et le pare-brise de l'autre conducteur. */
      if (dN > PRES &&
          !horsCouloirLarge(px(axe - LARG_RAME, dN), px(axe + LARG_RAME, dN), dN)) {
        var lf = eclat(dN, croise.z);
        face(c, [[axe - LARG_RAME, BAS_RAME, dN], [axe + LARG_RAME, BAS_RAME, dN],
                 [axe + LARG_RAME, HAUT_RAME, dN], [axe - LARG_RAME, HAUT_RAME, dN]],
             gris(84, 90, 100, Math.max(lf, 0.13)));
        /* Le pare-brise de l'autre conducteur est SOMBRE, et il fallait
           s'y reprendre : une vitre claire faisait de son nez un écran
           blanc de deux mètres, plus visible que ses propres feux. Une
           cabine n'est pas éclairée — on ne verrait pas la voie — donc
           vue du dehors, sa vitre est un trou noir à peine teinté par ce
           qu'elle reflète. */
        /* L'encadrement du pare-brise, puis la vitre. Une vitre posée à
           même la tôle est un trou ; le cadre sombre tout autour est ce
           qui la fait RENTRÉE, et une cabine dont la vitre est rentrée
           cesse d'être un décalque. C'est la même règle que pour les
           baies du flanc, et elle vaut partout. */
        face(c, [[axe - 0.95, 1.76, dN], [axe + 0.95, 1.76, dN],
                 [axe + 0.95, 2.62, dN], [axe - 0.95, 2.62, dN]],
             gris(44, 49, 58, Math.max(lf, 0.14)));
        face(c, [[axe - 0.84, 1.84, dN], [axe + 0.84, 1.84, dN],
                 [axe + 0.84, 2.56, dN], [axe - 0.84, 2.56, dN]],
             'rgba(16,22,32,.86)');
        face(c, [[axe - 0.84, 2.30, dN], [axe + 0.84, 2.30, dN],
                 [axe + 0.84, 2.56, dN], [axe - 0.84, 2.56, dN]],
             'rgba(' + t.vitre + ',.13)');

        /* La girouette : le bandeau de destination, au-dessus du
           pare-brise. Elle est ÉCLAIRÉE DE L'INTÉRIEUR, donc elle ne
           suit pas la lumière de nos phares — c'est la seule chose de
           cette rame, avec ses feux et ses baies, qui reste aussi
           claire à cent mètres qu'à dix. C'est précisément ce qui la
           rend lisible de loin dans un tunnel noir, et c'est pour cela
           qu'on en met une. */
        face(c, [[axe - 0.62, 2.63, dN], [axe + 0.62, 2.63, dN],
                 [axe + 0.62, 2.88, dN], [axe - 0.62, 2.88, dN]],
             'rgba(18,22,30,.92)');
        face(c, [[axe - 0.56, 2.67, dN], [axe + 0.56, 2.67, dN],
                 [axe + 0.56, 2.84, dN], [axe - 0.56, 2.84, dN]],
             'rgba(' + t.vitre + ',.62)');
        /* Et la lettre de la ligne dessus. Elle ne coûte rien — un plan
           à profondeur constante, donc un simple changement d'échelle —
           et elle dit quelque chose de vrai : la rame d'en face fait la
           même ligne que nous, en sens inverse. */
        var lg = Reseau.ligne(ligneIdx);
        if (lg && lg.lettre) {
          texteFace(c, lg.lettre, axe, 2.755, dN, 0.155, 'rgba(22,28,38,.88)');
        }

        /* Les bandeaux de livrée passent sur la face avant à la hauteur
           EXACTE de ceux du flanc. C'est tout l'intérêt de les y mettre :
           quand la rame est de trois quarts, on voit la bande tourner
           l'angle, et deux surfaces séparées deviennent un seul objet.
           Mal alignés, ils feraient l'inverse. */
        face(c, [[axe - LARG_RAME, 1.08, dN], [axe + LARG_RAME, 1.08, dN],
                 [axe + LARG_RAME, 1.12, dN], [axe - LARG_RAME, 1.12, dN]],
             gris(liv.filet[0], liv.filet[1], liv.filet[2], Math.max(lf, 0.16)));
        face(c, [[axe - LARG_RAME, 1.12, dN], [axe + LARG_RAME, 1.12, dN],
                 [axe + LARG_RAME, 1.48, dN], [axe - LARG_RAME, 1.48, dN]],
             gris(liv.bande[0], liv.bande[1], liv.bande[2], Math.max(lf, 0.16)));
        face(c, [[axe - LARG_RAME, 1.48, dN], [axe + LARG_RAME, 1.48, dN],
                 [axe + LARG_RAME, 1.52, dN], [axe - LARG_RAME, 1.52, dN]],
             gris(liv.filet[0], liv.filet[1], liv.filet[2], Math.max(lf, 0.16)));

        /* Le bandeau sombre sous le pare-brise : une face avant
           entièrement unie est un carton. */
        face(c, [[axe - LARG_RAME, 1.56, dN], [axe + LARG_RAME, 1.56, dN],
                 [axe + LARG_RAME, 1.74, dN], [axe - LARG_RAME, 1.74, dN]],
             gris(58, 63, 72, Math.max(lf, 0.13)));

        /* La plaque de la rame, dans ce bandeau. Elle ne se lit que de
           près, et c'est très bien ainsi : texteFace renonce en dessous
           de cinq pixels plutôt que de barbouiller trois pixels gris au
           milieu du nez. On lit le numéro au moment où la rame passe,
           comme on lit celui d'un vrai matériel — pas avant. */
        face(c, [[axe - 0.45, 1.565, dN], [axe + 0.45, 1.565, dN],
                 [axe + 0.45, 1.735, dN], [axe - 0.45, 1.735, dN]],
             gris(206, 212, 222, Math.max(lf, 0.22)));
        face(c, [[axe - 0.42, 1.583, dN], [axe + 0.42, 1.583, dN],
                 [axe + 0.42, 1.717, dN], [axe - 0.42, 1.717, dN]],
             gris(238, 242, 248, Math.max(lf, 0.26)));
        texteFace(c, croise.numero, axe, 1.651, dN, 0.125,
                  gris(28, 34, 44, Math.max(lf, 0.5)));

        /* Les essuie-glaces, et c'est le détail qui fait la cabine.
           Deux traits de rien du tout, mais ce sont les deux seules
           lignes obliques de toute la rame : tout le reste y est
           horizontal ou vertical, et l'œil s'accroche à ce qui rompt. */
        var ke = f / dN;
        if (ke * 0.5 > 6) {
          c.strokeStyle = 'rgba(176,186,200,.72)';
          c.lineWidth = Math.max(1, ke * 0.022);
          c.lineCap = 'round';
          for (var ie = -1; ie <= 1; ie += 2) {
            c.beginPath();
            c.moveTo(px(axe + ie * 0.30, dN), py(1.90, dN));
            c.lineTo(px(axe + ie * 0.72, dN), py(2.34, dN));
            c.stroke();
          }
          c.lineCap = 'butt';
        }

        /* Les trois niches de feux : un feu posé sur la tôle est une
           tache, un feu au fond d'une niche sombre est un phare. Elles
           sont dessinées avant les feux eux-mêmes, qui viennent plus
           bas avec leur halo. */
        var niches = [[axe - 0.86, 0.92], [axe + 0.86, 0.92], [axe, 2.74]];
        for (var jn2 = 0; jn2 < 3; jn2++) {
          var Xn = niches[jn2][0], Yn = niches[jn2][1];
          face(c, [[Xn - 0.22, Yn - 0.19, dN], [Xn + 0.22, Yn - 0.19, dN],
                   [Xn + 0.22, Yn + 0.19, dN], [Xn - 0.22, Yn + 0.19, dN]],
               'rgba(14,18,26,.92)');
          face(c, [[Xn - 0.17, Yn - 0.14, dN], [Xn + 0.17, Yn - 0.14, dN],
                   [Xn + 0.17, Yn + 0.14, dN], [Xn - 0.17, Yn + 0.14, dN]],
               gris(96, 102, 112, Math.max(lf, 0.2)));
        }

        /* l'attelage et son tablier, en bas */
        face(c, [[axe - 0.52, BAS_RAME - 0.22, dN], [axe + 0.52, BAS_RAME - 0.22, dN],
                 [axe + 0.52, BAS_RAME + 0.06, dN], [axe - 0.52, BAS_RAME + 0.06, dN]],
             gris(34, 38, 45, Math.max(lf, 0.13)));
        /* les deux marchepieds de nez, de part et d'autre de l'attelage */
        for (var im2 = -1; im2 <= 1; im2 += 2) {
          face(c, [[axe + im2 * 0.72, BAS_RAME - 0.30, dN],
                   [axe + im2 * 1.06, BAS_RAME - 0.30, dN],
                   [axe + im2 * 1.06, BAS_RAME - 0.20, dN],
                   [axe + im2 * 0.72, BAS_RAME - 0.20, dN]],
               gris(108, 114, 124, Math.max(lf, 0.16)));
        }
      }

      /* Les feux sont ce qu'on voit d'elle à trois cents mètres, donc
         aussi ce qui se voyait le plus à travers les parois. */
      if (dN > 0.6 &&
          !horsCouloirLarge(px(axe - 0.86, dN), px(axe + 0.86, dN), dN)) {
        feuxCroisement(c, dN, t, reduit);
      }
    }

    /* Un pan du flanc : X constant, donc un quadrilatère étalé en
       profondeur. Le plan rapproché est écrêté ici une fois pour toutes
       plutôt qu'à chaque appel. */
    function quadFlanc(c, X, Ybas, Yhaut, d1, d2, couleur) {
      if (d2 < PRES + 0.02) return;
      if (d1 < PRES) d1 = PRES;
      if (d2 <= d1) return;
      face(c, [[X, Ybas, d1], [X, Yhaut, d1], [X, Yhaut, d2], [X, Ybas, d2]], couleur);
    }

    /* Les feux : un halo et un cœur, comme les lampes de service, mais
       teintés — bleu azur ou rose violet selon la rame.

       Dessinés à n'importe quelle distance, et c'est le point : trois
       taches de trois pixels au fond d'un tunnel noir, c'est tout ce
       qu'on voit d'une rame à trois cents mètres, et c'est ce qui fait
       qu'on la voit VENIR. Sans elles, elle apparaîtrait d'un coup à la
       limite des phares. */
    function feuxCroisement(c, d, t, reduit) {
      var a = reduit ? 0.56 : 0.90;
      var r = Math.max(1.3, (f / d) * (reduit ? 0.09 : 0.13));
      var axe = -ENTREVOIE;
      var feux = [[axe - 0.86, 0.92], [axe + 0.86, 0.92], [axe, 2.74]];
      for (var i = 0; i < 3; i++) {
        var sx = px(feux[i][0], d), sy = py(feux[i][1], d);
        var g = c.createRadialGradient(sx, sy, 0, sx, sy, r * 4.5);
        g.addColorStop(0, 'rgba(' + t.halo + ',' + a + ')');
        g.addColorStop(0.3, 'rgba(' + t.halo + ',' + (a * 0.46) + ')');
        g.addColorStop(1, 'rgba(' + t.halo + ',0)');
        c.fillStyle = g;
        c.beginPath(); c.arc(sx, sy, r * 4.5, 0, 6.2832); c.fill();
        c.fillStyle = t.feu;
        c.beginPath(); c.arc(sx, sy, r, 0, 6.2832); c.fill();
      }
    }

    /* ---- La limitation de vitesse ----
       Dessinée à part, et surtout PAS avec le quai : le panneau est
       posé deux cent soixante mètres avant la station, c'est-à-dire
       bien avant que le quai n'entre dans le champ. L'accrocher au
       dessin de la station revenait à ne jamais l'afficher — il était
       déjà derrière la rame quand la station devenait visible.

       Deux exemplaires, le second à l'entrée de la zone : à soixante-dix
       à l'heure, un panneau unique passe en moins de cinq secondes.
       Avec les phares sur « route », on le voit venir de bien plus
       loin — c'est la récompense concrète de les avoir allumés. */
    function dessinerLimitation(c, dMin, dMax) {
      if (mode !== 'precision') return;
      var a = arrets[cible];
      if (!a || !a.limite) return;
      /* Sur le piédroit de droite, comme dans un tunnel réel : les métros
         français roulent à droite, donc c'est le côté du conducteur. */
      [a.pos - 262, a.pos - 232].forEach(function (z) {
        var d = z - x;
        if (d < dMin || d >= dMax) return;
        if (horsCouloir(px(XD - 0.14, d), d)) return;
        if (d > PRES * 2 && d < portee) {
          panneauChiffre(c, String(a.limite), XD - 0.14, 1.95, d,
                         Math.max(lumiere(d, 0), 0.45));
        }
      });
    }

    /* Le triangle du repère, pointe en bas, dans le plan du mur. Il est
       tracé coin par coin et non en forme toute faite : les trois sommets
       sont à des profondeurs différentes, donc chacun a sa propre
       projection. */
    /* ---- Les panneaux tournés vers la cabine ----

       Un panneau dans le plan du mur est vu EN FUITE : à dix mètres, un
       mètre de panneau ne couvre plus que quelques pixels de large, et
       le signe qu'il porte est écrasé jusqu'à l'illisible. C'est pour
       cela qu'un repère d'arrêt, dans un vrai métro, est monté
       perpendiculairement à la paroi, face aux rames qui arrivent — pas
       collé dessus.

       Techniquement, c'est aussi le cas le plus simple de toute cette
       page : un plan à profondeur CONSTANTE se projette sans
       déformation, à l'échelle f/d près. Pas d'homographie, pas de
       découpage, pas de lettre par lettre — un seul changement
       d'échelle et le texte est juste. Le panneau peut donc être deux
       fois plus petit qu'avant et se lire deux fois mieux. */
    function plaqueFace(c, Xc, Ybas, Yhaut, d, demi, couleur, l) {
      if (d < PRES) return;
      c.save();
      c.globalAlpha = Math.max(0.55, Math.min(1, l + 0.25));
      face(c, [[Xc - demi, Ybas, d], [Xc + demi, Ybas, d],
               [Xc + demi, Yhaut, d], [Xc - demi, Yhaut, d]], couleur);
      c.restore();
    }

    function triangleFace(c, Xc, d, demi, Yhaut, Ybas, couleur, l) {
      if (d < PRES) return;
      c.save();
      c.globalAlpha = Math.max(0.65, Math.min(1, l + 0.3));
      c.fillStyle = couleur;
      c.beginPath();
      c.moveTo(px(Xc - demi, d), py(Yhaut, d));
      c.lineTo(px(Xc + demi, d), py(Yhaut, d));
      c.lineTo(px(Xc, d), py(Ybas, d));
      c.closePath();
      c.fill();
      c.restore();
    }

    function texteFace(c, texte, Xc, Yc, d, hauteur, couleur) {
      if (d < PRES) return;
      var k = (hauteur * (f / d)) / 100;
      if (k * 100 < 5) return;          /* moins de cinq pixels : illisible */
      c.save();
      c.font = POLICE_MUR;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = couleur;
      c.translate(px(Xc, d), py(Yc, d));
      c.scale(k, k);
      c.fillText(texte, 0, 0);
      c.restore();
    }

    function triangleRepere(c, X, d, demi, Yhaut, Ybas, couleur, l) {
      var dG = d - demi, dD = d + demi;
      if (dG < PRES) return;
      c.save();
      c.globalAlpha = Math.max(0.65, Math.min(1, l + 0.3));
      c.fillStyle = couleur;
      c.beginPath();
      c.moveTo(px(X, dG), py(Yhaut, dG));
      c.lineTo(px(X, dD), py(Yhaut, dD));
      c.lineTo(px(X, d), py(Ybas, d));
      c.closePath();
      c.fill();
      c.restore();
    }

    /* Une plaque sur un mât : un quadrilatère dans le plan du mur,
       donc étalé en profondeur de part et d'autre de celui-ci. */
    function plaque(c, X, Ybas, Yhaut, d, demi, couleur, l) {
      var d1 = Math.max(PRES, d - demi), d2 = d + demi;
      c.save();
      c.globalAlpha = Math.max(0.55, Math.min(1, l + 0.25));
      face(c, [[X, Ybas, d1], [X, Yhaut, d1], [X, Yhaut, d2], [X, Ybas, d2]], couleur);
      c.restore();
    }

    var POLICE_MUR = '700 100px -apple-system, "Segoe UI", Roboto, sans-serif';
    var Y_NOM = HQ + 1.52;       /* le haut des lettres, au-dessus du quai */
    var mesures = {};            /* largeur de chaque lettre, à la taille 100 */

    /* Mesurer coûte cher et le résultat ne change jamais : la police est
       fixe, et un nom de station ne bouge que quand on le renomme. */
    function mesurer100(c, texte) {
      var m = mesures[texte];
      if (m) return m;
      c.font = POLICE_MUR;
      var largeurs = [], total = 0;
      for (var i = 0; i < texte.length; i++) {
        var w = c.measureText(texte.charAt(i)).width;
        largeurs.push(w);
        total += w;
      }
      m = { largeurs: largeurs, total: total };
      /* Un réseau n'a pas des milliers de noms, mais rien n'empêche d'en
         essayer des dizaines dans l'éditeur : on borne. */
      var cles = Object.keys(mesures);
      if (cles.length > 80) delete mesures[cles[0]];
      mesures[texte] = m;
      return m;
    }

    /* ---- Un nom peint sur le mur du quai ----

       La première version posait UNE seule transformation affine pour tout
       le nom, bâtie sur trois coins du pavé qui le contient. C'était faux,
       et cela se voyait : la projection en perspective d'un plan est une
       HOMOGRAPHIE, pas une transformation affine. Avec une seule matrice,
       les lettres du bout lointain gardent la hauteur de celles du bout
       proche — le nom se penche au lieu de fuir, et il se lit comme une
       étiquette posée de travers plutôt que comme une peinture sur la
       paroi.

       On dessine donc LETTRE PAR LETTRE, chacune à sa propre distance, donc
       à sa propre échelle. Sur la largeur d'un caractère, l'écart entre
       l'affine et l'homographie est invisible ; sur un nom entier, il saute
       aux yeux. La verticale, elle, reste strictement verticale : un mur de
       quai est vertical, et aucune lettre ne doit pencher. */
    /* ---- La plaque de station ----

       Le nom était peint à même le carrelage, en lettres sombres sur le
       mur clair. C'est joli et c'est faux : dans un métro, un nom de
       station est une PLAQUE — un cartouche posé sur le mur, d'une
       autre couleur que lui, avec son listel clair tout autour. C'est
       même à cela qu'on le reconnaît de loin, bien avant de lire quoi
       que ce soit : une tache franche sur un mur uni.

       Bleu émail et lettres crème, comme les plaques françaises. Pas la
       couleur de la ligne, et pour deux raisons : une ligne jaune
       rendrait le nom illisible, et surtout le nom d'une station ne lui
       appartient pas — une station de correspondance en porte deux, et
       la même plaque les dit toutes les deux.

       La plaque est tracée AVANT les lettres, donc elle recouvre les
       joints du carrelage : il n'y a pas de profondeur ici, c'est
       l'ordre de dessin qui fait l'empilement. Et elle est bornée en
       haut par la hauteur du mur : sans cela, elle débordait sur la
       voûte, où aucun carrelage ne va. */
    var PLAQUE_FOND = [22, 52, 98];
    var PLAQUE_LISTEL = [208, 222, 240];
    var PLAQUE_ENCRE = [244, 248, 253];

    function plaqueDeNom(c, Xmur, zCentre, largeurM, hauteur, l) {
      var mY = 0.20, mZ = hauteur * 0.52;
      var haut = Math.min(Y_NOM + mY, HQT - 0.03);
      var bas = Math.max(Y_NOM - hauteur - mY, HQ + 0.06);

      var d1 = (zCentre - largeurM / 2 - mZ) - x;
      var d2 = (zCentre + largeurM / 2 + mZ) - x;
      var e1 = Math.max(d1, 5), e2 = Math.min(d2, portee);
      if (e2 <= e1) return;

      var pied = Math.max(HQ, bas - 0.09);
      face(c, [[Xmur, pied, e1], [Xmur, haut - 0.08, e1],
               [Xmur, haut - 0.08, e2 + 0.18], [Xmur, pied, e2 + 0.18]], 'rgba(13,25,42,.38)');
      face(c, [[Xmur, bas, e1], [Xmur, haut, e1], [Xmur, haut, e2], [Xmur, bas, e2]],
           gris(PLAQUE_LISTEL[0], PLAQUE_LISTEL[1], PLAQUE_LISTEL[2], l));

      /* Le listel ne fait que quatre centimètres : c'est son étroitesse
         qui le fait lire comme un bord et non comme un second panneau. */
      var ih = haut - 0.04, ib = bas + 0.04;
      var i1 = e1 + ((d1 >= 5) ? 0.09 : 0), i2 = e2 - ((d2 <= portee) ? 0.09 : 0);
      if (i2 > i1 && ih > ib) {
        face(c, [[Xmur, ib, i1], [Xmur, ih, i1], [Xmur, ih, i2], [Xmur, ib, i2]],
             gris(PLAQUE_FOND[0], PLAQUE_FOND[1], PLAQUE_FOND[2], l));
      }
    }

    function texteSurMur(c, texte, Xmur, cote, zCentre, hauteur) {
      if (!texte) return;

      var m = mesurer100(c, texte);
      if (!(m.total > 0)) return;

      var parMetre = hauteur / 100;
      var totalM = m.total * parMetre;

      /* Sur le mur de droite, l'écran se lit de loin vers près ; sur celui
         de gauche, l'inverse. Sans ce retournement, le nom s'écrirait à
         l'envers d'un côté sur deux. Le nom est centré sur la position
         demandée, pour que les deux côtés se posent au même endroit du
         quai. */
      var pas = (cote > 0) ? -1 : 1;
      var z = zCentre - pas * totalM / 2;

      var lp = Math.max(lumiere(Math.max(5, zCentre - x), 1), 0.45);
      plaqueDeNom(c, Xmur, zCentre, totalM, hauteur, lp);
      lettresSurMur(c, texte, m, Xmur, cote, zCentre, hauteur, Y_NOM, 5,
                    gris(PLAQUE_ENCRE[0], PLAQUE_ENCRE[1], PLAQUE_ENCRE[2], lp));
    }

    /* L'écriture lettre par lettre, séparée du nom de station parce
       qu'elle sert aussi aux points kilométriques, et qu'elle servira à
       tout ce qu'on voudra écrire sur une paroi.

       Pourquoi lettre par lettre : la projection en perspective d'un
       plan est une HOMOGRAPHIE, pas une transformation affine. Le
       canevas ne sait poser qu'une matrice affine. Une matrice unique
       pour tout le mot ferait pencher le mot au lieu de le faire fuir —
       une lettre à la fois, chacune avec sa propre profondeur, le rend
       juste à l'œil. C'est le même mur sur lequel butent les textures,
       et la même parade : découper jusqu'à ce que l'affine suffise. */
    function lettresSurMur(c, texte, m, Xmur, cote, zCentre, hauteur,
                           Yhaut, pres, couleur) {
      var parMetre = hauteur / 100;
      var pas = (cote > 0) ? -1 : 1;
      var z = zCentre - pas * (m.total * parMetre) / 2;

      c.save();
      c.font = POLICE_MUR;
      c.textBaseline = 'top';
      c.fillStyle = couleur;

      for (var k = 0; k < texte.length; k++) {
        var w100 = m.largeurs[k];
        var wM = w100 * parMetre;
        var d0 = z - x;
        var d1 = (z + pas * wM) - x;
        z += pas * wM;

        if (texte.charAt(k) === ' ') continue;
        if (d0 < pres || d1 < pres || d0 > portee || d1 > portee) continue;

        var x0 = px(Xmur, d0), y0 = py(Yhaut, d0);
        c.setTransform(
          (px(Xmur, d1) - x0) / w100, (py(Yhaut, d1) - y0) / w100,
          0, (py(Yhaut - hauteur, d0) - y0) / 100,
          x0, y0);
        c.fillText(texte.charAt(k), 0, 0);
      }

      c.setTransform(1, 0, 0, 1, 0, 0);
      c.restore();
    }

    /* ---- Les points kilométriques ----

       Tous les cent mètres, sur le piédroit de droite, une petite plaque
       qui dit où l'on en est. C'est ce qu'il y a dans un vrai tunnel, et
       cela rend deux services qu'aucun autre élément ne rend ici : entre
       deux stations, c'est la SEULE chose qui dise qu'on avance — les
       anneaux et les traverses défilent, mais ils se ressemblent tous —
       et cela donne au tunnel une longueur, une échelle, au lieu d'un
       couloir indéfini.

       Tous les cent mètres et pas plus souvent : la portée des phares va
       de cinquante à cent cinquante mètres, donc on n'en voit jamais
       plus de deux à la fois, et le plus souvent un seul. C'est là toute
       la réponse à « sans trop charger » — ce n'est pas une question
       d'opacité ni de taille, c'est une question d'espacement.

       Aucun dans les stations : le mur y est reculé de quatre mètres, la
       plaque flotterait dans le vide. */
    var PAS_PK = 100;
    var H_PK = 0.34;

    /* ---- La porte de secours ----

       De loin en loin, dans le piédroit de droite : un vantail, son
       encadrement, sa barre anti-panique, et au-dessus le bloc vert qui
       l'annonce. Trois cent dix mètres entre deux, et le nombre n'est
       pas rond à dessein — avec un multiple de cent, chaque porte serait
       tombée sur un point kilométrique et les deux se seraient
       empilés.

       « Parfois » voulait dire cela : assez rare pour qu'on la remarque,
       assez régulière pour qu'on finisse par les attendre. Entre deux
       stations il y en a une ou deux, jamais plus.

       Le bloc est éclairé de l'intérieur, donc sa couleur ne passe pas
       par lumiere() : c'est toute la raison d'être d'un bloc de secours,
       et c'est ce qui fait qu'on le voit bien avant la porte — exactement
       comme dans un vrai tunnel, où le vert flotte dans le noir sans
       qu'on distingue encore ce qu'il signale. */
    var PAS_SECOURS = 310;

    function dessinerSecours(c, dMin, dMax) {
      var z0 = Math.ceil((x + PRES) / PAS_SECOURS) * PAS_SECOURS;
      for (var z = z0; z < x + portee; z += PAS_SECOURS) {
        var d = z - x;
        if (d < dMin || d >= dMax) continue;
        if (d < 3 || quaiA(z)) continue;
        if (horsCouloirLarge(px(XD - 0.66, d), px(XD, d), d)) continue;
        if (aVue && z > aVue.pos - DEPART_QUAI - 3) continue;
        var l = Math.max(lumiere(d, 0), 0.08);

        /* l'encadrement et le vantail, dans le plan du piédroit */
        plaque(c, XD, 0.06, 2.24, d, 0.62, gris(136, 142, 152, l), l);
        plaque(c, XD, 0.12, 2.16, d, 0.55, gris(44, 50, 60, l), l);
        /* la barre anti-panique, en travers */
        plaque(c, XD, 1.02, 1.12, d, 0.50, gris(158, 164, 174, l), l);

        /* Le bloc vert, face à nous, juste au-dessus — avec son halo.

           Le halo n'est pas un effet : c'est ce qui fait qu'on le voit.
           Sans lui, le bloc est une tache de quelques pixels au fond
           d'un tunnel noir, et sa couleur se perd dans le gris ambiant
           bien avant qu'on puisse la nommer. Avec lui, le vert flotte
           dans le noir et s'annonce de loin — exactement ce que fait un
           bloc de secours dans un vrai tunnel, et exactement ce qu'on
           attend de lui. C'est le même traitement que les lampes de
           service et que les feux des rames croisées : dans le noir, un
           point ne se voit que s'il déborde. */
        var Xb = XD - 0.22, Yb = 2.44;
        var sxb = px(Xb, d), syb = py(Yb, d);
        var rb = Math.max(2.2, (f / d) * 0.42);
        var hg = c.createRadialGradient(sxb, syb, 0, sxb, syb, rb);
        hg.addColorStop(0, 'rgba(52,224,126,.52)');
        hg.addColorStop(0.35, 'rgba(46,200,112,.22)');
        hg.addColorStop(1, 'rgba(40,180,100,0)');
        c.fillStyle = hg;
        c.beginPath(); c.arc(sxb, syb, rb, 0, 6.2832); c.fill();

        face(c, [[Xb - 0.48, Yb - 0.25, d], [Xb + 0.48, Yb - 0.25, d],
                 [Xb + 0.48, Yb + 0.25, d], [Xb - 0.48, Yb + 0.25, d]],
             'rgba(8,24,16,.95)');
        face(c, [[Xb - 0.44, Yb - 0.21, d], [Xb + 0.44, Yb - 0.21, d],
                 [Xb + 0.44, Yb + 0.21, d], [Xb - 0.44, Yb + 0.21, d]],
             VERT_SORTIE);
        /* La flèche : un fût et une pointe. Deux formes, et le signe se
           lit encore à dix pixels de large — ce qu'aucun pictogramme de
           personnage ne ferait. */
        face(c, [[Xb - 0.28, Yb - 0.055, d], [Xb + 0.05, Yb - 0.055, d],
                 [Xb + 0.05, Yb + 0.055, d], [Xb - 0.28, Yb + 0.055, d]],
             'rgba(255,255,255,.95)');
        c.fillStyle = 'rgba(255,255,255,.95)';
        c.beginPath();
        c.moveTo(px(Xb + 0.03, d), py(Yb + 0.18, d));
        c.lineTo(px(Xb + 0.30, d), py(Yb, d));
        c.lineTo(px(Xb + 0.03, d), py(Yb - 0.18, d));
        c.closePath();
        c.fill();
      }
    }

    function dessinerPK(c, dMin, dMax) {
      var z0 = Math.ceil((x + PRES) / PAS_PK) * PAS_PK;
      for (var z = z0; z < x + portee; z += PAS_PK) {
        var d = z - x;
        if (d < dMin || d >= dMax) continue;
        if (d < 3.5 || quaiA(z)) continue;
        if (horsCouloirLarge(px(XD - 0.68, d), px(XD, d), d)) continue;
        /* Ni au-delà de la bouche d'une station en vue : la plaque est
           sur le piédroit du tunnel, et le tunnel s'arrête là. Elle se
           poserait sinon par-dessus le quai, à travers le mur. */
        if (aVue && z > aVue.pos - DEPART_QUAI - 3) continue;
        var l = Math.max(lumiere(d, 0), 0.10);

        /* De face, elle aussi, et pour la même raison que le repère :
           dans le plan du piédroit, une plaque est vue en fuite et son
           chiffre s'écrase. Elle avance de trente centimètres sur la
           paroi — assez pour se tourner vers nous, pas assez pour
           empiéter sur quoi que ce soit : le gabarit de la rame
           s'arrête un mètre plus loin.

           Une console la relie au mur. Sans elle, la plaque flotte, et
           une plaque qui flotte est pire qu'une plaque illisible. */
        var Xpk = XD - 0.30;
        face(c, [[XD, 1.80, d], [Xpk, 1.80, d],
                 [Xpk, 1.90, d], [XD, 1.90, d]], gris(120, 126, 136, l));
        plaqueFace(c, Xpk, 1.58, 2.12, d, 0.38, gris(214, 219, 226, l), l);
        plaqueFace(c, Xpk, 1.62, 2.08, d, 0.34, gris(26, 32, 42, l), l);
        texteFace(c, (z / 1000).toFixed(1).replace('.', ','), Xpk, 1.85, d,
                  H_PK, gris(234, 240, 248, Math.max(l, 0.55)));
      }
    }

    function panneauChiffre(c, texte, X, Y, d, l) {
      var k = f / d;
      var sx = px(X, d), sy = py(Y, d);
      /* Un mètre et demi de diamètre : plus grand qu'un vrai panneau de
         tunnel, et c'est délibéré. Au champ de vision d'un pare-brise,
         un disque de soixante centimètres est illisible à quarante
         mètres — donc illisible à l'instant où il servirait. */
      var r = k * 0.75;
      c.save();
      c.beginPath(); c.arc(sx, sy, r, 0, 6.2832);
      c.fillStyle = gris(252, 252, 252, l); c.fill();
      c.lineWidth = Math.max(1, r * 0.22);
      c.strokeStyle = gris(214, 69, 65, l); c.stroke();
      c.fillStyle = gris(20, 26, 34, l);
      c.font = '700 ' + Math.max(6, r * 1.15) + 'px -apple-system, "Segoe UI", Roboto, sans-serif';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(texte, sx, sy);
      c.restore();
    }

    /* La vitesse se voit : un assombrissement des bords qui se resserre
       quand on accélère. Pas de flou en pixels — c'est coûteux, et
       surtout c'est ce qui donne la nausée. Supprimé en mouvement
       réduit. */
    /* ---- Le mouchetis, posé sur la scène ----

       La tuile n'est pas collée telle quelle : une texture fixe sur une
       scène qui défile se lit comme de la saleté sur la vitre, et l'œil
       ne s'y trompe pas une seconde. Elle est donc AGRANDIE depuis le
       point de fuite, et deux exemplaires se relaient en fondu — l'un
       grandit pendant que l'autre s'efface. C'est le vieux truc du zoom
       sans fin, et c'est ce qui donne à la paroi l'air de couler vers
       nous sans qu'une seule perspective ne soit calculée. Le subterfuge
       exact que l'on cherchait : de la 2D qui raconte de la 3D.

       Les deux opacités sont des SINUS AU CARRÉ en opposition de phase.
       Ce n'est pas une coquetterie : sin² + cos² font un, exactement, à
       tout instant. Avec de simples sinus, la somme oscillerait de un à
       un virgule quatre et la matière se mettrait à respirer — un
       battement lent sur toute l'image, le genre de défaut qu'on met
       une heure à nommer.

       Et la phase avance avec la DISTANCE PARCOURUE, jamais avec le
       temps : à l'arrêt, la matière s'arrête aussi. */
    var CYCLE_MOUCHETIS = 17;    /* mètres par doublement */
    var FORCE_MOUCHETIS = 0.62;
    var phaseGrain = 0;
    var horlogeImage = 0;

    function poserMouchetis(c, s, a) {
      if (a <= 0.003) return;
      c.globalAlpha = a;
      c.drawImage(grainTuile, cx - L * s * 0.5, cy - H * s * 0.5, L * s, H * s);
      c.globalAlpha = 1;
    }

    /* Le mode de fusion n'est pas un détail de goût, c'est la condition
       pour que ceci marche du tout. Posé en opacité ordinaire, le
       mouchetis ÉCLAIRCIT le noir : les taches claires se voient sur le
       fond sombre, les taches sombres n'ont rien à y assombrir, et le
       bout du tunnel se voile de gris. Essayé, et c'était du brouillard.

       « overlay » multiplie dans les zones sombres et ne divise que dans
       les claires : le noir reste noir, et la matière n'apparaît que là
       où il y a de la lumière pour la révéler. C'est précisément ce que
       fait une paroi. */
    /* ---- Et le carrelage, lui, ne se marbre pas ----

       Signalé en jeu : en station, les deux murs du fond prennent des
       teintes de gris plus claires ou plus foncées qui se succèdent à
       mesure qu'on avance, et cela ne ressemble à rien de naturel. Le
       coupable est ce mouchetis, et le défaut n'est pas dans son
       réglage — il est dans son principe même.

       Cette couche s'agrandit depuis le point de fuite. Le procédé
       imite le défilement d'une surface vue DE FACE : la voûte, les
       piédroits, tout ce qui entoure le regard et s'en écarte à la
       même vitesse de tous les côtés. Un mur de quai, vu de la cabine,
       est au contraire vu presque par la tranche — sa matière devrait
       filer LE LONG du mur, lentement près du point de fuite et de
       plus en plus vite à mesure qu'elle gagne le bord de l'image.
       Le zoom radial, lui, va partout au même pas. La marbrure glisse
       donc sur le mur au lieu d'y être peinte, et c'est exactement ce
       qu'on voyait.

       Le fond n'arrange rien. Posée en « overlay », la tuile fait
       varier un gris de quelques pour cent dans un sens comme dans
       l'autre — ce qui passe inaperçu sur du béton sombre, courbe et
       encombré d'anneaux, et saute aux yeux sur une grande surface
       claire, lisse et plate. L'œil ne voit pas une ondulation, il
       voit un mur sale.

       Mais surtout, un mur de station est CARRELÉ : il n'a pas de
       marbrure à montrer, il a des joints — et il les a déjà, les
       verticaux tous les 1,2 m et les horizontaux toutes les assises.
       Le mouchetis s'efface donc à mesure qu'on entre en station. Il
       en reste un sixième, pour la voûte et le radier qui sont
       toujours du béton : assez pour qu'ils ne redeviennent pas des
       aplats, trop peu pour qu'on le lise sur du carrelage.

       L'effacement se fait sur trente mètres, et non sur les trois
       mètres de bouche dont se contente l'éclairage : une matière qui
       disparaît en un tiers de seconde se remarque autant que la
       matière elle-même.

       À la sortie, le même calcul par l'autre bout : tant qu'il reste
       du quai devant le pare-brise, pas de marbrure, et elle revient
       sur les dix derniers mètres — six d'entre eux étant déjà
       au-delà du quai. Ce n'est pas un réglage au jugé : c'est très
       exactement là que la station cesse d'être « en vue » pour
       arretEnVue, et les deux doivent s'éteindre ensemble, faute de
       quoi le mouchetis reviendrait d'un coup. */
    var RESTE_MOUCHETIS = 0.16;

    function partStation() {
      var a = aVue;
      if (!a) return 0;
      var bouche = (a.pos - DEPART_QUAI - 3) - x;   /* l'entrée du quai, devant nous */
      var reste = (a.pos + MARGE_NEZ) - x;          /* le quai qu'il reste devant nous */
      return Math.max(0, Math.min(1, 1 - bouche / 30, (reste + 6) / 10));
    }

    function mouchetis(c) {
      if (!grainTuile) grainTuile = fabriquerGrain();
      var force = FORCE_MOUCHETIS
                * (1 - (1 - RESTE_MOUCHETIS) * partStation());
      c.globalCompositeOperation = 'overlay';
      if (Reglages.mouvementReduit()) {
        /* En mouvement réduit, la matière est là mais elle ne coule pas :
           une texture qui s'écarte sans fin depuis le centre de l'image
           est exactement le genre de mouvement d'ensemble qu'on a
           demandé à ne plus avoir. Une seule couche, immobile. */
        poserMouchetis(c, 1.5, force);
      } else {
        var p = phaseGrain, q = (p + 0.5) % 1;
        var sp = Math.sin(Math.PI * p), sq = Math.sin(Math.PI * q);
        poserMouchetis(c, 1 + p, sp * sp * force);
        poserMouchetis(c, 1 + q, sq * sq * force);
      }
      c.globalCompositeOperation = 'source-over';
    }

    /* ---- La poussière ----

       Quarante grains, pas davantage, et c'est ce qui coûte le moins
       cher de toute cette page pour ce qu'il rapporte. Ils ne bougent
       PAS : ils sont posés dans le tunnel, à une cote fixe, et c'est la
       rame qui les rattrape. Leur distance décroît donc toute seule, et
       la vitesse à laquelle ils défilent est juste sans qu'on ait rien
       à calculer.

       Ils ne vivent que dans le faisceau, et leur éclat suit la même
       lumière que les parois : hors du faisceau, il n'y a pas de
       poussière à voir, il n'y a pas de lumière pour la montrer. */
    var POUSSIERE = 44;
    var LOIN_POUSSIERE = 62;
    var grains = null;

    function nouveauGrain(z) {
      return { z: z,
               X: (Math.random() - 0.5) * 5.2,
               Y: 0.15 + Math.random() * 3.05,
               phase: Math.random() * 6.283,
               derive: 0.04 + Math.random() * 0.24 };
    }

    function semerPoussiere() {
      grains = [];
      for (var i = 0; i < POUSSIERE; i++) {
        grains.push(nouveauGrain(x + PRES + Math.random() * LOIN_POUSSIERE));
      }
    }

    function majPoussiere(dt) {
      if (!grains) { semerPoussiere(); return; }
      for (var i = 0; i < grains.length; i++) {
        var g = grains[i];
        g.Y += g.derive * dt;              /* aspirée, elle monte */
        if (g.z - x < PRES || g.Y > 3.7) {
          grains[i] = nouveauGrain(x + LOIN_POUSSIERE * (0.8 + Math.random() * 0.25));
        }
      }
    }

    function dessinerPoussiere(c, dMin, dMax) {
      if (!grains || Reglages.mouvementReduit()) return;
      var t = horlogeImage;
      for (var i = 0; i < grains.length; i++) {
        var g = grains[i];
        var d = g.z - x;
        if (d < dMin || d >= dMax) continue;
        if (d < PRES || d > LOIN_POUSSIERE) continue;
        var l = lumiere(d, 0) * (1 - d / LOIN_POUSSIERE);
        if (l < 0.035) continue;
        var sx = px(g.X + Math.sin(t * 0.8 + g.phase) * 0.14, d);
        if (horsCouloir(sx, d)) continue;
        var sy = py(g.Y, d);
        var r = Math.max(0.6, (f / d) * 0.009);
        c.fillStyle = 'rgba(228,234,242,' + (l * 0.46).toFixed(3) + ')';
        c.fillRect(sx - r, sy - r, r * 2, r * 2);
      }
    }

    /* ---- La forme de la lumière ----

       Jusqu'ici, un phare était une DISTANCE : la même clarté à droite,
       à gauche, au plafond et devant. Or un phare est un CÔNE. C'est ce
       seul oubli qui faisait le plus « dessin » : des parois également
       éclairées jusqu'au bord du cadre, ce qu'aucune lampe ne fait.

       Un dégradé radial sombre, posé sur toute l'image, rend les trois
       choses à la fois, et c'est pour cela qu'il n'y en a qu'un :
         — le cône du faisceau, qui s'éteint vers les bords ;
         — l'ombre des angles, car de près, le raccord de la voûte et du
           piédroit EST au bord du cadre ;
         — le vignettage, qui vient avec.
       Le dégradé n'est pas géométrique, il est en coordonnées d'écran.
       Il se trouve qu'ici les deux coïncident : ce qui est au bord de
       l'image est au bord du faisceau, et ce qui est au centre est au
       loin, où tout est sombre de toute façon.

       En station, il faiblit : la lumière ne vient plus de nous, elle
       vient du quai, et un quai éclairé ne se vignette pas. */
    function lumiereDeLImage(c) {
      var q = quaiA(x + 26);
      var station = q ? q.t : 0;
      var force = (0.46 - 0.07 * phares) * (1 - 0.62 * station);

      /* Le cœur du faisceau est LARGE : il ne commence à décroître qu'au
         tiers de l'image. Serré, il donnait un projecteur de théâtre et
         mangeait les parois jusqu'à les rendre indistinctes — or ce
         qu'on cherche ici n'est pas d'assombrir, c'est de DONNER UNE
         FORME à ce qui était également éclairé partout. */
      var by = cy + H * 0.05;
      var g = c.createRadialGradient(cx, by, H * 0.30, cx, by, Math.max(L, H) * 0.80);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(0.62, 'rgba(0,0,0,' + (force * 0.26).toFixed(3) + ')');
      g.addColorStop(1, 'rgba(0,0,0,' + force.toFixed(3) + ')');
      c.fillStyle = g;
      c.fillRect(0, 0, L, H);

      /* Et la voûte juste au-dessus de nous reste noire : un phare
         éclaire devant, pas au plafond. C'est le détail qui donne au
         tube son couvercle. */
      var haut = H * 0.40;
      var vg = c.createLinearGradient(0, 0, 0, haut);
      vg.addColorStop(0, 'rgba(0,0,0,' + (0.26 * (1 - 0.65 * station)).toFixed(3) + ')');
      vg.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = vg;
      c.fillRect(0, 0, L, haut);

      /* Assombrir les bords suffit à donner la FORME du faisceau, mais
         pas sa présence : à force de ne retirer que de la lumière,
         l'image s'enfonce. Une flaque chaude ajoutée au milieu, très
         faible, rend le cœur du faisceau — et une lampe de rame tire
         sur le jaune, jamais sur le blanc.

         En « lighter », donc en ADDITION : un phare ajoute de la
         lumière, il n'en remplace pas. Posée en opacité ordinaire, la
         même flaque voilerait le tunnel de gris au lieu de l'éclairer. */
      if (station < 0.85) {
        /* La flaque est posée là où le faisceau TOUCHE, c'est-à-dire sur
           le radier une vingtaine de mètres devant — pas au point de
           fuite, qui est à l'infini et que nos phares n'atteignent
           évidemment pas. Mise au centre de l'image, elle allumait le
           fond du tunnel : un faisceau qui porte à quatre-vingts mètres
           et qui éclaire l'horizon, on voit tout de suite que c'est
           faux, même sans savoir dire quoi. */
        var fy = cy + H * 0.12;
        var chaud = c.createRadialGradient(cx, fy, 0, cx, fy, H * 0.38);
        var k = (0.052 + 0.016 * phares) * (1 - station);
        chaud.addColorStop(0, 'rgba(255,234,202,' + k.toFixed(3) + ')');
        chaud.addColorStop(0.55, 'rgba(255,234,202,' + (k * 0.34).toFixed(3) + ')');
        chaud.addColorStop(1, 'rgba(255,234,202,0)');
        c.globalCompositeOperation = 'lighter';
        c.fillStyle = chaud;
        c.fillRect(0, 0, L, H);
        c.globalCompositeOperation = 'source-over';
      }
    }

    /* ---- Le tremblement de caisse ----

       Dix lignes, aucun dessin, et c'est peut-être ce qui se sent le
       plus de toute cette page : une rame ne roule pas sur un rail
       parfait. Deux sinus rapides de fréquences incommensurables pour
       le roulement — un seul donnerait un battement reconnaissable, et
       la cabine se mettrait à vibrer comme un lave-linge — et un sinus
       lent pour l'embardée en courbe.

       L'amplitude suit la vitesse et s'annule à l'arrêt : une rame à
       quai est parfaitement immobile, et c'est ce contraste qui fait
       sentir le reste. En mouvement réduit, rien du tout.

       Elle est en pixels d'écran et non de canevas, donc multipliée par
       le ratio : sinon l'effet serait deux fois plus petit sur un écran
       dense, c'est-à-dire sur un téléphone. */
    function secousse() {
      if (Reglages.mouvementReduit() || v < 0.4) return null;
      var t = horlogeImage, r = ratio();
      var amp = Math.min(1, v / 14) * r;
      return {
        dx: (Math.sin(t * 11.3) * 0.55 + Math.sin(t * 17.9) * 0.3) * amp
            + Math.sin(t * 0.73) * 1.9 * amp,
        dy: (Math.sin(t * 13.1) * 0.42 + Math.sin(t * 23.7) * 0.2) * amp
      };
    }

    function dessinerVitesse(c) {
      var t = Math.min(1, v / VMAX);
      if (t < 0.12) return;
      var g = c.createRadialGradient(cx, cy, H * (0.52 - 0.22 * t), cx, cy, H * 0.95);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(1, 'rgba(0,0,0,' + (0.30 * t) + ')');
      c.fillStyle = g;
      c.fillRect(0, 0, L, H);
    }

    /* Le montant de la cabine : un cadre sombre qui tient le pare-brise.
       Il coûte quatre rectangles et change tout — sans lui, on regarde
       un tunnel ; avec lui, on est dedans. */
    function dessinerMontant(c) {
      var e = Math.max(4, H * 0.035);
      c.fillStyle = 'rgba(12,16,22,.92)';
      c.fillRect(0, 0, L, e);
      c.fillRect(0, H - e * 0.6, L, e * 0.6);
      c.fillRect(0, 0, e * 0.8, H);
      c.fillRect(L - e * 0.8, 0, e * 0.8, H);
    }

    /* L'ordre dit qui tremble et qui ne tremble pas, et ce n'est pas un
       détail de mise en œuvre : c'est le sujet.

       Le tunnel est le MONDE : il bouge sous nous, donc il reçoit la
       secousse. La lumière, elle, est accrochée à la cabine — les
       phares tremblent AVEC nous, donc à l'écran ils ne bougent pas.
       Le montant du pare-brise non plus, pour la même raison : c'est la
       cabine, et on ne voit jamais sa propre cabine trembler.

       Mettre la lumière du mauvais côté se voit tout de suite, sans
       qu'on sache dire pourquoi : le tunnel paraît alors stable et
       c'est le faisceau qui danse. */
    function dessinerCabineVue() {
      var c = ctx;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.fillStyle = '#05070A';
      c.fillRect(0, 0, L, H);

      var s = secousse();
      if (s) { c.save(); c.translate(s.dx, s.dy); }
      dessinerTunnel(c);
      if (s) c.restore();

      lumiereDeLImage(c);
      if (!Reglages.mouvementReduit()) dessinerVitesse(c);
      dessinerMontant(c);
    }

    /* ================================================================
       Le dessin — le plan de ligne
       ================================================================ */

    var planDefile = 0;
    var planTheme = '', planEncre = null;

    /* Le plan, lui, EST une pièce d'interface : il est posé sur le
       plateau de l'application et doit donc suivre le thème, à la
       différence du tunnel qui garde ses couleurs de matière. Un canevas
       ne connaît pas les variables CSS : on tient donc ici les deux
       encres, et on en change quand le thème change — pas à chaque
       image. */
    function encrePlan() {
      var t = Reglages.themeActuel();
      if (t !== planTheme) {
        planTheme = t;
        planEncre = (t === 'clair')
          ? { nom: '#1B2733', passe: 'rgba(92,108,126,.9)', pastille: '#FFFFFF',
              cerne: '#5A6B7E', dejaFait: '#B4C0CC', rame: '#C8821A', contour: '#FFFFFF' }
          : { nom: '#E8EEF5', passe: 'rgba(150,163,178,.85)', pastille: '#FFFFFF',
              cerne: '#14202C', dejaFait: '#93A0AE', rame: '#F2C14E', contour: '#14202C' };
      }
      return planEncre;
    }

    /* La géométrie du plan, calculée au même endroit pour le défilement
       et pour le dessin : deux copies finiraient par diverger. */
    function geometriePlan() {
      var r = ratio();
      var PL = plan.width, PH = plan.height;
      var vertical = PH > PL;          /* panneau haut et étroit : en colonne */
      var marge = 16 * r;
      var longueur = (vertical ? PH : PL) - marge * 2;
      var n = Math.max(1, arrets.length - 1);
      var ecart = Math.max(30 * r, longueur / n);
      /* En colonne, l'axe est à gauche et les noms s'écrivent à droite.
         Couché, l'axe est posé BAS : les noms montent à la verticale
         au-dessus de lui, et il leur faut toute la hauteur du panneau —
         sinon « Fontaine-aux-Cerfs » devient « Fon… ». Dessous, il ne
         reste que la place des pastilles de correspondance. */
      return {
        r: r, PL: PL, PH: PH, vertical: vertical, marge: marge,
        longueur: longueur, ecart: ecart, total: ecart * n,
        axe: vertical ? PL * 0.30 : Math.max(PH * 0.5, PH - 24 * r)
      };
    }

    /* Quand la ligne ne tient pas dans le panneau, on la fait défiler
       pour garder la rame en vue plutôt que d'entasser les stations
       jusqu'à les rendre illisibles. Le lissage est au temps écoulé, et
       non à l'image : sur un écran à 120 Hz il irait sinon deux fois
       plus vite. */
    function majPlanDefile(dt) {
      var g = geometriePlan();
      var but = borne(positionFractionnaire() * g.ecart - g.longueur * 0.42,
                      0, Math.max(0, g.total - g.longueur));
      planDefile += (but - planDefile) * Math.min(1, dt * 7);
      if (Math.abs(but - planDefile) < 0.4) planDefile = but;
    }

    function dessinerPlan() {
      var c = pctx;
      var g = geometriePlan();
      var r = g.r, n = arrets.length;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, g.PL, g.PH);

      var l = Reseau.ligne(ligneIdx);
      var avance = positionFractionnaire();
      var encre = encrePlan();

      function coord(i) { return g.marge + i * g.ecart - planDefile; }
      function sx(p) { return g.vertical ? g.axe : p; }
      function sy(p) { return g.vertical ? p : g.axe; }

      /* le trait de la ligne */
      c.strokeStyle = l.couleur;
      c.lineWidth = 7 * r;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(sx(coord(0)), sy(coord(0)));
      c.lineTo(sx(coord(n - 1)), sy(coord(n - 1)));
      c.stroke();

      /* la part déjà parcourue, en plus pâle : on voit d'où l'on vient */
      c.save();
      c.globalAlpha = 0.5;
      c.strokeStyle = encre.dejaFait;
      c.beginPath();
      c.moveTo(sx(coord(0)), sy(coord(0)));
      c.lineTo(sx(coord(avance)), sy(coord(avance)));
      c.stroke();
      c.restore();

      var police = 11 * r;
      var policeNormale = '600 ' + police + 'px -apple-system, "Segoe UI", Roboto, sans-serif';
      c.font = policeNormale;
      c.textBaseline = 'middle';

      for (var i = 0; i < n; i++) {
        var p = coord(i);
        if (p < -g.ecart || p > (g.vertical ? g.PH : g.PL) + g.ecart) continue;
        var a = arrets[i];
        var ax = sx(p), ay = sy(p);
        var passee = i < cible && i !== iQuai;

        c.beginPath();
        c.arc(ax, ay, (a.corresp.length ? 7.5 : 5.5) * r, 0, 6.2832);
        c.fillStyle = passee ? encre.dejaFait : encre.pastille;
        c.fill();
        if (a.corresp.length) {
          /* une correspondance se reconnaît à sa taille et à son
             anneau, pas à une couleur : c'est une station où l'on
             choisit */
          c.lineWidth = 2.6 * r;
          c.strokeStyle = l.couleur;
          c.stroke();
        }
        if (i === n - 1) {
          c.lineWidth = 2.4 * r;
          c.strokeStyle = encre.rame;
          c.beginPath();
          c.arc(ax, ay, 10.5 * r, 0, 6.2832);
          c.stroke();
        }

        c.save();
        c.fillStyle = passee ? encre.passe : encre.nom;
        if (g.vertical) {
          c.translate(ax + 13 * r, ay);
          c.fillText(couper(c, a.nom, g.PL - g.axe - 20 * r), 0, 0);
        } else {
          c.translate(ax, ay - 13 * r);
          c.rotate(-Math.PI / 2);
          c.fillText(couper(c, a.nom, g.axe - 15 * r), 0, 0);
        }
        c.restore();

        /* les pastilles des autres lignes */
        if (a.corresp.length) {
          for (var k = 0; k < a.corresp.length; k++) {
            var co = a.corresp[k];
            var dec = (k - (a.corresp.length - 1) / 2) * 16 * r;
            var bx = g.vertical ? g.axe - 15 * r : ax + dec;
            var by = g.vertical ? ay + dec : g.axe + 16 * r;
            c.beginPath();
            c.arc(bx, by, 6.5 * r, 0, 6.2832);
            c.fillStyle = co.ligne.couleur;
            c.fill();
            c.fillStyle = Reseau.surCouleur(co.ligne.couleur);
            c.font = '800 ' + (8.5 * r) + 'px -apple-system, "Segoe UI", Roboto, sans-serif';
            c.textAlign = 'center';
            c.fillText(co.ligne.lettre, bx, by);
            c.textAlign = 'start';
            c.font = policeNormale;
          }
        }
      }

      /* la rame */
      var pr = coord(avance);
      c.beginPath();
      c.arc(sx(pr), sy(pr), 9 * r, 0, 6.2832);
      c.fillStyle = encre.rame;
      c.fill();
      c.lineWidth = 2.6 * r;
      c.strokeStyle = encre.contour;
      c.stroke();

      /* la pastille de la ligne, posée au coin : la couleur n'est
         jamais seule à dire de quelle ligne il s'agit */
      c.beginPath();
      c.arc(14 * r, 14 * r, 11 * r, 0, 6.2832);
      c.fillStyle = l.couleur;
      c.fill();
      c.fillStyle = Reseau.surCouleur(l.couleur);
      c.font = '800 ' + (13 * r) + 'px -apple-system, "Segoe UI", Roboto, sans-serif';
      c.textAlign = 'center';
      c.fillText(l.lettre, 14 * r, 14.5 * r);
      c.textAlign = 'start';
    }

    function couper(c, texte, largeur) {
      if (largeur < 10 || c.measureText(texte).width <= largeur) return texte;
      var t = texte;
      while (t.length > 1 && c.measureText(t + '…').width > largeur) t = t.slice(0, -1);
      return t + '…';
    }

    /* Où en est la rame, en « numéro de station à virgule » : c'est ce
       qui fait avancer le point sur le plan entre deux stations. */
    function positionFractionnaire() {
      if (arrets.length < 2) return 0;
      var i = Math.max(0, cible - 1);
      var a = arrets[i], b = arrets[i + 1];
      if (!b) return i;
      return i + borne((x - a.pos) / Math.max(1, b.pos - a.pos), 0, 1);
    }

    /* ================================================================
       Vie du jeu
       ================================================================ */

    function dessiner() {
      dessinerCabineVue();
      dessinerPlan();
      majPlanTexte(false);
    }

    /* « arreter » veut dire « fais taire », pas « meurs » : on l'appelle
       aussi quand la page passe en arrière-plan ou quand un panneau
       s'ouvre, et le jeu reste utilisable tel quel. */
    function arreter() {
      if (sons) { sons.arreter(); sons = null; }
      if (bruitCroise) { bruitCroise.arreter(); bruitCroise = null; }
      doigtManip = false;
      enSommeil = true;
      /* Une annonce qui continue alors que l'onglet est passé derrière, ou
         qu'un panneau s'est ouvert, parle dans le vide. */
      taireAnnonces();
    }

    function reprendre() {
      enSommeil = false;
      if (!sons && Son.actif()) sons = Son.conduite();
      if (!bruitCroise && Son.actif()) bruitCroise = Son.croisement();
    }

    function surReseauChange() {
      /* Le réseau a changé sous les pieds de la rame : plutôt que de
         deviner ce qui reste valable, on recommence le trajet au début
         de la ligne. Il n'y a rien à perdre — c'est tout l'intérêt d'un
         jeu sans score. */
      if (ligneIdx >= Reseau.lignes().length) ligneIdx = 0;
      construireTrajet(ligneIdx, 0, Reseau.ligne(ligneIdx).stations.length - 1);
    }

    /* Le clavier hors de la manette : les flèches conduisent même quand
       le focus est ailleurs, et l'espace manœuvre les portes. On ne
       touche à rien dès qu'un champ ou un panneau a la main. */
    function surClavier(e) {
      if (e.defaultPrevented) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      var t = e.target;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' ||
                t.tagName === 'SELECT' || t.isContentEditable)) return;
      if (document.querySelector('dialog[open]')) return;
      if (t === manip) return;                    /* déjà traité */

      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        prendreLaMain();
        definirCran(cran + (e.key === 'ArrowUp' ? 1 : -1));
        e.preventDefault();
      } else if (e.key === ' ' || e.key === 'Spacebar') {
        if (t && t.tagName === 'BUTTON') return;  /* l'espace est son clic */
        basculerPortes();
        e.preventDefault();
      } else if (e.key === 'k' || e.key === 'K') {
        klaxonner();
      }
    }

    function surFermerTrajet() { document.getElementById('panneau-trajet').close(); }

    /* ---- Mise en route ---- */
    construire();
    mode = Reglages.mode();
    trajetParDefaut();
    mesurer();
    majManip();
    majCommandes();

    document.addEventListener('keydown', surClavier);
    document.getElementById('btn-partir').addEventListener('click', partir);
    document.getElementById('btn-fermer-trajet').addEventListener('click', surFermerTrajet);

    jeu.pas = function (dt) { reprendre(); pas(dt); };
    jeu.dessiner = dessiner;
    jeu.mesurer = mesurer;
    jeu.arreter = arreter;
    jeu.reseauChange = surReseauChange;
    jeu.modeChange = function (m) { mode = m; majChoix(); };
    jeu.detruire = function () {
      arreter();
      document.removeEventListener('keydown', surClavier);
      document.getElementById('btn-partir').removeEventListener('click', partir);
      document.getElementById('btn-fermer-trajet').removeEventListener('click', surFermerTrajet);
    };
    return jeu;
  }

  Jeux.metro = {
    nom: 'Métro',
    description: 'Conduire une rame de métro',
    /* Les groupes du panneau de réglages que ce jeu-ci revendique. */
    reglages: ['rame'],
    vignette: vignette,
    creer: creer
  };
})(window);
