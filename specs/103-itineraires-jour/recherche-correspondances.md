# Recherche — continuité vers les lignes existantes

## Demande du propriétaire

Étudier les arrivées depuis le pôle en correspondance avec les lignes principales, avec au moins deux minutes de marge. L’utilisateur choisit des lignes entières près de la destination ; leurs deux sens sont étudiés lorsqu’ils sont disponibles. La répartition des flux entre lignes sera définie plus tard. La marge de deux minutes suit la marche entre arrêts. Seules les courses existantes sont examinées ; aucun départ supplémentaire n’est proposé.

## Acquis et limites

- `station-service.ts` extrait les passages réels prévus au GTFS, avec identifiants de courses, arrêts, sens et heures dans l’ordre ; son unité est le jour de service et il ne prend pas automatiquement la veille en compte.
- `gtfs-offer.ts` extrait les départs par ligne, sens et arrêt. Il ne préserve pas les restrictions de montée.
- `destination-routes.ts` agrège une simulation horaire de trajets directs : ses moyennes seules ne permettent pas d’associer une arrivée à un départ.
- `bus-study.ts` estime demande et renforts par période sous hypothèses ; il ne synchronise pas les arrivées avec les lignes de correspondance.
- L’extrait local SIBRA va du 4 novembre au 20 décembre 2026. Les horaires sont théoriques, sans perturbations ni places disponibles. Les arrêts d’une même gare peuvent être distincts ; leur distance à vol d’oiseau ne garantit pas un chemin praticable.

## Mise en œuvre

Associer individuellement arrivée et départ dans le bon sens et aux arrêts choisis, calculer la marche et la marge, distinguer correspondance, attente et données inconnues ; gérer les services de la veille et du lendemain lorsque le calendrier est connu. Préserver la sélection et les hypothèses du projet. Si des départs supplémentaires sont demandés, les identifier comme propositions théoriques et ne pas modifier le réseau. Les tests devront couvrir la limite exacte des deux minutes, une marge insuffisante, les changements d’arrêt, les absences de service, minuit et la reprise.
