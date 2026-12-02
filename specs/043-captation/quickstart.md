# Vérification de la captation

Après implémentation, lancer `pnpm test` et `pnpm run build`, puis démarrer l'application avec `pnpm run dev`.

Sur ordinateur et mobile, ouvrir un brouillon de test : saisir 1 000 véhicules/jour et 5 % pour une branche et vérifier 50 voitures/jour, avec l'hypothèse véhicules = voitures visible. Modifier le taux, tester zéro et l'absence, puis vérifier que le total reste inconnu si une branche manque. Enregistrer et rouvrir ; vérifier que taux et provenance persistent et que les données antérieures restent intactes. Tester une valeur invalide et un conflit entre onglets. Ne pas utiliser ni modifier le projet personnel pour le jeu de test.

## Résultats du 2 décembre 2026

- Suite Vitest : 254 tests réussis, avec deux workers ; build de production réussi.
- Parcours Playwright : deux tests réussis à 1440 et 390 px, avec un projet fictif isolé, reprise et conflit entre onglets. Captures dans `captures/`.
- L'estimation est exploratoire et ne représente ni un comptage ni une occupation. Les données réelles du propriétaire n'ont pas servi aux essais.
