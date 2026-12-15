# Navigation centrée sur la carte — issue #111

**Branche** : `feat/issue-111-interface-carte` · **Statut** : proposition pour revue · Contribue à #69.

## Scénarios et vérification

1. Sur ordinateur ou mobile, une personne repère Annecy et ouvre puis ferme les outils Bus, Couches, Bilan, Scénarios et Trésums. Les noms restent visibles.
2. Elle affiche ou masque une couche, sélectionne un objet et recentre la carte. La carte fonctionne aussi sans API, sous réserve des ressources cartographiques et de WebGL.
3. Elle retrouve ses scénarios et lignes enregistrés sans modification par la navigation.

## Exigences

- **FR-001** : La carte reste l’espace principal, identifiable avec son lieu.
- **FR-002** : Les cinq outils existants restent accessibles et leur état ouvert est annoncé.
- **FR-003** : La navigation reste lisible et utilisable au clavier et au tactile sur ordinateur et mobile.
- **FR-004** : Les couches, sélections, attributions, erreurs et données existantes sont conservées.
- **FR-005** : Les limites et vérifications sont présentées dans la PR ; aucune amélioration de performance n’est affirmée sans mesure.

## Critères de réussite

- Les cinq outils s’ouvrent et se ferment aux deux tailles testées.
- Les couches et la sélection restent utilisables sans API ; aucun débordement horizontal sur mobile.
- Les données enregistrées avant la visite restent identiques après navigation.

## Hypothèses et limites

Première évolution de l’existant, inspirée de cartes courantes sans les copier. Pas de recherche géographique, nouvelle donnée, migration ni refonte des outils. Les tests ne remplacent pas une validation par des débutants. Penpot est indépendant.
