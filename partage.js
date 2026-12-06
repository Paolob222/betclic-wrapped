/**
 * Format du lien de partage de Betclic Wrapped.
 *
 * Sert à deux endroits : l'extension (qui fabrique le lien) et le site public
 * (qui le relit). Une seule source, donc aucun risque de divergence.
 *
 * Le lien ne porte que ce qui s'affiche : les douze cartes déjà calculées, avec
 * la période. Rien d'autre. Aucun serveur ne reçoit ces données, tout tient
 * après le `#` de l'adresse, et le fragment n'est jamais envoyé au serveur qui
 * héberge la page.
 */
(function (racine) {
  'use strict';

  var BASE = 'https://paolob222.github.io/betclic-wrapped/';
  var VERSION = 1;
  var MAX_CARTES = 13;

  /** Texte -> octets UTF-8 -> base64url. */
  function versBase64url(texte) {
    var octets;
    if (typeof racine.TextEncoder === 'function') {
      octets = new racine.TextEncoder().encode(texte);
    } else {
      var binaire = unescape(encodeURIComponent(texte));
      octets = new Uint8Array(binaire.length);
      for (var i = 0; i < binaire.length; i += 1) octets[i] = binaire.charCodeAt(i);
    }
    var morceaux = '';
    for (var j = 0; j < octets.length; j += 1) morceaux += String.fromCharCode(octets[j]);
    var normal = racine.btoa(morceaux);
    return normal.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  /** base64url -> octets -> texte UTF-8. */
  function depuisBase64url(texte) {
    var normal = String(texte).replace(/-/g, '+').replace(/_/g, '/');
    while (normal.length % 4 !== 0) normal += '=';
    var morceaux = racine.atob(normal);
    var octets = new Uint8Array(morceaux.length);
    for (var i = 0; i < morceaux.length; i += 1) octets[i] = morceaux.charCodeAt(i);
    if (typeof racine.TextDecoder === 'function') return new racine.TextDecoder().decode(octets);
    var binaire = '';
    for (var j = 0; j < octets.length; j += 1) binaire += String.fromCharCode(octets[j]);
    return decodeURIComponent(escape(binaire));
  }

  /** Les cartes sont lourdes en clés longues : on les raccourcit pour le lien. */
  function compacter(carte) {
    var sortie = { t: carte.titre, v: carte.valeur };
    var lignes = (carte.lignes || []).filter(function (texte) { return texte; });
    if (lignes.length > 0) sortie.l = lignes;
    if (carte.graphique && carte.graphique.length > 0) {
      sortie.g = carte.graphique.map(function (point) {
        return [point.mois, Math.round(point.net * 100)];
      });
    }
    if (carte.rouge) sortie.r = 1;
    return sortie;
  }

  function dilater(carte) {
    var sortie = { titre: String(carte.t), valeur: String(carte.v), lignes: [], rouge: carte.r === 1 };
    if (Array.isArray(carte.l)) sortie.lignes = carte.l.map(String);
    if (Array.isArray(carte.g)) {
      sortie.graphique = carte.g.map(function (point) {
        return { mois: Number(point[0]), net: Number(point[1]) / 100 };
      });
    }
    return sortie;
  }

  /** Modèle calculé -> texte du lien (ce qui suit le `#`). */
  function encoder(modele, cartes) {
    var liste = typeof cartes === 'function' ? cartes(modele) : cartes;
    if (!Array.isArray(liste)) liste = [];
    if (liste.length === 0) return '';
    var periode = modele && modele.periode ? modele.periode : {};
    var charge = {
      v: VERSION,
      encodage: 'utf-8',
      p: { premier: periode.premierMois ? periode.premierMois.annee + '-' + periode.premierMois.mois : '',
        dernier: periode.dernierMois ? periode.dernierMois.annee + '-' + periode.dernierMois.mois : '' },
      c: liste.slice(0, MAX_CARTES).map(compacter)
    };
    return versBase64url(JSON.stringify(charge));
  }

  /** Texte du lien -> contenu affichable, ou null si le lien est abîmé. */
  function decoder(texte) {
    if (typeof texte !== 'string' || texte.length < 8) return null;
    var charge;
    try {
      charge = JSON.parse(depuisBase64url(texte));
    } catch (erreur) {
      return null;
    }
    if (!charge || charge.v !== VERSION) return null;
    if (!Array.isArray(charge.c) || charge.c.length === 0 || charge.c.length > MAX_CARTES) return null;
    var cartes = [];
    for (var i = 0; i < charge.c.length; i += 1) {
      var carte = charge.c[i];
      if (!carte || typeof carte.t !== 'string' || typeof carte.v !== 'string') return null;
      cartes.push(dilater(carte));
    }
    return { cartes: cartes, periode: lirePeriode(charge.p) };
  }

  /** « 2026-05 » / « 2026-12 » -> « mai 2026 » … « décembre 2026 ». */
  function lirePeriode(brut) {
    var noms = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet',
      'août', 'septembre', 'octobre', 'novembre', 'décembre'];
    function lire(valeur) {
      var morceaux = String(valeur || '').split('-');
      var annee = Number(morceaux[0]);
      var mois = Number(morceaux[1]);
      if (!annee || mois < 1 || mois > 12) return null;
      return { annee: annee, mois: mois, nom: noms[mois - 1] + ' ' + annee };
    }
    return { premier: lire(brut && brut.premier), dernier: lire(brut && brut.dernier) };
  }

  /** Adresse complète à envoyer. */
  function lien(modele, cartes, base) {
    var texte = encoder(modele, cartes);
    if (texte === '') return '';
    return (base || BASE) + '#' + texte;
  }

  racine.bwPartage = {
    version: VERSION,
    base: BASE,
    encoder: encoder,
    decoder: decoder,
    lien: lien,
    lirePeriode: lirePeriode
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
