/* son.js — le son.

   La chaîne est celle de Calm'On, reprise telle quelle, parce que le
   problème est exactement le même et que la réponse y était déjà
   bonne :

       voix ──┬─> filtre passe-bas ─> bus (niveau) ─> limiteur ─> sortie
       nappes ┘

   Le danger n'est jamais un son trop fort, c'est la SOMME de plusieurs.
   Et Fun'On en empile plus que Calm'On : le roulement et le moteur sont
   continus, le freinage s'y ajoute, l'avertisseur part par-dessus, et
   l'annonce de station tombe souvent au même moment — à l'arrivée au
   quai, précisément quand tout joue ensemble.

   Le plafond n'est donc pas dans le réglage, il est dans le code :

   - SORTIE est fixe, au quart de la pleine échelle, et n'est jamais
     touchée par un réglage ;
   - le limiteur est le dernier nœud avant elle, donc aucune crête ne
     passe, quoi qu'il arrive au-dessus ;
   - « moyen » est un cran sous le plafond, pas le plafond ;
   - les voix ponctuelles sont plafonnées en nombre, les continues en
     gain, et aucune enveloppe ne démarre à zéro échantillon — une
     attaque instantanée produit un clic, le transitoire le plus dur
     qu'on puisse fabriquer.

   Tout est synthétisé, aucun fichier audio : l'application ne dépend
   d'aucun réseau, et le son d'un métro se fabrique très bien avec du
   bruit filtré et deux oscillateurs.

   Et la limite qu'il faut dire honnêtement, comme pour Calm'On : une
   page web ne commande pas le volume de l'appareil. Le plafond borne le
   signal, pas le niveau à l'oreille. C'est une précaution réelle, pas
   une garantie — d'où le bouton d'essai, et d'où le son éteint par
   défaut. */
(function (global) {
  'use strict';

  var SORTIE   = 0.25;   /* gain final, fixé dans le code */
  var NIVEAUX  = { eteint: 0, doux: 0.38, moyen: 0.72 };
  var MAX_VOIX = 6;      /* polyphonie plafonnée : la plus ancienne cède */
  var ATTAQUE  = 0.012;  /* au moins dix millisecondes */
  var COUPURE  = 3200;   /* « doux » est d'abord une affaire d'aigus retirés */

  var ctx = null, bus = null, filtre = null, bruit = null;
  var niveau = 'eteint';
  var voix = [];
  var dernierKlaxon = 0;

  /* ---- Mise en route ----
     Le son ne démarre pas tout seul : un contexte créé sans geste de la
     personne reste endormi. On le crée donc au premier contact avec la
     page. Conséquence voulue : aucun son au chargement, jamais. */
  function reveiller() {
    if (ctx) {
      try { if (ctx.state === 'suspended') ctx.resume(); } catch (e) {}
      return ctx;
    }
    try {
      var Ctor = global.AudioContext || global.webkitAudioContext;
      if (!Ctor) return null;
      ctx = new Ctor();

      var sortie = ctx.createGain();
      sortie.gain.value = SORTIE;
      sortie.connect(ctx.destination);

      /* Un DynamicsCompressorNode réglé en limiteur : seuil juste sous
         l'unité, genou nul, rapport très élevé, attaque très courte.
         Sans lui, l'addition du roulement, du freinage et de
         l'avertisseur écrête et claque. */
      var limiteur = ctx.createDynamicsCompressor();
      limiteur.threshold.value = -2;
      limiteur.knee.value = 0;
      limiteur.ratio.value = 20;
      limiteur.attack.value = 0.003;
      limiteur.release.value = 0.12;
      limiteur.connect(sortie);

      bus = ctx.createGain();
      bus.gain.value = NIVEAUX[niveau] || 0;
      bus.connect(limiteur);

      filtre = ctx.createBiquadFilter();
      filtre.type = 'lowpass';
      filtre.frequency.value = COUPURE;
      filtre.Q.value = 0.7;
      filtre.connect(bus);
    } catch (e) { ctx = null; }
    return ctx;
  }

  function suspendre() {
    try { if (ctx && ctx.state === 'running') ctx.suspend(); } catch (e) {}
  }

  function regler(n) {
    niveau = (n === 'doux' || n === 'moyen') ? n : 'eteint';
    if (!actif()) finSonnerie();
    if (!bus || !ctx) return;
    /* Une rampe, jamais un saut : un changement de gain instantané
       s'entend comme un clic. */
    try {
      bus.gain.cancelScheduledValues(ctx.currentTime);
      bus.gain.setTargetAtTime(NIVEAUX[niveau], ctx.currentTime, 0.03);
    } catch (e) {}
  }

  function actif() { return niveau !== 'eteint'; }

  /* ---- Les voix ponctuelles ----
     Six au plus. Au-delà, la plus ancienne est éteinte en quelques
     millisecondes — assez pour ne pas claquer, assez peu pour libérer
     la place tout de suite. */
  function placeLibre() {
    var t = ctx.currentTime;
    voix = voix.filter(function (v) { return v.fin > t; });
    while (voix.length >= MAX_VOIX) {
      var vieille = voix.shift();
      try {
        vieille.gain.gain.cancelScheduledValues(t);
        vieille.gain.gain.setTargetAtTime(0.0001, t, 0.006);
        vieille.osc.stop(t + 0.05);
      } catch (e) {}
    }
  }

  function note(type, f0, f1, duree, volume, sortieVers, retard) {
    var t = ctx.currentTime+(retard||0);
    var osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(f1, t + duree);

    var gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(volume, t + ATTAQUE);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duree);

    osc.connect(gain);
    gain.connect(sortieVers || filtre);
    osc.start(t);
    osc.stop(t + duree + 0.05);

    voix.push({ osc: osc, gain: gain, fin: t + duree + 0.05 });
    return { osc: osc, gain: gain };
  }

  /* Le même tampon de bruit sert à toutes les nappes : deux secondes
     bouclées, créées une seule fois. */
  function tampon() {
    if (bruit) return bruit;
    var n = Math.floor(ctx.sampleRate * 2);
    bruit = ctx.createBuffer(1, n, ctx.sampleRate);
    var d = bruit.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    return bruit;
  }

  /* ---- Les nappes ----
     Un bruit filtré continu. Ce n'est pas une voix : elle ne compte pas
     dans la polyphonie, elle ne se déclenche pas, elle enfle et
     s'éteint. Son volume est visé, jamais posé — setTargetAtTime lisse
     les variations, sinon le gain suit les secousses de la manette et
     grésille. */
  function nappe(type, coupure, q, gainMax) {
    if (!reveiller()) {
      return { viser: function () {}, couper: function () {}, arreter: function () {} };
    }
    var src = ctx.createBufferSource();
    src.buffer = tampon();
    src.loop = true;

    var bq = ctx.createBiquadFilter();
    bq.type = type;
    bq.frequency.value = coupure;
    bq.Q.value = q;

    var gain = ctx.createGain();
    gain.gain.value = 0.0001;

    src.connect(bq);
    bq.connect(gain);
    gain.connect(filtre);
    try { src.start(); } catch (e) {}

    var vivante = true;
    return {
      viser: function (v) {
        if (!vivante || !ctx) return;
        var cible = actif() ? Math.max(0.0001, Math.min(1, v)) * gainMax : 0.0001;
        try { gain.gain.setTargetAtTime(cible, ctx.currentTime, 0.09); } catch (e) {}
      },
      couper: function (f) {
        if (!vivante || !ctx) return;
        try { bq.frequency.setTargetAtTime(Math.max(60, f), ctx.currentTime, 0.12); } catch (e) {}
      },
      arreter: function () {
        if (!vivante) return;
        vivante = false;
        try {
          var t = ctx.currentTime;
          gain.gain.cancelScheduledValues(t);
          gain.gain.setTargetAtTime(0.0001, t, 0.05);
          src.stop(t + 0.4);
        } catch (e) {}
      }
    };
  }

  /* Un bourdon continu : le moteur. Un oscillateur, pas du bruit — c'est
     ce qui donne à une rame électrique son timbre, et ce qui fait qu'on
     entend l'accélération avant de la lire au compteur. */
  function bourdon(gainMax) {
    if (!reveiller()) {
      return { viser: function () {}, arreter: function () {} };
    }
    var osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = 50;

    var bq = ctx.createBiquadFilter();
    bq.type = 'lowpass';
    bq.frequency.value = 420;
    bq.Q.value = 2.4;

    var gain = ctx.createGain();
    gain.gain.value = 0.0001;

    osc.connect(bq);
    bq.connect(gain);
    gain.connect(filtre);
    try { osc.start(); } catch (e) {}

    var vivant = true;
    return {
      viser: function (v, f, effort) {
        if (!vivant || !ctx) return;
        var t = ctx.currentTime;
        var cible = actif() ? Math.max(0.0001, Math.min(1, v)) * gainMax : 0.0001;
        try {
          gain.gain.setTargetAtTime(cible, t, 0.10);
          osc.frequency.setTargetAtTime(Math.max(28, Math.min(260, f)), t, 0.14);
          bq.frequency.setTargetAtTime(Math.max(180, Math.min(1400, f * (4 + 3*effort))), t, 0.14);
        } catch (e) {}
      },
      arreter: function () {
        if (!vivant) return;
        vivant = false;
        try {
          var t = ctx.currentTime;
          gain.gain.cancelScheduledValues(t);
          gain.gain.setTargetAtTime(0.0001, t, 0.05);
          osc.stop(t + 0.4);
        } catch (e) {}
      }
    };
  }

  /* ---- La conduite ----
     Les trois sons continus de la rame vivent ensemble, parce qu'ils se
     partagent le même budget : roulement, moteur, et crissement de
     frein. Un seul objet, un seul appel par image, et des gains qui ne
     peuvent pas s'additionner au-delà de ce que le limiteur rattrape.

     Le crissement ne se déclenche qu'au freinage ET à basse vitesse :
     c'est là qu'il existe en vrai, et c'est aussi la seule façon de ne
     pas en faire un sifflement permanent. */
  function conduite() {
    var roule = nappe('lowpass', 300, 0.8, 0.30);
    var moteur = bourdon(0.17);
    var crisse = nappe('bandpass', 2300, 7, 0.085);
    var freinArme=false, echappement=-1, precedent=null;
    var vivant = true;

    return {
      /* v : vitesse en m/s. frein : 0 à 1. */
      viser: function (v, frein, station, traction, position, fond, courbure, portes, entree, aiguille) {
        if (!vivant) return;
        var r = Math.min(1, v / 16);
        var ouverture = station || 0;
        var effort = traction || 0;
        var mix = fond === undefined ? 1 : fond;
        // Deux essieux franchissent le même joint. Le relief module
        // le bruit continu et suit la distance, même en ralentissant.
        var z = (position || 0) % 18;
        var joint = Math.max(0, 1 - Math.min(Math.abs(z-3), Math.abs(z-5.3)) / .98);
        var roulement = r*r*.73 + (v > .2 ? .08 : 0) + joint*r*.17;
        // À l'arrêt, le bruit filtré de roulement sert de purge de frein.
        // Un vrai trajet réarme la purge, pas une manœuvre de quelques cm.
        if (v>2.5) freinArme=true;
        if (v<.12 && freinArme) {
          if (ctx && actif() && frein>.05) echappement=ctx.currentTime;
          freinArme=false;
        }
        var t=ctx?ctx.currentTime-echappement:1;
        var souffle=t>=0 && t<.55 && v<.4 ? (1-t/.55) : 0;
        // Ventilation, appel d'air et fond de quai partagent le bruit du roulement.
        var air=(entree||0)*r,quai=(portes||0)*ouverture;
        var vent=.057*Math.max(0,1-v/2);
        var fluctuation=ctx ? .85+.15*Math.sin(ctx.currentTime*1.6) : 1;
        roule.viser((roulement*(1-.55*ouverture)+.22*souffle+vent+.13*air+.082*quai*fluctuation)*mix);
        roule.couper(180+r*820+450*ouverture+145*joint*r+1400*souffle+310*air+410*quai);
        if(aiguille!=null && precedent!=null && v>1 && position-precedent<3 && ctx && actif()){
          var seuil=aiguille+16;
          if((precedent<seuil && position>=seuil)||(precedent<seuil+2.35 && position>=seuil+2.35)){
            placeLibre();note('triangle',181,61,.104,.062*r*mix);
          }
        }
        precedent=position;
        // En roue libre le roulement domine. Le moteur s'éclaircit
        // avec l'effort, sans changer de hauteur d'un cran à l'autre.
        var charge = .46 + .54*effort;
        moteur.viser(v > .2 ? (.25+r*.75)*charge*(1-.46*ouverture)*mix : 0,
                     34 + v*4.4, effort);
        var lent = Math.max(0, 1-v/7) * Math.min(1, v/1.5);
        // Le même filtre prend un grain plus grave en courbe serrée,
        // uniquement en roulant et hors des annonces.
        var virage=Math.max(0,((courbure||0)-.7)/.3)*Math.max(0,Math.min(1,(v-7)/7));
        var frottement=virage*(.13+.055*Math.sin((position||0)*.057))*(1-ouverture);
        crisse.couper(920+135*Math.min(v,7)+145*frein-virage*930);
        crisse.viser(((frein>.15 && v>.4 ? frein*lent*(1-.24*ouverture) : 0)
          + (mix===1?frottement:0))*mix);
      },
      arreter: function () {
        if (!vivant) return;
        vivant = false;
        roule.arreter();
        moteur.arreter();
        crisse.arreter();
      }
    };
  }

  /* ---- L'avertisseur ----
     Une TROMPE, pas un klaxon de voiture. La différence tient en trois
     choses, et les trois comptent :

     - un accord, et non deux notes. Trois hauteurs empilées en quartes
       donnent le timbre épais d'une trompe de train ; deux notes seules
       s'entendent encore comme un bip ;
     - une onde riche en harmoniques, pas une sinusoïde. On part donc
       d'une dent de scie, passée dans un passe-bas qui s'ouvre avec
       l'attaque : c'est le souffle d'air qui monte en pression ;
     - un démarrage qui n'est pas net. La hauteur monte de trois pour
       cent en soixante millisecondes avant de se poser. Sans cette
       glissade, l'accord sonne comme un orgue ; avec, il sonne comme
       quelque chose qu'on actionne.

     Il ne sert à rien dans le trajet, et c'est exactement pourquoi il
     est là — un bouton dont l'effet est immédiat, sonore et sans
     conséquence est souvent le premier élément d'une interface dont on
     s'empare.

     Deux contraintes de sécurité, inchangées : on ne peut pas en faire
     une mitraillette, et l'accord compte pour trois voix sur six — donc
     il ne peut jamais empiler plus que ce que le limiteur rattrape. */
  var TROMPE = [
    { f: 233.1, g: 0.26 },   /* si bémol grave : le corps              */
    { f: 311.1, g: 0.22 },   /* mi bémol : la quarte au-dessus         */
    { f: 466.2, g: 0.15 }    /* si bémol aigu : ce qui porte au loin   */
  ];

  function avertisseur() {
    if (!actif() || !reveiller()) return;
    var t = ctx.currentTime;
    if (t - dernierKlaxon < 0.3) return;
    dernierKlaxon = t;
    placeLibre();

    var duree = 0.78;

    /* Un passe-bas commun aux trois notes : il s'ouvre en même temps que
       le son enfle, puis se referme. C'est lui qui fait la montée en
       pression, bien plus que le volume. */
    var bouche = ctx.createBiquadFilter();
    bouche.type = 'lowpass';
    bouche.Q.value = 0.9;
    bouche.frequency.setValueAtTime(600, t);
    bouche.frequency.linearRampToValueAtTime(2900, t + 0.09);
    bouche.frequency.setTargetAtTime(1500, t + 0.30, 0.25);
    bouche.connect(filtre);

    for (var i = 0; i < TROMPE.length; i++) {
      var n = TROMPE[i];
      var osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(n.f * 0.97, t);
      osc.frequency.linearRampToValueAtTime(n.f, t + 0.06);

      var gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(n.g, t + 0.030);   /* bien au-delà
                                                              des 10 ms */
      gain.gain.setValueAtTime(n.g, t + duree - 0.16);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + duree);

      osc.connect(gain);
      gain.connect(bouche);
      osc.start(t);
      osc.stop(t + duree + 0.05);

      voix.push({ osc: osc, gain: gain, fin: t + duree + 0.05 });
    }
  }

  /* Deux notes avant la prise de parole. */
  function annonce() {
    if (!actif() || !reveiller()) return;
    placeLibre();
    note('sine', 659, 659, 0.34, 0.18);
    var attendre = setTimeout(function () {
      clearTimeout(attendre);
      if (actif() && ctx) { placeLibre(); note('sine', 880, 880, 0.46, 0.16); }
    }, 220);
  }

  // Réflexions courtes de la salle. Un seul retard amorti, créé à la
  // demande, en amont du volume général et du limiteur. La parole locale
  // reste sèche. Le son direct baisse à mesure que le retour augmente.
  var salle = null;
  function ambiance(type, ouverture) {
    var part = actif() && type >= 0 ? ouverture : 0;
    if (!ctx || (!part && !salle)) return;
    if (!salle) {
      var delai = ctx.createDelay(.12), amorti = ctx.createBiquadFilter();
      var retour = ctx.createGain(), sec = ctx.createGain(), effet = ctx.createGain();
      effet.gain.value = 0;
      amorti.type = 'lowpass';
      amorti.Q.value = .4;
      retour.gain.value = .29;
      filtre.disconnect(bus);
      filtre.connect(sec); sec.connect(bus);
      filtre.connect(effet); effet.connect(delai);
      delai.connect(amorti); amorti.connect(bus);
      amorti.connect(retour); retour.connect(delai);
      salle = { sec:sec, effet:effet, delai:delai, amorti:amorti, retour:retour, type:-1, part:0 };
    }
    var t = ctx.currentTime;
    if (part > 0 && salle.type !== type) {
      salle.type = type;
      salle.delai.delayTime.value = [.056,.038,.074][type];
      salle.amorti.frequency.value = [1810,1230,2420][type];
    }
    if (part === salle.part) return;
    salle.part = part;
    salle.sec.gain.setTargetAtTime(1-.24*part,t,.09);
    salle.effet.gain.setTargetAtTime(.16*part,t,.09);
  }

  function libererSalle() {
    if (!salle) return;
    filtre.disconnect(salle.effet);
    filtre.disconnect(salle.sec);
    filtre.connect(bus);
    salle.delai.disconnect(); salle.amorti.disconnect(); salle.retour.disconnect();
    salle.sec.disconnect(); salle.effet.disconnect();
    salle = null;
  }

  // Signal tenu de départ, avec une légère montée à la mise sous
  // tension et un deuxième partiel discret. La commande de porte peut
  // l'interrompre, sans attendre la fin des cinq secondes.
  var signal = null;
  function finSonnerie() {
    if (!signal) return;
    var t = ctx.currentTime;
    signal.gain.gain.cancelScheduledValues(t);
    signal.gain.gain.setTargetAtTime(.0001,t,.012);
    signal.sources.forEach(function (o) { try { o.stop(t+.075); } catch (e) {} });
    signal = null;
  }

  function sonnerie(duree) {
    finSonnerie();
    if (!actif() || !reveiller() || duree < .12) return;
    var t = ctx.currentTime, fin = t + duree;
    var g = ctx.createGain();
    g.gain.setValueAtTime(.0001,t);
    g.gain.linearRampToValueAtTime(.117,t+.055);
    g.gain.linearRampToValueAtTime(.091,fin-.05);
    g.gain.exponentialRampToValueAtTime(.0001,fin);
    g.connect(filtre);
    signal = { gain:g, sources:[] };
    for (var i=0;i<2;i++) {
      var osc = ctx.createOscillator(), frequence = i ? 1748 : 872;
      osc.type = i ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(frequence*.981,t);
      osc.frequency.linearRampToValueAtTime(frequence,t+.06);
      if (i) {
        var timbre = ctx.createGain(); timbre.gain.value = .23;
        osc.connect(timbre); timbre.connect(g);
      } else osc.connect(g);
      osc.start(t); osc.stop(fin+.02);
      signal.sources.push(osc);
    }
    var ici = signal;
    ici.sources[0].onended = function () { if (signal === ici) signal = null; };
  }

  // Un seul souffle filtré par manœuvre. La soupape laisse place au
  // glissement du vantail. Le jeu déclenche la butée en fin de course.
  function portes(ouvre, duree) {
    if (!actif() || !reveiller()) return;
    var t = ctx.currentTime, fin = t + duree;
    var src = ctx.createBufferSource();
    src.buffer = tampon();
    var bq = ctx.createBiquadFilter();
    bq.type = 'bandpass';
    bq.Q.value = 1.15;
    bq.frequency.setValueAtTime(ouvre ? 1480 : 1240, t);
    bq.frequency.exponentialRampToValueAtTime(ouvre ? 510 : 520, t+.34);
    bq.frequency.linearRampToValueAtTime(ouvre ? 350 : 825, fin);
    var gain = ctx.createGain();
    gain.gain.setValueAtTime(.0001,t);
    gain.gain.linearRampToValueAtTime(.17,t+.065);
    gain.gain.exponentialRampToValueAtTime(.068,t+.34);
    gain.gain.linearRampToValueAtTime(.045,fin-.12);
    gain.gain.exponentialRampToValueAtTime(.0001,fin);
    src.connect(bq);
    bq.connect(gain);
    gain.connect(filtre);
    src.start(t);
    src.stop(fin+.02);
  }

  function butee(fermee) {
    if (!actif() || !reveiller()) return;
    placeLibre();
    if (fermee) {
      note('sine', 348, 182, .075, .044);
      placeLibre();note('triangle', 293, 119, .066, .04, null, .105);
      placeLibre();
    }
    note('triangle', fermee ? 164 : 122, 64, .16, fermee ? .084 : .048);
  }

  /* ---- Le croisement ----
     Une rame qui passe à cinquante centimètres, ce n'est pas un moteur :
     c'est de l'air déplacé, donc du bruit filtré. Le niveau et la
     brillance sont visés par le jeu à chaque image, comme pour le
     roulement, et pour la même raison : entre deux rames arrêtées côte à
     côte et deux rames lancées à soixante, la durée d'un croisement varie
     du simple au vingtuple. Une enveloppe fixée ici serait tantôt trop
     courte, tantôt interminable — et surtout, elle ne saurait pas que les
     deux rames peuvent très bien ne pas bouger.

     Ce n'est pas une voix : elle ne compte pas dans la polyphonie, et
     elle vit aussi longtemps que la partie. */
  function croisement() {
    var n = nappe('bandpass', 620, 0.75, 0.30);
    return {
      /* niveau : 0 à 1. brillance : 0 à 1, l'aigu du frôlement. */
      viser: function (niveau, brillance, passage) {
        n.viser(niveau);
        n.couper(420 + (2250 - 1000*passage) * Math.max(0, Math.min(1, brillance)));
      },
      arreter: function () { n.arreter(); }
    };
  }

  /* ---- L'essai ----
     On règle le niveau avant de tendre l'appareil, jamais pendant. Tout
     ce que le jeu produit y passe, dans l'ordre où on le rencontre : le
     roulement qui enfle, le freinage, la sonnerie des portes, le
     carillon d'annonce, et la trompe — la plus forte de toutes, donc
     celle qu'il faut absolument avoir entendue avant de tendre
     l'appareil à quelqu'un. */
  function essai() {
    if (!actif() || !reveiller()) return;
    var c = conduite();
    c.viser(2, 0);
    setTimeout(function () { c.viser(13, 0, 0, 1); }, 300);
    setTimeout(function () { c.viser(4, 0.7, 1); }, 1200);
    setTimeout(function () { c.viser(0, 0); }, 1900);
    setTimeout(function () { c.arreter(); }, 2300);
    setTimeout(function () { sonnerie(1.5); }, 2150);
    setTimeout(annonce, 3900);
    setTimeout(avertisseur, 4600);
  }

  function brique() {
    if (!actif() || !reveiller()) return;
    placeLibre();
    note('sine', 540, 255, .075, .095);
  }

  global.Son = {
    brique: brique,
    reveiller: reveiller,
    suspendre: suspendre,
    regler: regler,
    actif: actif,
    conduite: conduite,
    croisement: croisement,
    avertisseur: avertisseur,
    annonce: annonce,
    portes: portes,
    butee: butee,
    sonnerie: sonnerie,
    finSonnerie: finSonnerie,
    ambiance: ambiance,
    libererSalle: libererSalle,
    essai: essai
  };
})(window);
