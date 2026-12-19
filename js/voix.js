/* voix.js — les annonces de station, dites à voix haute.

   La synthèse vocale du navigateur (speechSynthesis) lit du TEXTE, pas des
   enregistrements. C'est tout l'intérêt ici : elle sait donc prononcer
   « Fontaine-aux-Cerfs » comme elle saura prononcer le nom que quelqu'un
   vient d'inventer dans l'éditeur de réseau. Un jeu d'annonces
   pré-enregistrées n'aurait su dire que les vingt stations livrées, et
   aurait rendu muet exactement ce que l'application cherche à encourager :
   renommer le réseau.

   La structure et les contournements viennent de voix.js de Com'On, qui
   avait déjà rencontré les trois pièges de WebKit :

   1. un speak() lancé juste après un cancel() reste muet, et le moteur peut
      rester bloqué. On ne coupe donc que s'il y a vraiment quelque chose en
      cours, et on laisse passer un instant avant de reparler ;
   2. la parole doit avoir été amorcée par un vrai geste de la personne. Ici
      les annonces partent toutes seules, en cours de trajet : il faut donc
      avoir amorcé la synthèse au premier contact avec la page ;
   3. une voix retenue d'une ancienne liste n'est plus valable ; on la
      retrouve par son identifiant dans la liste du moment.

   ---- La garde que Com'On n'a pas, et pourquoi elle est ici ----

   « La synthèse vocale est locale » est une approximation. Chrome expose
   aussi des voix réseau — les « Google … » — qui envoient le texte à
   prononcer chez Google et renvoient l'audio. Avec une voix pareille, le
   nom de chaque station que l'on traverse sortirait de l'appareil.

   La troisième propriété non négociable de la suite dit le contraire :
   aucune donnée ne sort de l'appareil. On écarte donc toute voix dont le
   navigateur déclare qu'elle n'est pas locale, quitte à n'en trouver
   aucune — auquel cas les annonces parlées sont simplement indisponibles,
   et le réglage le dit. Mieux vaut un carillon qu'une promesse fausse.

   Le drapeau localService manque sur quelques moteurs. On ne peut alors que
   constater qu'il ne dit pas le contraire : on garde la voix, et on ne
   prétend pas en savoir plus. */
(function (global) {
  'use strict';

  var synth = global.speechSynthesis;
  var moteur = !!synth;

  var voix = [];          /* les voix locales en français, les meilleures d'abord */
  var choisie = null;
  var amorcee = false;
  var souhait = false;    /* ce qu'on a demandé, pas ce qui est possible */
  var journal = [];

  /* iPadOS se présente comme un Mac : on le reconnaît au tactile. */
  var webkitMobile = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  function noter(quoi) {
    journal.push(quoi);
    if (journal.length > 6) journal.shift();
  }

  /* Locale, sauf preuve du contraire. Voir l'en-tête : c'est la garde qui
     tient la promesse de la suite, pas une optimisation. */
  function locale(v) { return v.localService !== false; }

  function francaise(v) { return (v.lang || '').slice(0, 2).toLowerCase() === 'fr'; }

  function recharger() {
    if (!moteur) return;
    var liste = [];
    try { liste = synth.getVoices() || []; } catch (e) { liste = []; }
    if (!liste.length) return;             /* pas encore prêtes */

    voix = liste.filter(function (v) { return locale(v) && francaise(v); });

    /* Une voix de la langue exacte de la page passe devant une variante
       régionale, puis on trie par nom pour que le choix soit stable d'une
       visite à l'autre plutôt que dépendant de l'ordre du système. */
    voix.sort(function (a, b) {
      var aa = a.lang === 'fr-FR' ? 0 : 1;
      var bb = b.lang === 'fr-FR' ? 0 : 1;
      if (aa !== bb) return aa - bb;
      return (a.name || '').localeCompare(b.name || '');
    });

    choisie = voix[0] || null;
  }

  if (moteur) {
    recharger();
    try { synth.addEventListener('voiceschanged', recharger); } catch (e) {}
    /* iOS ne déclenche parfois rien : on retente quelques fois, puis on
       cesse — une boucle qui tourne pour rien jusqu'à la fin de la partie
       serait pire que pas d'annonces. */
    var essais = 0;
    var minuteur = setInterval(function () {
      if (voix.length || ++essais > 20) clearInterval(minuteur);
      else recharger();
    }, 300);
  }

  /* Une voix mémorisée peut venir d'une liste périmée : on la retrouve dans
     la liste actuelle, sinon on s'en passe. */
  function valide(v) {
    if (!v || !moteur) return null;
    var actuelles = [];
    try { actuelles = synth.getVoices() || []; } catch (e) { return null; }
    if (actuelles.indexOf(v) >= 0) return v;
    for (var i = 0; i < actuelles.length; i++) {
      if (actuelles[i].voiceURI === v.voiceURI && locale(actuelles[i])) return actuelles[i];
    }
    return null;
  }

  function disponible() { return moteur && voix.length > 0; }

  /* Le souhait et la possibilité sont tenus séparés, et il a fallu s'y
     reprendre : les voix du système arrivent après le chargement de la
     page — Chrome les livre sur « voiceschanged », parfois une seconde
     plus tard. Figer « actif = souhaité ET disponible » au démarrage
     revenait à décider qu'il n'y avait pas de voix avant qu'on ait pu
     les compter, et les annonces ne partaient plus jamais. Tant que le
     réglage se cochait à la main, on ne le voyait pas : à ce moment-là,
     les voix étaient là depuis longtemps. Avec « voix » par défaut, on
     le voit tout de suite. La disponibilité se demande donc au moment
     de parler. */
  function regler(oui) { souhait = !!oui; }

  function enMarche() { return souhait && disponible(); }

  /* À appeler DANS un geste de la personne, une seule fois : une fois la
     synthèse amorcée par un geste, iOS autorise la parole qui viendra
     ensuite toute seule — et ici, toutes les annonces viennent ensuite. */
  function amorcer() {
    if (!moteur || amorcee) return;
    amorcee = true;
    if (!voix.length) recharger();
    try {
      var u = new SpeechSynthesisUtterance(' ');
      u.volume = 0;
      synth.speak(u);
    } catch (e) {}
  }

  function dire(texte) {
    if (!enMarche() || !texte || !moteur) return;
    var v = valide(choisie);
    if (!v) { recharger(); v = valide(choisie); }
    if (!v) return;                        /* plus aucune voix locale : on se tait */

    var u = new SpeechSynthesisUtterance(texte);
    u.voice = v;
    u.lang = v.lang;
    /* Un peu plus lent que la normale, et sans variation de hauteur : une
       annonce de quai se comprend du premier coup ou ne sert à rien. */
    u.rate = 0.95;
    u.pitch = 1;
    u.onerror = function (e) {
      var motif = (e && e.error) || 'inconnue';
      noter((motif === 'interrupted' || motif === 'canceled') ? 'coupé' : 'erreur : ' + motif);
    };
    u.onstart = function () { noter('parle'); };

    /* Safari laisse parfois la synthèse en pause après une interruption. */
    try { if (synth.paused) synth.resume(); } catch (e) {}

    var coupe = false;
    try {
      if (synth.speaking || synth.pending) { synth.cancel(); coupe = true; }
    } catch (e) {}

    var envoyer = function () {
      try { synth.speak(u); } catch (err) { noter('speak refusé'); }
    };

    /* Sur WebKit, reparler trop vite après un cancel() ne produit rien. */
    if (coupe && webkitMobile) setTimeout(envoyer, 130);
    else envoyer();
  }

  function taire() {
    if (!moteur) return;
    try { synth.cancel(); } catch (e) {}
  }

  /* ---- Les phrases ----
     Elles sont fabriquées ici et pas dans le jeu, pour que le jeu n'ait à
     connaître ni la grammaire ni la ponctuation qui fait respirer une
     annonce. La virgule compte : sans elle, « prochaine station Clos
     Mûrier » est dit d'un seul souffle. */

  function listeLignes(lignes) {
    var noms = lignes.map(function (l) { return l.lettre; });
    if (noms.length === 1) return 'la ligne ' + noms[0];
    return 'les lignes ' + noms.slice(0, -1).join(', ') + ' et ' + noms[noms.length - 1];
  }

  function prochaine(nom) { dire('Prochaine station, ' + nom + '.'); }

  function arrivee(nom, correspondances) {
    var phrase = nom + '.';
    if (correspondances && correspondances.length) {
      phrase += ' Correspondance avec ' + listeLignes(correspondances.map(function (c) {
        return c.ligne;
      })) + '.';
    }
    dire(phrase);
  }

  function terminus(nom) { dire(nom + '. Terminus, le trajet est terminé.'); }

  /* De quoi comprendre un appareil qui reste muet, sans le deviner. */
  function diagnostic() {
    var toutes = [];
    try { toutes = (synth && synth.getVoices()) || []; } catch (e) {}
    return {
      moteur: moteur,
      voixEnTout: toutes.length,
      voixFrLocales: voix.length,
      ecarteesCarNonLocales: toutes.filter(function (v) {
        return francaise(v) && !locale(v);
      }).map(function (v) { return v.name; }),
      choisie: choisie ? (choisie.name + ' (' + choisie.lang + ')') : 'aucune',
      souhait: souhait,
      actif: souhait && disponible(),
      amorcee: amorcee,
      journal: journal.slice()
    };
  }

  global.Voix = {
    disponible: disponible,
    regler: regler,
    enMarche: enMarche,
    amorcer: amorcer,
    dire: dire,
    taire: taire,
    prochaine: prochaine,
    arrivee: arrivee,
    terminus: terminus,
    diagnostic: diagnostic
  };
})(window);
