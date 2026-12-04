# Recherche préparatoire : Trésum vers la gare

## Données locales

L'extrait SIBRA local est valable du 4 novembre au 20 décembre 2026. Pour les deux variantes ci-dessous, l'ordre des arrêts dans le fichier réseau place `0:2TRE` (Trésum) avant Hôtel de Ville, Bonlieu, Sommeiller et la gare :

- Ligne 26, sens 1, variante vers Vignières : Gare Quai Sud.
- Ligne 27, sens 1, variante vers Seynod Piscine : Gare Quai Ouest.

Le script `python3 scripts/analyse_tresums_gtfs.py --date 2026-12-04 --debut 08:00 --fin 09:00` trouve pour ce jour de service un passage de la ligne 26 et deux de la ligne 27 à `0:2TRE`. Il s'agit des horaires de cet extrait, pas d'observations. Les horaires ne renseignent pas la charge, la capacité restante, les perturbations ou l'accès possible depuis le parking. Les conditions de montée ne sont pas conservées dans cet extrait. Un jour sans couverture doit rester inconnu.

## Choix non résolus

Les deux variantes constituent des pistes, sans validation du propriétaire sur l'arrêt, le chemin piéton, la ligne, les horaires ou les correspondances finales. Brain recommande de comparer l'existant, un renfort ou une adaptation, puis une nouvelle navette ; aucune ligne n'est modifiée sans choix explicite. Les voyageurs qui continuent au-delà de la gare ne sont pas supposés avoir tous la même destination finale.

## Calcul indépendant préparé

`src/features/multimodal/bus-study.ts` produit une moyenne horaire par plage de deux heures seulement si les mouvements et profils requis sont complets. Il suppose que les parts de captation et de choix du bus sont constantes dans la journée et que les voyageurs utilisent le bus pendant la même plage que leur arrivée en voiture. Ces hypothèses peuvent être inadaptées ; elles ne constituent ni un comptage ni une prévision de pointe. Les départs et véhicules sont estimés séparément, pour un seul sens et tronçon, avec une part explicite pour éviter le double comptage avec la demande de référence. Deux tests unitaires couvrent les calculs, inconnues et valeurs invalides ; l'interface et la liaison au projet ne sont pas encore réalisées.
