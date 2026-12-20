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

   En l'absence de localService, les noms personnalisés restent à l'écran. */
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

  function locale(v) { return !!v && v.localService === true; }

  function francaise(v) { return (v.lang || '').slice(0, 2).toLowerCase() === 'fr'; }

  // Les identifiants sont conservés sur cet appareil. On ne garde jamais
  // un objet de synthèse provenant d'une ancienne liste pour parler.
  var preference = '', debit = 'normal', actualiser = null;
  var envoi = 0, numero = 0, enCours = false;

  function cle(v) { return v.voiceURI || (v.lang + '|' + v.name); }

  function choisir() {
    choisie = voix.find(function (v) { return cle(v) === preference; }) || voix[0] || null;
  }

  function configurer(id, rythme) {
    preference = id;
    debit = rythme;
    choisir();
  }

  function liste() {
    return voix.map(function (v) {
      var nom = (v.name || '').replace(/ - (French|Français) .+$/i, '');
      return { id: cle(v), nom: nom + ' (' + v.lang + ')' };
    });
  }

  function recharger() {
    if (!moteur) return;
    var disponibles = [];
    try { disponibles = synth.getVoices() || []; } catch (e) {}
    voix = disponibles.filter(function (v) { return locale(v) && francaise(v); });
    // Le choix automatique suit la préférence française du système.
    function rang(v) {
      return (/^fr[-_]fr$/i.test(v.lang) ? 0 : 2) + (v.default ? 0 : 1);
    }
    voix.sort(function (a,b) {
      return rang(a) - rang(b) || (a.name || '').localeCompare(b.name || '');
    });
    choisir();
    if (actualiser) actualiser();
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
    if (actuelles.indexOf(v) >= 0 && locale(v) && francaise(v)) return v;
    for (var i = 0; i < actuelles.length; i++) {
      if (cle(actuelles[i]) === cle(v) && francaise(actuelles[i]) && locale(actuelles[i])) return actuelles[i];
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
    if (!voix.length) recharger();
    var v = valide(choisie);
    if (!v) return;
    try {
      var u = new SpeechSynthesisUtterance(' ');
      u.voice = v; u.lang = v.lang; u.volume = 0;
      synth.speak(u);
      amorcee = true;
    } catch (e) {}
  }

  function taire() {
    numero++;
    clearTimeout(envoi);
    enCours = false;
    try {
      if (moteur && (synth.speaking || synth.pending)) {
        synth.cancel();
        return true;
      }
    } catch (e) {}
    return false;
  }

  function dire(texte, essai) {
    if (!moteur || !texte || (!souhait && !essai)) return;
    if (!valide(choisie)) recharger();
    if (!choisie) return;
    var coupe = taire(), jeton = numero;
    function envoyer() {
      if (jeton !== numero || document.hidden || (!essai && !souhait)) return;
      var v = valide(choisie);
      if (!v) return;
      var u = new SpeechSynthesisUtterance(texte);
      u.voice = v;
      u.lang = v.lang;
      u.rate = debit === 'pose' ? 0.82 : 0.95;
      u.pitch = 1;
      u.onstart = function () {
        if (jeton === numero) { enCours = true; noter('parle'); }
      };
      u.onend = function () { if (jeton === numero) enCours = false; };
      u.onerror = function (e) {
        u.onend();
        noter((e && e.error) || 'interruption');
      };
      try {
        if (synth.paused) synth.resume();
        synth.speak(u);
      } catch (err) { enCours = false; noter('speak refusé'); }
    }
    // Une annulation sur iOS exige un court délai. Un changement de
    // trajet, une pause ou la fermeture du panneau annule aussi ce délai.
    if (coupe && webkitMobile) envoi = setTimeout(envoyer, 130);
    else envoyer();
  }

  // Les noms restent inchangés à l'écran et dans l'éditeur de réseau.
  function prononcer(nom) {
    return nom.trim().replace(/[-‐‑]+/g, ' ').replace(/\s+/g, ' ');
  }

  function prochaine(nom, essai) {
    dire('Prochaine station. ' + prononcer(nom) + '.', essai);
  }

  function arrivee(nom, correspondances) {
    var phrase = prononcer(nom) + '.';
    if (correspondances && correspondances.length) {
      var lignes = correspondances.map(function (c) { return c.ligne.lettre; });
      var derniere = lignes.pop();
      phrase += ' Correspondance avec ' + (lignes.length ?
        'les lignes ' + lignes.join(', ') + ' et ' : 'la ligne ') + derniere + '.';
    }
    dire(phrase);
  }

  function terminus(nom) { dire(prononcer(nom) + '. Terminus de la ligne.'); }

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
    configurer: configurer,
    liste: liste,
    auChangement: function (f) { actualiser = f; },
    parle: function () { return enCours && synth.speaking; },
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
