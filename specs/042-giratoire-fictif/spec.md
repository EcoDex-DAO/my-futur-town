# Trafic : giratoire fictif — issue #59

**Révision du propriétaire :** le parcours des étapes 2 et 3 ci-dessous est remplacé par [parcours-branches.md](parcours-branches.md). Le texte initial est conservé pour l'historique et les données associées.

## Parcours validé

Une fenêtre dédiée représente les deux giratoires proches des parkings par un seul rond-point fictif, sans exiger de sélectionner des tronçons. L’utilisateur valide chaque étape avant de poursuivre et peut revenir en arrière sans perte.

1. Ajouter, nommer et modifier les branches. Sévrier, centre Annecy et périphérie sont des noms initiaux modifiables, non des géométries réelles. Pour chaque branche entrante : volume journalier, source et période. Une valeur vide reste inconnue.
2. Pour chaque branche entrante, renseigner la répartition des usagers (travail, études, loisirs, transit, résidents, inconnu) et les destinations vers les autres branches, le parking ou inconnu. Une répartition renseignée doit totaliser 100 %. Aucune part manquante n’est inventée. Le transit direct vers chaque branche est calculé depuis les destinations, hors sorties du parking ; le total incluant celles-ci reste inconnu. Ne pas déduire une répartition croisée usager-destination de deux répartitions marginales : chaque case du tableau croisé reste inconnue tant qu’aucune donnée croisée n’est saisie.
3. Définir des profils horaires hypothétiques par branche et catégorie d’usager, sur 12 tranches de deux heures. Les profils initiaux sont dérivés des hypothèses exploratoires déjà convenues, non mesurés et modifiables. Chaque profil doit totaliser 100 %. Distinguer transit direct et stationnement : des sorties du parking peuvent avoir lieu le lendemain. Une occupation initiale est distincte ; sans données suffisantes, afficher inconnu, y compris les sorties non déterminables.

Un brouillon d’exemple Trésum + Providence, sans zone définie, est distinct des projets enregistrés ; il peut être sauvegardé explicitement et rouvert, et ne contient que les données et hypothèses justifiées. Les volumes, destinations, occupation et géométries non vérifiés restent inconnus. Le brouillon reste possible. Ne jamais copier, remplacer ou modifier automatiquement le stockage personnel. Les outils et données antérieurs restent accessibles et intacts.

## Vérification

Tester calculs, sommes et valeurs inconnues, non-indépendance, entrées/sorties, occupation initiale et lendemain, erreurs et conflits de stockage, conservation des anciennes données, parcours et retour sur bureau et mobile. Les sources et limites restent visibles. La captation, durée de séjour, dimensionnement, rampes, modes et bus relèvent des étapes ultérieures.
