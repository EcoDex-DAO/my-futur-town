# Tâches : captation journalière

## Socle et calcul

- [X] T001 Étendre `src/features/multimodal/roundabout.ts` avec un taux facultatif de 0 à 100 % et sa provenance, en préservant les anciennes données.
- [X] T002 [US1] Calculer dans `src/features/multimodal/roundabout.ts` chaque estimation et le total seulement si toutes les contributions sont connues, sans arrondi intermédiaire.
- [X] T003 [US1] Vérifier dans `src/features/multimodal/roundabout.test.ts` les bornes, les décimales, zéro, valeurs manquantes et total incomplet.

## Parcours et conservation

- [X] T004 [US1] Ajouter dans `src/features/multimodal/RoundaboutPanel.tsx` une étape de captation avec un sélecteur par branche et un résultat lisible ; afficher l'hypothèse véhicules = voitures et la provenance.
- [X] T005 [US2] Préserver la sauvegarde, la reprise et les conflits des brouillons dans `src/features/multimodal/roundabout.ts` et `src/features/multimodal/RoundaboutPanel.tsx` ; ne pas préremplir les anciens projets.
- [X] T006 [US2] Vérifier dans `src/features/multimodal/roundabout.test.ts` les anciennes données, la reprise, les données illisibles et les conflits pertinents.

## Vérification

- [X] T007 Vérifier sur bureau et mobile les parcours, le clavier, les erreurs et la préservation des données selon `specs/043-captation/quickstart.md`.
- [X] T008 Exécuter les tests et le build, puis documenter les résultats et limites dans `specs/043-captation/quickstart.md`.

T001 précède T002 et T005 ; T002 précède T003 et T004 ; T004 et T005 précèdent T007. T008 suit les vérifications. US1 couvre l'estimation ; US2 couvre la conservation et la reprise.

## Correction du 2026-12-05

- [x] T009 Conserver les anciennes données et ajouter les profils entrants et taux de sortie distincts.
- [x] T010 Calculer la captation sur les flux sortants, propager les inconnues et tester le cas où sorties et entrées diffèrent.
- [x] T011 Adapter le parcours et vérifier sauvegarde, reprise, absence de préremplissage et écrans ordinateur/mobile.
