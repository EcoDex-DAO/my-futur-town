# Trafic théorique autour du projet — issue #59

## Besoin et périmètre

Chaque projet permet de sélectionner des tronçons routiers et de décrire séparément chaque sens et chaque jour : volume, unité, modes, date ou type de jour, nature et source, profil horaire, origine et destination. Les routes OSM ne sont pas des mesures. Les profils proposés sont des hypothèses exploratoires non calibrées pour Annecy ; aucun volume, partage entre sens ou proportion origine-destination n'est présumé. Le train est exclu.

Le profil comprend six tranches : 00–06, 06–09, 09–12, 12–16, 16–19 et 19–24. Les parts initiales sont respectivement 4, 22, 17, 20, 25, 12 % en semaine ; 5, 10, 18, 28, 24, 15 % le samedi ; 5, 7, 18, 30, 25, 15 % le dimanche. Chaque jour est modifiable indépendamment et doit totaliser 100 %.

Pour chaque minute, le débit moyen est le volume quotidien multiplié par la part de la tranche, divisé par 100 et par la durée de cette tranche en minutes. Conserver les décimales ; un volume nul est différent d'un volume inconnu. Un profil invalide ne produit aucun résultat. La somme des 1 440 minutes doit retrouver le volume.

Origine et destination sont distinctes : Annecy, Périphérie, Hors Annecy ou Inconnue. Le sens ne détermine pas la destination. Ne pas additionner des tronçons comme des trajets indépendants. Une circulation traversante reste dans le trafic ; sa captation V0 est nulle si elle continue en voiture et inconnue si elle n'est pas renseignée. Les étapes 4 à 7 ne sont pas construites ici.

## Acceptation

La carte permet de choisir des routes et de voir celles retenues. Un tableau et un graphique 24 h présentent le jour et le sens choisis, les valeurs inconnues et les erreurs. Les données sont sauvegardées par projet sans écraser projets, scénarios ou données antérieures ; les erreurs de stockage et conflits entre onglets sont visibles. Vérifier calculs, migration, stockage, sélection et parcours bureau/mobile.

Sources qualitatives citées dans le cadrage : [Cerema](https://www.onisr.securite-routiere.gouv.fr/sites/default/files/2020-07/Cerema-EvaluationV80-Juillet2020-Vdef3.pdf), [Andra](https://www.andra.fr/sites/default/files/2024-12/DAE6-Etude_impact-Vol7_Methodes_de_realisation_Chapitres%20_7-18.pdf), et [comptages Haute-Savoie](https://www.haute-savoie.gouv.fr/Actions-de-l-Etat/Votre-departement/Deplacements/Trafic-routier). Les pourcentages ne proviennent pas de ces études.
