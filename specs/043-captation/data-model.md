# Modèle de données : captation

- **Branche existante** : identifiant, nom et volume journalier ; les données et répartitions existantes sont conservées.
- **Taux de captation** : valeur facultative par branche, comprise entre 0 et 100 %, et provenance ou mention d'hypothèse. L'absence signifie inconnu ; 0 est connu.
- **Estimation par branche** : volume journalier × taux / 100 ; inconnue si une entrée nécessaire est absente ou invalide. Calcul non arrondi.
- **Total** : somme des estimations par branche si toutes sont connues ; sinon inconnu. Le résultat est une estimation en voitures/jour sous l'hypothèse véhicules = voitures.
- **Brouillon** : sauvegarde explicite des taux et provenances avec les données existantes ; les projets anciens sans taux restent lisibles.
