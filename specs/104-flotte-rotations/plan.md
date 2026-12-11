# Plan — issue #106

Les données routières, mouvements, captation et parts modales restent la source de demande. Les profils entrants de deux heures sont distribués uniformément et décalés du temps réglable entre voiture et arrêt, initialement trois minutes. Les horaires GTFS des lignes sélectionnées servent de correspondances. Les durées par demi-heure et par sens proviennent par défaut des moyennes des courses SIBRA compatibles ; elles sont modifiables et restent inconnues sans course ou retour compatible. Le déchargement dure 18 secondes ; le retour du véhicule est compté sans étudier les voyageurs du retour. Les résultats restent théoriques, sans affectation par ligne et sans modifier les données amont.

La saisie et la provenance des hypothèses sont isolées par projet avec contrôle des conflits. Les estimations Google Maps ne doivent pas être conservées avant vérification des conditions applicables au relevé manuel ; les conditions Google Maps Platform limitent notamment la conservation des contenus et n’établissent pas à elles seules les droits sur un relevé manuel de Google Maps.

Validation : exemples calculés à la main, inconnues et zéro, changement de projet et reprise, conflits, interface ordinateur et mobile. Les règles de déduplication et d’attente devront être validées par le propriétaire.
