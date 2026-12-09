# Analyse de cohérence

Les trois propositions de #103 classent déjà les trajets selon la moyenne des départs disponibles. Les échantillons éliminent les heures inconnues : l’heure est perdue. #105 nécessite donc un profil conservant explicitement les 24 heures ; il réutilise la même recherche GTFS. Le retour est recherché indépendamment. Les statistiques ne permettent pas de conclure à une mesure de trafic. La sauvegarde existante est conservée et les résultats sont recalculés à partir des hypothèses sauvegardées.
