# Validation et limites

- Build de production : réussi.
- Suite Vitest : 316 tests réussis avec deux processus et un délai de 30 secondes. Un premier lancement simultané au build a dépassé le délai de cinq secondes sur cinq tests SIBRA.
- Capture mobile disponible dans `docs/captures/issue-111/mobile.png`. Le premier rendu à largeur intermédiaire a révélé un en-tête serré : correction ajoutée, à revérifier. Le navigateur de test isolé n’a pas terminé le premier parcours dans le délai ; les interactions, la sélection et le fonctionnement sans API restent à vérifier. La capture ordinateur reste à faire.
- Aucune mesure de performance ni étude auprès de débutants. Les ressources cartographiques et WebGL restent nécessaires. Penpot est suivi séparément.
