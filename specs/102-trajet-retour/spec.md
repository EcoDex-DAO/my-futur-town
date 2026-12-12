# Spécification : trajet retour de la navette

**Branche** : `EcoDex-DAO/issue-108-retour`  
**Créée** : 2026-12-10  
**État** : brouillon, décisions du propriétaire attendues  
**Contexte** : [#108](https://github.com/EcoDex-DAO/my-futur-town/issues/108), [#90](https://github.com/EcoDex-DAO/my-futur-town/issues/90), [#106](https://github.com/EcoDex-DAO/my-futur-town/issues/106).

La V0 a été validée par le propriétaire pour livraison commune le 13 décembre 2026. La comparaison à la flotte disponible (#107) est reportée en V2. La validation ne résout pas les limites et questions encore mentionnées ci-dessous : les cycles dont le retour commence après minuit et la sélection d'une ligne sans course exploitable restent à traiter.

## Clarifications

### Session 2026-12-10

- Q : Comment définir le trajet retour ? → R : Définir librement les arrêts, avec ou sans ligne.
- Q : Quelle durée utiliser sans horaire retour exploitable ? → R : Se baser sur les données aller.
- Q : Quelle journée de service utiliser après minuit ? → R : Conserver la journée de service du départ, y compris les horaires après 24 h.
- Q : Comment traiter l'estimation lorsque les parcours diffèrent ? → R : Utiliser une hypothèse pour le moment ; étudier des données plus fiables en fin de projet (par exemple Maps, OpenStreetMap avec Valhalla ou calcul théorique).
- Précision ultérieure : comme à l'aller, choisir une ligne retour depuis le même endroit pour obtenir le trajet et calculer sa durée à partir des horaires. Ce choix remplace la définition libre avec ou sans ligne.
- Emplacement demandé : le retour doit être définissable depuis l'écran « Destination enregistrée », illustré par la capture du propriétaire.
- Précision ultérieure dans #108 : utiliser une ligne existante et les horaires ou données disponibles les plus proches des temps réels, en affichant leur provenance et leurs limites. La définition libre est reportée. Le traitement des horaires manquants reste à préciser ; ne pas assimiler automatiquement les temps aller et retour.
- Précision transmise par l'orchestrateur : si une période n'a pas d'horaire exploitable, estimer sa durée à partir des durées disponibles de la ligne retour et signaler la provenance et le caractère estimé. La méthode et le cas sans aucune durée retour restent à confirmer.
- Parcours précisé par le propriétaire : quatre fenêtres successives pour définir l'aller, définir le retour avec le même type d'interface, choisir les lignes de correspondance proches, puis consulter les rotations et ajuster leurs variables. La définition du retour reste accessible depuis « Destination enregistrée ».
- Précision ultérieure : supprimer l'écran intermédiaire « Destination enregistrée » et passer directement d'une étape utile à la suivante. Conserver la possibilité de revenir modifier les trajets.

## User Scenarios & Testing

### User Story 1 — Définir le retour (P1)

La personne qui étudie la liaison choisit une ligne retour depuis le point de correspondance vers le parking et enregistre le trajet obtenu, avec ses arrêts ordonnés et son sens. Elle peut le retrouver sans altérer l'aller.

**Test indépendant** : enregistrer un retour différent de l'aller, rouvrir le projet et comparer les deux parcours.

1. **Étant donné** un aller défini, **quand** un retour différent est choisi et enregistré, **alors** son ordre et son sens sont conservés sans modifier l'aller.
2. **Étant donné** un retour incomplet, **quand** le projet est rouvert, **alors** son état incomplet reste identifiable et aucune durée complète n'est inventée.
3. **Étant donné** un trajet aller enregistré, **quand** la personne continue, **alors** le choix du retour s'ouvre directement, sans écran intermédiaire.

### User Story 2 — Estimer la durée retour (P1)

La personne consulte une durée retour issue des horaires disponibles, avec période, source, hypothèses et limites visibles. Elle distingue une durée inconnue d'une durée nulle.

**Test indépendant** : comparer les résultats pour un sens compatible, un sens inverse et une absence d'horaires, y compris après minuit.

1. **Étant donné** des horaires compatibles avec le retour choisi, **quand** une estimation est demandée, **alors** la durée et les données utilisées sont identifiables.
2. **Étant donné** des horaires retour incompatibles ou absents, **quand** aucune estimation fiable n'est disponible, **alors** l'incertitude est visible et aucune durée nulle ni durée aller n'est supposée automatiquement.
3. **Étant donné** une course franchissant minuit, **quand** sa durée est calculée, **alors** l'ordre temporel et le changement de jour sont respectés.

### User Story 3 — Utiliser le retour dans les rotations (P2)

La personne obtient une estimation des cycles et des véhicules utilisant la durée retour distincte et les temps de chargement et déchargement configurables.

**Test indépendant** : comparer deux scénarios identiques sauf pour la durée retour, puis vérifier un retour incomplet.

1. **Étant donné** les données nécessaires complètes, **quand** la durée retour change, **alors** les cycles et besoins en véhicules sont recalculés à partir de cette durée.
2. **Étant donné** une durée nécessaire inconnue, **quand** le calcul est demandé, **alors** il indique la donnée manquante sans présenter une estimation complète comme certaine.

### Edge Cases

- Arrêts absents, dans le mauvais ordre ou non desservis dans le sens retour ; parcours partiel.
- Aucun service pour le jour ou la période, calendrier exceptionnel, horaires après 24 h et course à cheval sur minuit.
- Plusieurs horaires compatibles, durée variable selon la période, source ou valeur indisponible.
- Projet ancien sans retour, réouverture, modification et conflits éventuels : préserver les données existantes.

## Requirements

### Functional Requirements

- **FR-001** : Permettre de choisir et conserver un retour du point de correspondance au parking, avec arrêts ordonnés et sens propres.
- **FR-002** : Ne pas déduire silencieusement le parcours, le sens ou la durée retour de l'aller.
- **FR-003** : Estimer la durée à partir des horaires compatibles disponibles et montrer période, source, hypothèses et inconnues pertinentes.
- **FR-004** : Pour un retour après minuit, conserver la journée de service du départ pour rechercher les horaires, y compris ceux exprimés après 24 h ; traiter le changement de jour sans durée négative.
- **FR-005** : Réutiliser la durée retour dans l'estimation des cycles et véhicules, avec les temps configurables de chargement et déchargement.
- **FR-006** : Signaler les données incomplètes ou indisponibles et distinguer inconnu et zéro.
- **FR-007** : Sauvegarder et rouvrir le retour sans perte ni modification des projets, scénarios, répartitions et autres données existants.
- **FR-008** : Prévoir des contrôles utilisables sur ordinateur et mobile, accessibles au clavier, et des messages compréhensibles.
- **FR-009** : Permettre de choisir une ligne retour depuis le point de correspondance afin d'obtenir le trajet vers le parking et ses arrêts dans le bon sens.
- **FR-010** : En l'absence d'horaire exploitable pour une période, estimer la durée à partir des durées disponibles de la ligne retour ; afficher provenance, caractère estimé et limites. [NEEDS CLARIFICATION: Quelle méthode choisir entre les durées retour disponibles et que faire s'il n'en existe aucune ?] Ne pas assimiler automatiquement la durée retour à celle de l'aller.
- **FR-011** : Après l'enregistrement de l'aller, ouvrir directement la définition du trajet retour ; permettre de revenir modifier les trajets depuis le parcours.
- **FR-012** : Organiser l'étude en quatre fenêtres successives : trajet aller, trajet retour, lignes de correspondance proches, puis rotations avec variables ajustables.
- **FR-013** : Proposer pour le retour une fenêtre du même type que celle de l'aller, tout en conservant les choix propres à chaque sens.

### Key Entities

- **Trajet retour** : origine, destination, arrêts ordonnés, sens et données de référence propres au retour.
- **Estimation de durée** : valeur éventuelle, période, provenance et hypothèses ou raison de l'absence de valeur.
- **Scénario de rotations** : durées aller et retour et temps configurables nécessaires à l'estimation du cycle et de la flotte.

## Success Criteria

### Measurable Outcomes

- **SC-001** : Dans les scénarios de validation, 100 % des retours enregistrés sont retrouvés avec leurs arrêts et leur sens, sans changement de l'aller.
- **SC-002** : Les tests couvrent un trajet compatible, un sens incompatible, une absence d'horaires et au moins un passage après minuit ; aucune durée inconnue n'est présentée comme zéro.
- **SC-003** : Les tests montrent que la durée retour et les temps configurables sont pris en compte dans le cycle et la flotte lorsque les données nécessaires sont disponibles.
- **SC-004** : Les projets préexistants testés restent lisibles et leurs données inchangées après sauvegarde et réouverture ; les parcours sont vérifiés sur ordinateur et mobile.

## Assumptions

- L'étude est théorique ; les horaires ne prouvent ni les conditions de circulation réelles ni les places disponibles.
- Les voyageurs et correspondances au retour sont hors périmètre de #108.
- L'intégration aux rotations dépend d'un état stable et validé de #106. Ses modifications locales en cours ne sont ni copiées ni modifiées.
- Une seule PR commune est prévue après validation complète ; aucune livraison ou fusion séparée pour cette issue.
- Si aucune durée de la ligne retour n'est disponible, le traitement reste à définir avec le propriétaire ; les deux trajets peuvent différer.
- Les sources ou méthodes plus fiables proposées seront étudiées en fin de projet ; leur choix et leur utilisation ne sont pas décidés dans cette issue.
