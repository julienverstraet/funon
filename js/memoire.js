/* memoire.js — ce que l'application garde, et où.

   Quatre choses, et rien d'autre : le réseau qu'on a nommé, le mode de
   conduite, les réglages, les créations qu'on a choisi d'enregistrer. Aucun historique
   d'usage, aucune statistique, aucun score — il n'y a rien à mesurer
   ici, et c'est un choix, pas un oubli.

   Tout est dans localStorage, sur l'appareil. Rien ne part ailleurs :
   pas de compte, pas de serveur, pas de synchronisation. Une clé par
   sujet, toutes préfixées « funon. », comme Calm'On préfixe les siennes
   « calmon. » et Time'On « timeon. ».

   ---- Pourquoi ce fichier est plus bavard que celui de Calm'On ----

   Les cinq applications de la suite sont servies depuis la même origine
   julienverstraet.github.io. Elles partagent donc UN SEUL localStorage,
   d'environ 5 Mo, et UN SEUL quota. Un réseau de quelques dizaines de
   stations ne pèse rien ; mais le jeu de briques qui viendra ensuite
   pourrait stocker des constructions, et c'est lui qui remplira
   l'espace — au détriment de Fun'On, qui n'y sera pour rien.

   D'où la différence : ici, un échec d'écriture n'est pas avalé en
   silence. Il remonte à l'application, qui le dit. Perdre le réseau
   qu'on vient de renommer en croyant l'avoir enregistré serait pire que
   tout ce que cette application peut faire d'autre.

   Et l'échec peut aussi n'avoir rien à voir avec la place : navigation
   privée stricte, cookies tiers bloqués, stockage désactivé. Dans ce
   cas le jeu tourne quand même — il oublie simplement d'une visite à
   l'autre. Mieux vaut un jeu qui marche sans mémoire qu'une page
   blanche. */
(function (global) {
  'use strict';

  var PREFIXE = 'funon.';

  var auditeurs = [];
  var dernierEtat = 'ok';   /* ok | pleine | refusee */

  /* Le nom de l'erreur, et non son message : les navigateurs ne
     formulent pas la même phrase, mais ils s'accordent tous sur
     QuotaExceededError. Firefox a longtemps renvoyé le code 1014 sous
     le nom NS_ERROR_DOM_QUOTA_REACHED, d'où les deux tests. */
  function estQuota(e) {
    if (!e) return false;
    return e.name === 'QuotaExceededError' ||
           e.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
           e.code === 22 || e.code === 1014;
  }

  function signaler(etat) {
    if (etat === dernierEtat) return;   /* on ne répète pas la même nouvelle */
    dernierEtat = etat;
    for (var i = 0; i < auditeurs.length; i++) {
      try { auditeurs[i](etat); } catch (e) {}
    }
  }

  function surEchec(fn) {
    if (typeof fn === 'function') auditeurs.push(fn);
  }

  function lire(cle, defaut) {
    try {
      var v = localStorage.getItem(PREFIXE + cle);
      return v === null ? defaut : v;
    } catch (e) { return defaut; }
  }

  function ecrire(cle, valeur) {
    try {
      localStorage.setItem(PREFIXE + cle, String(valeur));
      signaler('ok');
      return true;
    } catch (e) {
      signaler(estQuota(e) ? 'pleine' : 'refusee');
      return false;
    }
  }

  function oublier(cle) {
    try { localStorage.removeItem(PREFIXE + cle); } catch (e) {}
  }

  /* Le réseau et les réglages sont des objets : on les écrit en JSON, et
     on les relit en se méfiant de ce qu'on retrouve. Une valeur inconnue
     — réglage retiré d'une version à l'autre, mémoire modifiée à la
     main — ne doit pas empêcher l'application de démarrer : on retombe
     alors sur le défaut. */
  function lireObjet(cle) {
    var brut = lire(cle, '');
    if (!brut) return null;
    try {
      var o = JSON.parse(brut);
      return (o && typeof o === 'object') ? o : null;
    } catch (e) { return null; }
  }

  function ecrireObjet(cle, objet) {
    var texte;
    try { texte = JSON.stringify(objet); }
    catch (e) { return false; }      /* objet circulaire : rien à écrire */
    return ecrire(cle, texte);
  }

  /* Combien pèse ce que Fun'On a écrit, en caractères. Sert à l'honnêteté
     du message : « la mémoire est pleine » sans dire ce qu'on occupe
     soi-même laisserait croire que c'est forcément la faute de Fun'On. */
  function poids() {
    var n = 0;
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var cle = localStorage.key(i);
        if (cle && cle.indexOf(PREFIXE) === 0) {
          n += cle.length + (localStorage.getItem(cle) || '').length;
        }
      }
    } catch (e) { return -1; }
    return n;
  }

  /* Tout retirer de cet appareil. Puisque rien n'est ailleurs,
     l'effacement doit être complet : on balaie toutes les clés
     « funon. », et pas seulement celles qu'on pense avoir écrites. Une
     clé oubliée ici, c'est une donnée qui survit à un effacement annoncé
     comme total. */
  function toutOublier() {
    try {
      var aRetirer = [];
      for (var i = 0; i < localStorage.length; i++) {
        var cle = localStorage.key(i);
        if (cle && cle.indexOf(PREFIXE) === 0) aRetirer.push(cle);
      }
      aRetirer.forEach(function (c) { localStorage.removeItem(c); });
    } catch (e) {}
  }

  global.Memoire = {
    lire: lire,
    ecrire: ecrire,
    oublier: oublier,
    lireObjet: lireObjet,
    ecrireObjet: ecrireObjet,
    poids: poids,
    surEchec: surEchec,
    toutOublier: toutOublier
  };
})(window);
