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

  // Signal continu annulable pendant cinq secondes. Le bouton garde son rythme visuel.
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
  var HQT = 3.78;   /* hauteur de l'ouverture sur le quai */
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

  /* Seuls les feux et leurs halos reprennent la teinte de signalisation.

     Le CŒUR du feu est teinté, et c'est la correction qui compte : un
     cœur blanc cerné d'un halo coloré se lit comme une lampe blanche de
     plus dès qu'il devient petit — et à deux cents mètres, le cœur est
     tout ce qui reste. La couleur doit être dans le point lui-même, pas
     seulement autour. Les halos, eux, sont remontés en saturation :
     teintés plus franchement, ils ne se confondent plus avec le jaune
     des lampes de service du tunnel. */
  var TEINTES = [
    { feu: '#7FCCFF', halo: '58,172,255' },
    { feu: '#EE8CFF', halo: '222,94,255' }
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
    var departAiguille=null,finAiguille=null;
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

    function construireTrajet(idxLigne, depart, destination, liste, numero) {
      parcours = liste || [{l:idxLigne,a:depart,b:destination}];
      etape = numero || 0;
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
        var arret = arrets[arrets.length-1];
        arret.style = identite(nom);
        arret.droite = agencer(arret,1);
        arret.gauche = agencer(arret,-1);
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

      var dernier=l.stations.length-1;
      departAiguille=(depart===0||depart===dernier)&&arrets.length>1&&arrets[1].pos>190?53:null;
      finAiguille=(destination===0||destination===dernier)&&arrets.length>1&&
        pos-arrets[arrets.length-2].pos>235?pos-DEPART_QUAI-72:null;

      x = 0; v = 0; cran = 0; cranAffiche = 0;
      tangage=0; adaptation=1;
      prochainQuai=0;
      cible = arrets.length > 1 ? 1 : 0;
      iQuai = 0;
      terminus = arrets.length <= 1;
      Son.finSonnerie();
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
      suivre(parcours.slice(0,etape+1).reverse().map(function(t) {
        return {l:t.l,a:t.b,b:t.a};
      }),0);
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
        Son.portes(true, PORTES_DUREE);
      } else if (portes === 'ouvertes') {
        annoncerFermeture();
      } else if (portes === 'avertissement') {
        /* On change d'avis, et il ne se passe rien d'autre. Rien ne se
           perd jamais ici : un appui de trop ne doit pas condamner à
           attendre que les portes se ferment puis se rouvrent. */
        Son.finSonnerie();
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
      Son.sonnerie(PORTES_AVERTISSEMENT);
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

    var tangage=0, adaptation=1;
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
      var vitesseAvant=v;
      physique(dt);
      // Suspension amortie, y compris au dernier instant du freinage.
      var effort=borne((v-vitesseAvant)/Math.max(.001,dt),-1.4,1.1);
      tangage+= (effort-tangage)*Math.min(1,dt*4.2);
      if (Reglages.mouvementReduit() || (v===0 && Math.abs(tangage)<.015)) tangage=0;
      var lumiereQuai=partStation();
      adaptation+=(lumiereQuai-adaptation)*Math.min(1,dt*(lumiereQuai>adaptation?2.8:1.55));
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
        if (Reglages.courant().resonance) {
          var pont=borne(1-Math.abs(x%432-205)/18,0,1)*.52;
          Son.ambiance(lumiereQuai>0 ? halles.indexOf(aVue.style.halle) : 1, lumiereQuai || pont);
        }
        var fond = Voix.parle() ? 0.47 : 1;
        if (sons) {
          var entree=aVue?borne(1-Math.abs(aVue.pos-DEPART_QUAI-x)/15,0,1):0;
          var aiguillageX=departAiguille!==null&&x<departAiguille+38?departAiguille:finAiguille;
          sons.viser(v,Math.max(0,-cran/CRANS),lumiereQuai,Math.max(0,cran/CRANS),x,
            fond,Math.abs(courbeCos),ouverturePortes(),entree,aiguillageX);
        }
        if (bruitCroise) {
          /* Deux rames arrêtées côte à côte ne font aucun bruit d'air :
             le niveau suit la proximité ET la vitesse de rapprochement.
             C'est la somme des deux vitesses qui compte, pas la nôtre. */
          var p = proximiteCroise();
          var vr = croise ? (v + croise.v) : 0;
          bruitCroise.viser(fond * p * Math.min(1, vr / 9), p * Math.min(1, vr / 26),
                            croise ? borne((x-croise.z)/LONG_RAME, 0, 1) : 0);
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
        portesT += dt;
        if (portesT >= PORTES_AVERTISSEMENT) {
          Son.finSonnerie();
          portes = 'fermeture';
          portesT = 0;
          Son.portes(false, PORTES_DUREE);
          majCommandes();
        }
        return;
      }

      if (portes !== 'ouverture' && portes !== 'fermeture') return;
      portesT += dt;
      if (portesT < PORTES_DUREE) return;
      var fermait = (portes === 'fermeture');
      Son.butee(fermait);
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
          parlerBientot(750, function () {
            if (iQuai < 0 && arrets[cible] === a && x < a.pos) Voix.prochaine(a.nom);
          });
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
          if (terminus && parcours[etape+1]) Voix.dire(ici.nom+'. Correspondance. '+direction(parcours[etape+1])+'.');
          else if (terminus) Voix.terminus(ici.nom);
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
            if (parcours[etape+1]) continuerTrajet();
            else repartirInverse();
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

    // La cabine entend la rame qui arrive à 60 m. Après la dernière
    // voiture, le souffle disparaît dans les 25 m précédant son retrait.
    function proximiteCroise() {
      if (!croise) return 0;
      var dN = croise.z - x, dQ = dN + LONG_RAME;
      var ecart = (dN <= 0 && dQ >= 0) ? 0
                : (dN > 0 ? dN : -dQ);
      var p = 1 - ecart / (dQ < 0 ? 25 : 60);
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

      /* Le bouton bat une fois par seconde. En mouvement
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
        if (parcours[etape+1]) {
          var suiteBtn = document.createElement('button');
          suiteBtn.type = 'button';
          suiteBtn.className = 'btn petit marque';
          suiteBtn.textContent = 'Continuer · '+direction(parcours[etape+1]);
          suiteBtn.onclick = continuerTrajet;
          suite.appendChild(suiteBtn);
        }
        var inv = document.createElement('button');
        inv.type = 'button';
        inv.className = parcours[etape+1] ? 'btn petit' : 'btn petit marque';
        inv.textContent = 'Retour vers ' + Reseau.ligne(parcours[0].l).stations[parcours[0].a];
        inv.addEventListener('click', repartirInverse);
        suite.appendChild(inv);
      }

      /* À une correspondance, à l'arrêt : changer de ligne. Chaque
         bouton dit la ligne ET sa destination, comme un quai. */
      var a = arrets[iQuai];
      if (iQuai >= 0 && a && a.corresp.length && !(terminus && parcours[etape+1])) {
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
      trajet.title = 'Choisir un trajet';
      trajet.addEventListener('click', ouvrirTrajet);
      zoneChoix.appendChild(trajet);

      var reseau = document.createElement('button');
      reseau.type = 'button';
      reseau.className = 'btn petit';
      reseau.textContent = 'Réseau';
      reseau.title = 'Modifier le réseau';
      reseau.addEventListener('click', function () {
        if (global.App) App.pause(true);
        Reseau.ouvrir(ligneIdx);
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

      var apres = parcours[etape+1];
      if (apres && terminus && iQuai>=0) {
        etiquette = 'Correspondance';
        sous = (mode==='promenade'?'Puis ':'Continuer · ')+direction(apres);
      } else if (apres && iQuai<0 && cible===arrets.length-1) {
        sous = 'Correspondance · '+direction(apres);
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

    // Le trajet complet est découpé en parcours que le moteur sait conduire.
    var parcours = [], etape = 0, choix = [], vuePlan = true;
    function suivre(liste, numero) {
      var t = liste[numero];
      construireTrajet(t.l, t.a, t.b, liste, numero);
    }
    function continuerTrajet() {
      if (terminus && parcours[etape+1]) suivre(parcours, etape+1);
    }
    function direction(t) {
      var l = Reseau.ligne(t.l);
      return 'ligne ' + l.lettre + ' vers ' + l.stations[t.b];
    }

    // Un état par station et ligne d'arrivée. À nombre d'arrêts égal,
    // privilégier le chemin qui impose le moins de changements.
    function calculerTrajet(lignes, debut, fin) {
      if (!debut || !fin || debut === fin) return [];
      var file = [{nom:debut, l:-1, chemin:[], cout:0}], vus = new Set();
      while (file.length) {
        file.sort(function (a,b) { return b.cout-a.cout; });
        var ici = file.pop(), cle = ici.l + '/' + ici.nom;
        if (ici.nom === fin) return ici.chemin;
        if (vus.has(cle)) continue;
        vus.add(cle);
        lignes.forEach(function (ligne,l) {
          var a = ligne.stations.indexOf(ici.nom);
          if (a < 0) return;
          [a-1,a+1].forEach(function (b) {
            var nom = ligne.stations[b];
            if (!nom || vus.has(l+'/'+nom)) return;
            var chemin = ici.chemin.slice();
            var origine = l===ici.l ? chemin.pop().a : a;
            chemin.push({l:l,a:origine,b:b});
            file.push({nom:nom,l:l,chemin:chemin,cout:ici.cout+256+(l===ici.l?0:1)});
          });
        });
      }
      return [];
    }

    function ouvrirTrajet() {
      if (global.App) App.pause(true);
      var el = function (id) { return document.getElementById(id); };
      var panneau = el('panneau-trajet'), carte = el('carte-metro');
      var lignes = Reseau.lignes(), noms = [], boutons = [], traits = [];
      var points = ['', ''], ciblePoint = 0;
      var champs = [el('trajet-departs'),el('trajet-buts')];
      var touches = [el('point-depart'),el('point-but')];
      var indices = lignes.map(function (l) {
        return l.stations.map(function (n) {
          if (!noms.includes(n)) noms.push(n);
          return noms.indexOf(n);
        });
      });
      // Le tracé dépend des correspondances et de l'ordre des arrêts,
      // jamais de leur nom. Un réseau remanié a un schéma par ligne.
      var standard = noms.every(function(n){return n.length<=20;}) && JSON.stringify(indices)==='[[0,1,2,3,4,5,6,7],[8,9,2,10,11,12,13,14],[15,16,3,11,17,18,19]]';
      var xy=[[6,32],[6,84],[6,155],[6,336],[6,401],[6,453],[6,505],[6,557],[54,32],[54,84],[54,221],[54,336],[54,401],[54,453],[54,505],[11,221],[11,273],[84,604],[50,604],[16,604]];
      var coudes={'9,2':[[54,117],[17,117]],'2,10':[[16,187],[54,187]],'16,3':[[11,310]],'11,17':[[97,336],[97,568]]};
      function noeud(type,hote,classe,texte) {
        var b=document.createElement(type);
        b.className=classe;
        if (texte) b.textContent=texte;
        if (type==='button') b.type='button';
        hote.appendChild(b);
        return b;
      }
      function station(hote,id,l,k) {
        var nom=noms[id], b=noeud('button',hote,'arret-plan');
        var lignesIci=lignes.filter(function (r) { return r.stations.includes(nom); });
        var rond=noeud('span',b,'rond-plan');
        rond.setAttribute('aria-hidden','true');
        b.style.setProperty('--ligne',lignes[l].couleur);
        noeud('span',b,'nom-plan',nom);
        if (lignesIci.length>1) {
          b.classList.add('jonction');
          if (!standard) lignesIci.forEach(function (r) {if (r!==lignes[l]) b.appendChild(Reseau.pastille(r));});
        }
        if (standard) {
          b.style.left=xy[id][0]+'%'; b.style.top=xy[id][1]+'px';
          if (id>=17) b.classList.add('bas-plan');
          if (id===3 || id===11) b.classList.add('sous-trait');
          if (id===15 || id===16) b.style.width='42%';
        }
        b.onclick=function () {
          choisir(ciblePoint,nom);
          b.scrollIntoView({block:'nearest',inline:'nearest'});
        };
        boutons.push({b:b,r:rond,nom:nom,l:l,k:k,lettres:lignesIci.map(function(r){return r.lettre;}).join(' et ')});
      }
      function tracer() {
        carte.textContent='';
        carte.className=standard?'schema':'schema-lignes';
        var svg, legende=el('legende-plan');
        legende.textContent='';
        if (standard) {
          svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
          svg.setAttribute('viewBox','0 0 100 662');
          svg.setAttribute('preserveAspectRatio','none');
          svg.setAttribute('aria-hidden','true'); carte.appendChild(svg);
        }
        var places=new Set();
        lignes.forEach(function (ligne,l) {
          var h=standard?carte:noeud('section',carte,'branche');
          var titre=noeud(standard?'span':'h3',standard?legende:h,'titre-ligne');
          titre.appendChild(Reseau.pastille(ligne));
          titre.appendChild(document.createTextNode(ligne.nom));
          indices[l].forEach(function (id,k) {
            if (standard && k) {
              var u=indices[l][k-1], pts=[xy[u]].concat(coudes[[u,id]]||[],[xy[id]]);
              var p=document.createElementNS(svg.namespaceURI,'polyline');
              p.setAttribute('points',pts.join(' ')); p.setAttribute('stroke',ligne.couleur);
              p.setAttribute('vector-effect','non-scaling-stroke'); svg.appendChild(p);
              traits.push({p:p,l:l,k:k});
            }
            if (!standard || !places.has(id)) station(h,id,l,k);
            places.add(id);
          });
        });
      }
      function afficher() {
        choix=calculerTrajet(lignes,points[0],points[1]);
        var actifs=new Set(), sections=new Set(), n=0;
        choix.forEach(function(t) {
          for (var k=Math.min(t.a,t.b);k<=Math.max(t.a,t.b);k++) {
            actifs.add(lignes[t.l].stations[k]);
            if (k>Math.min(t.a,t.b)) {sections.add(t.l+'/'+k);n++;}
          }
        });
        touches.forEach(function(b,i) {
          b.lastElementChild.textContent=points[i]||'Choisir';
          b.setAttribute('aria-pressed',String(i===ciblePoint));
          champs[i].value=points[i];
        });
        boutons.forEach(function(o) {
          var i=points.indexOf(o.nom);
          o.r.textContent=i<0?'':i?'A':'D';
          o.b.classList.toggle('via',standard?actifs.has(o.nom):sections.has(o.l+'/'+o.k)||sections.has(o.l+'/'+(o.k+1)));
          o.b.setAttribute('aria-pressed',String(i>=0));
          o.b.setAttribute('aria-label',o.nom+(i<0?'':i?', arrivée':', départ')+', ligne '+o.lettres);
        });
        traits.forEach(function(t) {
          var on=sections.has(t.l+'/'+t.k);
          t.p.style.opacity=!n||on?'1':'.2';
          t.p.style.strokeWidth=on?'8px':'5px';
        });
        el('btn-partir').disabled=!n;
        el('inverser-trajet').disabled=!points[0]&&!points[1];
        var bilan=el('trajet-bilan');
        bilan.scrollTop=0;
        bilan.textContent=n?n+(n===1?' arrêt':' arrêts')+' · '+(choix.length===1?'Direct':'Changement à '+choix.slice(1).map(function(t){return lignes[t.l].stations[t.a];}).join(', ')):
          points[0]&&points[1]?'Aucun trajet entre ces stations.':ciblePoint?'Choisis ton arrivée':'Choisis ton départ';
        if (n) noeud('span',bilan,'etapes-plan',choix.map(direction).join(' → '));
      }
      function choisir(i,nom) {
        if (nom && nom===points[1-i]) {
          if (points[i]) { afficher(); return; }
          el('trajet-bilan').textContent='Choisis deux stations différentes.';
          champs[i].value=points[i]; return;
        }
        points[i]=nom;
        ciblePoint=!points[0]?0:1;
        afficher();
      }
      function vue(plan) {
        vuePlan=plan;
        el('vue-plan').hidden=!plan;
        el('vue-liste').hidden=plan;
        el('btn-plan').setAttribute('aria-pressed',String(plan));
        el('btn-liste').setAttribute('aria-pressed',String(!plan));
        if (plan && !boutons.length) tracer();
        afficher();
        panneau.querySelector('.panneau-corps').scrollTop=0;
      }
      touches.forEach(function(b,i) {
        b.onclick=function(){ciblePoint=i;afficher();};
        var c=champs[i];
        c.textContent=''; c.add(new Option('Choisir une station',''));
        noms.slice().sort(function(a,b){return a.localeCompare(b,'fr');}).forEach(function(nom){c.add(new Option(nom,nom));});
        c.onchange=function(){choisir(i,c.value);};
      });
      el('btn-plan').onclick=function(){vue(true);};
      el('btn-liste').onclick=function(){vue(false);};
      el('inverser-trajet').onclick=function(){points.reverse();ciblePoint=points[0]?1:0;afficher();};
      el('btn-ici').onclick=function(){choisir(0,arrets[iQuai>=0?iQuai:cible].nom);};
      el('btn-ici').textContent='Depuis '+arrets[iQuai>=0?iQuai:cible].nom;
      vue(vuePlan);
      panneau.showModal();
    }

    function partir() {
      if (!choix.length) return;
      suivre(choix,0);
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
      prochainQuai=0;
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
      if (plan.width !== pl || plan.height !== ph) {
        plan.width = pl; plan.height = ph;
        dernierPlan={};
      }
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
      // Un seul remplissage pour les segments visibles d'un même ruban.
      // Les parties occultées en courbe restent des interruptions du tracé.
      var u=d1, visible=false;
      c.beginPath();
      for (var i=0;i<n;i++) {
        var v=i===n-1?d2:u*pas, m=(u+v)*.5;
        if (!horsCouloir(px((Xa+Xb)*.5,m),m)) {
          var e=f/u, g=f/v, a=cx+devers(u)*e, b=cx+devers(v)*g;
          c.moveTo(a+Xa*e, cy+(OEIL-Ya)*e);
          c.lineTo(a+Xb*e, cy+(OEIL-Yb)*e);
          c.lineTo(b+Xb*g, cy+(OEIL-Yb)*g);
          c.lineTo(b+Xa*g, cy+(OEIL-Ya)*g);
          c.closePath();
          visible=true;
        }
        u=v;
      }
      if (visible) { c.fillStyle=couleur; c.fill(); }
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

    // La paroi du tunnel reste entière. Rien dans cette géométrie
    // ne dépend de la largeur ni de la luminosité de la station.
    function quaiA(z) {
      return !!aVue && z >= aVue.pos - DEPART_QUAI && z <= aVue.pos + MARGE_NEZ;
    }

    var tube = [XG, OEIL];
    for (var angle = 0; angle <= 12; angle++) {
      var theta = Math.PI * angle / 12;
      tube.push(XC - RX * Math.cos(theta), OEIL - HM - (HV - HM) * Math.sin(theta));
    }
    tube.push(XD, OEIL);
    var ptsA = [], ptsB = [], aVue = null;

    function section(d, pts) {
      var e = f / d, milieu = cx + devers(d) * e;
      for (var i = 0; i < tube.length; i += 2) {
        pts[i] = milieu + tube[i] * e;
        pts[i + 1] = cy + tube[i + 1] * e;
      }
    }

    function cheminSection(c, pts, inverse) {
      if (inverse) {
        for (var i = pts.length - 2; i >= 0; i -= 2) c.lineTo(pts[i], pts[i + 1]);
      } else {
        c.moveTo(pts[0], pts[1]);
        for (var j = 2; j < pts.length; j += 2) c.lineTo(pts[j], pts[j + 1]);
      }
    }

    // Une face de la voûte garde la même pente à chaque profondeur.
    // Pour chaque bord, retenir la contrainte la plus serrée entre
    // la cabine et l'entrée, puis découper une seule fois le canevas.
    var normales = [], limites = [], masqueA = [], masqueB = [];
    for (var bord = 0; bord < tube.length; bord += 2) {
      var suivant = (bord + 2) % tube.length;
      var nx = tube[bord + 1] - tube[suivant + 1], ny = tube[suivant] - tube[bord];
      normales.push(nx, ny, nx * tube[bord] + ny * tube[bord + 1]);
    }

    function restreindre(d) {
      var delta = devers(d), e = f / d;
      for (var i = 0; i < normales.length; i += 3) {
        limites[i] = Math.max(limites[i], (normales[i + 2] + normales[i] * delta) * e);
      }
    }

    function ouvrirVue(c, entree) {
      if (entree <= PRES) return true;
      for (var i = 0; i < normales.length; i += 3) limites[i] = -Infinity;
      restreindre(entree);
      // En virage, le bord le plus proche de l'axe est parfois à mi-chemin.
      for (var d = PRES; d < entree; d += 2) restreindre(d);
      var p = masqueA, q = masqueB;
      p.length = 0;
      p.push(-cx, -cy, L - cx, -cy, L - cx, H - cy, -cx, H - cy);
      for (var k = 0; k < normales.length; k += 3) {
        var a = normales[k], b = normales[k + 1], seuil = limites[k];
        var u = p[p.length - 2], v = p[p.length - 1], avant = a * u + b * v - seuil;
        q.length = 0;
        for (var j = 0; j < p.length; j += 2) {
          var xx = p[j], yy = p[j + 1], apres = a * xx + b * yy - seuil;
          if ((avant >= 0) !== (apres >= 0)) {
            var t = avant / (avant - apres);
            q.push(u + (xx - u) * t, v + (yy - v) * t);
          }
          if (apres >= 0) q.push(xx, yy);
          u = xx; v = yy; avant = apres;
        }
        if (q.length < 6) return false;
        var tmp = p; p = q; q = tmp;
      }
      c.beginPath();
      c.moveTo(cx + p[0], cy + p[1]);
      for (var h = 2; h < p.length; h += 2) c.lineTo(cx + p[h], cy + p[h + 1]);
      c.closePath();
      c.clip();
      return true;
    }

    function arretEnVue() {
      for (var i = Math.max(0, cible - 1); i <= cible; i++) {
        var a = arrets[i];
        if (a && x < a.pos + MARGE_NEZ && x + portee > a.pos - DEPART_QUAI) return a;
      }
      return null;
    }

    function dessinerTunnel(c) {
      portee = PORTEE[phares];
      aVue = arretEnVue();
      majCourbe();
      majCouloir();

      var n = Reglages.mouvementReduit() ? 26 : 38;
      var pas = Math.pow(portee / PRES, 1 / n);
      var d2 = portee;
      section(d2, ptsB);
      for (var k = n; k >= 1; k--) {
        var d1 = d2 / pas;
        section(d1, ptsA);
        var l = lumiere((d1 + d2) * 0.5, 0);
        c.fillStyle = gris(58, 64, 74, l);
        c.beginPath();
        cheminSection(c, ptsB, false);
        cheminSection(c, ptsA, true);
        c.closePath();
        c.fill();
        // Les coins bas sont déjà projetés par section().
        if(ptsB[1]<=H+H*.045) {
          var dernier=ptsA.length-2;
          c.fillStyle=gris(30,33,39,l);c.beginPath();
          c.moveTo(ptsA[0],ptsA[1]);c.lineTo(ptsA[dernier],ptsA[1]);
          c.lineTo(ptsB[dernier],ptsB[1]);c.lineTo(ptsB[0],ptsB[1]);c.fill();
        }
        var tmp = ptsA; ptsA = ptsB; ptsB = tmp;
        d2 = d1;
      }
      dessinerCouche(c, PRES, 1e9);
      dessinerStation(c);
      dessinerCroisement(c);
      dessinerReperesEnAttente(c,-Infinity);
      mouchetis(c);
    }



    // Une enveloppe commune aux lampes et aux objets de voie, tous les
    // deux mètres jusqu'à la dernière lampe, sans masque supplémentaire.
    var bordG = [], bordD = [];
    function majCouloir() {
      var g = -Infinity, d = Infinity;
      bordG[0] = g; bordD[0] = d;
      for (var i = 1; i <= Math.ceil(portee*.8); i++) {
        var e = f / (2*i), centre = cx + devers(2*i)*e;
        bordG[i] = g = Math.max(g, centre + XG*e);
        bordD[i] = d = Math.min(d, centre + XD*e);
      }
    }

    function horsCouloir(sx, d) {
      var i = Math.floor(Math.min(d, portee*1.6)*.5);
      return sx < bordG[i]-.001 || sx > bordD[i]+.001;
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

    function dessinerCouche(c, dMin, dMax) {
      dessinerVoie(c, dMin, dMax);
      dessinerAnneaux(c, dMin, dMax);
      dessinerCables(c, dMin, dMax);
      dessinerReperesTunnel(c, dMin, dMax);

      dessinerPoussiere(c, dMin, dMax);
    }

    /* Une petite surface dessinée une seule fois pour les deux voies.
       Le haut de chaque bande est le bord le plus éloigné. Le relief
       et la répartition des pierres ne changent jamais en roulant. */
    var lit = null;
    var PAS_LIT = .20, BANDES_LIT = 67, HAUTEUR_LIT = 10;

    function fabriquerLit() {
      var tuile = document.createElement('canvas');
      tuile.width = 400;
      tuile.height = HAUTEUR_LIT * BANDES_LIT;
      var g = tuile.getContext('2d');
      var graine = 723;
      function tirage() {
        graine = (Math.imul(graine, 1664525) + 1013904223) >>> 0;
        return graine / 4294967296;
      }
      var tons = ['#191c23','#333740','#363538','#464851','#4b4c4e','#565456'];
      g.fillStyle = '#22252c';
      g.fillRect(0,0,tuile.width,tuile.height);
      for (var i = 0; i < 7500; i++) {
        var a = tirage()*tuile.width, b = tirage()*tuile.height;
        var w = 1.1 + 3.9*tirage(), h = 1.2 + 3.2*tirage();
        var sommet = a + w*(tirage()-.5);
        g.fillStyle = tons[(tirage()*tons.length)|0];
        g.beginPath();
        g.moveTo(a-w,b);
        g.lineTo(sommet,b-h);
        g.lineTo(a+w,b-.3*h);
        g.lineTo(a+.68*w,b+.74*h);
        g.lineTo(a-w*.43,b+h);
        g.fill();
        if (w < 3.1) continue;
        g.fillStyle = 'rgba(178,180,185,.36)';
        g.beginPath();
        g.moveTo(a-w,b);
        g.lineTo(sommet,b-h);
        g.lineTo(a+.28*w,b-.1*h);
        g.fill();
        g.fillStyle = 'rgba(5,9,16,.47)';
        g.beginPath();
        g.moveTo(a-w,b);
        g.lineTo(a+.68*w,b+.74*h);
        g.lineTo(a-.43*w,b+h);
        g.fill();
      }
      return tuile;
    }

    function ballast(c, dMin, dMax) {
      if (!lit) lit = fabriquerLit();
      var reduit = Reglages.mouvementReduit();
      var pres = Math.max(dMin, (OEIL-.05)*f/(H-cy+2));
      var limite = reduit ? 9 : 13;
      var fin = Math.min(dMax, portee, limite);
      if (fin <= pres) return;
      var force = (reduit ? .26 : .74-.35*borne(v/15,0,1)) * (.78+.22*partStation());
      var loin = Math.floor((x+fin)/PAS_LIT);
      var proche = Math.floor((x+pres)/PAS_LIT);
      c.save();
      // Les bandes sont ancrées en mètres à la voie. Leur largeur et
      // leur hauteur suivent la projection. Une marge évite les coutures.
      var bas = py(.05,proche*PAS_LIT-x);
      for (var k = proche; k <= loin; k++) {
        var d = k*PAS_LIT-x;
        var haut = py(.05,d+PAS_LIT);
        var m = d+PAS_LIT*.5;
        var g = px(XG+.12,m), large = (XD-XG-.24)*f/m;
        var bande = ((-k%BANDES_LIT)+BANDES_LIT)%BANDES_LIT;
        c.globalAlpha = force * borne((limite-m)/(limite-5),0,1);
        c.drawImage(lit,0,bande*HAUTEUR_LIT,lit.width,HAUTEUR_LIT,
                    g,haut,large,bas-haut+.42);
        bas = haut;
      }
      c.restore();
    }

    function aiguillage(c,debut){
      var z=debut-x;
      if(z>56 || z+32<PRES)return;
      var l=lumiere(Math.max(PRES,z+13),0);
      var alpha=c.globalAlpha;
      c.globalAlpha*=borne((56-z)/14,0,1);
      for(var j=-1;j<=1;j+=2){
        var rail=VOIE*j;
        c.beginPath();
        for(var i=0;i<16;i++){
          var a=Math.max(PRES,z+i*2),b=z+i*2+2;
          if(b<=a)continue;
          var t=(a-z)/32,u=(b-z)/32;
          var xa=rail-ENTREVOIE*t*t*(3-2*t),xb=rail-ENTREVOIE*u*u*(3-2*u);
          var g=px(xa,a),h=px(xb,b);
          if(horsCouloir(g,a)||horsCouloir(h,b))continue;
          c.moveTo(g-f*.035/a,py(.16,a));c.lineTo(g+f*.035/a,py(.16,a));
          c.lineTo(h+f*.035/b,py(.16,b));c.lineTo(h-f*.035/b,py(.16,b));c.closePath();
        }
        c.fillStyle=gris(146,153,162,Math.max(.25,l*.83));c.fill();
      }
      c.globalAlpha=alpha;
    }
    function jonctions(c){
      var a=arrets[arrets.length-1];
      if(!a)return;
      // Une paire d'éclisses tous les 18 mètres, au rythme du roulement.
      var d=Math.ceil((x+PRES-3)/18)*18+3-x;
      if(d<15 && f/d>18){
        for(var s=-1;s<=1;s+=2){
          var X=s*VOIE;
          quadFlanc(c,X-s*.05,.06,.147,d,d+.59,'#686d72');
          face(c,[[X-.047,.17,d],[X+.047,.17,d],[X+.047,.17,d+.048],[X-.047,.17,d+.048]],'#33373a');
        }
      }
      if(departAiguille!==null)aiguillage(c,departAiguille);
      if(finAiguille!==null)aiguillage(c,finAiguille);
    }

    function dessinerVoie(c, dMin, dMax) {
      ballast(c, dMin, dMax);
      /* La nôtre, puis celle d'en face. Celle d'en face est plus sombre,
         et ce n'est pas un effet de style : le faisceau des phares est
         dirigé vers notre voie. Sans cet écart, les quatre rails se
         liraient comme une seule voie démesurément large. */
      uneVoie(c, 0, 1, dMin, dMax);
      uneVoie(c, -ENTREVOIE, 0.74, dMin, dMax);
      var aig=departAiguille!==null&&x<departAiguille+33?departAiguille:finAiguille;
      if(aig!==null&&aig-x<portee&&aig+32>x){
        caniveau(c,dMin,aig-x+2);
        caniveau(c,aig-x+30,dMax);
      }else caniveau(c, dMin, dMax);
      jonctions(c);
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
      var attachesVisibles=relief>.05 && !Reglages.mouvementReduit() && axe===0;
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
        if (attachesVisibles && d<15 && f/d>22) {
          // Semelles sous le rail et clips au premier plan.
          var e=f/(d+.25), base=py(.124,d+.25);
          var hauteur=Math.max(1,e*.40/d);
          for (var cote=-1;cote<=1;cote+=2) {
            var patin=px(axe+cote*VOIE,d+.25);
            c.fillStyle=gris(36,39,47,lt);
            c.fillRect(patin-e*.185,base-hauteur*.5,e*.37,hauteur);
            c.fillStyle=gris(105,98,87,lt*relief);
            c.fillRect(patin-e*.14,base-hauteur*.5,e*.28,hauteur*.62);
              c.fillStyle=gris(169,158,143,lt*relief);
              c.fillRect(patin+e*.085,base-hauteur*.72,e*.045,hauteur*.47);
              c.fillRect(patin-e*.132,base-hauteur*.72,e*.045,hauteur*.47);
          }
        }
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
      var sections=(departAiguille!==null && x<departAiguille+32 ||
        finAiguille!==null && x+64>finAiguille && x<finAiguille+32)?13:5;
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
        g.addColorStop(0.77, gris(144, 153, 164,
                       Math.max(0.46, lumiere(portee * 0.18, 0)) * eclat));
        g.addColorStop(1, gris(104, 112, 126,
                       Math.max(0.20, lumiere(portee, 0)) * eclat));
        ruban(c, Xr - 0.04, 0.16, Xr + 0.04, 0.16, rd1, rd2, g, sections);

        var h = c.createLinearGradient(xP, yP, xL, yL);
        h.addColorStop(0, 'rgba(238,244,252,' + (0.52 * eclat).toFixed(3) + ')');
        h.addColorStop(0.79, 'rgba(214,226,240,' + (0.24 * eclat).toFixed(3) + ')');
        h.addColorStop(1, 'rgba(196,210,228,0)');
        ruban(c, Xr - 0.017, 0.166, Xr + 0.017, 0.166, rd1, rd2, h, sections);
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

    // La patine est attachée aux voussoirs et reste derrière les gaines.
    function paroiTunnel(c,z,d) {
      if (d>35 || f/d<11 || quaiA(z+3)) return;
      var rang=Math.round(z/ECART_VOUSSOIR);
      var s=rang%4===0?-1:1, mur=s>0?XD:XG;
      var u=px(mur,d+3);
      if ((s>0?u>L:u<0) || horsCouloir(px(mur,d),d)) return;
      var secteur=Math.floor(z/144);
      var type=(rang+secteur*3)%7;
      if(secteur%3===1){
        quadFlanc(c,mur,.18,2.52,d,d+2.94,'rgba(139,112,92,.10)');
      }else if(secteur%3===2){
        quadFlanc(c,mur,2,2.09,d,d+2.93,'rgba(168,185,179,.16)');
      }
      if (type===2 || type===4) {
        c.save(); c.globalAlpha*=Math.min(1,(35-d)/10);
        quadFlanc(c,mur,.22,2.52,d,d+2.94,'rgba(9,18,24,.16)');
        for (var i=0;i<4;i++) {
          var a=d+.22+i*.49;
          quadFlanc(c,mur,.38+i*.29,2.48,a,a+.12+i*.027,'rgba(13,27,34,.21)');
        }
        quadFlanc(c,mur,.29,.49,d+.07,d+2.6,'rgba(154,174,175,.12)');
        c.restore();
        if(secteur%2 && d<21)
          quadFlanc(c,mur,.32,.38,d+.3,d+1.97,'rgba(167,189,180,.21)');
      } else if ((type===3 || type===6) && d<27) {
        if(Math.abs(z-Math.round(z/PAS_PK)*PAS_PK)<6 ||
           Math.abs(z-Math.round(z/PAS_SECOURS)*PAS_SECOURS)<12)return;
        var k=lumiere(d,0),niche=type===3;
        var bas=niche ? .19:1.88,haut=niche?2.45:2.5;
        var fin=d+(niche?1.66:2.13);
        quadFlanc(c,mur,bas,haut,d+.09,fin,gris(106,111,113,k));
        quadFlanc(c,mur,bas+.05,haut-.06,d+.15,fin-.07,'#0d141e');
        if(niche){
          // Les quatre retours sont contenus dans l'ouverture de la paroi.
          quadFlanc(c,mur,bas+.17,haut-.17,d+.42,fin-.12,gris(44,55,61,k));
          quadFlanc(c,mur,bas+.06,haut-.06,fin-.29,fin-.07,gris(80,87,91,k));
          quadFlanc(c,mur,.22,.35,d+.14,fin-.07,gris(130,131,117,k));
          quadFlanc(c,mur,2.13,2.21,d+.57,d+1.13,gris(194,184,144,k));
        }else for(var h=2;h<2.44;h+=.10)
          quadFlanc(c,mur,h,h+.047,d+.2,fin-.1,gris(100,111,120,k));
      } else if (type===1 && d<24) {
        // Coffret sous le chemin de câbles, loin des issues et des PK.
        if (Math.abs(z-Math.round(z/PAS_PK)*PAS_PK)<6 ||
            Math.abs(z-Math.round(z/PAS_SECOURS)*PAS_SECOURS)<12) return;
        var avant=mur-s*.18, l=lumiere(d,0);
        quadFlanc(c,mur,.21,1.14,d,d+1.23,'#141c27');
        quadFlanc(c,avant,.27,1.12,d,d+1.03,gris(100,111,118,l));
        face(c,[[avant,.27,d],[mur,.27,d],[mur,1.12,d],[avant,1.12,d]],gris(60,70,78,l));
        quadFlanc(c,avant,.69,.97,d+.12,d+.82,gris(196,188,144,l));
        quadFlanc(c,avant,.36,.55,d+.16,d+.90,gris(43,54,67,l));
        quadFlanc(c,avant,1.08,1.44,d+.23,d+.32,gris(69,70,72,l));
        quadFlanc(c,avant,1.18,1.36,d+.1,d+.64,gris(152,146,128,l));
        quadFlanc(c,avant,.28,1.13,d+.70,d+.74,'rgba(10,18,26,.76)');
      } else if (type===5) {
        quadFlanc(c,mur,.25,2.45,d,d+2.96,'rgba(157,171,182,.07)');
        quadFlanc(c,mur,1.95,2.33,d+.5,d+1.65,'rgba(178,171,148,.24)');
      }
    }

    function dessinerAnneaux(c, dMin, dMax) {
      var z0 = Math.ceil((x + PRES) / ECART_VOUSSOIR) * ECART_VOUSSOIR;
      var zF = z0 + Math.floor(portee / ECART_VOUSSOIR) * ECART_VOUSSOIR;
      for (var z = zF; z >= z0; z -= ECART_VOUSSOIR) {
        var d = z - x;
        if (d < PRES || d > portee) continue;
        if (d < dMin || d >= dMax) continue;
        if (horsCouloirLarge(px(XG, d), px(XD, d), d)) continue;
        if (quaiA(z)) continue;
        if (!Reglages.mouvementReduit()) paroiTunnel(c,z,d);
        section(d, ptsA);
        // Deux arcs renforcés à l'endroit où change la réverbération.
        var ouvrage=Math.abs(z%432-205)<9;
        c.strokeStyle=ouvrage?gris(43,49,58,lumiere(d,0)):gris(88,95,106,lumiere(d,0));
        c.lineWidth=Math.max(1,(f/d)*(ouvrage ? .16 : .05));
        c.beginPath();
        cheminSection(c, ptsA, false);
        c.stroke();
      }
    }

    // Les ancrages restent au même endroit sur la voie. Un échantillon
    // tous les deux mètres suffit pour le ventre des trois câbles.
    var faisceau = [], attaches = [];
    function dessinerCables(c, dMin, dMax) {
      var debut = Math.max(PRES, dMin), fin = Math.min(54, portee, dMax);
      var reduit = Reglages.mouvementReduit();
      if (fin <= debut) return;
      var entree = aVue ? aVue.pos - DEPART_QUAI - x : Infinity;
      var sortie = aVue ? aVue.pos + MARGE_NEZ - x : Infinity;
      for (var s = -1; s <= 1; s += 2) {
        var mur = s > 0 ? XD : XG;
        if (entree > debut) cablesSurMur(c, mur, s, debut, Math.min(fin, entree), reduit);
        if (sortie < fin) cablesSurMur(c, mur, s, Math.max(debut, sortie), fin, reduit);
      }
    }

    function cablesSurMur(c, mur, s, debut, fin, reduit) {
      if (fin - debut < 0.1) return;
      var p = faisceau;
      p.length = 0;
      attaches.length = 0;
      for (var d = debut; ; d = Math.min(fin, (Math.floor((x + d + 0.001) / 2) + 1) * 2 - x)) {
        var sx = px(mur - s * 0.14, d);
        if (horsCouloir(sx, d)) break;
        var u = (x + d) / 8;
        u -= Math.floor(u);
        var e = f / d;
        p.push(sx, e, 0.34 * u * (1 - u));
        if (!reduit && d < 28 && (u < 0.0001 || u > 0.9999)) attaches.push(d);
        if (d >= fin) break;
      }
      if (p.length < 6) return;
      // Une silhouette commune dans l'ombre, un filet sur la gaine du haut.
      function gaine(y, rayon, couleur) {
        c.fillStyle = couleur;
        c.beginPath();
        var i;
        for (i = 0; i < p.length; i += 3)
          c.lineTo(p[i], cy + (OEIL - y + p[i+2] - rayon) * p[i+1]);
        for (i = p.length - 3; i >= 0; i -= 3)
          c.lineTo(p[i], cy + (OEIL - y + p[i+2] + rayon) * p[i+1]);
        c.closePath();
        c.fill();
      }
      gaine(1.47, 0.195, 'rgba(9,14,22,.28)');
      if (!reduit) {
        c.save();
        c.translate(-s*Math.min(2,H*.002),Math.min(3,H*.004));
        gaine(1.33,.066,'rgba(6,11,16,.47)');
        gaine(1.55,.069,'rgba(6,11,16,.32)');
        c.restore();
      }
      gaine(1.68, 0.051, '#101720');
      gaine(1.54, 0.047, '#141d28');
      gaine(1.40, 0.044, '#0f171e');
      if (reduit) return;
      gaine(1.71, 0.010, 'rgba(157,171,187,.44)');
      gaine(1.56, 0.010, 'rgba(191,137,94,.48)');
      for (var j = 0; j < attaches.length; j++) {
        var z = attaches[j], patte = mur - s * 0.23;
        face(c, [[mur,1.31,z],[patte,1.31,z],[patte,1.83,z],[mur,1.83,z]], '#1c252f');
        face(c, [[patte,1.34,z],[patte,1.8,z],[patte,1.8,z+0.12],[patte,1.34,z+0.12]], '#516071');
      }
    }

    // L'espacement vient toujours de semerLampes. Une seule source
    // par boîtier, sans modulation ni alternance de l'intensité.
    // Une seule petite image par dégradé, réutilisée à toutes les distances.
    var taches = {};
    function tache(nom, centre, bord, milieu) {
      if (taches[nom]) return taches[nom];
      var t=document.createElement('canvas');
      t.width=t.height=96;
      var g=t.getContext('2d'), fond=g.createRadialGradient(48,48,0,48,48,48);
      fond.addColorStop(0,centre);
      if (milieu) fond.addColorStop(.36,milieu);
      fond.addColorStop(1,bord);
      g.fillStyle=fond; g.fillRect(0,0,96,96);
      taches[nom]=t;
      return t;
    }

    function dessinerLampe(c, lampe, d) {
      var reduit = Reglages.mouvementReduit();
      var s = lampe.cote, mur = s > 0 ? XD : XG;
      var corps = mur - s * 0.19, y = LAMPE_HAUTEUR;
      var sx = px(corps, d), sy = py(y, d), e = f / d;
      if (!reduit && d<31 && d>2 && !horsCouloir(sx,d)) {
        // Un reflet étalé sur le rail voisin, sans nouvelle source de lumière.
        var rail=s>0?VOIE:-ENTREVOIE-VOIE;
        var debut=Math.max(2,d-4), fin=d+4;
        var ref=c.createLinearGradient(0,py(.17,debut),0,py(.17,fin));
        ref.addColorStop(0,'rgba(242,222,184,0)');
        ref.addColorStop((py(.17,d)-py(.17,debut))/(py(.17,fin)-py(.17,debut)),
          'rgba(242,222,184,'+(.35*borne((31-d)/9,0,1)*borne((d-2)/4,0,1))+')');
        ref.addColorStop(1,'rgba(242,222,184,0)');
        ruban(c,rail-.039,.17,rail+.039,.17,debut,fin,ref,4);
      }
      if (sx < -e || sx > L+e || horsCouloirLarge(sx, px(mur,d), d)) return;
      var proche = d < 34;
      if (proche && !reduit) {
        // L'ellipse s'étire dans l'axe du mur et baigne aussi les gaines.
        c.save();
        c.globalAlpha *= Math.min(1, (34-d)/12);
        c.translate(sx, sy);
        c.transform(Math.max(0.24, Math.abs(mur) * 1.7 / d), s * 0.08, 0, 1, 0, 0);
        var g=tache('mur','rgba(255,221,167,.31)','rgba(251,187,115,0)','rgba(255,208,135,.13)');
        c.drawImage(g,-1.16*e,-1.16*e,2.32*e,2.32*e);
        c.restore();
      }
      // Boîtier saillant et diffuseur vus en perspective.
      if (proche) {
        var z2 = d + 0.92;
        face(c, [[mur,y-.17,d],[corps,y-.17,d],[corps,y+.17,d],[mur,y+.17,d]], '#202632');
        quadFlanc(c, corps, y-.17, y+.17, d, z2, '#141d28');
        quadFlanc(c, corps, y-.135, y+.135, d+0.04, z2-0.04, '#857662');
        quadFlanc(c, corps, y-.094, y+.094, d+0.07, z2-0.07, reduit ? '#bcb29c' : '#f7d9a1');
        if (!reduit) quadFlanc(c, corps, y-.044, y+.052, d+0.09, z2-0.09, '#fff3d4');
        if (!reduit && d < 12) {
          quadFlanc(c, corps, y-.14, y+.14, d+.18, d+.208, '#665d50');
          quadFlanc(c, corps, y-.14, y+.14, z2-.208, z2-.18, '#665d50');
        }
        face(c, [[corps,y-.17,d],[mur,y-.17,d],[mur,y-.17,z2],[corps,y-.17,z2]], '#544a40');
      }
      var taille = Math.max(1.2, e * 0.115);
      if (!reduit) {
        var rayon = taille * 4;
        var lueur=tache('lampe','rgba(255,230,187,.36)','rgba(255,197,124,0)');
        c.drawImage(lueur,sx-rayon,sy-rayon,2*rayon,2*rayon);
      }
      c.fillStyle = reduit ? '#b0a389' : '#ffe5b6';
      c.fillRect(sx - taille * 0.54, sy - taille * 0.72, taille * 1.08, taille * 1.44);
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
    // La station se termine sur un mur fixe à la cote « fin ». Le dégradé
    // suit sa hauteur physique, y compris au moment où la rame s'arrête.
    // Trois profils, lus aussi par le mur du fond. Les correspondances
    // conservent leur architecture quel que soit le sens du trajet.
    var SOMMET = 5.85;
    var halles = [
      { // Voûte en céramique, avec un bandeau de faîtage.
        profil: [0.9,5.85, 2.8,5.74, 4.65,5.43, 6.36,4.99, 7.72,4.38, RX+PQ,HQT],
        tons: ['#536575','#5e7181','#6b7e8d','#7c8e9b','#91a3ae','#a2b3bc'],
        haut: '#485d71', bas: '#b3c2ca', pied: '#436371', pas: 14
      },
      { // Atelier, poutres en acier et plafond à lames.
        profil: [RX+0.86,SOMMET, RX+0.86,5.24, RX+PQ,5.24, RX+PQ,HQT],
        tons: ['#755b4d','#473f3c','#927765','#5d5550'],
        haut: '#453e3e', bas: '#bcae9c', pied: '#5e514a', pas: 16
      },
      { // Verrière centrale sur une charpente à pans coupés.
        profil: [2.28,SOMMET, RX,5.30, RX+PQ,HQT],
        tons: ['#83a9b5','#485e70','#62798b'],
        haut: '#2c495b', bas: '#8faeb8', pied: '#35576a', pas: 13
      }
    ];

    // Même lieu dans les deux sens et sur toutes les lignes. Les stations
    // personnalisées utilisent la même gamme, sans tirage à chaque visite.
    var lieux = [
      ['Trois Pigeons', '#38689a', 'ailes'], ['Clos Mûrier', '#7a466d', 'feuilles'],
      ['Pont de Tuile', '#ae5437', 'arches'], ['Halle aux Grains', '#96632c', 'epis'],
      ['Les Charbonniers', '#435268', 'losanges'], ['Fontaine-aux-Cerfs', '#157b84', 'ondes'],
      ['Vieux Lavoir', '#386993', 'ondes'], ['Haute-Garenne', '#53723e', 'collines'],
      ['Carrière Blanche', '#677d8d', 'losanges'], ['Les Quatre Vents', '#267d96', 'ailes'],
      ['Jardin des Sables', '#a0653a', 'feuilles'], ['Marché Couvert', '#863e45', 'arches'],
      ['Côte Saint-Roch', '#80638d', 'collines'], ['Les Peupliers', '#397765', 'feuilles'],
      ['Bois Joli', '#326352', 'collines'], ['Pré aux Ânes', '#77772e', 'epis'],
      ['Grange Rouge', '#9c4030', 'epis'], ['Rue des Teinturiers', '#594b8d', 'losanges'],
      ['Fort de la Motte', '#736151', 'arches'], ['Écluse Neuve', '#16637a', 'ondes']
    ];

    function identite(nom) {
      var h = 0;
      for (var i = 0; i < nom.length; i++) h = (h * 53 + nom.charCodeAt(i)) >>> 0;
      var lieu = lieux.find(function (p) { return p[0] === nom; }) || lieux[h % lieux.length];
      return { halle: halles[h % 3], teinte: lieu[1], motif: lieu[2], variante: h % 5 };
    }

    // Frise émaillée dessinée dans un carré de deux unités.
    function embleme(c, style, a, b, rayon) {
      c.save();
      c.translate(a,b);
      c.scale(rayon,rayon);
      c.strokeStyle = '#fff3d4';
      c.lineWidth = .12;
      c.lineCap = 'round';
      c.beginPath();
      var i;
      switch (style.motif) {
        case 'ondes':
          for (i=-.5; i<=.5; i+=.5) {
            c.moveTo(-.92,i);
            c.bezierCurveTo(-.25,i-.67,.25,i+.67,.92,i);
          }
          break;
        case 'arches':
          c.moveTo(-.9,-.54); c.lineTo(.9,-.54);
          c.moveTo(-.84,.55); c.arc(0,.55,.84,Math.PI,2*Math.PI);
          c.moveTo(-.48,.55); c.arc(0,.55,.48,Math.PI,2*Math.PI);
          break;
        case 'ailes':
          for (i=0;i<3;i++) {
            var u=(i-1)*.52, v=i===1 ? -.56 : .33;
            c.moveTo(u-.42,v-.2); c.quadraticCurveTo(u-.09,v-.2,u,v+.18);
            c.quadraticCurveTo(u+.09,v-.2,u+.42,v-.2);
          }
          break;
        case 'feuilles':
          c.moveTo(-.68,.7); c.quadraticCurveTo(-1,-.66,.72,-.82);
          c.quadraticCurveTo(.76,.7,-.68,.7); c.lineTo(.25,-.35);
          break;
        case 'epis':
          c.moveTo(0,.9); c.lineTo(0,-.8);
          for (i=-.82;i<.28;i+=.43) {
            c.moveTo(-.55,i); c.lineTo(0,i+.44); c.lineTo(.55,i);
          }
          break;
        case 'collines':
          c.moveTo(-.94,.52); c.lineTo(-.19,-.71); c.lineTo(.6,.52);
          c.moveTo(.09,-.23); c.lineTo(.44,-.58); c.lineTo(.96,.52);
          break;
        default:
          c.moveTo(0,-.94); c.lineTo(.83,0); c.lineTo(0,.94); c.lineTo(-.83,0);
          c.closePath(); c.moveTo(0,-.37); c.lineTo(0,.37);
      }
      c.stroke();
      c.restore();
    }

    // Un couloir en perspective dans l'ouverture. Le point de fuite glisse
    // vers la voie avec l'approche, sans déborder sur le carrelage.
    function acces(c, centre, bas, style, escalier, detail, fuite, lateral) {
      c.save();
      c.translate(centre,bas);
      function rect(couleur,x,y,w,h) {
        c.fillStyle=couleur; c.fillRect(x,y,w,h);
      }
      function pan(couleur,x,y,u,v,a,b,h,k) {
        c.fillStyle=couleur; c.beginPath(); c.moveTo(x,y); c.lineTo(u,v);
        c.lineTo(a,b); c.lineTo(h,k); c.closePath(); c.fill();
      }
      rect(style.teinte,-1.91,-2.69,3.82,2.69);
      rect('#d5dad9',-1.49,-2.24,2.98,2.24);
      rect('#182330',-1.43,-2.19,2.86,2.19);
      rect('#35475a',-1.30,-2.08,2.60,2.08);
      if (detail) {
        c.save();
        c.beginPath(); c.rect(-1.3,-2.08,2.6,2.08); c.clip();
        var dx=fuite*.65, y=escalier?-1.31:-.65;
        // Sol, plafond et baie vitrée sur le palier.
        pan('#87959c',-1.3,0,1.3,0,dx+.46,y,dx-.46,y);
        rect('#182631',dx-.47,-1.56,.94,1.56+y);
        if (!escalier) {
          rect('#7299aa',dx-.39,-1.48,.36,.78);
          rect('#608497',dx+.03,-1.48,.36,.78);
          rect('#ffdda3',dx-.39,-1.06,.78,.04);
          rect('#dce0ce',dx-.03,-1.48,.06,.8);
          rect('#dce0ce',dx-.10,-1.04,.2,.04);
        } else {
          rect('#a6ac9c',dx-.44,-1.53,.88,.22);
          rect('#fff1bc',dx-.33,-1.51,.66,.095);
        }
        for (var j=0;j<3;j++) {
          var p=j*.24+.08,w=.78*(1-p);
          rect('#fff0c1',p*fuite-w,-2.08+.91*p,w*2,.085*(1-p));
        }
        // Les contremarches se rejoignent et se resserrent au fond.
        var n=escalier?9:5;
        for (j=0;j<n;j++) {
          p=1-Math.pow(1-j/n,1.5);
          var q=1-Math.pow(1-(j+1)/n,1.5);
          w=1.30-.84*p;
          if (escalier) {
            rect(j%2?'#344559':'#29394c',dx*p-w,y*q,w*2,y*(p-q)+.01);
            rect('rgba(10,21,34,.5)',dx*p-w,y*p-.04,w*2,.04);
          }
          rect(escalier?'#deded0':'#586873',dx*p-w,y*q,w*2,(escalier?.06:.025)*(1-.55*p));
        }
        for (var s=-1;s<=1;s+=2) {
          var x=s*1.30, fin=dx+s*.46;
          pan(s>0?'#687a89':'#9aabb3',x,0,x,-2.08,fin,-1.56,fin,y);
          pan('rgba(17,34,52,.38)',x,0,x,-.18,fin,y-.06,fin,y);
          pan('rgba(35,47,63,.32)',x,-2.08,x,-1.77,fin,-1.46,fin,-1.56);
          pan('rgba(255,244,198,.22)',x,-1.22,x,-1.33,fin,-1.45,fin,-1.43);
          pan('#435667',x,-.66,x,-.77,fin,y-.26,fin,y-.21);
          pan('#f5cc84',x,-.75,x,-.82,fin,y-.29,fin,y-.26);
          rect('#253748',x-s*.11,-2.08,s*.11,2.08);
        }
        // Ombre du linteau et lumière sur le nez de la première marche.
        rect('rgba(10,20,31,.38)',-1.30,-2.08,2.6,.12);
        rect('#f3d9a8',-1.23,-.055,2.46,.055);
        rect('#fff0c6',-.97,-2.07,1.94,.04);
        c.restore();
        if (!lateral) {
          embleme(c,style,-1.69,-1.43,.17);
          embleme(c,style,1.69,-1.43,.17);
        }
      }
      if (!lateral) c.drawImage(enseigneSortie(0),-1.12,-2.68,2.24,.52);
      c.restore();
    }

    function plafondStation(c, halle, debut, fin) {
      var p = halle.profil, bande = stationLongitudinale;
      var verre = halle === halles[2], atelier = halle === halles[1];
      var reduit = Reglages.mouvementReduit();
      var fond = c.createLinearGradient(0, 0, 0, cy);
      fond.addColorStop(0, halle.haut);
      fond.addColorStop(1, halle.tons[0]);
      bande(c, XC-p[0], SOMMET, XC+p[0], SOMMET, fond);
      var s, j;
      for (s = -1; s <= 1; s += 2) {
        for (j = 2; j < p.length; j += 2) {
          bande(c, XC+s*p[j-2], p[j-1], XC+s*p[j], p[j+1], halle.tons[j/2]);
        }
        var rive = XC+s*p[0];
        bande(c, rive-s*0.13, SOMMET, rive, SOMMET, '#2c3944');
        if (atelier) {
          for (j = 0.6; j < p[0]; j += 1.12) {
            bande(c, XC+s*j, SOMMET, XC+s*(j+0.075), SOMMET, '#443b37');
          }
        } else if (verre) {
          bande(c, XC+s*0.68, SOMMET, XC+s*0.76, SOMMET, '#334e62');
          bande(c, rive, SOMMET-0.18, rive+s*0.48, SOMMET-0.32, '#9cbcca');
        } else {
          bande(c, rive, SOMMET-0.04, rive+s*0.32, SOMMET-0.07, '#ccd3cc');
        }
      }
      if (reduit) return;
      // Les traverses, solidaires de la station, ont une sous-face ombrée.
      for (var z = fin - 8; z > Math.max(x + PRES, debut); z -= halle.pas) {
        var d = z - x;
        if (d > 70) continue;
        var e = f / d, milieu = px(XC, d);
        c.beginPath();
        for (j = p.length - 2; j >= 0; j -= 2) c.lineTo(milieu - p[j]*e, py(p[j+1], d));
        for (j = 0; j < p.length; j += 2) c.lineTo(milieu + p[j]*e, py(p[j+1], d));
        if (verre || atelier) {
          var y = py(atelier ? 5.22 : 5.30, d), large = (RX+0.86)*e;
          c.moveTo(milieu-large, y);
          c.lineTo(milieu+large, y);
          if (verre) {
            c.moveTo(milieu-2.28*e, py(SOMMET,d));
            c.lineTo(milieu-1.42*e, y);
            c.moveTo(milieu+2.28*e, py(SOMMET,d));
            c.lineTo(milieu+1.42*e, y);
          }
        }
        c.strokeStyle = atelier ? 'rgba(27,34,41,.75)' : 'rgba(26,41,55,.52)';
        c.lineWidth = Math.max(0.55, (atelier ? 0.19 : 0.10) * e);
        c.stroke();
        c.beginPath();
        for (s = -1; s <= 1; s += 2) {
          var support = milieu + s * (RX+0.86)*e;
          c.moveTo(support, py(atelier ? 5.22 : verre ? 5.30 : 5.36,d));
          c.lineTo(support, py(HQT + 0.11,d));
        }
        c.strokeStyle = 'rgba(31,43,54,.56)';
        c.lineWidth = Math.max(0.5, 0.07 * e);
        c.stroke();
      }
    }

    function fondStation(c, d, ligne, halle) {
      var e = f / d;
      c.save();
      c.translate(px(XC, d), cy);
      c.scale(e, e);
      var demi = RX + PQ, bas = OEIL - HQ, haut = OEIL - HQT;
      var voute = OEIL - SOMMET;
      var enduit = c.createLinearGradient(0, voute, 0, bas);
      enduit.addColorStop(0, halle.haut);
      enduit.addColorStop(0.38, '#748493');
      enduit.addColorStop(0.70, halle.bas);
      enduit.addColorStop(1, '#667583');
      c.beginPath();
      c.moveTo(-demi, bas);
      var p = halle.profil;
      for (var k = p.length-2; k >= 0; k -= 2) c.lineTo(-p[k], OEIL-p[k+1]);
      for (var r = 0; r < p.length; r += 2) c.lineTo(p[r], OEIL-p[r+1]);
      c.lineTo(demi, bas);
      c.lineTo(RX, bas);
      for (var i = tube.length - 4; i >= 2; i -= 2) c.lineTo(tube[i] - XC, tube[i + 1]);
      c.lineTo(-RX, bas);
      c.closePath();
      c.fillStyle = enduit;
      c.fill();

      // Double retour autour de l'ouverture du tunnel de sortie.
      c.beginPath();
      c.moveTo(-RX, bas);
      for (var j = 2; j < tube.length - 2; j += 2) c.lineTo(tube[j] - XC, tube[j + 1]);
      c.lineTo(RX, bas);
      c.lineJoin = 'round';
      c.lineWidth = 0.39;
      c.strokeStyle = '#4c5a68';
      c.stroke();
      c.lineWidth = 0.22;
      c.strokeStyle = '#1c2733';
      c.stroke();

      for (var s = -1; s <= 1; s += 2) {
        var bord = s * (RX + 0.21), centre = s * (RX + PQ / 2);
        c.fillStyle = '#414f5d';
        c.fillRect(bord, bas - 0.32, s * (PQ - 0.21), 0.32);
        c.fillStyle = ligne.couleur;
        c.fillRect(bord, OEIL - 3.19, s * (PQ - 0.21), 0.17);
        var fuite = -s*Math.min(.94, (RX+PQ/2)*2.1/d);
        acces(c,centre,bas,aVue.style,s>0,e>6,fuite,false);
      }
      // Le cartouche frontal reste lisible sur une vitre étroite.
      if (e > 4) {
        c.fillStyle = '#283542';
        c.fillRect(-3.78, voute + 0.21, 7.56, 1.14);
        c.fillStyle = '#d1dce4';
        c.fillRect(-3.74, voute + 0.11, 7.48, 1.12);
        c.fillStyle = aVue.style.teinte;
        c.fillRect(-3.67, voute + 0.17, 7.34, 1.00);
        c.beginPath();
        c.arc(-3.08, voute + 0.67, 0.43, 0, Math.PI * 2);
        c.fillStyle = ligne.couleur;
        c.fill();
        c.scale(0.01, 0.01);
        c.textBaseline = 'middle';
        c.textAlign = 'center';
        c.font = 'bold 61px system-ui, sans-serif';
        c.fillStyle = Reseau.surCouleur(ligne.couleur);
        c.fillText(ligne.lettre, -308, (voute + 0.65) * 100, 67);
        c.fillStyle = '#f5f8fc';
        c.font = 'bold 78px system-ui, sans-serif';
        c.fillText(aVue.nom, 56, (voute + 0.65) * 100, 584);
      }
      c.restore();
    }

    // Un seul chemin par surface, même en courbe. Les joints de construction
    // sont fixes dans la station et indépendants du découpage du tunnel.
    var profilQuai = [];
    function stationLongitudinale(c, xa, ya, xb, yb, couleur) {
      var p = profilQuai, i;
      c.fillStyle = couleur;
      c.beginPath();
      for (i = 0; i < p.length; i += 2) {
        c.lineTo(p[i] + xa * p[i+1], cy + (OEIL - ya) * p[i+1]);
      }
      for (i = p.length - 2; i >= 0; i -= 2) {
        c.lineTo(p[i] + xb * p[i+1], cy + (OEIL - yb) * p[i+1]);
      }
      c.closePath();
      c.fill();
    }

    function structureStation(c, debut, fin) {
      var proche = Math.max(PRES, debut - x), loin = fin - x;
      var ligne = Reseau.ligne(ligneIdx);
      // La partie visible du quai rétrécit en approche et au départ.
      var n=Math.max(4,Math.min(Reglages.mouvementReduit()?10:14,Math.ceil(Math.log(loin/proche)*3.3)));
      var pas = Math.pow(loin / proche, 1 / n);
      profilQuai.length = 0;
      for (var i = 0, d = proche; i <= n; i++, d *= pas) {
        if (i === n) d = loin;
        profilQuai.push(px(0, d), f / d);
      }
      var halle = aVue.style.halle;
      fondStation(c, loin, ligne, halle);
      plafondStation(c, halle, debut, fin);
      var bande = stationLongitudinale;
      // Un liseré de lumière sur la tête des rails, sous la verrière.
      var reflet = c.createLinearGradient(0, cy, 0, H);
      reflet.addColorStop(0, 'rgba(207,225,230,.12)');
      reflet.addColorStop(1, 'rgba(249,231,196,.56)');
      for (var rail = -1; rail <= 1; rail += 2) {
        var xr = VOIE * rail;
        bande(c, xr - 0.018, 0.17, xr + 0.018, 0.17, reflet);
        bande(c, xr - ENTREVOIE - 0.018, 0.17, xr - ENTREVOIE + 0.018, 0.17, reflet);
      }
      for (var s = -1; s <= 1; s += 2) {
        var bord = s > 0 ? XD : XG, mur = bord + s * PQ;
        var corniche = bord + s * 0.86;
        // Les surfaces suivent les points de fuite. Le halo s'atténue
        // au-dessus et sous la ligne du diffuseur, sans filtre de flou.
        var murEclaire = c.createLinearGradient(0, cy - H * 0.25, 0, cy + H * 0.12);
        murEclaire.addColorStop(0, '#b8c2c9');
        murEclaire.addColorStop(0.35, halle===halles[1]?'#f8dfbf':halle===halles[2]?'#e1eff0':'#f2e7d0');
        murEclaire.addColorStop(0.68, '#c6d1d7');
        murEclaire.addColorStop(1, '#8a9ca9');
        bande(c, bord, 0, bord, HQ, '#252f3c');
        bande(c, bord, HQ - 0.35, bord, HQ - 0.17, '#344252');
        bande(c, bord, HQ - 0.29, bord, HQ - 0.26, '#516173');
        var sol = c.createLinearGradient(0, cy, 0, cy + H * 0.3);
        sol.addColorStop(0, '#788794');
        sol.addColorStop(0.57, '#b3b4b2');
        sol.addColorStop(1, '#919da7');
        bande(c, bord, HQ, mur, HQ, sol);
        bande(c, corniche, HQ, corniche + s * 0.45, HQ, 'rgba(255,235,180,.12)');
        bande(c, bord, HQ, bord + s * 0.51, HQ, '#eab849');
        bande(c, bord, HQ - 0.14, bord, HQ, '#131c28');
        bande(c, bord, HQ, bord + s * 0.046, HQ, '#ffe29a');
        bande(c, bord + s * 0.50, HQ, bord + s * 0.57, HQ, '#59534a');
        bande(c, mur, HQ, mur, HQT, murEclaire);
        bande(c, mur, HQ, mur, HQ + 0.31, aVue.style.teinte);
        bande(c,mur,3.22,mur,3.51,aVue.style.teinte);
        bande(c,mur,1.42,mur,1.47,aVue.style.teinte);
        bande(c, mur, 3.02, mur, 3.19, ligne.couleur);
        bande(c, mur, HQT - 0.26, mur, HQT, '#8897a1');
        bande(c, mur, HQ, mur - s * 0.65, HQ, 'rgba(25,39,55,.13)');
        bande(c, mur, HQ, mur - s * 0.16, HQ, 'rgba(21,29,39,.32)');
        // Suspension continue, une face sombre et un diffuseur en sous-face.
        bande(c, corniche, HQT + 0.11, mur, HQT, '#81929f');
        bande(c, corniche, HQT - 0.09, corniche + s * 1.18, HQT - 0.09, 'rgba(255,231,178,.24)');
        bande(c, corniche, HQT + 0.13, corniche, HQT - 0.09, '#263242');
        bande(c, corniche, HQT - 0.09, corniche + s * 0.54, HQT - 0.09, '#fff0c8');
        bande(c, corniche, HQT, corniche, HQT - 0.08, halle===halles[2]?'#e4faff':'#fff4d8');
        luminaires(c,halle,bord,s,debut,fin);
        bande(c, mur, HQT - 0.29, mur, HQT - 0.23, '#f1ead5');
      }
    }

    // Même espacement pour les appliques et leurs reflets sur le métal.
    function luminaires(c,halle,bord,s,debut,fin){
      var atelier=halle===halles[1],verre=halle===halles[2],X=bord+s*.86;
      var teinte=atelier?'#ffdeaa':verre?'#dbf5ff':'#fff4d4';
      for(var z=fin-5;z>debut+1;z-=halle.pas*.5){
        var d=z-x;
        if(d>39)continue;
        if(d<PRES+.9)break;
        var u=px(X,d),e=f/d;
        if(s>0?u>L+e:u< -e)continue;
        var longueur=atelier ? .36:verre ? .85:.58;
        quadFlanc(c,X,HQT-.16,HQT+.08,d-longueur,d+longueur,'#334355');
        if(atelier){
          c.fillStyle=teinte;c.beginPath();c.arc(u,py(HQT-.15,d),e*.112,0,Math.PI*2);c.fill();
        }else quadFlanc(c,X,HQT-.15,HQT-.05,d-longueur+.04,d+longueur-.04,teinte);
        quadFlanc(c,bord,HQ-.07,HQ-.02,d-.76,d+.76,'rgba(250,237,192,.58)');
        if(d<25 && e>12){
          var dx=px(bord+s*.32,d);
          c.drawImage(tache('rive','rgba(255,244,204,.42)','rgba(255,244,204,0)'),dx-e*.44,py(HQ,d)-e*.09,e*.88,e*.18);
        }
      }
    }

    function signalDepart(c,a) {
      var d=a.pos+MARGE_NEZ-1.6-x;
      if(d<2.8||d>68)return;
      var libre=a!==arrets[arrets.length-1] && portes==='fermees' &&
        (mode!=='promenade'||arrets[iQuai]!==a||pretAPartir());
      var e=f/d;
      c.save();c.translate(px(XD-.26,d),py(2.07,d));c.scale(e,e);
      c.fillStyle='#374452';c.fillRect(.12,-.16,.41,.13);
      c.fillStyle='#141e29';c.fillRect(-.185,-.47,.37,.78);
      c.fillStyle='#41505d';c.fillRect(-.16,-.45,.32,.035);
      for(var i=0;i<2;i++){
        c.beginPath();c.arc(0,i*.34-.24,.104,0,Math.PI*2);
        c.fillStyle=i===Number(libre)?(libre?'#66f3ae':'#ff7960'):'#34404a';c.fill();
      }
      c.restore();
    }

    function dessinerStation(c) {
      var a = aVue;
      if (!a) return;
      var debut = a.pos - DEPART_QUAI, fin = a.pos + MARGE_NEZ;
      var entree = debut - x;
      if (fin - x <= PRES) return;
      c.save();
      if (!ouvrirVue(c, entree)) { c.restore(); return; }
      c.globalAlpha = Math.min(1, (portee - entree) / 18);
      structureStation(c, debut, fin);
      signalDepart(c,a);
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

      c.restore();
    }

    /* Un quai : le carrelage du mur du fond, les bancs, le nom. « s »
       donne le côté — 1 le nôtre, -1 celui d'en face. */
    function ombreAuSol(c, a, b, d1, d2, s) {
      if (d1 < PRES || d1 > 55) return;
      if (d1<27 && f/d1>12) {
        var u=px(a,d1), vSol=px(b,d1), e=f/d1;
        var largeur=Math.abs(u-vSol)*.85+.22*e;
        var ombre=tache('contact','rgba(11,23,37,.56)','rgba(11,23,37,0)');
        var hauteur=Math.max(1.4,e*.115);
        c.drawImage(ombre,(u+vSol)/2-largeur,py(HQ,d1)-hauteur,2*largeur,2*hauteur);
      }
      var z = Math.max(PRES, d1 - 0.10);
      face(c, [[a-s*0.06,HQ,z], [b,HQ,z], [b+s*0.22,HQ,d2+0.38],
               [a+s*0.12,HQ,d2+0.38]], 'rgba(15,24,40,.18)');
      face(c, [[a,HQ,d1], [b,HQ,d1], [b+s*0.12,HQ,d2+0.19],
               [a+s*0.10,HQ,d2+0.19]], 'rgba(10,18,30,.32)');
    }

    // Sur le quai opposé seule une rame effectivement programmée a un
    // temps d'attente. Il tient compte du freinage et des arrêts restants.
    function prochainPassage(a, s) {
      if (s > 0) {
        if (arrets[iQuai] === a) return 'À quai';
        if (x > a.pos) return 'Départ';
        return 'Approche';
      }
      if (!croise) return '– –';
      var i = arrets.indexOf(a);
      if (croise.pause > 0 && croise.i + 1 === i) return 'À quai';
      if (croise.i < i) return '– –';
      var d = croise.z - arretCroise(a);
      if (d < 80) return 'Approche';
      var temps = Math.max(0,croise.pause) + d / VMAX_CROISE +
        VMAX_CROISE/(2*DECEL_CROISE) + (croise.i-i)*(ARRET_CROISE+VMAX_CROISE/DECEL_CROISE);
      return Math.ceil(temps / 60) + ' min';
    }

    // Dessin de face en centimètres à partir du sol. Le point d'ancrage
    // reste sur la courbe du quai même près de la bouche du tunnel.
    function surQuai(c, X, d) {
      var e = f / d / 100;
      c.save();
      c.translate(px(X,d),py(HQ,d));
      c.scale(e,e);
    }

    function pastille(c, l, a, b, rayon) {
      c.beginPath(); c.arc(a,b,rayon,0,Math.PI*2);
      c.fillStyle = l.couleur; c.fill();
      c.fillStyle = Reseau.surCouleur(l.couleur);
      c.font = 'bold ' + Math.round(1.38*rayon) + 'px sans-serif';
      c.textBaseline = 'middle'; c.textAlign = 'center';
      c.fillText(l.lettre,a,b+1,rayon*1.6);
    }

    function afficheur(c, a, s, X, d) {
      var e = f/d;
      var l = Reseau.ligne(ligneIdx);
      var retour = l.stations[iDepart < iDestination ? 0 : l.stations.length-1];
      var but = s > 0 ? arrets[arrets.length-1].nom : retour;
      surQuai(c,X,d);
      c.translate(0,-11);
      c.fillStyle = '#283643';
      c.fillRect(-97,-261,5,28); c.fillRect(92,-261,5,28);
      c.fillRect(-146,-244,294,82);
      c.fillStyle = '#839297'; c.fillRect(-145,-247,290,79);
      c.fillStyle = '#101f2c'; c.fillRect(-142,-244,284,73);
      c.fillStyle = '#364855'; c.fillRect(-87,-203,223,2);
      if (e > 8) {
        pastille(c,l,-115,-220,19);
        c.textAlign = 'left'; c.fillStyle = '#eff7ff';
        c.font = 'bold 29px sans-serif';
        c.fillText(a.nom === but ? 'Terminus' : but, -86,-220,212);
        c.fillStyle = '#ffc56d'; c.font = 'bold 25px sans-serif';
        c.textAlign = 'right'; c.fillText(prochainPassage(a,s),128,-185,124);
        c.textAlign = 'left';
        if (a.corresp.length) {
          c.fillStyle = '#e5ecee'; c.fillText('↔',-133,-185);
          for (var i=0;i<a.corresp.length;i++) {
            var r = Math.min(13, 49/a.corresp.length);
            pastille(c,a.corresp[i].ligne,-100+i*(2*r+3),-185,r);
          }
        } else {
          c.fillStyle = '#a6bac6'; c.font = 'bold 19px sans-serif';
          c.fillText('Quai '+(s>0 ? (iDepart<iDestination ? 1 : 2) : (iDepart<iDestination ? 2 : 1)), -130,-185);
        }
      }
      c.restore();
    }

    function horloge(c, X, d) {
      surQuai(c,X,d);
      c.fillStyle = '#263645'; c.fillRect(-3,-275,6,64);
      c.translate(0,-201);
      c.beginPath(); c.arc(0,0,43,0,Math.PI*2); c.fill();
      c.beginPath(); c.arc(0,0,37,0,Math.PI*2); c.fillStyle = '#fff5dd'; c.fill();
      var maintenant = new Date();
      var minutes = maintenant.getMinutes();
      c.fillStyle = '#163045';
      for (var i=0;i<12;i++) { c.fillRect(-1.6,-34,3.2,6); c.rotate(Math.PI/6); }
      c.rotate(Math.PI/6*(maintenant.getHours()+minutes/60));
      c.fillRect(-3,-21,6,26);
      c.rotate(Math.PI/30*minutes-Math.PI/6*(maintenant.getHours()+minutes/60));
      c.fillRect(-1.7,-29,3.4,32);
      c.fillStyle = '#a3322c'; c.fillRect(-3,-3,6,6);
      c.restore();
    }

    function pilier(c, X, s, d, style, secours) {
      var bord = X-s*.23;
      ombreAuSol(c,bord,X+s*.23,d,d+.48,s);
      quadFlanc(c,bord,HQ,HQT,d,d+.48,'#465768');
      quadFlanc(c,bord,HQ+1.01,HQ+1.83,d,d+.48,style.teinte);
      surQuai(c,X,d);
      c.fillStyle = '#b2bdbe'; c.fillRect(-23,-271,46,271);
      c.fillStyle = '#e5e3d8'; c.fillRect(-16,-271,30,271);
      c.fillStyle = style.teinte;
      c.fillRect(-23,-183,46,82); c.fillRect(-23,-96,46,5);
      c.fillStyle = '#334455'; c.fillRect(-26,-22,52,22);
      c.fillRect(-27,-271,54,17);
      c.fillStyle = '#8b989c'; c.fillRect(-24,-254,48,9);
      if (style.halle===halles[1]) {
        c.fillStyle='#594d48'; c.fillRect(-23,-245,6,223); c.fillRect(17,-245,6,223);
        c.fillStyle='#dec2a0';
        for(var j=-234;j<-23;j+=49){c.fillRect(-22,j,4,4);c.fillRect(18,j,4,4);}
      } else if (style.halle===halles[2]) {
        c.fillStyle='#416074'; c.fillRect(-22,-245,7,223); c.fillRect(15,-245,7,223);
        c.fillStyle='#c2e2e4'; c.fillRect(-15,-245,30,50);
      } else {
        c.fillStyle='#f0e9d8';
        c.beginPath(); c.moveTo(-39,-252); c.lineTo(39,-252); c.lineTo(20,-216);
        c.lineTo(-20,-216); c.fill();
      }
      if (f/d > 14) {
        // Joint creux et arête qui accroche la lumière de la corniche.
        c.fillStyle = 'rgba(25,34,41,.22)'; c.fillRect(s>0?17:-23,-254,6,232);
        c.fillStyle = 'rgba(255,255,247,.47)'; c.fillRect(s>0?-23:19,-246,4,224);
        embleme(c,style,0,-142,18);
        if (secours) {
          // Extincteur dans un coffret, toujours dans la face du pilier.
          c.fillStyle='#414750'; c.fillRect(-18,-92,36,77);
          c.fillStyle='#c7cdca'; c.fillRect(-16,-90,32,72);
          c.fillStyle='#8c342d'; c.fillRect(-10,-73,19,49);
          c.fillStyle='#d7523e'; c.fillRect(-8,-72,10,46);
          c.fillStyle='#182a36'; c.fillRect(-6,-80,15,6); c.fillRect(9,-76,4,36);
          c.fillStyle='#f6e8cd'; c.fillRect(-9,-63,17,13);
        }
      }
      c.restore();
    }

    // La cabine et le rétroviseur partagent les mêmes petites façades.
    var devantures={};
    function imageMobilier(genre,style) {
      var entree=devantures[genre];
      if (entree && entree.style===style) return entree.image;
      var bac=genre==='bac',plan=genre==='plan';
      var w=bac ? .28 : plan ? .74 : genre==='appel' ? .20 : .52;
      var h=bac ? .98 : plan ? 2.10 : 1.94;
      var t=document.createElement('canvas');
      t.width=Math.round(200*w);t.height=Math.round(100*h);
      var g=t.getContext('2d');
      g.translate(t.width/2,t.height);
      facadeMobilier(g,w,h,bac,plan,style,genre);
      devantures[genre]={style:style,image:t};
      return t;
    }
    function mobilier(c, X, s, d, genre, style) {
      var image=imageMobilier(genre,style),w=image.width/200,h=image.height/100;
      var z=genre==='bac' ? .49 : genre==='plan' ? .13 : genre==='appel' ? .24 : .78;
      ombreAuSol(c,X-s*w,X+s*w,d,d+z,s);
      quadFlanc(c,X-s*w,HQ,HQ+h,d,d+z,'#364656');
      surQuai(c,X,d);
      c.drawImage(image,-image.width/2,-image.height);
      c.restore();
    }

    function facadeMobilier(c,w,h,bac,plan,style,genre) {
      c.fillStyle = '#243847'; c.fillRect(-w*100,-h*100,w*200,h*100);
      c.fillStyle = '#95a8ae'; c.fillRect(-w*100+3,-h*100+4,w*200-6,h*100-13);
      if(genre==='appel'){
        c.fillStyle='#edb548';c.fillRect(-16,-190,32,175);
        c.fillStyle='#17364c';c.fillRect(-16,-189,32,35);c.fillRect(-13,-148,26,54);
        c.fillStyle='#fff';c.textAlign='center';c.font='bold 27px serif';c.fillText('i',0,-163);
        for(var l=0;l<4;l++)c.fillRect(-8,-140+l*4,16,1.3);
        c.fillStyle='#ff8055';c.beginPath();c.arc(0,-109,6,0,Math.PI*2);c.fill();
        return;
      }
      if(genre==='boissons'){
        c.fillStyle='#973d36';c.fillRect(-48,-190,96,178);
        c.fillStyle='#182a36';c.fillRect(-43,-162,66,103);c.fillRect(-35,-46,70,23);
        c.fillStyle='#faf1d7';c.font='bold 14px sans-serif';c.textAlign='center';c.fillText('BOISSONS',0,-170,87);
        c.fillRect(28,-146,14,12);c.fillRect(30,-123,10,3);
        for(var j=0;j<4;j++)for(var k=0;k<5;k++){
          c.fillStyle=['#a2c9c4','#d26949','#eac06b','#e6e5d7'][(j+k)%4];
          c.fillRect(-39+k*12,-155+j*24,8,15);
          c.fillStyle='#e3edeb';c.fillRect(-37+k*12,-158+j*24,4,4);
          c.fillRect(-39+k*12,-150+j*24,8,4);
        }
        c.fillStyle='rgba(243,252,255,.16)';c.fillRect(-40,-162,12,101);
        return;
      }
      if (bac) {
        c.fillStyle = '#192734'; c.fillRect(-22,-88,44,19);
        c.fillStyle = style.teinte; c.fillRect(-25,-64,50,48);
        c.fillStyle = '#e3ece5'; c.fillRect(-9,-47,18,4);
        c.fillStyle='#5e7379'; c.fillRect(-23,-16,46,6);
        c.fillStyle='#233847'; c.fillRect(-26,-6,52,6);
        c.fillStyle='#dde6dd'; c.fillRect(-23,-94,46,4);
        c.fillStyle='rgba(255,255,255,.26)'; c.fillRect(-20,-64,5,45);
      } else if (plan) {
        c.fillStyle = '#ecede2'; c.fillRect(-66,-202,132,161);
        c.fillStyle = style.teinte; c.fillRect(-66,-202,132,27);
        {
          c.fillStyle = '#fff'; c.font = 'bold 18px sans-serif'; c.textAlign='center';
          c.fillText('PLAN',0,-182);
          var lignes = Reseau.lignes();
          for (var i=0;i<Math.min(4,lignes.length);i++) {
            var y=-150+i*27;
            c.strokeStyle=lignes[i].couleur; c.lineWidth=5;
            c.beginPath(); c.moveTo(-54,y); c.lineTo(-23+i*10,y);
            c.lineTo(9+i*10,y+24); c.lineTo(56,y+24); c.stroke();
            c.fillStyle='#324665'; c.fillRect(-54,y-3,6,6); c.fillRect(51,y+21,6,6);
          }
        }
      } else {
        c.fillStyle = style.teinte; c.fillRect(-48,-189,96,164);
        c.fillStyle = '#102536'; c.fillRect(-40,-160,80,68);
        c.fillStyle = '#bce2e6'; c.fillRect(-34,-154,68,46);
        c.fillStyle = '#42718b'; c.fillRect(-29,-149,57,9);
        c.fillRect(-29,-133,23,17); c.fillRect(0,-133,28,17);
        c.fillStyle = '#181e2a'; c.fillRect(-31,-65,62,18);
        c.fillStyle = '#d4cda3'; c.fillRect(19,-86,17,8);
        {
          c.font = 'bold 16px sans-serif'; c.textAlign='center';
          c.fillStyle = 'white'; c.fillText('TICKETS',0,-168,85);
        }
      }
    }

    // Cinq poses de profil, chacune en trois tenues. Un seul dessin à
    // la première apparition, aucune texture si les voyageurs sont masqués.
    var portraits = [];
    function portrait(pose, tenue) {
      var i = pose*3+tenue;
      if (portraits[i]) return portraits[i];
      var t = document.createElement('canvas');
      // Les 184 premières lignes contiennent la partie fixe. Garder la tête
      // ou l'avant-bras juste en dessous, sur la même petite image.
      t.width=96; t.height=244;
      var g=t.getContext('2d'), assis=pose===0, parle=pose===1, lit=pose===4;
      var peau=['#d99b74','#985f46','#efbe93'][tenue];
      var cheveux=['#422f2b','#241f29','#855138'][tenue];
      var veste=['#ad5140','#33776e','#c38a36','#44668c','#815471'][i%5];
      var clair=['#eb8b68','#63aea5','#f1bc64','#799bc0','#bd8cab'][i%5];
      var sac='#283748', ombre='rgba(12,21,35,.30)';
      function forme(couleur, chemin) {
        g.fillStyle=couleur; g.fill(new Path2D(chemin));
      }
      function trait(couleur, ep, chemin) {
        g.strokeStyle=couleur; g.lineWidth=ep; g.stroke(new Path2D(chemin));
      }
      var pivotX=assis?3:parle?4:1, pivotY=assis?-102:parle?-103:-146;
      function partieMobile() {
        g.save();
        g.setTransform(1,0,0,1,32-pivotX,225-pivotY);
      }
      g.translate(36,183);
      g.lineJoin=g.lineCap='round';
      // Chaussures et pantalon, jambe éloignée plus sombre.
      trait('#1b2635',15,assis?'M-3 -50 L27 -49 22 -7':'M-7 -84 L-10 -52 -13 -7');
      trait('#151f2c',8,assis?'M19 -5 L32 -4':'M-17 -5 L-3 -4');
      trait('#334358',17,assis?'M-6 -54 L35 -49 42 -8':'M6 -84 L10 -49 12 -8');
      trait('#47596d',4,assis?'M2 -59 L39 -53 46 -11':'M12 -74 L16 -47 18 -13');
      g.translate(assis?42:12,0);
      forme('#18212f','M-9 -12 L5 -12 Q9 -7 16 -7 Q21 -6 19 -1 H-9Z');
      trait('#9ba8b5',2,'M-8 -2 H18');
      g.translate(assis?-42:-12,assis?32:0);
      if (assis) { g.translate(0,-85); g.rotate(.16); g.translate(0,85); }
      // Le bras opposé, la veste et son revers.
      if (parle || assis) {
        trait(veste,12,assis?'M7 -127 L17 -104 26 -90':'M7 -127 L18 -103 36 -106');
        trait(peau,8,assis?'M26 -90 L31 -89':'M35 -106 L40 -108');
      }
      forme(veste,'M-21 -81 Q-16 -96 -19 -122 Q-22 -144 -4 -145 Q17 -147 16 -123 L19 -82 Q-1 -77 -21 -81Z');
      forme(ombre,'M-21 -81 L-17 -130 Q-6 -124 -3 -101 L14 -81Z');
      trait(clair,2,'M8 -140 Q18 -115 15 -85');
      trait(peau,12,'M0 -139 L1 -151');
      // Inclinaison du regard vers le téléphone, le panneau ou l’interlocuteur.
      if (!assis && !parle) partieMobile();
      g.save(); g.translate(1,-158); g.rotate(assis?.39:lit?-.4:pose===2?-.08:.04);
      forme(peau,'M-10 3 Q-15 -15 1 -15 Q12 -15 12 -5 L16 2 L12 3 Q12 14 6 13 L-2 10Z');
      forme(cheveux,'M-7 11 Q-19 0 -12 -13 Q-5 -23 12 -16 L15 -10 Q10 -6 3 -8 L0 2 L-5 1Z');
      if (tenue===1) forme(cheveux,'M-9 -8 C-27 -9 -21 -30 -8 -23 Q2 -19 -6 -10Z');
      if (tenue===2) forme(cheveux,'M-13 -6 Q-15 13 -20 22 Q-12 26 0 20 L-4 -5Z');
      trait(peau,5,'M-3 1 V3');
      trait('#291f25',2,'M9 -2 h1');
      if (lit || pose===2) trait(sac,1.6,'M-1 -3 H13 L12 1 H7 V-2');
      g.restore();
      if (!assis && !parle) g.restore();
      trait(clair,7,'M-12 -144 Q0 -139 11 -142');
      if (lit || pose===3) {
        forme(sac,'M-18 -132 Q-34 -133 -33 -109 L-32 -88 Q-25 -85 -14 -89 L-12 -123Z');
        trait('#56697d',3,'M-29 -107 H-19 M-16 -132 Q5 -148 3 -110');
        trait('#d7a563',3,'M-30 -103 H-28');
      }
      if (assis || parle) {
        var manche=assis?'M-6 -130 L3 -102':'M-6 -130 L4 -103';
        trait(ombre,16,manche);
        trait(veste,13,manche);
        trait(clair,3,'M-10 -131 L-11 -119');
        partieMobile();
      }
      var bras=assis?'M3 -102 L28 -112':parle?'M4 -103 L30 -118':
        pose===2?'M-6 -130 L-11 -105 14 -100':'M-6 -130 L-9 -109 7 -90';
      if (assis) {
        forme('#172431','M30 -106 L37 -130 L48 -129 L40 -105Z');
        forme('#add9df','M33 -111 L38 -128 L45 -127 L39 -110Z');
      }
      trait(peau,8,assis?'M27 -112 L34 -114':parle?'M29 -118 L39 -120':pose===2?'M12 -100 L20 -101':'M7 -90 L12 -87');
      if (parle) trait(peau,4,'M33 -119 L35 -125');
      trait(ombre,16,bras);
      trait(veste,13,bras);
      if (assis || parle) g.restore();
      else trait(clair,3,'M-10 -131 L-11 -119');
      // Placer le coude sur la veste inclinée de la personne assise.
      var inclinaison=assis?.16:0;
      if (assis) {
        pivotX=3*Math.cos(inclinaison)+17*Math.sin(inclinaison);
        pivotY=-53+3*Math.sin(inclinaison)-17*Math.cos(inclinaison);
      }
      portraits[i]={ image:t, x:pivotX, y:pivotY, inclinaison:inclinaison };
      return portraits[i];
    }

    // Même horloge que le jeu : une pause fige aussi les gestes.
    // Les interlocuteurs partagent le même cycle. Le signe de tête
    // suit le geste de la main. Ailleurs, les cadences sont décalées.
    var gestes = [
      { cycle:7.8, debut:1.5, duree:2.6, angle:-.18 }, // téléphone
      { cycle:6.7, debut:0,   duree:1.8, angle:.36 },  // main
      { cycle:6.7, debut:1.6, duree:1.4, angle:.24 },  // acquiescement
      { cycle:9.1, debut:3.2, duree:2.8, angle:-.20 }, // regard vers la voie
      { cycle:8.6, debut:4.3, duree:3.1, angle:.38 }   // quitter le panneau des yeux
    ];

    // Une marche courte dans un espace libre, puis arrêt près des escaliers.
    function marche(c,X,s,d,tenue){
      var proche=x+d>aVue.pos;
      var p=proche?borne((x-aVue.pos+17)/15,0,1):borne((30-d)/22,0,1);
      var pas=p*2.15, z=d+(proche?-pas:pas);
      if(z<PRES||z>=37)return;
      var phase=pas*5.45, mouv=Math.min(1,Math.min(p,1-p)*9);
      var amplitude=mouv*Math.sin(phase), pieds=.20*amplitude;
      X+=s*p*(proche ? .91:.83);
      var sens=proche?-s:s;
      ombreAuSol(c,X-.2,X+.2,z,z+.09,s);
      surQuai(c,X,z);c.scale(sens,1);
      if(z>30)c.globalAlpha*=borne((37-z)/7,0,1);
      var pers=portrait(3,tenue);
      var dy=2*mouv*Math.cos(2*phase);
      for(var j=-1;j<=1;j+=2){
        var pied=j*(7+pieds*100), levee=Math.max(0,j*Math.cos(phase))*mouv;
        c.strokeStyle=j<0?'#223347':'#394d62';c.lineCap='round';c.lineWidth=15;
        c.beginPath();c.moveTo(j*5,-84+dy);c.lineTo(pied*.48+levee*9,-45+dy);c.lineTo(pied,-10-9*levee);c.stroke();
        c.strokeStyle='#152333';c.lineWidth=9;
        c.beginPath();c.moveTo(pied-3,-5-9*levee);c.lineTo(pied+13,-5-9*levee);c.stroke();
      }
      c.translate(0,dy);
      c.drawImage(pers.image,0,0,96,105,-36,-183,96,105);
      c.drawImage(pers.image,0,184,96,60,pers.x-32,pers.y-41,96,60);
      c.restore();
    }

    function angleVoyageur(pose,s,d) {
      if (d>=27 || v>=9 || Reglages.mouvementReduit()) return 0;
      var geste=gestes[pose];
      var depart=aVue.index*1.73+(s<0?1.05:0);
      var t=((horlogeImage+depart+geste.cycle-geste.debut)%geste.cycle)/geste.duree;
      if (t>=1) return 0;
      // Départ et retour en douceur, avec un court temps de maintien.
      var p=Math.min(1,Math.min(t,1-t)*2.5);
      // Regard vers la rame et téléphone abaissé durant la desserte.
      var arrivee=s>0?borne((25-d)/10,0,1)*borne((8-v)/5,0,1):0;
      var reaction=pose===0 ? .67*ouverturePortes():pose===4 ? .44:pose===3?-.17:0;
      var gesteLibre=geste.angle*p*p*(3-2*p)*Math.min(1,(27-d)/9,(9-v)/5);
      return reaction?gesteLibre*(1-arrivee)+reaction*arrivee:gesteLibre;
    }

    function voyageur(c,X,s,d,pose,tenue,retourne) {
      var e=f/d, u=px(X,d);
      if (u+e*.65<0 || u-e*.65>L) return;
      var sens=pose===1 || retourne ? s : -s;
      if (d>33) { c.save(); c.globalAlpha*=(37-d)/4; }
      // Ombre de contact intégrée au sol, les pieds restent derrière la bande.
      var pied=X+(pose===0?sens*.32:0);
      ombreAuSol(c,pied-s*.17,pied+s*.17,d,d+.08,s);
      surQuai(c,X,d);
      c.scale(sens,pose===0?1:1+(tenue-1)*.045);
      var p=portrait(pose,tenue);
      c.drawImage(p.image,0,0,96,184,-36,-183,96,184);
      c.translate(p.x,p.y);
      var angle=p.inclinaison+angleVoyageur(pose,s,d);
      if (angle) c.rotate(angle);
      c.drawImage(p.image,0,184,96,60,-32,-41,96,60);
      c.restore();
      if (d>33) c.restore();
    }

    // Tri une fois par arrêt et par quai. La dernière travée dégage
    // le repère de conduite et la plaque frontale du nom de la station.
    // Affiches internes de la suite, sans lien ni ressource distante.
    // Les pictos reprennent les formes de l'accueil Com'Pass.
    var affiches = [];
    function affiche(i) {
      if (affiches[i]) return affiches[i];
      var t = document.createElement('canvas');
      t.width=192; t.height=262;
      var g=t.getContext('2d');
      var couleur=['#a73a64','#1c9c4d','#6b4fd0','#4a6e99'][i];
      var fond=g.createLinearGradient(0,0,180,254);
      fond.addColorStop(0,couleur);
      fond.addColorStop(1,['#ed8b00','#52c6ea','#52c6ea','#a8c4de'][i]);
      g.fillStyle=fond; g.fillRect(0,0,192,262);
      g.fillStyle='rgba(255,255,255,.16)';
      g.beginPath(); g.arc(176,63,108,0,Math.PI*2); g.fill();
      g.fillStyle='#fff9ee'; g.fillRect(0,151,192,111);
      g.textAlign='center'; g.fillStyle='#152a42'; g.font='bold 41px sans-serif';
      g.fillText(['Pictool','Com’On','Time’On','Calm’On'][i],96,204,174);
      g.font='bold 21px sans-serif';
      g.fillText(['Créer un support','Parler en images','Voir le temps','Jouer au toucher'][i],96,238,172);
      g.translate(12,-7); g.scale(5.25,5.25);
      g.fillStyle='#fff';
      function rectangle(a,b,w,h,r) {
        g.beginPath();
        if (g.roundRect) g.roundRect(a,b,w,h,r);
        else g.rect(a,b,w,h);
        g.fill();
      }
      function cercle(a,b,r) { g.beginPath(); g.arc(a,b,r,0,Math.PI*2); g.fill(); }
      if (!i) {
        rectangle(7,7,7.5,18,2); rectangle(17.5,7,7.5,18,2);
      } else if (i===1) {
        rectangle(5,8,22,14,4);
        g.beginPath(); g.moveTo(10,21); g.lineTo(10,27); g.lineTo(16,21); g.fill();
        for (var k=0;k<3;k++) {
          g.fillStyle=['#1c9c4d','#f7a834','#52c6ea'][k]; rectangle(8.5+k*5.25,13,4.5,4.5,1.2);
        }
      } else {
        cercle(16,16,9.3); g.fillStyle=couleur;
        g.beginPath();
        if (i===2) {
          g.moveTo(16,16); g.arc(16,16,9.3,-Math.PI/2,Math.PI*5/6); g.fill();
        } else {
          g.moveTo(9.8,21.4); g.quadraticCurveTo(16,13.2,22.2,21.4); g.fill();
          cercle(13.2,10.4,.95); cercle(16,8.6,1.05); cercle(18.9,10.9,.9);
        }
      }
      affiches[i]=t;
      return t;
    }

    // Le cadre est dans le plan du mur. On projette de gauche à droite
    // sur les deux quais pour que les textes restent à l'endroit.
    var carteReseau=null, lignesPlan=null;
    function planMural(){
      var lignes=Reseau.lignes();
      if(carteReseau && lignes===lignesPlan)return carteReseau;
      lignesPlan=lignes;
      var t=carteReseau=document.createElement('canvas');
      t.width=192;t.height=262;
      var g=t.getContext('2d');
      g.fillStyle='#f7f4df';g.fillRect(0,0,192,262);
      g.fillStyle='#233a52';g.fillRect(0,0,192,42);
      g.fillStyle='#fff';g.font='bold 22px sans-serif';g.fillText('PLAN',15,30);
      for(var i=0;i<Math.min(5,lignes.length);i++){
        var y=69+i*38,l=lignes[i],n=Math.min(8,l.stations.length);
        pastille(g,l,19,y,13);
        g.fillStyle=l.couleur;g.fillRect(39,y-4,140,8);
        for(var j=0;j<n;j++){
          g.fillStyle='#fff';g.beginPath();g.arc(42+j*134/Math.max(1,n-1),y,3,0,Math.PI*2);g.fill();
        }
      }
      return t;
    }
    function liaison(c,a,X,d,s){
      if(d>31)return;
      var n=Math.min(a.corresp.length,4),w=23+n*18;
      surQuai(c,X,d);
      c.fillStyle='#192e43';c.fillRect(-w,-213,2*w,39);
      c.fillRect(-w+4,-241,4,30);c.fillRect(w-8,-241,4,30);
      c.fillStyle='#fff';c.font='bold 29px sans-serif';c.textAlign='center';
      c.fillText(s>0?'→':'←',s*(w-19),-184);
      for(var i=0;i<n;i++)pastille(c,a.corresp[i].ligne,(i-(n-1)*.5)*36-s*18,-194,14);
      c.restore();
    }

    function cadre(c,X,s,d,i) {
      if (d<3 || d>34) return;
      var gauche = px(X,d+s*1.35), droite = px(X,d-s*1.35);
      if (droite<0 || gauche>L || droite-gauche<3) return;
      quadFlanc(c,X,1.24,2.96,d-1.42,d+1.50,'rgba(9,24,38,.44)');
      quadFlanc(c,X,1.32,2.99,d-1.42,d+1.42,'#263544');
      if(i>=0 && !Reglages.mouvementReduit()){
        c.save();c.globalAlpha*=borne((32-d)/17,0,1);
        var lueur=tache('affiche','rgba(255,244,198,.19)','rgba(255,245,219,0)');
        c.drawImage(lueur,gauche,py(3.21,d),droite-gauche,2.4*f/d);
        c.restore();
      }
      var t=i<0?planMural():affiche(i), n=droite-gauche>48 ? 12 : 4;
      for (var j=0;j<n;j++) {
        var a=d+s*2.7*(.5-j/n), b=a-s*2.7/n;
        var x1=px(X,a), x2=px(X,b);
        var y1=py(2.93,a), y2=py(2.93,b);
        c.save();
        c.translate(x1,y1);
        c.transform(1,(y2-y1)/(x2-x1),0,1,0,0);
        c.drawImage(t,j*192/n,0,192/n,262,0,0,x2-x1+.55,1.55*f/((a+b)*.5));
        c.restore();
      }
    }

    function agencer(a, s) {
      var objets = [];
      function ajouter(type, z) { objets.push({ type:type, z:a.pos+z }); }
      var pas = s > 0 ? 26 : 36;
      for (var z=14.4; z > -80; z-=pas) ajouter('nom',z);
      for (z=-70; z<0; z+=26) {
        ajouter((z===-44 ? s<0 : s>0) ? 'bancOccupe' : 'banc',z);
        ajouter('bac',z+2.35);
      }
      ajouter('affiche',s>0 ? -56 : -45);
      ajouter('affiche',s>0 ? -20 : -12);
      ajouter('affiche',s>0 ? 8.6 : 9.2);
      ajouter('sortie',-31.7);
      [-76,-50,-25,0,12.4].forEach(function (z) { ajouter('pilier',z); });
      [-60,-17,s>0?9.2:12.3].forEach(function (z) { ajouter('afficheur',z); });
      ajouter('horloge',s>0 ? -27 : -5.6);
      ajouter('horloge',-56);
      ajouter('plan',-53); ajouter('tickets',-29);
      ajouter(s>0 ? 'boissons' : 'plan',4.3);
      ajouter('appel',-13.8);
      ajouter('boissons',-61.5);
      ajouter('carte',s>0?-48:-26);
      ajouter('marche',-34.6);
      if(s>0)ajouter('marche',19.1);
      if(a.corresp.length)ajouter('liaison',-32.9);
      // Les scènes sont fixées à la station, dans le même tri que le mobilier.
      // Le dernier banc reste visible au départ, à l'écart du repère d'arrêt.
      if (s>0) ajouter('bancOccupe',10.4);
      var variante = a.style.variante+a.index+(s>0?0:1);
      if (s>0) {
        ajouter('duo',-39);
        ajouter('attente',-65);
        ajouter('panneau',-21);
        ajouter('panneauProche',13.1);
      } else {
        ajouter('duo',-72);
        ajouter('panneau',-63);
        ajouter('attente',-37);
        ajouter('duo',15.8);
      }
      ajouter('attente',-8-variante%3);
      // La plaque peut dépasser le centre du pilier en profondeur.
      // Peindre toute la paroi avant les objets qui se trouvent devant.
      function mural(o) {
        return o.type === 'nom' || o.type === 'affiche' || o.type === 'carte' || o.type === 'sortie';
      }
      return objets.sort(function (p,q) {
        return Number(mural(q))-Number(mural(p)) || q.z-p.z;
      });
    }

    // Repères fixés aux dalles, estompés avant de devenir des points
    // scintillants. Un seul tracé pour l'ensemble des plots par quai.
    function textureQuai(c,bord,s,debut,fin,force) {
      var debutVue=Math.max(PRES,debut-x), limite=Math.min(fin-x,Math.sqrt(f/1.6),19);
      if (limite<=debutVue || force<=0) return;
      var petit=L<660 || H<400;
      var pas=petit ? .24 : .18, n=Math.ceil((x+debutVue-debut)/pas);
      c.save();
      c.globalAlpha*=force;
      c.beginPath();
      for (var d=debut+n*pas-x;d<limite;d+=pas) {
        var e=f/d, u=px(bord,d), y=py(HQ,d);
        if (s>0?u>L:u<0) continue;
        var rayon=.024*e*Math.min(1,(limite-d)*.35);
        if (rayon<.45) continue;
        for(var i=0;i<3;i++){
          var cxPlot=u+s*(.105+i*.14)*e;
          c.moveTo(cxPlot+rayon,y);
          c.ellipse(cxPlot,y,rayon,Math.min(rayon,.32+rayon/d),0,0,Math.PI*2);
        }
      }
      c.fillStyle='rgba(104,67,22,.48)'; c.fill();
      c.translate(0,-Math.min(1.3,H*.0015));
      c.fillStyle='rgba(255,244,183,.69)'; c.fill();
      c.restore();
    }

    function habillerQuai(c, a, s, debut, fin) {
      var Xmur = (s > 0) ? (XD + PQ) : (XG - PQ);

      var bord = s > 0 ? XD : XG;
      // Les dalles reflètent les suspensions par une bande diffuse
      // et des éclats aux joints. Les éléments fins s'effacent en roulant.
      var detail = !Reglages.mouvementReduit() && v < 12;
      var contraste = detail ? (1-v/12) : 0;
      var carreau = 1.04 + .09*a.style.variante;
      var finDalles = Math.min(fin, x + 36);
      var dernier = Math.floor((finDalles-debut)/carreau);
      // Quelques carreaux patinés et des reflets localisés. La répartition
      // dépend de la station et de la dalle, jamais du temps.
      if (detail) {
        textureQuai(c,bord,s,debut,fin,contraste);
        c.save(); c.globalAlpha*=contraste;
        for (var j=dernier;j>0;j--) {
          var z=debut+j*carreau-x;
          if (z<PRES) break;
          if (z>22 || z+carreau>fin-x) continue;
          var bordX=px(bord,z+carreau);
          if (s>0?bordX>L:bordX<0) continue;
          var motif=(j*7+a.style.variante*3+(s>0?1:0))%13;
          // Frise de petits carreaux dans la teinte de la station.
        if(z<19 && motif%2===0){
          var u=px(Xmur,z+.45),r=f/z*.092;
          if(u>-r && u<L+r){
            c.save();c.translate(u,py(3.365,z+.45));c.scale(.66,1);
            if(a.style.variante%2)c.rotate(Math.PI*.25);
            c.fillStyle='#f6edd6';c.fillRect(-r,-r,r*2,r*2);
            c.fillStyle=a.style.teinte;c.fillRect(-r*.53,-r*.53,r,r);
            c.restore();
          }
        }
        if (motif===3 || motif===7 || motif===9) {
            var bas=HQ+.57+.32*(motif%4);
            quadFlanc(c,Xmur,bas,bas+.31,z,z+carreau,motif===7?'rgba(246,242,219,.21)':'rgba(36,58,77,.075)');
          }
          if (motif%3===0) {
            var milieu=bord+s*(motif===0?1.84:1.04);
            var usure=motif===0?'rgba(55,49,43,.08)':'rgba(255,246,209,.17)';
            face(c,[[milieu,HQ,z],[milieu+s*.65,HQ,z],[milieu+s*.6,HQ,z+carreau],
              [milieu+s*.08,HQ,z+carreau]],usure);
          }
        }
        c.restore();
      }
      var yj;
      if (detail) {
        c.beginPath();
        for (var k=dernier;k>0;k--) {
          var d = debut + k*carreau - x;
          if (d < PRES) break;
          var xm = px(Xmur,d), y = py(HQ,d);
          if (d < 26) {
            c.moveTo(px(bord+s*.58,d),y);
            c.lineTo(xm,y);
          }
          c.moveTo(xm,y);
          c.lineTo(xm,py(3.02,d));
        }
        c.lineWidth = Math.max(.65,H*.00125);
        c.strokeStyle = 'rgba(24,46,61,' + (.21*contraste) + ')';
        c.stroke();
        for (yj=1.35;yj<PQ;yj+=1.04) {
          var Xj = bord+s*yj;
          stationLongitudinale(c,Xj,HQ,Xj+s*.015,HQ,'rgba(39,53,64,' + (.18*contraste) + ')');
        }
      }
      for (yj=HQ+.57;yj<3.02;yj+=.32) {
        stationLongitudinale(c,Xmur,yj,Xmur,yj+.012,'rgba(47,64,76,.18)');
      }
      var reflet = bord+s*1.24;
      stationLongitudinale(c,reflet,HQ,reflet+s*.22,HQ,'rgba(255,244,206,.17)');
      stationLongitudinale(c,reflet+s*.27,HQ,reflet+s*.32,HQ,'rgba(255,252,238,.18)');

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

      var style = a.style;
      var meubles = s > 0 ? a.droite : a.gauche;
      var publicVisible = Reglages.courant().voyageurs;
      for (var im = 0; im < meubles.length; im++) {
        var mb = meubles[im], distance = mb.z - x;
        if (distance < PRES) continue;
        if (distance > portee) continue;
        var cote = px(bord,distance);
        if (s > 0 ? cote > L : cote < 0) continue;
        if (mb.type === 'nom') {
          texteSurMur(c, a.nom, Xmur, s, mb.z, s > 0 ? .78 : .92);
          continue;
        }
        if (distance > 60) continue;
        var zone = bord + s*(s<0 ? 1.95 : mb.z>a.pos ? 2.55 : 1.55);
        var tenue=(style.variante+a.index+im+(s>0?0:1))%3;
        switch (mb.type) {
          case 'bancOccupe':
          case 'banc':
            dessinerBanc(c,distance);
            if (publicVisible && mb.type==='bancOccupe' && distance+1 < 37) {
              voyageur(c,Xmur-s*.77,s,distance+1,0,tenue);
            }
            break;
          case 'liaison': liaison(c,a,bord+s*1.78,distance,s);break;
          case 'carte': cadre(c,Xmur,s,distance,-1);break;
          case 'marche':
            if(publicVisible && distance<37 && !Reglages.mouvementReduit())
              marche(c,bord+s*2.35,s,distance,tenue);
            break;
          case 'sortie': dessinerSortie(c,Xmur,s,distance); break;
          case 'affiche':
            if (distance<38) {
              var rang = mb.z-a.pos;
              var visuel = (a.index + (s>0 ? 0 : 1) + (rang<0 && rang>-40 ? 2 : 0))%4;
              cadre(c,Xmur,s,distance,visuel);
            }
            break;
          case 'pilier': pilier(c,bord+s*3.35,s,distance,style,
            mb.z===a.pos-25 || (s<0 && mb.z===a.pos+12.4)); break;
          case 'afficheur': afficheur(c,a,s,zone,distance); break;
          case 'horloge': if (distance < 34) horloge(c,bord+s*1.2,distance); break;
          case 'duo':
          case 'attente':
          case 'panneauProche':
          case 'panneau':
            if (!publicVisible || distance>=37) break;
            if (mb.type==='duo') {
              voyageur(c,bord+s*1.39,s,distance,1,tenue);
              voyageur(c,bord+s*2.52,s,distance,2,(tenue+1)%3);
            } else {
              var lit=mb.type!=='attente', proche=mb.type==='panneauProche';
              voyageur(c,bord+s*(proche?1.06:lit?2.45:1.13),s,distance,lit?4:3,tenue,proche);
            }
            break;
          default:
            if (distance < 40) mobilier(c,Xmur-s*.95,s,distance,mb.type,style);
        }
      }
    }

    /* Sorties latérales et signalisation des issues. */
    // Trois petites enseignes réutilisables. La flèche et le mot gardent
    // leur place à toute distance, y compris au fond du quai.
    var enseignes=[];
    function enseigneSortie(sens) {
      var i=sens+1;
      if (enseignes[i]) return enseignes[i];
      var panneau=document.createElement('canvas');
      panneau.width=300; panneau.height=sens?102:72;
      var c=panneau.getContext('2d'), h=panneau.height/6;
      c.translate(150,h*3); c.scale(3,3);
      c.fillStyle='#102824'; c.fillRect(-50,-h,100,2*h);
      c.fillStyle='#08704e'; c.fillRect(-48,-h+2,96,2*h-4);
      c.fillStyle='#b8f4dc'; c.fillRect(-47,-h+2,94,.8);
      c.fillStyle='#fff'; c.font='bold '+(sens?18:15)+'px sans-serif';
      c.textAlign='center'; c.textBaseline='middle';
      c.fillText('SORTIE',-(sens||-1)*11,1,63);
      c.translate((sens||-1)*34,0);
      if (!sens) c.rotate(-Math.PI/2);
      c.scale((sens||1)*.66,.66);
      c.beginPath(); c.moveTo(-16,-4); c.lineTo(1,-4); c.lineTo(1,-12);
      c.lineTo(16,0); c.lineTo(1,12); c.lineTo(1,4); c.lineTo(-16,4); c.fill();
      enseignes[i]=panneau; return panneau;
    }
    function panneauSortie(c, X, Y, d, sens, largeur) {
      var u=f*largeur/d, h=u*.34;
      c.drawImage(enseigneSortie(sens),px(X,d)-u*.5,py(Y,d)-h*.5,u,h);
    }

    function dessinerSortie(c, Xmur, s, d) {
      if (d < PRES+1.5 || d > portee) return;
      var pres=d-1.42, loin=d+1.42;
      var a=px(Xmur,pres), b=px(Xmur,loin);
      if (s>0 ? b>L && a>L : b<0 && a<0) return;
      // Le renfoncement est découpé par les quatre coins de la baie.
      // L'épaisseur réelle de la corniche et des jambages donne la parallaxe.
      var largeur=Math.abs(b-a), e=f/d;
      var avant=Xmur-s*.17, haut=HQT-.08;
      if (largeur>1) {
        c.save();
        face(c,[[Xmur,HQ,pres],[Xmur,haut,pres],[Xmur,haut,loin],[Xmur,HQ,loin]],'#253443');
        c.clip();
        c.translate((a+b)/2,cy);
        c.scale((b-a)/3.82,e);
        acces(c,0,1,aVue.style,s>0,largeur>9,-Math.min(1.7,d*.12),true);
        c.restore();
      }
      if(largeur>5){
        var halo=tache('acces','rgba(255,231,173,.34)','rgba(255,229,169,0)');
        c.drawImage(halo,(a+b)*.5-largeur*.74,py(haut,d)-e*.24,largeur*1.48,e*1.24);
        c.drawImage(halo,px(Xmur-s*.52,d)-largeur*.75,py(HQ,d)-e*.17,largeur*1.5,e*.34);
      }
      face(c,[[Xmur,HQ,pres],[Xmur-s*.85,HQ,pres+.08],
        [Xmur-s*.85,HQ,loin-.08],[Xmur,HQ,loin]],'rgba(32,50,66,.23)');
      if (largeur>6) {
        face(c,[[avant,HQ,loin],[Xmur,HQ,loin],[Xmur,haut,loin],[avant,haut,loin]],'#192937');
        face(c,[[avant,haut-.28,pres],[Xmur,haut-.28,pres],
          [Xmur,haut-.28,loin],[avant,haut-.28,loin]],'#243546');
        quadFlanc(c,avant,haut-.28,haut,pres,loin,'#728490');
        quadFlanc(c,avant,haut-.28,haut-.21,pres,loin,'#ffe9b3');
        face(c,[[avant,HQ,pres],[Xmur,HQ,pres],[Xmur,haut,pres],[avant,haut,pres]],'#9eafb8');
      }
      panneauSortie(c,Xmur-s*.92,HQT-.32,d-1.32,s,1.8);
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
    // Le nez est dans un seul plan. Dessin en mètres à partir du rail,
    // avec un seul changement de repère pour toutes les pièces de façade.
    function nezRame(c, axe, d, lv, liv) {
      var e = f / d, l = Math.max(0.26, lv);
      c.save();
      c.translate(px(axe, d), py(0, d));
      c.scale(e, e);
      function piece(x, y, w, h, r, couleur) {
        c.fillStyle = couleur;
        if (!r || e*r < 0.6) { c.fillRect(x, -y, w, h); return; }
        var b = -y + h, a = x + w;
        c.beginPath();
        c.moveTo(x+r,-y);
        c.arcTo(a,-y,a,b,r);
        c.arcTo(a,b,x,b,r);
        c.arcTo(x,b,x,-y,r);
        c.arcTo(x,-y,a,-y,r);
        c.closePath();
        c.fill();
      }
      var coque = c.createLinearGradient(-1.3,0,1.3,0);
      coque.addColorStop(0, gris(69,83,98,l));
      coque.addColorStop(0.15, gris(174,184,194,l));
      coque.addColorStop(0.68, gris(204,214,220,l));
      coque.addColorStop(0.94, gris(146,160,171,l));
      coque.addColorStop(1, gris(76,92,109,l));
      piece(-1.19,0.61,2.38,0.39,0.14,'#0e151f');
      piece(-LARG_RAME,HAUT_RAME,LARG_RAME*2,HAUT_RAME-BAS_RAME,0.3,coque);
      piece(-1.22,2.99,2.44,1.46,0.28,'#0b1521');
      var verre = c.createLinearGradient(0,-2.61,0,-1.69);
      verre.addColorStop(0,gris(91,95,96,l));
      verre.addColorStop(0.74,'#25292a');
      verre.addColorStop(1,'#141617');
      piece(-1.08,2.57,2.16,0.86,0.15,verre);
      piece(-1.29,1.49,2.58,0.4,0.04,gris(liv.filet[0],liv.filet[1],liv.filet[2],l));
      piece(-1.3,1.45,2.6,0.32,0,gris(liv.bande[0],liv.bande[1],liv.bande[2],l));
      piece(-1.15,1.06,2.3,0.37,0.16,'#101822');
      if (e > 12) {
        // Afficheur de ligne sous le troisième feu et numéro de parc.
        c.save();
        c.scale(0.01,0.01);
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.font = 'bold 19px sans-serif';
        c.fillStyle = '#ffce80';
        c.fillText(Reseau.ligne(ligneIdx).lettre,0,-269);
        c.font = 'bold 13px sans-serif';
        c.fillStyle = '#ecf1f3';
        c.fillText(croise.numero,0,-129,78);
        c.restore();
        piece(-0.035,2.58,0.07,0.9,0,'#101c28');
        piece(-0.27,0.62,0.54,0.33,0.06,'#080e16');
        piece(-0.17,0.54,0.34,0.16,0.03,gris(106,122,134,l));
        for (var s = -1; s <= 1; s += 2) {
          c.save();
          c.scale(s,1);
          // Reflet du ciel de quai, balai et optique encastrée.
          c.beginPath();
          c.moveTo(0.13,-2.55); c.lineTo(0.54,-2.55);
          c.lineTo(0.94,-1.74); c.lineTo(0.68,-1.74);
          c.fillStyle = 'rgba(255,255,255,.12)';
          c.fill();
          c.beginPath();
          c.moveTo(0.22,-1.72); c.lineTo(0.71,-2.04);
          c.moveTo(0.52,-1.85); c.lineTo(0.96,-2.29);
          c.lineWidth = 0.027; c.strokeStyle = '#080f19'; c.stroke();
          piece(0.62,1.06,0.48,0.28,0.14,'#59677a');
          piece(0.65,1.04,0.42,0.24,0.12,'#121f2b');
          piece(0.44,0.61,0.58,0.055,0.02,'#35424e');
          c.restore();
        }
      }
      c.restore();
    }

    // L'éclat suit le nez, y compris au freinage. Aucun cycle d'animation.
    function refletRails(c, axe, d) {
      var proche = Math.max(PRES, d - 15);
      c.save();
      c.globalAlpha *= Math.min(1, (52-d)/22);
      var g = c.createLinearGradient(0,py(0.17,proche),0,py(0.17,d));
      g.addColorStop(0,'rgba(200,201,198,0)');
      g.addColorStop(0.78,'rgba(200,201,198,.52)');
      g.addColorStop(1,'rgba(238,237,230,.69)');
      for (var s = -1; s <= 1; s += 2) {
        var rail = axe + s*VOIE;
        ruban(c,rail-.042,.17,rail+.042,.17,proche,d,g,5);
      }
      c.restore();
    }

    // Le flanc masque l'habitacle. Les silhouettes restent dans la baie
    // et partagent le masque de la voiture, même en courbe.
    function interieurBaie(c,X,a,b,rang,publicVisible) {
      if (b<=PRES || a>=22) return;
      var pres=Math.max(a,PRES), gauche=px(X,pres), droite=px(X,b);
      if (droite<0 || gauche>L || droite-gauche<6) return;
      var centre=(a+b)*.5, barre=a+(b-a)*.22;
      quadFlanc(c,X,1.66,1.91,a+.13,b-.13,'#6b6d6b');
      quadFlanc(c,X,1.89,1.92,a+.13,b-.13,'#969895');
      quadFlanc(c,X,1.75,2.38,barre,barre+.048,'#575b5b');
      if (!publicVisible || rang%4===0 || droite-gauche<12) return;
      var z=(rang%2?centre+.29*(b-a):centre-.18*(b-a));
      if (z<PRES) return;
      // Découpe aux quatre coins du vitrage, avant la pose des montants.
      c.save(); c.beginPath();
      c.moveTo(gauche,py(1.63,pres)); c.lineTo(gauche,py(2.42,pres));
      c.lineTo(droite,py(2.42,b)); c.lineTo(droite,py(1.63,b)); c.clip();
      var e=f/z, assis=rang%3!==0,hauteur=assis?2.03:2.33;
      c.translate(px(X,z),py(hauteur,z));
      c.scale(e*Math.min(1,Math.abs(X)/z+.23),e);
      if(assis){
        c.fillStyle='#626566';c.fillRect(-.34,.1,.49,.37);
        c.fillStyle='#858784';c.fillRect(-.34,.1,.49,.04);
      }
      c.fillStyle=rang%2?'#555754':'#444745';
      c.beginPath(); c.ellipse(0,0,.118,.145,0,0,Math.PI*2); c.fill();
      c.fillRect(-.06,.08,.12,.12);
      if(assis){
        c.beginPath();c.moveTo(.04,-.065);c.lineTo(.158,.021);c.lineTo(.049,.043);c.fill();
        c.fillStyle='#383d3e';c.beginPath();c.ellipse(-.023,-.071,.115,.09,0,0,Math.PI*2);c.fill();
        c.fillStyle='#505454';c.fillRect(.04,.31,.265,.075);
      }
      c.beginPath(); c.moveTo(-.25,.84); c.lineTo(-.215,.26);
      c.quadraticCurveTo(0,.026,.215,.26); c.lineTo(.25,.84); c.fill();
      c.restore();
    }

    function refletsCaisse(c,X,d0,d1) {
      // La traînée est attachée à la lampe du tunnel et limitée à la tôle.
      for (var j=0;j<lampes.length;j++) {
        var z=lampes[j].z, d=z-x;
        if (d>d1+3 || d>25) break;
        if (d<d0-3 || d<0 || quaiA(z) || quaiA(z+.92)) continue;
        var a=Math.max(d0,d-3,PRES), b=Math.min(d1,d+3);
        if (b<=a) continue;
        var u=px(X,a), w=px(X,b);
        if (w<0 || w-u<2) continue;
        var ref=c.createLinearGradient(px(X,Math.max(PRES,d-3)),0,px(X,d+3),0);
        ref.addColorStop(0,'rgba(244,239,215,0)');
        ref.addColorStop(.58,'rgba(244,239,215,.19)');
        ref.addColorStop(1,'rgba(244,239,215,0)');
        quadFlanc(c,X,2.57,2.98,a,b,ref);
        quadFlanc(c,X,.9,1.52,a,b,ref);
        quadFlanc(c,X,.69,.78,a,b,ref);
      }
    }

    var baiesQuai=['#eeede4','#e8e7df','#f3f1e7'];
    var baiesTunnel=['#cfcec6','#c9c9c3','#d6d4cb'];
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
      if (!reduit && dN > PRES && dN < 52 &&
          !horsCouloirLarge(px(axe-.86,dN),px(axe+.86,dN),dN)) refletRails(c,axe,dN);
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
      var aQuai = croise.pause > 0;
      var ouverture=borne(Math.min(ARRET_CROISE-croise.pause-.35,croise.pause-.48)/PORTES_DUREE,0,1);
      ouverture=ouverture*ouverture*(3-2*ouverture);
      var eclairage = aQuai ? baiesQuai : baiesTunnel;
      var publicVisible=Reglages.courant().voyageurs;
      var vitrePorte = aQuai ? '#bcbcb7' : '#999b99';

      for (var k = VOITURES - 1; k >= 0; k--) {
        var z0 = croise.z + k * LONG_VOITURE;
        var z1 = z0 + LONG_VOITURE;
        var d0 = z0 - x, d1 = z1 - x;
        if (d1 < PRES || d0 > 240) continue;
        dessinerReperesEnAttente(c,z0);
        var dm = (Math.max(PRES, d0) + d1) / 2;
        var teinte=(k+croise.teinte)%3;
        var vitre=eclairage[teinte];
        /* Voiture par voiture : en courbe, l'arrière d'une rame de
           quatre-vingts mètres est derrière la paroi quand son nez est
           encore en vue. */
        var lv = eclat(dm, (z0 + z1) / 2);
        // La paroi cache une voiture progressivement, à partir de son
        // bord proche. Le masque comprend la voûte, même au-delà des phares.
        c.save();
        if (!ouvrirVue(c,d0)) { c.restore(); continue; }

        /* La caisse, en DÉGRADÉ et non en aplat. Un flanc de huit mètres
           de long sur trois de haut était la plus grande surface unie de
           toute l'image : une tôle peinte reçoit la lumière d'une lampe
           de tunnel par le haut, et le bas de caisse est toujours dans
           son ombre. Le dégradé est vertical en coordonnées d'écran,
           calculé à la profondeur du MILIEU de la voiture — une voiture
           fait huit mètres, et sur huit mètres la hauteur apparente ne
           change pas assez pour que l'approximation se voie. */
        var detail = !reduit && d0 < 24 && f/dm>9;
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
        if (detail) quadFlanc(c, Xf, 1.53, 2.52, d0+0.46, d1-0.46, '#15202b');
        for (var ib = 0; ib < BAIES.length; ib += 2) {
          var zv1 = z0 + BAIES[ib] * LONG_VOITURE - x;
          var zv2 = z0 + BAIES[ib + 1] * LONG_VOITURE - x;
          quadFlanc(c, Xf, 1.56, 2.50, zv1 - 0.06, zv2 + 0.06, gris(54, 59, 68, lv));
          quadFlanc(c, Xf, 1.62, 2.44, zv1, zv2, vitre);
          if (detail && zv2 > PRES) {
            interieurBaie(c,Xf,zv1,zv2,4*k+ib/2+(k%3),publicVisible);
            var montant = (zv1+zv2)/2;
            quadFlanc(c, Xf, 1.62, 1.82, zv1, zv2, 'rgba(44,47,46,.56)');
            quadFlanc(c, Xf, 2.32, 2.39, zv1, zv2, 'rgba(255,255,242,.74)');
            quadFlanc(c, Xf, 1.62, 2.44, montant-.047, montant+.047, '#344352');
          }
        }
        for (var jp = 0; jp < PORTES_V.length; jp++) {
          var za = z0 + (PORTES_V[jp] - DEMI_PORTE) * LONG_VOITURE - x;
          var zb = z0 + (PORTES_V[jp] + DEMI_PORTE) * LONG_VOITURE - x;
          quadFlanc(c, Xf, BAS_RAME + 0.30, 2.50, za - 0.05, zb + 0.05,
                    gris(58, 63, 72, lv));
          quadFlanc(c, Xf, BAS_RAME + 0.30, 2.44, za, zb, gris(80, 86, 96, lv));
          if (detail && zb > PRES) {
            var mc = (za+zb)/2;
            quadFlanc(c,Xf,1.56,2.4,za+.05,zb-.05,'#162535');
            quadFlanc(c,Xf,.84,2.53,za-.025,za+.035,'rgba(239,234,216,.45)');
            quadFlanc(c,Xf,.84,2.53,zb-.05,zb+.025,'rgba(13,19,23,.56)');
            quadFlanc(c,Xf,.80,1.09,mc-.028,mc+.028,'#19252c');
            quadFlanc(c,Xf,2.4,2.51,mc-.028,mc+.028,'#19252c');
            quadFlanc(c,Xf,1.63,2.34,za+.10,mc-.08,vitrePorte);
            quadFlanc(c,Xf,1.63,2.34,mc+.08,zb-.10,vitrePorte);
            if(ouverture>0 && mc<23){
              var ecart=(zb-za)*.39*ouverture;
              if(ecart>.08){
                for(var s=-1;s<=1;s+=2){
                  var u=mc+s*.08,w=mc+s*ecart;
                  quadFlanc(c,Xf,1.65,2.33,Math.min(u,w),Math.max(u,w),'#ebe8d8');
                  quadFlanc(c,Xf,1.74,1.83,Math.min(u,w),Math.max(u,w),'#84847d');
                  quadFlanc(c,Xf,1.65,2.33,w-.02,w+.02,'#5b605e');
                }
              }
            }
            quadFlanc(c,Xf,2.25,2.29,za+.1,zb-.1,'rgba(248,246,225,.42)');
            quadFlanc(c,Xf,.75,.80,za,zb,gris(222,178,91,lv));
            quadFlanc(c,Xf,1.53,2.40,mc-.06,mc+.06,gris(130,145,158,lv));
          } else quadFlanc(c, Xf, 1.70, 2.38, za, zb, vitrePorte);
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

        // Le flanc de la voiture suivante se dessine devant le bord du
        // soufflet. Poser celui-ci sur les derniers centimètres visibles.
        if (detail) {
          quadFlanc(c,Xf,.72,.76,d0,d1,'rgba(204,199,177,.26)');
          if(aQuai)quadFlanc(c,Xf,2.9,2.96,d0,d1,'rgba(255,244,215,.36)');
          for (var trace=0;trace<3;trace++){
            var dTrace=d0+1.9+trace*5.3+(k%3)*.51;
            quadFlanc(c,Xf,.77,.84+trace*.033,dTrace,dTrace+.85,'rgba(31,30,27,.21)');
          }
          refletsCaisse(c,Xf,d0,d1);
        }
        if (k < VOITURES - 1) {
          quadFlanc(c, Xf, BAS_RAME, HAUT_RAME, d1-0.55, d1, gris(16,19,24,lv));
          if (detail) {
            quadFlanc(c,Xf,BAS_RAME,HAUT_RAME,d1-.63,d1-.55,gris(162,170,170,lv));
            quadFlanc(c,Xf,2.65,2.75,d1-.55,d1,'#34393b');
            quadFlanc(c,Xf,.83,.94,d1-.55,d1,'#6a7274');
            quadFlanc(c,Xf,.72,2.96,d1-.07,d1,'#929795');
            for (var pli = 1; pli <= 3; pli++) {
              var joint = d1 - pli * 0.14;
              quadFlanc(c, Xf, BAS_RAME+.18, HAUT_RAME-.12, joint-.06, joint, gris(75,84,93,lv));
            }
          }
        }
        c.restore();
      }

      if (dN <= .6) return;
      c.save();
      if (ouvrirVue(c,dN)) {
        if (dN > PRES) nezRame(c, axe, dN, eclat(dN,croise.z), liv);
        feuxCroisement(c,dN,t,reduit);
      }
      c.restore();
    }

    function quadFlanc(c, X, Ybas, Yhaut, d1, d2, couleur) {
      if (d2 < PRES + 0.02) return;
      if (d1 < PRES) d1 = PRES;
      if (d2 <= d1) return;
      var a=px(X,d1),b=px(X,d2);
      if ((a< -12 && b< -12)||(a>L+12 && b>L+12))return;
      c.fillStyle=couleur;c.beginPath();
      c.moveTo(a,py(Ybas,d1));c.lineTo(a,py(Yhaut,d1));
      c.lineTo(b,py(Yhaut,d2));c.lineTo(b,py(Ybas,d2));c.fill();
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
      var feux = [[axe - 0.86, 0.92], [axe + 0.86, 0.92], [axe, 2.92]];
      for (var i = 0; i < 3; i++) {
        var sx = px(feux[i][0], d), sy = py(feux[i][1], d);
        var g = c.createRadialGradient(sx, sy, 0, sx, sy, r * 4.5);
        g.addColorStop(0, 'rgba(' + t.halo + ',' + a + ')');
        g.addColorStop(0.3, 'rgba(' + t.halo + ',' + (a * 0.46) + ')');
        g.addColorStop(1, 'rgba(' + t.halo + ',0)');
        c.fillStyle = g;
        c.beginPath(); c.arc(sx, sy, r * 4.5, 0, 6.2832); c.fill();
        c.fillStyle = t.feu;
        c.beginPath(); c.arc(sx, sy, i === 2 ? r*0.68 : r, 0, 6.2832); c.fill();
        if (!reduit && r > 2.5) {
          c.fillStyle = 'rgba(248,252,255,.92)';
          c.beginPath(); c.arc(sx, sy, r * (i === 2 ? .33 : .59), 0, 6.2832); c.fill();
        }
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
    // Les deux annonces restent en amont de la limitation. Avancer de
    // quelques mètres celles qui tomberaient sur une porte ou une plaque.
    function annonceLibre(z) {
      var porte = Math.round(z / PAS_SECOURS)*PAS_SECOURS;
      if (porte % PAS_PK === 0) porte += 10;
      while (Math.abs(z - Math.round(z/PAS_PK)*PAS_PK)<4 || Math.abs(z-porte)<4) z--;
      return z;
    }

    function dessinerLimitation(c, a, d) {
      var X = XD-.54;
      if (d <= PRES*2 || horsCouloirLarge(px(X-.53,d),px(XD,d),d)) return;
      var l = Math.max(lumiere(d,0),.45);
      if (d < 32) plaqueFace(c,XD-.26,1.88,2.02,d,.26,gris(85,94,105,l),1);
      panneauChiffre(c, String(a.limite), X, 1.95, d, l);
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
    var Y_NOM = HQ + 1.74;       /* le haut des lettres, au-dessus du quai */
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

      hauteur = Math.min(hauteur, 680 / m.total);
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
        var x1=px(Xmur,d1);
        if (x1<0 || x0>L || w100<=0) continue;
        c.save();
        c.transform(
          (x1 - x0) / w100, (py(Yhaut, d1) - y0) / w100,
          0, (py(Yhaut - hauteur, d0) - y0) / 100,
          x0, y0);
        c.fillText(texte.charAt(k), 0, 0);
        c.restore();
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
       l'annonce. Les portes sont espacées de 310 m. Tous les
       3 100 m, décaler la porte de 10 m pour laisser libre le PK exact. */
    var PAS_SECOURS = 310;

    // Les repères du mur droit sont déjà classés du plus loin au plus
    // proche. Intercaler les voitures sans refaire le tri ni repeindre
    // le panneau (son halo est translucide).
    var reperesEnAttente=[], prochainRepere=0;
    function repereTunnel(c,z,d,dessin,objet){
      if(!croise || z>=croise.z+LONG_RAME || (aVue && z>=aVue.pos-DEPART_QUAI)){
        dessin(c,objet,d);return;
      }
      reperesEnAttente.push(z,dessin,objet);
    }
    function dessinerReperesEnAttente(c,seuil){
      var t=reperesEnAttente;
      while(prochainRepere<t.length && t[prochainRepere]>=seuil){
        var z=t[prochainRepere],dessin=t[prochainRepere+1];
        dessin(c,t[prochainRepere+2],z-x);
        prochainRepere+=3;
      }
    }
    function dessinerReperesTunnel(c, dMin, dMax) {
      reperesEnAttente.length=0;prochainRepere=0;
      // Fusion du fond vers la cabine, sans tri ni allocation par image.
      var fin = x + Math.min(portee, dMax), debut = x + Math.max(PRES, dMin);
      var pk = (Math.ceil(fin/PAS_PK)-1)*PAS_PK;
      var porte = (Math.ceil(fin/PAS_SECOURS)-1)*PAS_SECOURS;
      var a = arrets[cible], limite = mode === 'precision' && a && a.limite;
      var loin = limite ? annonceLibre(a.pos-232) : -Infinity;
      var pres = limite ? annonceLibre(a.pos-262) : -Infinity;
      var signal = loin, i = lampes.length-1;
      while (true) {
        var issue = porte % PAS_PK === 0 ? porte+10 : porte;
        var lampe = lampes[i], zl = lampe ? lampe.z : -Infinity;
        var z = Math.max(pk,issue,signal,zl);
        if (z < debut) break;
        var d = z-x;
        if (z === zl) {
          i--;
          if (d > portee*1.6 || d >= dMax || quaiA(z) || quaiA(z+.92)) continue;
          if (lampe.cote > 0) {
            var p = Math.round(z/PAS_SECOURS)*PAS_SECOURS;
            if (p % PAS_PK === 0) p += 10;
            if (Math.abs(z-p)<3 || Math.abs(z-pres)<3 || Math.abs(z-loin)<3) continue;
          }
          if(lampe.cote>0)repereTunnel(c,z,d,dessinerLampe,lampe);
          else dessinerLampe(c,lampe,d);
        } else if (z === signal) {
          signal = z === loin ? pres : -Infinity;
          if (z < fin && !quaiA(z)) repereTunnel(c,z,d,dessinerLimitation,a);
        } else if (z === pk) {
          repereTunnel(c,z,d,dessinerPK,z);
          pk -= PAS_PK;
        } else {
          if (z < fin) repereTunnel(c,z,d,dessinerSecours,z);
          porte -= PAS_SECOURS;
        }
      }
    }

    function dessinerSecours(c, z, d) {
      if (d < 3 || quaiA(z)) return;
      if (horsCouloirLarge(px(XD - 0.97, d), px(XD, d), d)) return;
      if (aVue && z > aVue.pos - DEPART_QUAI - 3) return;
      var l = Math.max(lumiere(d, 0), 0.08);

      /* l'encadrement et le vantail, dans le plan du piédroit */
      var Xp = XD-.14;
      // Feuillure, dormant, joints et seuil en acier.
      plaque(c,XD,.02,2.29,d,.74,gris(20,25,32,l),l);
      plaque(c,Xp,.06,2.24,d,.65,gris(143,157,164,l),l);
      plaque(c,Xp,.10,2.19,d,.59,gris(22,32,41,l),l);
      plaque(c,Xp,.14,2.14,d,.54,gris(60,79,85,l),l);
      if (d<28) {
        face(c,[[XD,.02,d-.74],[Xp,.06,d-.65],[Xp,2.24,d-.65],[XD,2.29,d-.74]],gris(72,86,99,l));
        plaque(c,Xp,.16,.41,d,.52,gris(105,119,124,l),l);
        plaque(c,Xp,1.34,1.96,d,.28,gris(157,171,172,l),l);
        plaque(c,Xp,1.39,1.91,d,.22,gris(21,40,47,l),l);
        plaque(c,Xp,1.72,1.9,d,.21,gris(51,99,102,l),l);
        plaque(c,Xp,.96,1.14,d,.47,gris(26,35,43,l),l);
        plaque(c,Xp-.05,1.04,1.12,d,.43,gris(237,188,82,l),l);
        for (var i=0;i<3;i++) plaque(c,Xp-.02,.35+i*.72,.51+i*.72,d-.55,.046,gris(193,204,210,l),l);
        face(c,[[XD,.05,d-.74],[XD-.41,.05,d-.74],[XD-.41,.05,d+.74],[XD,.05,d+.74]],gris(116,128,140,l));
      }

      var Xb = XD - 0.49, Yb = 2.36;
      var sxb = px(Xb, d), syb = py(Yb, d);
      var rb = Math.max(2.2, (f / d) * 0.42);
      var hg = c.createRadialGradient(sxb, syb, 0, sxb, syb, rb);
      hg.addColorStop(0, 'rgba(52,224,126,.52)');
      hg.addColorStop(0.35, 'rgba(46,200,112,.22)');
      hg.addColorStop(1, 'rgba(40,180,100,0)');
      c.fillStyle = hg;
      c.beginPath(); c.arc(sxb, syb, rb, 0, 6.2832); c.fill();

      panneauSortie(c, Xb, Yb, d, 1, 1.08);
    }

    function dessinerPK(c, z, d) {
      if (d < 3.5 || quaiA(z)) return;
      if (horsCouloirLarge(px(XD - 0.94, d), px(XD, d), d)) return;
      /* Ni au-delà de la bouche d'une station en vue : la plaque est
         sur le piédroit du tunnel, et le tunnel s'arrête là. Elle se
         poserait sinon par-dessus le quai, à travers le mur. */
      if (aVue && z > aVue.pos - DEPART_QUAI - 3) return;
      var l = Math.max(lumiere(d, 0), 0.10);

      /* De face, elle aussi, et pour la même raison que le repère :
         dans le plan du piédroit, une plaque est vue en fuite et son
         chiffre s'écrase. Elle avance de trente centimètres sur la
         paroi — assez pour se tourner vers nous, pas assez pour
         empiéter sur quoi que ce soit : le gabarit de la rame
         s'arrête un mètre plus loin.

         Une console la relie au mur. Sans elle, la plaque flotte, et
         une plaque qui flotte est pire qu'une plaque illisible. */
      // Plaque sous la ligne de vue, flèche au-dessus, même en courbe.
      var Xpk = XD - .49;
      var clair = Math.max(.55,l);
      plaque(c,Xpk,1.340,1.590,d+.14,.14,gris(88,97,105,l),l);
      plaqueFace(c,Xpk,1.150,1.940,d,.445,gris(68,79,93,clair),1);
      plaqueFace(c,Xpk,1.190,1.910,d,.415,gris(206,216,222,clair),1);
      plaqueFace(c,Xpk,1.230,1.680,d,.38,'#101d2c',1);
      plaqueFace(c,Xpk,1.680,1.880,d,.38,gris(245,198,103,clair),1);
      texteFace(c,'PK',Xpk,1.780,d,.18,'#152131');
      texteFace(c,(z/1000).toFixed(1).replace('.',','),Xpk,1.450,d,H_PK,gris(245,249,250,clair));
      if (d<18) {
        for (var q=-1;q<=1;q+=2) {
          plaqueFace(c,Xpk+q*.31,1.747,1.803,d,.028,'#485360',1);
        }
      }
    }

    function panneauChiffre(c, texte, X, Y, d, l) {
      var k = f / d;
      var sx = px(X, d), sy = py(Y, d);
      /* Un mètre et demi de diamètre : plus grand qu'un vrai panneau de
         tunnel, et c'est délibéré. Au champ de vision d'un pare-brise,
         un disque de soixante centimètres est illisible à quarante
         mètres — donc illisible à l'instant où il servirait. */
      var r = k * 0.48;
      c.save();
      c.beginPath(); c.arc(sx, sy, r, 0, 6.2832);
      c.fillStyle = gris(252, 252, 252, l); c.fill();
      c.lineWidth = Math.max(1, r * 0.18);
      c.strokeStyle = gris(214, 69, 65, l); c.stroke();
      c.fillStyle = gris(20, 26, 34, l);
      if (r < 5) { c.restore(); return; }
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
       disparaît totalement à quai. Les deux transitions suivent une
       courbe douce sur les 30 m avant l'entrée et les 16 m avant la sortie. */

    function partStation() {
      var a = aVue;
      if (!a) return 0;
      var bouche = (a.pos - DEPART_QUAI) - x;   /* l'entrée du quai, devant nous */
      var reste = (a.pos + MARGE_NEZ) - x;          /* le quai qu'il reste devant nous */
      var t = Math.max(0, Math.min(1, 1 - bouche / 30, reste / 16));
      return t * t * (3 - 2 * t);
    }

    function mouchetis(c) {
      var force = FORCE_MOUCHETIS * (1 - partStation());
      if (force <= 0) return;
      if (!grainTuile) grainTuile = fabriquerGrain();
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
      // Garder brièvement la lumière du quai à la sortie, avec les mêmes
      // dégradés que le faisceau des phares.
      var station=partStation();
      if (!Reglages.mouvementReduit()) station=.65*station+.35*adaptation;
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
      if (station < 1) {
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
      if (Reglages.mouvementReduit() || (v<.4 && !tangage)) return null;
      var t = horlogeImage, r = ratio();
      var amp = Math.min(1, v / 14) * r;
      return {
        // La cabine s'incline dans le sens de la courbe réelle.
        roulis: courbeCos*amp*amp*.005,
        dx: (Math.sin(t * 11.3) * 0.55 + Math.sin(t * 17.9) * 0.3) * amp
            + courbeCos * 1.35 * amp,
        dy: tangage*Math.min(2*r,H*.0036) + (Math.sin(t * 13.1) * 0.42 + Math.sin(t * 23.7) * 0.2) * amp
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

    // Joint du pare-brise et montant métallique, sans calque plein écran.
    function dessinerMontant(c) {
      var e = Math.max(4, Math.min(H * 0.035, L * 0.038));
      var r = e * 1.65;
      c.save();
      c.beginPath();
      c.moveTo(r,0);
      c.arcTo(L,0,L,H,r);
      c.arcTo(L,H,0,H,r);
      c.arcTo(0,H,0,0,r);
      c.arcTo(0,0,L,0,r);
      c.closePath();
      c.lineWidth = 2*e; c.strokeStyle = '#090f16'; c.stroke();
      c.lineWidth = 1.59*e; c.strokeStyle = gris(86,101,115,0.62+0.38*partStation()); c.stroke();
      c.lineWidth = 1.34*e; c.strokeStyle = '#1c2733'; c.stroke();
      c.lineWidth = 0.68*e; c.strokeStyle = '#101823'; c.stroke();
      // Balai au repos, en retrait de la voie et des signaux.
      c.translate(L*0.89,H-e*0.67);
      c.scale(Math.min(e,L/34),Math.min(e,L/34));
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(0,0); c.lineTo(-2.2,-1.13); c.lineTo(-4.3,-1.36);
      c.moveTo(-1.85,-1.18); c.lineTo(-6.9,-1.56);
      c.strokeStyle = '#080f18'; c.lineWidth = 0.29; c.stroke();
      c.strokeStyle = '#485563'; c.lineWidth = 0.082; c.stroke();
      c.beginPath(); c.arc(0,0,0.44,0,Math.PI*2);
      c.fillStyle = '#0a1119'; c.fill(); c.stroke();
      c.restore();

      // Reflet mat du bandeau lumineux, bord haut de la vitre uniquement.
      if (!Reglages.mouvementReduit() && adaptation>.015) {
        c.save();
        c.globalAlpha*=adaptation;
        c.fillStyle='rgba(255,244,215,.075)';
        for (var cote=-1;cote<=1;cote+=2) {
          var bord=cote<0?0:L;
          c.beginPath(); c.moveTo(bord-cote*e*1.6,e*1.2);
          c.lineTo(bord-cote*L*.23,e*1.2);
          c.lineTo(bord-cote*L*.19,e*1.55);
          c.lineTo(bord-cote*e*2.7,e*1.83); c.fill();
        }
        c.restore();
      }
      // Une seule montée puis extinction, sans effet pulsé des fenêtres.
      if (!croise || Reglages.mouvementReduit()) return;
      var d = croise.z - x;
      var a = borne((18 - d) / 17,0,1) * borne((d + LONG_RAME) / 14,0,1);
      if (!a || (d > PRES && horsCouloirLarge(px(-ENTREVOIE-.86,d),px(-ENTREVOIE+.86,d),d))) return;
      var rgb = '226,225,218';
      var g = c.createLinearGradient(0,0,L*0.22,0);
      g.addColorStop(0,'rgba(' + rgb + ',' + (0.32*a) + ')');
      g.addColorStop(0.35,'rgba(' + rgb + ',' + (0.085*a) + ')');
      g.addColorStop(1,'rgba(' + rgb + ',0)');
      c.fillStyle = g;
      c.fillRect(0,0,L*0.22,H);
    }

    function ouverturePortes() {
      if (portes==='fermees') return 0;
      if (portes==='ouvertes'||portes==='avertissement') return 1;
      var p=borne(portesT/PORTES_DUREE,0,1);
      p=p*p*(3-2*p);
      return portes==='ouverture'?p:1-p;
    }

    // Vue arrière indépendante du statut d'arrêt. Le quai reste visible
    // tant que l'arrière de la rame n'en est pas sorti.
    var miroir=null, etatMiroir={};
    function retroviseur(c) {
      var r=Reglages.courant();
      if (!r.retroviseur) return;
      var reduit=Reglages.mouvementReduit(), a=null;
      for(var i=cible;i>=Math.max(0,cible-1);i--){
        var gare=arrets[i];
        if(gare && x>=gare.pos-DEPART_QUAI && x<gare.pos+MARGE_NEZ+LONG_RAME){
          a=gare;break;
        }
      }
      var phase=Math.round(ouverturePortes()*(reduit?1:24));
      if (!miroir) {
        miroir=document.createElement('canvas');
        miroir.width=440; miroir.height=208;
      }
      var m=etatMiroir;
      // En mouvement réduit, deux décors fixes, sans défilement dans la vitre.
      var position=reduit?(a && x<=a.pos+MARGE_NEZ?a.pos:0):x;
      if(reduit && a && x>a.pos+MARGE_NEZ)a=null;
      var mobile=m.position!==position && (horlogeImage-m.t>=1/24 || !v || horlogeImage<m.t);
      if (mobile || m.a!==a || m.phase!==phase || m.voy!==r.voyageurs || m.portes!==portes || m.reduit!==reduit) {
        m.a=a;m.phase=phase;m.voy=r.voyageurs;m.portes=portes;m.reduit=reduit;
        m.position=position;m.t=horlogeImage;
        vueArriere(miroir.getContext('2d'),a,phase/(reduit?1:24),r.voyageurs,position);
      }
      var w=Math.min(L*.31,H*.49,235*ratio());
      c.drawImage(miroir,L*.036,H*.055,w,w*208/440);
    }
    // Sur le quai de droite, les profondeurs sont inversées dans le miroir.
    // Les objets et les voyageurs sont peints dans le même ordre de distance.
    function quaiMiroir(g,a,position,voyageurs){
      function rectangle(col,x,y,w,h){g.fillStyle=col;g.fillRect(x,y,w,h);}
      function personne(pose,tenue,X,sens){
        var pers=portrait(pose,tenue);
        g.save();g.translate(X,0);g.scale(sens,1);
        g.drawImage(pers.image,0,0,96,184,-36,-183,96,184);
        g.translate(pers.x,pers.y);g.rotate(pers.inclinaison);
        g.drawImage(pers.image,0,184,96,60,-32,-41,96,60);
        g.restore();
      }
      var meubles=a.droite;
      for(var i=meubles.length-1;i>=0;i--){
        var obj=meubles[i],type=obj.type;
        var d=position-obj.z;
        if(d<1.6 || d>55)continue;
        var lat;
        switch(type){
          case 'banc':case 'bancOccupe':lat=3.12;break;
          case 'pilier':lat=3.34;break;
          case 'bac':case 'boissons':case 'plan':case 'tickets':case 'appel':lat=3.54;break;
          case 'afficheur':lat=1.6;break;
          case 'panneau':case 'panneauProche':case 'duo':case 'attente':
            if(!voyageurs||d>37)continue;
            lat=type==='panneau'?2.36:type==='duo'?1.26:.77;break;
          default:continue;
        }
        var e=398/d,u=269+lat*e,sol=91+1.54*e;
        if(u-1.5*e>429)continue;
        var tenue=(a.style.variante+a.index+i)%3;
        g.save();g.translate(u,sol);g.scale(e/100,e/100);
        g.globalAlpha*=borne(Math.min((d-1.6)/1.8,(55-d)/10),0,1);
        if(type!=='afficheur'){
          g.fillStyle='rgba(20,30,40,.35)';g.beginPath();g.ellipse(0,0,49,7,0,0,Math.PI*2);g.fill();
        }
        switch(type){
          case 'pilier':
            rectangle('#4a5a64',-25,-280,52,280);
            rectangle('#d1d1c5',-15,-278,40,265);
            rectangle(a.style.teinte,-25,-184,52,82);
            rectangle('#253748',-26,-22,54,22);
            break;
          case 'banc':case 'bancOccupe':
            rectangle('#374858',-36,-44,12,44);rectangle('#374858',38,-45,10,44);
            rectangle('#694936',20,-103,34,62);
            rectangle('#cf9d68',26,-101,28,21);rectangle('#b78756',26,-74,28,19);
            rectangle('#714732',-48,-46,103,10);rectangle('#d4a675',-48,-55,103,11);
            if(type==='bancOccupe' && voyageurs && d<37)personne(0,tenue,-4,-1);
            break;
          case 'afficheur':
            g.translate(0,-29);
            rectangle('#394552',-80,-290,8,45);rectangle('#394552',74,-290,8,45);
            rectangle('#122333',-117,-255,234,61);
            rectangle(a.style.teinte,-108,-246,34,34);
            rectangle('#ecf3f5',-64,-242,139,8);
            rectangle('#f0b858',34,-219,61,9);
            break;
          case 'duo':personne(1,tenue,0,1);personne(2,(tenue+1)%3,112,-1);break;
          case 'attente':personne(3,tenue,0,-1);break;
          case 'panneau':case 'panneauProche':personne(4,tenue,0,-1);break;
          default:
            var image=imageMobilier(type,a.style);
            rectangle('#394b5a',-image.width*.55,-image.height,image.width*.25,image.height);
            g.drawImage(image,-image.width*.36,-image.height,image.width*.86,image.height);
        }
        g.restore();
      }
    }

    function vueArriere(g,a,p,voyageurs,position) {
      function rect(col,x,y,w,h){ g.fillStyle=col; g.fillRect(x,y,w,h); }
      // Les rails et la bordure convergent au même point de fuite.
      function pan(col,u,y,v,b) {
        g.fillStyle=col;g.beginPath();g.moveTo(u,y);g.lineTo(v,b);
        g.lineTo(269+(v-269)*.055,91+(b-91)*.055);
        g.lineTo(269+(u-269)*.055,91+(y-91)*.055);g.fill();
      }
      function cadre(m,r,col) {
        g.beginPath();
        if(g.roundRect)g.roundRect(m,m,440-2*m,208-2*m,r);
        else g.rect(m,m,440-2*m,208-2*m);
        g.fillStyle=col;g.fill();
      }
      g.save();g.clearRect(0,0,440,208);
      cadre(0,25,'#101722');cadre(4,22,'#697886');cadre(7,20,'#162331');
      cadre(12,16,'#101824');g.clip();
      var decalage=a?position-a.pos:0;
      var debut=a?Math.max(0,decalage-MARGE_NEZ):LONG_RAME;
      var fin=a?Math.min(LONG_RAME,decalage+DEPART_QUAI):0;
      function echelle(d){return 4.5/(4.5+d);}
      function sectionArriere(d){
        var k=echelle(d);
        // Même ouverture cintrée que celle aperçue depuis la cabine.
        g.save();g.translate(269,91);g.scale(k,k);
        g.moveTo(-362,184);g.lineTo(-362,-51);
        g.bezierCurveTo(-348,-234,174,-238,192,-48);
        g.lineTo(192,134);g.lineTo(-84,151);g.closePath();
        g.restore();
      }
      // Le mur du tunnel longe la rame. À profondeur égale, il est
      // beaucoup plus près de la caméra que le mur du fond d'un quai.
      if(debut>0 || fin<LONG_RAME){
        pan('#293644',250,96,460,-210);
        pan('#414c56',460,-210,460,740);
        pan('#15212d',-76,245,460,740);
        // La banquette technique et l'ombre de la caisse délimitent
        // l'espace étroit entre la rame et le pied de la paroi.
        pan('#0b1520',-76,245,156,245);
        pan('#28343f',460,323,460,740);
        pan('#53616a',460,320,214,320);
        pan('#394754',460,327,251,327);
        pan('#1e2935',214,320,214,434);
        pan('#839091',214,320,226,320);
        for(var d=position%ECART_VOUSSOIR;d<LONG_RAME;d+=ECART_VOUSSOIR){
          var k=4.5/Math.max(.7,d),u=269+47*k;
          g.beginPath();g.moveTo(u,91+56*k);g.lineTo(u,91-73*k);
          g.quadraticCurveTo(u,91-160*k,269-214*k,91-160*k);
          g.strokeStyle='#202e3a';g.lineWidth=7*k;g.stroke();
          g.strokeStyle='#657480';g.lineWidth=1.6*k;g.stroke();
        }
        // Faisceaux et supports fixés au mur.
        for(var i=0;i<3;i++){
          var y=129+37*i;
          pan('#101923',461,y,461,y+19);
          pan('#72818b',461,y,461,y+4);
        }
        for(var d=position%6;d<LONG_RAME;d+=6){
          var k=4.5/Math.max(.7,d);
          rect('#1a2631',269+41*k,91+5*k,6*k,32*k);
          rect('#78858a',269+41*k,91+5*k,2*k,32*k);
        }
        for(var d=(position+6)%(2*LAMPE_ECART_M);d<LONG_RAME;d+=2*LAMPE_ECART_M){
          var k=4.5/Math.max(.7,d),u=269+46*k,y=91-39*k;
          g.drawImage(tache('retro','rgba(255,230,173,.44)','rgba(255,230,173,0)'),u-36*k,y-49*k,78*k,98*k);
          rect('#192532',u-4*k,y-8*k,12*k,16*k);
          rect('#f6dfb4',u-2*k,y-5*k,8*k,10*k);
        }
      }
      if(a){
        // La bouche du tunnel découpe le quai depuis le point de fuite.
        g.save();g.beginPath();sectionArriere(debut);sectionArriere(fin);g.clip('evenodd');
        rect('#566374',0,0,440,208);
        pan('#d4d7cf',246,90,480,-25);
        pan('#ece3cf',463,-41,463,221);
        pan(a.style.teinte,463,35,463,55);
        pan('#9a9d9a',-70,246,519,246);
        pan('#243543',-9,189,469,220);
        pan('#b8b8ae',-55,267,518,201);
        pan('#ffd174',-30,262,26,262);
        pan('#fff4cd',360,-56,383,-56);
        pan('#d0d4cc',-83,240,-53,240);
        pan('#323f49',-124,249,-83,249);
        pan('rgba(42,49,60,.19)',12,267,59,267);
        pan('#768084',463,211,463,221);
        for(var d=decalage+DEPART_QUAI;d>=debut;d-=3.5){
          var y=91+106*echelle(d);
          rect('rgba(30,46,54,.22)',269-(y-91)*1.46,y,310,1);
        }
        quaiMiroir(g,a,position,voyageurs);
        g.restore();
        var bord=debut>0?debut:fin;
        if(bord>0 && bord<LONG_RAME){
          var e=echelle(bord);
          g.beginPath();sectionArriere(bord);
          g.strokeStyle='#263340';g.lineWidth=15*e;g.stroke();
          g.strokeStyle='#71818c';g.lineWidth=6*e;g.stroke();
          g.strokeStyle='#9ca4a7';g.lineWidth=1.8*e;g.stroke();
        }
      }
      // Caisse argentée, baies et doubles vantaux en perspective.
      pan('#b5bec2',-32,-64,-32,211);
      pan('#243443',-32,-17,-32,108);
      pan('#276282',-32,116,-32,146);
      pan('#34404c',-32,171,-32,211);
      for(var i=6;i>=0;i--){
        var k=Math.pow(.552,i);
        g.save();g.translate(269,91);g.scale(k,k);
        // Plan latéral projeté par tranches depuis le point de fuite.
        function baie(col,x1,x2,y1,y2) {
          g.fillStyle=col;g.beginPath();
          g.moveTo(x1,-x1*y1);g.lineTo(x2,-x2*y1);
          g.lineTo(x2,-x2*y2);g.lineTo(x1,-x1*y2);g.closePath();g.fill();
        }
        baie('#52636d',-276,-248,-.36,.055);
        baie('#d1d7d2',-167,-150,-.36,.055);
        baie('#182b35',-242,-173,-.61,.297);
        baie('#efdfbf',-239,-176,-.57,.196);
        baie('#626c72',-239,-176,-.34,-.033);
        baie('#363f45',-213,-209,-.35,-.03);
        baie('#889392',-239,-176,.021,.12);
        baie('#40505e',-239,-176,.088,.153);
        baie('#e5b951',-232,-230,-.55,.18);
        baie('#e5b951',-190,-188,-.55,.18);
        baie('#fffbe5',-239,-176,-.51,-.47);
        baie('#504f50',-239,-176,.196,.275);
        for(var s=-1;s<=1;s+=2){
          var u=s<0?-241:-207+29*p,b=s<0?-208-29*p:-174;
          baie('#dce2e0',u,b,-.60,.28);
          baie('#384958',u+.7,b-.7,-.43,.04);
          baie('#70818d',u+1,b-1,-.38,-.31);
          baie('#39464e',u+.3,b-.3,.226,.25);
          baie('#286686',u,b,.083,.183);
          baie('#212e39',u,u+.9,-.60,.28);
        }
        baie(portes==='avertissement'?'#ffb438':'#e6f4e3',-217,-198,-.649,-.616);
        g.restore();
      }
      var obscurite=1-Math.max(0,Math.min(1,(fin-debut)/8,1-debut/15));
      if(obscurite>0){
        g.fillStyle='rgba(5,12,22,'+(.45*obscurite)+')';
        g.beginPath();g.moveTo(-32,-64);g.lineTo(269,91);g.lineTo(-32,211);g.fill();
      }
      var l=g.createLinearGradient(0,0,80,208);
      l.addColorStop(0,'rgba(239,249,255,.3)');l.addColorStop(.55,'rgba(230,245,255,0)');
      l.addColorStop(1,'rgba(14,32,49,.24)');rect(l,0,0,440,208);
      g.restore();
    }

    function refletsCabine(c) {
      if (Reglages.mouvementReduit()) return;
      var tunnel=1-partStation(), force=0;
      if(tunnel>.01)for(var j=0;j<lampes.length;j++){
        var lampe=lampes[j],d=lampe.z-x;
        if(d>12)break;
        if(d< -7 || quaiA(lampe.z))continue;
        force=Math.max(force,1-Math.abs(d-2)/10);
      }
      if(tunnel<.01)return;
      c.save();
      c.globalAlpha=tunnel*(.055+.055*force);
      var e=Math.min(H,L)*.001;
      c.translate(L*.36,H*.925);c.scale(e,-e);
      c.fillStyle='#ffe1a0';
      for(var k=0;k<11;k++)c.fillRect(k*10,k*k*.19,5,k%5?7:13);
      c.fillStyle='#b9ded5';c.fillRect(130,6,36,7);c.fillRect(176,6,28,7);
      c.restore();
      if(force>0){
        c.save();c.globalAlpha=.12*force*force*tunnel;c.fillStyle='#f9e3b8';
        c.fillRect(L*.07,H*.014,L*.86,H*.007);c.restore();
      }
    }

    function dessinerCabineVue() {
      var c = ctx;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.fillStyle = '#05070A';
      c.fillRect(0, 0, L, H);

      var s = secousse();
      if (s) {
        c.save(); c.translate(cx+s.dx,cy+s.dy);
        c.rotate(s.roulis); c.translate(-cx,-cy);
      }
      dessinerTunnel(c);
      if (s) c.restore();

      lumiereDeLImage(c);
      if (!Reglages.mouvementReduit()) dessinerVitesse(c);
      dessinerMontant(c);
      refletsCabine(c);
      retroviseur(c);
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

    // Le tracé reste sur son canevas tant que les données et le repère
    // n'ont pas changé d'un quart de pixel. Pas de deuxième plan en mémoire.
    var dernierPlan = {};
    function dessinerPlan() {
      var c = pctx;
      var g = geometriePlan();
      var r = g.r, n = arrets.length;
      var avance = positionFractionnaire(), encre = encrePlan(), p = dernierPlan;
      if (p.arrets === arrets && p.pl === g.PL && p.ph === g.PH && p.r === r &&
          p.encre === encre && p.cible === cible && p.quai === iQuai &&
          Math.abs(planDefile-p.defile) < .24 && Math.abs(avance-p.avance)*g.ecart < .24) return;
      p.arrets=arrets; p.pl=g.PL; p.ph=g.PH; p.r=r; p.encre=encre;
      p.cible=cible; p.quai=iQuai; p.defile=planDefile; p.avance=avance;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, g.PL, g.PH);

      var l = Reseau.ligne(ligneIdx);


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
          c.fillText(nomSurPlan(c, a, g.PL - g.axe - 20 * r), 0, 0);
        } else {
          c.translate(ax, ay - 13 * r);
          c.rotate(-Math.PI / 2);
          c.fillText(nomSurPlan(c, a, g.axe - 15 * r), 0, 0);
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

    function nomSurPlan(c,a,largeur) {
      if (a.largeurNom !== largeur || a.policeNom !== c.font || a.nomEntier !== a.nom) {
        a.nomEntier=a.nom; a.largeurNom=largeur; a.policeNom=c.font;
        a.nomCourt=couper(c,a.nom,largeur);
      }
      return a.nomCourt;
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

    var prochainQuai=0,dernierEtat='',derniersPhares=-1;
    function dessiner() {
      // À l'arrêt, seule la vie du quai demande encore des images.
      // Les commandes, la simulation et les annonces gardent leur cadence.
      var calme=iQuai>=0 && !v && !tangage && !doigtManip &&
        portes!=='ouverture' && portes!=='fermeture' &&
        (!croise || croise.z-x>portee+14);
      if(!calme || prochainQuai<=horlogeImage || dernierEtat!==portes || derniersPhares!==phares){
        dessinerCabineVue();
        prochainQuai=horlogeImage+(calme?(Reglages.mouvementReduit() ? .1:1/30):0);
        dernierEtat=portes;derniersPhares=phares;
      }
      dessinerPlan();
      majPlanTexte(false);
    }

    /* « arreter » veut dire « fais taire », pas « meurs » : on l'appelle
       aussi quand la page passe en arrière-plan ou quand un panneau
       s'ouvre, et le jeu reste utilisable tel quel. */
    function arreter() {
      prochainQuai=0;
      Son.finSonnerie();
      Son.libererSalle();
      if (sons) { sons.arreter(); sons = null; }
      if (bruitCroise) { bruitCroise.arreter(); bruitCroise = null; }
      doigtManip = false;
      enSommeil = true;
      /* Une annonce qui continue alors que l'onglet est passé derrière, ou
         qu'un panneau s'est ouvert, parle dans le vide. */
      taireAnnonces();
    }

    function reprendre() {
      if (enSommeil && portes === 'avertissement') Son.sonnerie(PORTES_AVERTISSEMENT-portesT);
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
    reglages: ['rame','station'],
    vignette: vignette,
    creer: creer
  };
})(window);
