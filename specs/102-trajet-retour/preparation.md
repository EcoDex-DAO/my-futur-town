# Préparation indépendante — issue #108

Ce document prépare les vérifications sans anticiper l'intégration de #106 ni remplacer le plan Spec Kit, qui attend les clarifications.

**État au 13 décembre 2026** : la V0 a été validée pour la livraison commune. Les points ouverts ci-dessous restent des limites ; la comparaison à la flotte disponible (#107) est reportée en V2.

## Parcours à vérifier

1. Après l'enregistrement de l'aller, choisir directement une ligne existante dans le sens du point de correspondance vers le parking. Vérifier les arrêts ordonnés, enregistrer et rouvrir le projet.
2. Choisir un retour différent de l'aller ; vérifier que modifier l'un ne modifie pas l'autre et que la source des horaires et les limites sont visibles.
3. Vérifier une période disposant d'horaires et une période sans horaire mais avec d'autres durées disponibles sur la même ligne retour. Vérifier que la seconde valeur est annoncée comme estimée et que sa provenance est identifiable. La méthode exacte attend la décision du propriétaire.
4. Vérifier une ligne sans aucune durée retour : le comportement reste à préciser ; aucune durée aller ou valeur zéro ne doit être attribuée automatiquement.
5. Vérifier une course qui commence avant minuit et se termine après, et une course exprimée au-delà de 24 h. Utiliser la journée de service du départ et vérifier une durée positive et chronologiquement correcte.
6. Vérifier arrêt manquant, mauvais sens, service absent ou hors calendrier, puis ouverture d'un ancien projet sans retour : signaler les inconnues sans altérer les données.
7. Après disponibilité et validation du commit stable #106, vérifier la propagation de la durée retour dans le cycle et la flotte avec les temps de chargement et déchargement configurables ; inclure les cas incomplets.
8. Vérifier les parcours sur ordinateur et mobile, au clavier, ainsi que l'enregistrement et la reprise sans écrasement des données existantes.

## Dépendances et livraison

- #106 signale le commit local `730a114` (base `b7e8472`) : 303 tests, build et deux parcours Playwright ordinateur/mobile réussis. Le projet réel reste non vérifié. Confirmer l'intégration avec l'orchestrateur ; ne pas copier ou modifier l'espace #106.
- La version #106 signale une interpolation puis un prolongement des durées SIBRA manquantes : ce comportement ne constitue pas une décision validée pour le retour.
- L'écran intermédiaire « Destination enregistrée » est supprimé à la demande du propriétaire. La sélection reprend les trajets directs déjà proposés par #106 ; le cas où une ligne n'a aucune course utilisable et les calculs après minuit ne sont pas encore validés.
- Le propriétaire demande désormais quatre fenêtres successives : aller, retour, correspondances proches et rotations. Les correspondances ne doivent plus être présentées comme une partie de la définition de l'aller. Vérifier la reprise des anciens projets et les données transmises aux rotations avec #106.
- Le calcul actuel des cycles ne trouve pas la durée retour lorsque le départ retour intervient après minuit. #106 propose un profil optionnel pour le lendemain civil, alimenté en distinguant jours civils et jours de service ; le choix des courses compatibles avec la journée de service du départ et le calendrier incomplet doit être vérifié avant implémentation.
- `directRoutes` dépend de courses exploitables : une ligne sans aucune course ne peut pas encore être sélectionnée pour y associer une durée saisie. Prévoir une recherche réseau distincte, sans inventer d'horaire.
- #106 regroupe les correspondances compatibles avec les marges choisies sans privilégier une ligne. La méthode est indicative, sans garantie du minimum global ; une course GTFS ne permet pas d'identifier le véhicule physique. En cas de données insuffisantes, les passagers restent inconnus.
- Attendre le choix de la méthode d'estimation pour une période sans horaire et celui du traitement sans aucune durée retour avant de figer les critères correspondants.
- Présenter les résultats et limites à l'orchestrateur. Une seule PR commune est prévue après validation complète.
