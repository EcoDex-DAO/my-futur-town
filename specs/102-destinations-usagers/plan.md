# Plan provisoire — destinations des usagers

L’issue #103 est intégrée à la livraison commune définie dans #90. La section 4 est présente sur cette branche au commit `20a0da4`.

## Données disponibles

- La zone du projet est conservée dans le stockage des projets ; le parking affiché est une représentation indicative de cette zone, sans entrée piétonne positionnée.
- Le réseau local `sibra.json` contient les arrêts, lignes et variantes. `sibra-schedule.json` contient les horaires et les calendriers de service théoriques.
- Le calcul routier existant concerne les propositions de routes pour bus. Il ne fournit pas de trajet piéton et ne garantit pas un chemin emprunté par une ligne existante.

## Réalisation prévue

1. Utiliser un rayon réglable de 2 à 5 minutes et une marche à vol d’oiseau, selon les décisions du propriétaire.
2. Construire un calcul testable de trajets directs à partir des arrêts, variantes et courses GTFS. Échantillonner un départ par heure sur un jour de semaine documenté ; distinguer service indisponible et données inconnues. Afficher les temps moyen, minimum et maximum et les hypothèses.
3. Permettre le placement d’un repère, la comparaison d’au plus trois propositions, le choix et la validation dans le menu de répartition. Associer le résultat au projet sans modifier ses données ni ses parts modales.
4. Vérifier les cas incomplets, les erreurs, les conflits de sauvegarde, la reprise et les parcours ordinateur et mobile. Documenter les sources et limites.

Le nombre de rotations reste hors du périmètre. Aucun changement de ligne SIBRA ni publication séparée n’est prévu.
