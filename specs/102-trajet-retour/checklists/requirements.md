# Contrôle de qualité : trajet retour

**Objet** : vérifier la spécification avant planification  
**Créé** : 2026-12-10  
**Spécification** : [spec.md](../spec.md)

## Qualité du contenu

- [x] Sans choix techniques d'implémentation
- [x] Centré sur le besoin et lisible pour le propriétaire
- [x] Sections obligatoires renseignées

## Complétude

- [ ] Aucune clarification ouverte
- [ ] Exigences toutes précises et vérifiables
- [x] Critères mesurables et indépendants de la technologie
- [ ] Scénarios d'acceptation complets
- [x] Cas limites identifiés
- [x] Périmètre, dépendances et hypothèses identifiés

## Préparation

- [ ] Tous les critères d'acceptation sont définis
- [x] Parcours principaux couverts
- [x] Résultats vérifiables définis
- [x] Aucun détail d'implémentation dans la spécification

## Notes

- Le propriétaire a précisé que le retour utilise une ligne existante et des données sourcées proches des temps réels. Une période sans horaire utilise les durées disponibles de la ligne retour ; la méthode d'estimation et le cas sans aucune durée restent à décider. Aucune assimilation automatique à l'aller.
- Le comportement effectif de #106 reste à vérifier après son commit stable, sans toucher à son espace en cours.
