# Itinéraires selon la journée — issue #105

**Branche** : `EcoDex-DAO/issue-105-trajets` · **État** : en cours de validation

## Parcours et critères

- Choisir une destination et un trajet direct parmi trois propositions classées par durée moyenne calculée sur les heures disponibles. Voir les 24 départs simulés, y compris les heures sans course trouvée.
- Distinguer distance de marche à vol d’oiseau et temps incluant marche, attente et bus. Vitesse modifiable ; horaires théoriques du jour de semaine choisi, sans mesure de trafic.
- Examiner séparément les trajets directs du retour et enregistrer un retour facultatif, sans supposer que le trajet inverse existe.
- Conserver les choix et hypothèses du projet et rouvrir les résultats ; ne pas modifier projets, scénarios ou parts modales.

## Correspondances vers les lignes existantes

- Choisir une ou plusieurs lignes entières parmi les arrêts proches de la destination : examiner leurs deux sens lorsqu’ils sont disponibles, sans répartir les flux à cette étape.
- Pour chaque arrivée prévue du trajet choisi, rechercher le prochain départ de chaque sens disponible des lignes choisies après la marche entre les arrêts et au moins deux minutes de marge. Afficher les heures, arrêts, durée de marche et attente ; aucune durée maximale d’attente n’est supposée.
- Distinguer une correspondance introuvable d’un calendrier incomplet ; les services de la veille et du lendemain sont examinés quand les données existent. Enregistrer les choix sans modifier les lignes.

## Cas limites

Réseau ou calendrier indisponible, aucun trajet, retour absent, vitesse invalide, course après minuit et absence de départ : afficher l’inconnu sans l’assimiler à zéro. Les résultats restent théoriques, les courses du lendemain ne sont pas recherchées.

## Réussite

Chaque heure est identifiée, les minimum, maximum et moyenne concordent avec les heures disponibles, et les deux sens sont distincts. Le parcours et la reprise sont vérifiés sur ordinateur et mobile. Une PR commune attend la validation finale.
