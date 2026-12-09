# Validation — issue #105

- Branche reprend `995abc8` par avance rapide ; historique #101 et #103 conservé.
- Tests unitaires : 282 réussis ; cinq tests ciblés couvrent notamment les 24 heures, l’absence de service, le calendrier de la veille et le retour.
- Compilation de production et contrôle TypeScript : réussis.
- Parcours navigateur 1440 px et 390 px : réussis, avec sauvegarde et reprise.
- L’aperçu local utilise le port 4180. Une capture Orca a échoué par expiration du runtime.
- Les temps sont des estimations GTFS sur des départs horaires, sans données de trafic mesurées. Les heures sans course trouvée restent inconnues ; aucun départ du lendemain n’est recherché. Le classement porte sur les heures disponibles ; les taux de disponibilité peuvent différer. La marche est à vol d’oiseau et la distance du trajet bus n’est pas calculée. La date de référence doit appartenir à l’extrait GTFS.
- Le retour est facultatif et calculé séparément. La sélection est enregistrée avec l’aller ; les résultats sont recalculés à partir des horaires disponibles. La répartition des voyageurs entre destinations et le dimensionnement de flotte restent hors de cette étape.
