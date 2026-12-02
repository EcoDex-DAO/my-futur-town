# Plan — choix des tronçons

Réutiliser les géométries OSM, l'interaction cartographique et le stockage de trafic existants. Ajouter une orientation facultative au tronçon afin de lire les données anciennes sans migration destructive ; conserver séparément toutes les données par sens et jour. Les anciens tronçons sans orientation explicite suivent l'ordre de la géométrie, sauf indication OSM inverse. Une orientation manuelle ne modifie pas les données OSM ni les volumes existants.

La sélection multiple reste active jusqu'à sa clôture ; un panneau réduit libère la carte sur mobile. Conserver l'enregistrement explicite et le contrôle de conflit. Tester sélection, inversion, persistance, compatibilité ancienne et erreurs sur bureau et mobile.
