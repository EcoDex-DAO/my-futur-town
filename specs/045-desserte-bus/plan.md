# Plan provisoire : desserte Trésums–gare

## Séquence proposée

1. Consulter Brain et clarifier les modes, l'arrêt de départ, la liaison et les correspondances voulues. Ne pas sélectionner automatiquement la ligne 26 ou 27.
2. Identifier dans les outils existants les lignes, arrêts et horaires compatibles avec le jour et le sens choisis ; signaler les données indisponibles et la distinction entre offre planifiée et capacité disponible.
3. Relier explicitement un projet à une liaison choisie ou créée, sans modifier la ligne existante ni les scénarios sans action du propriétaire.
4. Présenter les voyageurs estimés pour la plage choisie et les hypothèses du calcul ; utiliser les fonctions préparatoires uniquement après validation de leur portée et du traitement des modes.
5. Estimer les départs et véhicules à partir de la capacité utile, du cycle, de la demande existante et de la part de voyageurs réellement supplémentaire. La moyenne sur deux heures ne représente pas une pointe ; le résultat n'est pas un planning d'exploitation.
6. Vérifier la sauvegarde, la reprise, les conflits, les anciens projets, les données manquantes, l'accessibilité et le parcours ordinateur/mobile.

## Réserves

- Aucun calcul d'occupation de parking ; pas de modification des parts modales existantes sans décision du propriétaire.
- Ne pas présenter un trajet proposé comme réalisable ou un nombre de passages comme une capacité disponible.
- Les itinéraires et correspondances après la gare restent à définir avec le propriétaire et Brain.
- Les renforts restent indicatifs et distincts de la validation de la liaison.

## Plan #90

Lire la demande enregistrée sans écriture ; choisir les arrêts, le sens et la tranche ; comparer les horaires compatibles à une grille de cadence ; calculer séparément les places libres supposées, les départs supplémentaires et le maximum de cycles simultanés. Signaler les données manquantes et tester les limites. Aucun résultat ne garantit les correspondances ou une exploitation réelle.

## Plan partie 6

Conserver un document versionné distinct par identifiant de projet ; séparer les deux sens et leurs arrêts, géométries, durées et hypothèses. Réutiliser le calcul routier local par segment et les horaires GTFS en lecture seule. Invalider les trajets recalculés après modification des arrêts. Comparer tous les arrêts ordonnés dans les variantes et courses, et indiquer les données indisponibles. Valider sauvegarde, conflits, sens inverse, erreurs, tests et écrans étroits. La partie 7 demeure une étude distincte : pauses et renforts ne modifient pas la liaison enregistrée.

## Analyse de cohérence partie 6

- La sauvegarde reste distincte des projets et lignes existants, avec contrôle du contenu relu et du conflit entre onglets.
- Les arrêts proposés ne sont pas assimilés à une absence de service GTFS ; les durées manuelles restent possibles sans données routières.
- Chaque sens possède ses propres arrêts et segments ; le cycle de la partie 7 ajoute séparément les pauses. Les accès, conditions de montée, correspondances et faisabilité restent à valider.
