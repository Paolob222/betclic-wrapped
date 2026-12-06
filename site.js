/* Betclic Wrapped — lecture du lien et affichage.
   Aucune requête réseau : tout vient du fragment d'adresse. */

(function () {
  'use strict';

  var MOIS_COURTS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
  var contenu = document.getElementById('contenu');
  var periode = document.getElementById('periode');
  var pied = document.getElementById('pied');

  function noeud(nom, classe, texte) {
    var element = document.createElement(nom);
    if (classe) element.className = classe;
    if (texte !== undefined && texte !== null) element.textContent = texte;
    return element;
  }

  function afficherPeriode(lue) {
    if (lue && lue.premier && lue.dernier) {
      if (lue.premier.annee === lue.dernier.annee) {
        periode.textContent = 'de ' + lue.premier.nom.split(' ')[0] + ' à ' + lue.dernier.nom;
        return;
      }
      periode.textContent = 'de ' + lue.premier.nom + ' à ' + lue.dernier.nom;
      return;
    }
    periode.textContent = "l'année de paris";
  }

  function tableau(carte) {
    var maximum = 0;
    carte.graphique.forEach(function (point) { maximum = Math.max(maximum, Math.abs(point.net)); });
    if (maximum <= 0) return null;
    var graphe = noeud('div', 'graphe');
    carte.graphique.forEach(function (point) {
      var colonne = noeud('div', 'colonne');
      var barre = noeud('i', point.net < 0 ? 'neg' : null);
      barre.style.height = Math.max(2, Math.round((Math.abs(point.net) / maximum) * 100)) + '%';
      colonne.appendChild(barre);
      colonne.appendChild(noeud('span', null, MOIS_COURTS[point.mois - 1] || ''));
      graphe.appendChild(colonne);
    });
    return graphe;
  }

  function afficherRecap(lue) {
    afficherPeriode(lue.periode);
    contenu.textContent = '';
    document.title = 'Betclic Wrapped — ' + (lue.periode && lue.periode.dernier ? lue.periode.dernier.nom : "l'année");

    lue.cartes.forEach(function (carte, rang) {
      var bloc = noeud('section', 'carte' + (rang === 0 ? ' carte-hero' : ''));
      bloc.style.animationDelay = Math.min(rang * 40, 400) + 'ms';
      bloc.appendChild(noeud('p', 'titre', carte.titre));
      bloc.appendChild(noeud('p', 'valeur' + (carte.rouge ? ' rouge' : ''), carte.valeur));
      if (carte.lignes && carte.lignes.length > 0) {
        var lignes = noeud('div', 'lignes');
        carte.lignes.forEach(function (texte) { lignes.appendChild(noeud('span', null, texte)); });
        bloc.appendChild(lignes);
      }
      if (carte.graphique && carte.graphique.length > 0) {
        var graphe = tableau(carte);
        if (graphe) bloc.appendChild(graphe);
      }
      contenu.appendChild(bloc);
    });

    var actions = noeud('div', 'actions');
    var copier = noeud('button', 'bouton principal', 'Copier ce lien');
    copier.type = 'button';
    copier.addEventListener('click', function () {
      var adresse = location.href;
      var presse = navigator.clipboard;
      if (!presse || typeof presse.writeText !== 'function') {
        copier.textContent = 'Copie refusée par le navigateur';
        return;
      }
      presse.writeText(adresse).then(function () {
        copier.textContent = 'Lien copié';
      }, function () {
        copier.textContent = 'Copie refusée par le navigateur';
      });
    });
    actions.appendChild(copier);
    contenu.appendChild(actions);
  }

  function afficherModeEmploi() {
    periode.textContent = "l'année de paris";
    contenu.textContent = '';

    var hero = noeud('section', 'carte carte-hero');
    hero.appendChild(noeud('p', 'titre', 'Betclic Wrapped'));
    hero.appendChild(noeud('p', 'valeur', 'Ton année de paris'));
    hero.appendChild(noeud('p', 'lignes'));
    contenu.appendChild(hero);

    var bloc = noeud('section', 'carte');
    bloc.appendChild(noeud('p', 'titre', 'Ce lien ne contient pas de recap'));
    var texte = noeud('div', 'explication');
    texte.appendChild(noeud('p', null,
      "Chaque recap vit dans son propre lien : sans la partie après le dièse, la page n'a rien à montrer."));
    texte.appendChild(noeud('p', null, 'Pour obtenir le tien :'));
    var etapes = noeud('ol');
    ['Ouvre betclic.fr dans Chrome et connecte-toi.',
      'Clique sur « Mon année », en bas à droite de la page.',
      'Va jusqu\'à la dernière carte, puis « Copier le lien ».',
      'Colle ce lien ici, ou envoie-le directement.'].forEach(function (etape) {
      etapes.appendChild(noeud('li', null, etape));
    });
    texte.appendChild(etapes);
    texte.appendChild(noeud('p', null,
      "Le bouton « Mon année » vient d'une petite extension, à demander à la personne qui t'a envoyé ce lien."));
    bloc.appendChild(texte);
    contenu.appendChild(bloc);
  }

  function demarrer() {
    var brut = location.hash.replace(/^#/, '');
    var lue = brut && window.bwPartage ? window.bwPartage.decoder(brut) : null;
    if (lue) afficherRecap(lue);
    else afficherModeEmploi();
    pied.style.display = lue ? '' : 'none';
  }

  window.addEventListener('hashchange', demarrer);
  demarrer();
})();
