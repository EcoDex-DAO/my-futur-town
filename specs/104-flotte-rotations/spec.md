# Spécification : flotte dédiée et rotations du pôle

**Branche** : `EcoDex-DAO/issue-106-rotations`  
**Créée** : 2026-12-10  
**État** : brouillon, décisions métier attendues  
**Issue** : #106, dépend de #105 et prépare #107.

## User Scenarios & Testing

### User Story 1 - Estimer le besoin (P1)

Une personne étudie les flux du pôle et renseigne les hypothèses nécessaires pour obtenir une estimation théorique compréhensible des départs, rotations et véhicules.

Les départs du projet visent les correspondances des lignes sélectionnées, avec un temps de transfert minimal et une attente maximale réglables. Le tableau reprend la présentation des horaires SIBRA : une colonne par heure, chaque départ affichant sa minute et son nombre théorique de voyageurs, dans la mesure où celui-ci peut être établi sans inventer une répartition.

Le propriétaire souhaite afficher le nombre de rotations nécessaires pour respecter les attentes minimale et maximale de transfert des lignes sélectionnées. La comparaison entre véhicules, départs et attente est une idée conservée pour plus tard ; aucune meilleure solution globale ne doit être choisie automatiquement à ce stade.

**Test indépendant** : renseigner une période et ses hypothèses, puis vérifier les résultats avec un exemple calculé manuellement.

1. Étant donné des données complètes, le résultat distingue voyageurs, capacité, départs, cycles et véhicules et expose les hypothèses.
2. Étant donné une donnée nécessaire manquante, le résultat dépendant reste inconnu et explique ce qui manque ; zéro renseigné reste distinct d'une inconnue.

### User Story 2 - Reprendre une étude (P2)

Une personne enregistre les hypothèses dans son projet et les retrouve lors de sa réouverture, sans altérer les autres données.

**Test indépendant** : enregistrer, fermer et rouvrir deux projets aux hypothèses différentes ; vérifier leurs valeurs et leurs parts modales.

1. Après réouverture, chaque projet retrouve ses propres hypothèses, y compris les champs incomplets.
2. La modification d'une hypothèse ne modifie ni les données de flux ni les parts modales existantes.

### User Story 3 - Comprendre les limites (P3)

Une personne consulte l'étude sur ordinateur ou mobile et distingue les hypothèses théoriques des données mesurées.

**Test indépendant** : parcourir l'étude au clavier et sur écran étroit, puis vérifier les explications et états incomplets.

1. Les libellés, résultats et explications restent utilisables sur les deux formats.

### Edge Cases

- Flux, temps aller ou retour, capacité, cadence ou pauses inconnus ; zéro renseigné ; valeurs négatives ou incohérentes.
- Changement des données amont après enregistrement ; projets anciens ; absence d'horaires ; stockage indisponible ou conflit entre onglets.
- Périodes contiguës et trajets dépassant une période : éviter une promesse de planning ou une double comptabilisation des véhicules.

## Requirements

### Functional Requirements

- **FR-001** : Présenter la demande et les durées disponibles avec leurs unités, sens, période et limites.
- **FR-002** : Convertir la demande des tranches routières de deux heures en flux par minute pour étudier les départs du projet ; ne pas répartir les voyageurs entre les lignes à ce stade.
- **FR-003** : Afficher le nombre théorique de places nécessaires par trajet ; ne pas ajouter de départs au titre d'une capacité de véhicule supposée.
- **FR-004** : Inclure dans chaque cycle une durée de chargement et déchargement à destination, modifiable et initialisée à 18 secondes, avant le retour de la navette.
- **FR-005** : Enregistrer et retrouver les hypothèses par projet, y compris incomplètes ; préserver les données, parts modales et inconnues existantes.
- **FR-006** : Expliquer les valeurs invalides ou manquantes et distinguer un zéro connu d'une donnée inconnue.
- **FR-007** : Présenter les résultats comme estimations théoriques et non comme mesures, horaires garantis ou affectation réelle.
- **FR-008** : Préserver la consultation de la carte sans API et rendre les contrôles accessibles sur ordinateur et mobile.
- **FR-009** : Ne pas modifier automatiquement les lignes ou horaires existants ; la comparaison à la flotte disponible relève de #107.
- **FR-010** : Construire les départs en fonction des correspondances sélectionnées, d'un temps de transfert minimal et d'une attente maximale réglables ; préciser où s'applique cette attente. Présenter par heure, pour chaque passage, sa minute et son nombre théorique de voyageurs lorsque calculable sans répartition inventée.
- **FR-011** : Le cycle comprend le trajet retour de la navette vers son départ, qu'elle soit pleine ou vide ; ne pas estimer pour l'instant le flux voyageurs retour.
- **FR-012** : Utiliser, sur demande, les durées théoriques des courses SIBRA compatibles par demi-heure et dans chaque sens, avec leur provenance et leur date ; permettre leur remplacement manuel. Les tranches sans course sont estimées par interpolation entre les moyennes voisines, ou par la plus proche aux extrémités ; sans course compatible, la durée reste inconnue. Les durées GTFS restent des estimations, pas des mesures routières. L’acquisition automatique reste à définir. La conservation de relevés Google Maps dépend de la vérification des conditions applicables.
- **FR-013** : Répartir uniformément les flux issus du giratoire et des parts de sortie par minute ; ajouter le temps moyen réglable entre voiture et arrêt, initialement de trois minutes.

### Key Entities

- **Projet** : conserve données amont et hypothèses propres à l'étude.
- **Période et sens** : contexte des flux, temps et résultats, avec leurs inconnues.
- **Hypothèses de flotte** : capacités, cadence et pauses modifiables, associées au projet.
- **Estimation** : voyageurs, départs, cycles et véhicules, sous réserve de données suffisantes.

## Success Criteria

### Measurable Outcomes

- **SC-001** : Les exemples complets validés par le propriétaire produisent les résultats attendus pour chaque période étudiée.
- **SC-002** : Chaque champ requis manquant est identifiable et aucun résultat qui en dépend n'est présenté comme connu.
- **SC-003** : Deux projets distincts retrouvent chacun 100 % de leurs hypothèses enregistrées, sans modification de leurs parts modales.
- **SC-004** : Les parcours de saisie, sauvegarde et reprise sont vérifiés sur ordinateur et mobile.

## Assumptions

- Étude V0 théorique, indépendante d'une affectation réelle et de la disponibilité de la flotte.
- Les profils existants répartissent les flux uniformément dans chaque tranche de deux heures, conformément à la décision du propriétaire.
- Les temps de #105 comprennent marche et attente : ils ne représentent pas directement le temps de conduite d'un véhicule. Le mode de collecte des durées Google Maps reste à préciser avec le propriétaire.
- Décisions du propriétaire : le flux retour n'est pas étudié ; les temps de retour du véhicule restent nécessaires ; la correspondance avec les lignes choisies commande les départs, avec un temps de transfert minimal et une attente maximale réglables. Les horaires SIBRA choisis servent de première approximation indicative des temps de trajet ; les plages sans course sont estimées à partir des durées voisines ; le retour non choisi reste inconnu et sera défini dans #108.
- La répartition des voyageurs entre les lignes est reportée. L'objectif actuel est d'afficher les rotations vers le point de correspondance respectant les temps de transfert minimal et maximal ; une comparaison multicritère est reportée.
- Le temps moyen voiture–arrêt est modifiable et vaut trois minutes par défaut. Les arrivées sont uniformes dans chaque tranche de deux heures.
- Le chargement et déchargement à destination dure par défaut 18 secondes et reste modifiable ; le bus retourne au parc plein ou vide. Cette hypothèse ne constitue pas un planning de pauses des conducteurs.
- La validation des hypothèses métier ci-dessus précède l'implémentation des calculs.

## Décision de présentation supplémentaire

La destination validée mène à une vue dédiée aux rotations : temps voiture–arrêt, limites de transfert, puis horaires par heure, minute et voyageurs théoriques. Un survol de deux secondes ou une activation au clavier ou au toucher révèle les passages des lignes choisies les plus proches à l’arrivée aller. Les passages proches ne sont pas présentés comme des correspondances garanties. Le transport des voyageurs au retour sera étudié dans une prochaine version ; le temps de retour du véhicule reste nécessaire au calcul de flotte.
