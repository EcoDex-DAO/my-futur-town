# Desserte bus du parking des Trésums — issue #59

**Statut** : cadrage en cours · **Date** : 2026-12-04
**Contexte** : [issue #59](https://github.com/EcoDex-DAO/my-futur-town/issues/59), [fiche #37](https://github.com/EcoDex-DAO/my-futur-town/issues/37), [PR #88 intégrée](https://github.com/EcoDex-DAO/my-futur-town/pull/88).

## Objectif

Étudier une liaison entre le parking et le réseau de bus, puis estimer les départs et véhicules nécessaires. Le propriétaire choisit le trajet, les arrêts et les hypothèses ; les outils de création de ligne et les scénarios existants restent accessibles et leurs données conservées.

## Orientation du propriétaire et clarification

La première liaison vise la gare d'Annecy : l'idée est d'y amener les usagers du parking pour faciliter leur correspondance vers leurs destinations finales. Les itinéraires et correspondances après la gare restent à étudier ; la gare n'est pas nécessairement leur destination finale.

- Le propriétaire doit encore choisir les arrêts et trajets à étudier. Les variantes 26 et 27 de l'extrait local sont des pistes à examiner, pas des choix validés.
- Les parts marche, vélo et bus existantes sont conservées ; la demande de bus seule sert à l’étude.
- Brain recommande de comparer d'abord l'offre existante, puis les variantes « renfort ou adaptation » et « nouvelle navette », sans modifier de ligne automatiquement. Il rappelle que les correspondances finales ne sont vérifiables que si les horaires, le jour, les quais et les temps de cheminement sont connus.

## Scénarios

1. **Comprendre la demande** : consulter une estimation de voyageurs bus sur une plage de deux heures, à partir des hypothèses de trafic, de captation et de partage modal. Les profils incomplets ou incohérents restent inconnus. Le flux est supposé réparti uniformément dans la plage pour afficher une moyenne horaire : ce n'est pas une pointe mesurée.
2. **Étudier une liaison** : identifier un départ et une destination, consulter ou créer une ligne dans les outils existants, puis associer explicitement la ligne retenue au projet. Un trajet calculé reste une proposition ; les accès et la desserte réelle sont à vérifier.
3. **Estimer l'offre** : saisir pour le même sens, tronçon et créneau la demande de référence, l'offre existante, la capacité utile d'un bus et la durée d'un cycle aller-retour incluant retournements. Préciser quelle part des voyageurs issus du parking s'ajoute réellement à la demande de référence pour éviter un double comptage. Le résultat distingue voyageurs, départs supplémentaires et véhicules nécessaires, et reste une estimation théorique.
4. **Reprendre son travail** : enregistrer et rouvrir les hypothèses explicitement, sans remplacer les projets ou scénarios existants ; les conflits, valeurs absentes et données illisibles sont signalés.

## Règles

- Ne pas calculer l'occupation du parking : cette étape a été reportée par le propriétaire.
- Ne jamais traiter les passages horaires GTFS comme de la capacité disponible ou des données de fréquentation mesurée. Conserver source, date, sens, période et limites.
- Pour toute option existante, vérifier que la course dessert bien l'arrêt de départ avant l'arrêt de gare et afficher séparément l'heure de départ et celle d'arrivée. Vérifier le retour dans l'autre sens ; ne pas garantir la montée, les correspondances ou l'accessibilité lorsque leurs données manquent.
- Aucun total journalier n'est directement assimilé à un besoin horaire. Les valeurs sont calculées sans arrondi intermédiaire et les départs et véhicules sont arrondis au supérieur.
- L'absence de service connue est distincte d'une offre inconnue. Les données manquantes ne deviennent pas des zéros.
- Le nombre de véhicules est une estimation sous hypothèse de fréquence régulière, pas une affectation ni un planning ; pauses, dépôt, disponibilités et correspondances restent à vérifier.
- Vérifier les profils, les sommes, les bornes, les valeurs nulles et inconnues, la sauvegarde, les conflits, les anciens projets, les erreurs de données, l'accessibilité et le parcours sur ordinateur et mobile.

## Existant et limites

- Le projet propose déjà un créateur de lignes et une estimation de renforts ; les hypothèses de ces outils ne doivent pas être recopiées ou écrasées automatiquement.
- L'ancien estimateur de demande repose sur l'occupation du parking, hors périmètre actuel ; le nouveau calcul doit partir des flux de captation déjà définis.
- La documentation [horaires GTFS](../../docs/offre-tresums-gtfs.md) décrit un extrait daté. Ses passages sont des horaires planifiés, pas une mesure de charge, et sa couverture doit être vérifiée pour le jour étudié.
- Pour répartir les voyageurs par tranche, le profil entrant de chaque branche est combiné aux parts journalières vers les sorties et aux taux de captation propres à ces sorties. Les parts et les taux sont supposés constants dans la journée ; les usagers retenus sont supposés prendre le bus pendant la même tranche. Les profils de circulation ne prouvent pas ces comportements, ni l'heure réelle de montée.
- Dans l'extrait SIBRA local généré le 6 novembre 2026 et valable du 4 novembre au 20 décembre 2026, les variantes 26 vers Vignières et 27 vers Seynod Piscine passent par l'arrêt `0:2TRE` puis Hôtel de Ville, Bonlieu et la gare. Ce sont des pistes à examiner, sans choisir une ligne pour le propriétaire ni garantir l'accès depuis le parking. Voir [données SIBRA](../../docs/sibra-data.md).

## Avancement

Une première comparaison en lecture seule présente les courses Trésum–gare et gare–Trésum, avec jour de service, tranche de deux heures, départ et arrivée. Elle conserve les choix de mode et ne modifie aucune ligne. Une étude de renforts indicative est disponible ; la validation opérationnelle et les correspondances restent à étudier.

## Cadrage complémentaire — issue #90

Les parts marche, vélo et bus enregistrées sont conservées. Pour le sens choisi, la demande bus du projet est estimée par tranche de deux heures à partir des profils enregistrés ; le lien effectif avec la gare reste une hypothèse. Les arrêts, la cadence et les places réellement libres sont à choisir ou renseigner ; les lignes 26 et 27 sont des pistes et Rythmo un repère de fréquence. La capacité GTFS et les correspondances demeurent inconnues. Le service existant n’est compté que pour les arrêts, le sens et le jour choisis. Les renforts et véhicules sont des estimations, sans modification de données ni affectation réelle.

## Partie 6 validée — liaison théorique

Définir indépendamment aller et retour : arrêt de parking existant ou proposé, destination et arrêts intermédiaires ordonnés. Calculer un trajet routier candidat par segment lorsque possible ; afficher distance, avertissements, durée estimée modifiable et total, sans inventer de variation temporelle. Comparer les lignes et courses passant par tous les arrêts existants dans le bon ordre et le sens choisi ; un arrêt proposé rend la compatibilité inconnue. Enregistrer explicitement les deux sens dans un stockage dédié au projet, avec protection des données illisibles et des écritures concurrentes. Aucune ligne ni répartition modale ne change. Les données réelles ne conditionnent pas la V0.
