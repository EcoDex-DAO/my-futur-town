# Captation du pôle des Trésums — issue #59

**Branche** : `EcoDex-DAO/issue-59-captation`  
**Date** : 2026-12-02  
**Statut** : brouillon, méthode de captation à préciser  
**Entrée** : [issue #59](https://github.com/EcoDex-DAO/my-futur-town/issues/59) ; répartition des flux validée par le propriétaire, livrée par la [PR #87](https://github.com/EcoDex-DAO/my-futur-town/pull/87).

## Correction validée le 2026-12-05

Les étapes 1 et 2 conservent les flux entrants journaliers et leurs répartitions vers les sorties. L’étape 3 décrit le profil du flux entrant total de chaque branche, indépendamment des anciens profils par mouvement. L’étape 4 applique un taux propre à chaque branche de sortie au flux sortant calculé à partir des entrées et des répartitions. Les anciennes hypothèses de captation sur les entrées, leurs sources et les profils par mouvement restent conservés sans copie ni conversion automatique ; les nouveaux profils et taux restent inconnus jusqu’à saisie. Les règles ci-dessous sur la captation entrante décrivent l’ancien comportement et sont remplacées par cette correction.

## Clarifications

### Session 2026-12-02

- Q : La première version comprend-elle la captation seule ou aussi l'occupation ? → R : La captation seule, d'abord.
- Q : Sur quels flux appliquer le taux modifiable ? → R : Un sélecteur pour chaque branche.
- Q : Comment traiter les volumes existants exprimés en véhicules ? → R : Les considérer comme des voitures pour le calcul, en affichant cette hypothèse.
- Q : Comment rendre les profils horaires plus lisibles ? → R : Un tableau avec les tranches horaires en lignes et les autres branches en colonnes pour la branche entrante choisie.

## User Scenarios & Testing

### Scénario 1 — Comprendre une estimation de captation (P1)

Le propriétaire souhaite explorer combien de voitures pourraient être captées par le pôle sur une journée, à partir de flux et d'hypothèses explicites. Le résultat doit rester compréhensible et modifiable sans être présenté comme un comptage.

**Test indépendant** : utiliser un jeu fictif identifié comme tel, modifier une hypothèse et vérifier que le résultat et sa provenance restent lisibles.

1. **Étant donné** des données et hypothèses suffisantes, **quand** le propriétaire consulte le résultat, **alors** il voit une estimation en voitures par jour et les hypothèses qui la produisent.
2. **Étant donné** une donnée nécessaire inconnue, **quand** il consulte le résultat, **alors** l'inconnu reste visible et aucun zéro n'est inventé.
3. **Étant donné** une hypothèse modifiée, **quand** il consulte à nouveau le résultat, **alors** celui-ci reflète la nouvelle hypothèse et reste identifié comme une estimation.
4. **Étant donné** une branche entrante de 1 000 voitures par jour et un taux hypothétique de 5 %, **quand** le propriétaire sélectionne ce taux pour cette branche, **alors** l'estimation pour cette branche est de 50 voitures par jour.

### Scénario 2 — Retrouver son travail (P1)

Le propriétaire reprend son projet existant et ses données de circulation sans remplacement ni préremplissage automatique.

**Test indépendant** : enregistrer un brouillon de test, le rouvrir, puis vérifier que les projets et données antérieurs sont inchangés.

1. **Étant donné** un projet existant, **quand** le propriétaire travaille sur une hypothèse de captation, **alors** les données préexistantes restent disponibles et ne sont pas écrasées automatiquement.
2. **Étant donné** un brouillon enregistré, **quand** il le rouvre, **alors** ses valeurs, inconnues et provenances sont conservées.

### Edge Cases

- Distinguer une valeur nulle explicitement saisie d'une valeur inconnue ou absente.
- Signaler les données invalides, incompatibles ou incomplètes ; ne pas inventer les répartitions manquantes.
- Préserver les données existantes en cas d'échec d'enregistrement ou de modifications concurrentes.
- Les sorties de parking peuvent concerner une arrivée la veille ; un nombre d'arrivées par jour ne détermine pas une occupation simultanée.

## Requirements

### Functional Requirements

- **FR-001** : Permettre d'explorer une captation journalière exprimée en voitures par jour à partir de données et d'hypothèses identifiées.
- **FR-002** : Permettre de modifier les hypothèses retenues et de distinguer les valeurs inconnues des zéros.
- **FR-003** : Présenter séparément les mesures disponibles, les hypothèses et les résultats calculés, avec leurs sources, dates, unités et limites lorsqu'elles sont connues.
- **FR-004** : Préserver les projets, branches, flux, répartitions, profils et autres données existants ; aucune substitution ou modification automatique du projet personnel.
- **FR-005** : Permettre l'enregistrement et la reprise des hypothèses et valeurs inconnues, sans écrasement silencieux en cas de conflit.
- **FR-006** : Présenter les erreurs et données manquantes de façon compréhensible, sur ordinateur et mobile.
- **FR-007** : Ne pas déduire une destination finale d'une branche de sortie, ni une part captable d'un comptage routier seul.
- **FR-008** : La première version traite la captation journalière. Le calcul d'occupation est réservé à une étape ultérieure.
- **FR-009** : Proposer pour chaque branche d'entrée un sélecteur de taux modifiable entre 0 % et 100 %, sans attribuer automatiquement un taux aux données existantes.
- **FR-010** : Estimer la captation de chaque branche par son flux quotidien de voitures multiplié par son taux ; le total est la somme des estimations par branche lorsque toutes sont connues. Afficher l'inconnu pour toute contribution ou tout total impossible à calculer.

Le taux s'applique au flux entrant de la branche, pas à une destination finale déduite des sorties. Pour cette première version, les volumes en véhicules sont considérés comme des voitures pour le calcul : cette hypothèse doit être affichée et ne transforme pas les volumes en mesures de voitures.

### Key Entities

- **Flux entrant et répartition** : données de circulation existantes, dont le volume, les branches et la provenance ; une branche de sortie ne définit pas la destination finale.
- **Hypothèse de captation** : taux modifiable propre à une branche entrante et son origine.
- **Estimation** : résultat journalier calculé, associé à ses entrées, unités et limites.
- **Projet ou brouillon** : ensemble de données propres au travail du propriétaire, conservé séparément des exemples fictifs.

## Success Criteria

### Measurable Outcomes

- **SC-001** : Dans les scénarios de vérification retenus, 100 % des résultats affichés indiquent leur unité et leur statut d'estimation.
- **SC-002** : Pour 100 % des cas testés avec une donnée nécessaire absente, l'absence reste visible et n'est pas transformée en zéro.
- **SC-003** : Un brouillon de test enregistré et rouvert conserve ses hypothèses, ses inconnues et leur provenance ; les projets antérieurs restent inchangés.
- **SC-004** : Les scénarios retenus sont utilisables sur un écran de bureau et un écran mobile ; leurs erreurs sont compréhensibles.

## Assumptions

- Les données de la PR #87 constituent le point de départ ; leur nature et leur périmètre ne deviennent pas des mesures du seul fait de leur utilisation.
- Le scénario de 275 voitures/jour cité dans l'issue est un exemple fictif non calibré : 11 000 × 50 % × 5 %, avant contrainte de capacité. Il n'est ni une valeur par défaut validée ni une prévision.
- Les trajets poursuivant en voiture hors Annecy ne sont pas captés dans l'exemple V0 de l'issue. La méthode applicable au produit reste à préciser avec le propriétaire.
- Les données locales disponibles ne suffisent pas à établir seules les destinations finales ou un taux de captation. Leur représentativité, leur période, leur sens et les catégories de véhicules restent à vérifier.
- Le calcul de l'occupation, des durées de stationnement et du stock nocturne relève d'une étape ultérieure. La captation journalière ne représente pas un nombre de places occupées simultanément.
