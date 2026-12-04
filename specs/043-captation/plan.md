# Plan : captation journalière — issue #59

Ajouter au parcours du giratoire un taux modifiable par branche entrante, puis montrer les estimations par branche et leur total lorsque toutes les contributions sont connues. Afficher l'hypothèse assimilant les véhicules à des voitures. L'occupation est hors périmètre.

## Conception

- Étendre prudemment le modèle de `src/features/multimodal/roundabout.ts` avec une donnée facultative par branche, sans remplacer les données existantes. Reprendre la gestion des données illisibles et des conflits.
- Ajouter une étape dans `src/features/multimodal/RoundaboutPanel.tsx`, utilisable au clavier et sur mobile. Préserver la navigation et la sauvegarde précédentes.
- Présenter les profils de la branche entrante dans un tableau à 12 lignes et une colonne par sortie, en conservant les valeurs, la provenance, la copie et les volumes estimés.
- Calculer sans arrondir les valeurs intermédiaires ; distinguer zéro, absence et valeur invalide. Un taux ou volume manquant rend la contribution inconnue ; un total incomplet reste inconnu.
- Indiquer l'hypothèse véhicules = voitures, la provenance du taux et le caractère estimé des résultats. Aucun taux inventé n'est prérempli.

## Constitution et vérification

Préserver la carte autonome, les données personnelles et les sources. Vérifier calculs, bornes, absence, zéro, données anciennes, sauvegarde et conflits ; tester parcours et lisibilité sur bureau et mobile. Exécuter les tests et le build avant intégration. Aucune migration distante ni nouvelle source n'est prévue.

La PR #87 est intégrée ; sa répartition et ses profils restent inchangés. Le taux porte sur le flux entrant total, sans déduire une destination finale. Une estimation de captation n'est ni un comptage, ni une prévision calibrée, ni une occupation de parking.

## Correction du 2026-12-05

Ajouter des champs distincts pour le profil entrant et le taux de sortie, sans modifier les anciennes valeurs ni leurs sources. Calculer chaque flux sortant à partir des entrées et des mouvements complets, puis appliquer le taux de cette sortie ; garder les résultats et dimensionnements inconnus lorsque les données nécessaires manquent. Conserver les anciens profils par mouvement consultables et les anciennes hypothèses clairement identifiées. Les champs non renseignés ne sont pas préremplis.
