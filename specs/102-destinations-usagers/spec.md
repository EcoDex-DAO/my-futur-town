# Destinations des usagers — issue #103

**Branche** : `EcoDex-DAO/issue-103-destinations`

**État** : brouillon

**Livraison** : une seule PR commune aux six étapes de l’issue #90, après validation complète.

## Parcours et vérifications

1. Après validation de la répartition des usagers, le panneau devient compact et la personne place un repère sur la carte principale. Le système affiche les arrêts accessibles dans un rayon de marche réglable de 2 à 5 minutes et propose jusqu’à trois trajets directs sur les lignes de bus existantes, sans correspondance.
2. Les propositions sont classées par durée et comprennent la marche entre le parking, les arrêts et la destination. Elles présentent une durée moyenne ainsi que les durées minimale et maximale estimées pour un échantillon d’un départ simulé par heure sur un jour de semaine standard.
3. La personne choisit un trajet et le valide. Le menu retrouve sa taille et présente l’étape suivante, qui reste indisponible tant qu’elle n’est pas réalisée. Une seule destination et un seul trajet validé sont prévus à la fois pour le premier projet.
4. Après sauvegarde et reprise, le choix reste associé au projet. Les projets et parts modales préexistants sont conservés.

## Cas incomplets

- Aucun arrêt proche, aucune proposition, données réseau ou horaires indisponibles : expliquer le résultat sans inventer de trajet.
- Destination absente, trajet non choisi ou calcul incomplet : ne pas valider l’étape.
- Périodes sans service et estimations incertaines : les distinguer des valeurs connues.
- Vérifier l’utilisation sur ordinateur et mobile, ainsi que la sauvegarde et la reprise.

## Questions ouvertes

- Le jour de référence est choisi parmi les jours de semaine de l’extrait GTFS ; le premier mercredi avec service est proposé. La marche utilise une estimation à vol d’oiseau avec une vitesse modifiable, explicitement présentée comme hypothèse.
- Le profil échantillonne les heures de 0 h à 23 h. Il inclut l’attente et les courses de la veille après minuit lorsque son calendrier est disponible ; les courses du lendemain ne sont pas recherchées. Les statistiques couvrent uniquement les départs pour lesquels une course est trouvée et précisent leur nombre sur 24.
- La répartition des flux entre destinations n’est pas définie ; ne pas modifier ni assimiler les parts modales existantes.

Le nombre de rotations nécessaires par heure n’est pas défini à cette étape.

## Critères de réussite

- Le repère et au plus trois propositions sont utilisables sur ordinateur et mobile.
- Une proposition choisie peut être validée, enregistrée et retrouvée dans le projet.
- Les valeurs inconnues et les périodes sans service restent visibles ; les projets et répartitions existants restent intacts.
