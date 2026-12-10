# Plan

Réutiliser le moteur direct de #103 et les horaires locaux issus de #89. Conserver les 24 positions horaires en exprimant les indisponibilités par null ; calculer les statistiques sur les valeurs connues. Afficher les distances de marche et le détail du trajet choisi, puis rechercher le retour séparément avec les mêmes hypothèses. Conserver le format enregistré existant. Vérifier calculs, cas limites, reprise et affichage ; ne pas créer de PR séparée.

## Correspondances

Réutiliser les courses GTFS individuelles et les arrêts proches de la destination. Apparier les arrivées du trajet choisi aux prochains départs des deux sens disponibles des lignes choisies, avec distance de marche et marge minimale de 120 secondes. Limiter la recherche à la fin du lendemain et signaler les calendriers manquants et les hypothèses. Conserver les préférences dans le même enregistrement compatible.
