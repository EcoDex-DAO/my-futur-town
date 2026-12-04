# Dimensionnement du parking et répartition des usagers — issue #59

**Date** : 2026-12-03  
**Statut** : brouillon de travail  
**Issue** : [#59](https://github.com/EcoDex-DAO/my-futur-town/issues/59) ; contexte historique [#34](https://github.com/EcoDex-DAO/my-futur-town/issues/34).

## Besoin

Après l'estimation des voitures captées par jour, le propriétaire souhaite estimer la hauteur du parking à partir du nombre de voitures retenues. Il souhaite ensuite répartir les usagers. Le calcul de l'occupation au cours du temps, des sorties et du stationnement d'une nuit à l'autre est reporté à une version ultérieure.

## Décision du propriétaire

Le nombre de places cible est estimé à partir des voitures captées par jour et d'un coefficient modifiable. Une voiture captée par jour n'est pas nécessairement une place occupée simultanément. Le coefficient est une hypothèse, pas une mesure locale ni un calcul d'occupation.

Le coefficient représente des places cibles par voiture captée quotidiennement, sous forme d'un nombre non négatif. La cible est arrondie à l'entier supérieur. Dans le calcul initial, les niveaux sont déduits de la surface utilisable et de la surface par place ; la hauteur indicative est ce nombre multiplié par la hauteur par niveau. Le calcul enrichi par les rampes et places adaptées est décrit ci-dessous. Les valeurs sont inconnues tant que les données nécessaires manquent. Le cas d'une cible nulle donne zéro niveau et zéro hauteur ; les valeurs impossibles ou hors limites sont signalées.

## Scénarios et vérification

1. Le propriétaire choisit un coefficient et obtient une capacité cible indicative en places, distincte du trafic et de la captation journalière. Les données manquantes restent inconnues.
2. À partir de cette cible et d'hypothèses explicites sur les surfaces et la hauteur d'un niveau, il consulte une estimation du nombre de niveaux et de la hauteur. Il peut modifier les hypothèses, retrouver son travail et comprendre les valeurs manquantes.
3. Dans une étape suivante, le propriétaire saisit une hypothèse de personnes par voiture captée et des parts modifiables pour le bus, le vélo et la marche. Les résultats sont des personnes estimées par jour ; les parts non saisies restent inconnues et les parts connues ne peuvent pas dépasser 100 %. Les voitures ne sont pas assimilées automatiquement à des personnes. Le solde non attribué n'est calculé que lorsque les trois parts sont connues.

Les calculs devront être vérifiés sur les bornes, les arrondis, les valeurs inconnues et invalides, la sauvegarde, les conflits et les anciens projets ; le parcours devra rester lisible sur ordinateur et mobile. Les résultats sont des estimations et ne valent pas étude de faisabilité.

## Acquis et contraintes

- La PR #88 fournit une estimation de captation en voitures par jour et conserve l'hypothèse explicite assimilant les véhicules saisis à des voitures. Elle reste en brouillon au moment de ce cadrage.
- Le modèle existant calcule une capacité à partir du nombre de niveaux, de la surface par niveau et d'une surface par place ; la hauteur vaut niveaux × hauteur par niveau. Il ne calcule pas encore les niveaux à partir d'une capacité cible. Voir [parking-scenarios.md](../../docs/parking-scenarios.md).
- À défaut de valeurs enregistrées, proposer des hypothèses modifiables : coefficient 0,5 non calibré, 80 % de la surface calculée de la zone sélectionnée, 25 m² par place (dégagement compris, repère Cerema) et 3 m par niveau (hypothèse). La surface reste inconnue sans zone valide. Les valeurs existantes, y compris les champs laissés vides, ne sont jamais remplacées automatiquement ; l'utilisateur peut compléter les seuls champs vides. Les valeurs proposées ne sont pas des mesures et ne sont enregistrées qu'à la demande de l'utilisateur.
- Préserver les projets, scénarios, hypothèses de trafic et données existants. Ne pas présenter une hypothèse, un résultat calculé ou une représentation volumique comme une mesure, un plan architectural ou une validation de faisabilité.

## Prochaines étapes

Le dimensionnement et la répartition sont proposés pour essai. Les hypothèses ne constituent ni un calcul d'occupation ni une validation de faisabilité. Le parking est représenté par un volume 3D simplifié couvrant la zone du projet sélectionné et utilisant la hauteur calculée ; il ne décrit ni la surface effectivement construite, ni les rampes ou l'architecture. L'exemple sans zone ne génère pas de volume.

## Évolution demandée — rampes et places adaptées

Le propriétaire souhaite que le dimensionnement distingue les places ordinaires et les places adaptées, et réserve de l'espace aux accès et aux rampes. Il choisit une rampe droite modifiable pour la première estimation ; aucun emplacement ou tracé réel n'est supposé.

- Proposer une part adaptée de 2 % modifiable et arrondir le nombre de places adaptées au supérieur. L'[article 3 de l'arrêté du 8 décembre 2014](https://www.legifrance.gouv.fr/loda/article_lc/LEGIARTI000034797410) est une référence pour les parcs concernés ; au-delà de 500 places, le nombre est fixé par arrêté municipal et ne peut être inférieur à 10. Vérifier son applicabilité au projet et ne pas annoncer une conformité.
- Conserver séparées les hypothèses de surface par place ordinaire et adaptée, par exemple les repères transférés de 25 et 33 m² dégagements compris déjà utilisés dans le projet. Ne pas déduire une seconde fois les voies de circulation comprises dans ces ratios.
- Réserver explicitement l'espace d'accès et de rampe qui n'est pas compris dans les surfaces par place. Les dimensions, accès et positionnement restent à vérifier ; signaler toute surface restante insuffisante et les données manquantes.
- À partir de la hauteur par niveau et d'une pente hypothétique de 15 %, estimer la longueur horizontale de la rampe droite ; multiplier par une largeur hypothétique de 3,5 m. Si le parking comporte plusieurs niveaux, réserver cette emprise ainsi que 50 m² d'accès hypothétiques à chaque niveau ; pour un seul niveau, réserver les accès mais aucune rampe entre niveaux. Tous ces paramètres sont modifiables et ne constituent pas une norme. Les paliers, raccordements et sens de circulation restent à étudier.
- Répartir les places adaptées aussi régulièrement que possible entre niveaux et arrondir les places ordinaires disponibles à l'entier inférieur sur chaque niveau. Le nombre de niveaux obtenu est une estimation pour cette répartition ; la géométrie réelle et d'autres répartitions ne sont pas vérifiées.
- Les projets déjà enregistrés conservent leur calcul précédent jusqu'à l'action explicite « Ajouter les rampes et places adaptées au calcul ». Les nouveaux dimensionnements proposent ces hypothèses, sans sauvegarde automatique.
- Conserver les hypothèses et projets existants et ne pas présenter le volume schématique comme un plan de rampe ou une preuve de faisabilité.

## Vérification

Les calculs et la compatibilité des anciennes données sont couverts par les tests unitaires. Les parcours avec données fictives ont été vérifiés à 1440 et 390 px, avec un projet indépendant et des conflits de stockage. La suite comprend 256 tests réussis et le build de production réussit.
