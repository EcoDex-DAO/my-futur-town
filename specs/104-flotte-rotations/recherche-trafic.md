# Recherche : temps routiers selon le trafic

- [Valhalla](https://github.com/valhalla/valhalla/blob/master/docs/docs/api/route/overview.md) est un moteur libre utilisant notamment OpenStreetMap ; il accepte des données de trafic historiques et en direct fournies séparément. Les vitesses par défaut ne sont pas des mesures de congestion ([documentation](https://valhalla.github.io/valhalla/speeds/)).
- Les [données ouvertes nationales](https://transport.data.gouv.fr/datasets/etat-de-circulation-en-temps-reel-sur-le-reseau-national-routier-non-concede?locale=fr) publient notamment des vitesses en temps réel sur le réseau routier national non concédé. La couverture des rues reliant le pôle aux destinations n'est pas établie ; ce jeu seul ne garantit pas des prévisions locales par demi-heure.
- [TomTom Routing API](https://docs.tomtom.com/routing-api/documentation/tomtom-maps/v1/product-information/introduction) propose des temps intégrant trafic réel et historique. C'est un service commercial, pas une source ouverte ; couverture, conditions et coût doivent être vérifiés avant adoption.
- [Google Routes API](https://developers.google.com/maps/documentation/routes/traffic-model) propose aussi des prévisions, mais dépend d'un compte et de conditions commerciales. Les temps futurs restent des estimations.

Aucune source ouverte vérifiée à ce stade ne garantit des prévisions de temps de parcours par demi-heure pour les rues d'Annecy. Le choix de fournisseur et la méthode de prévision restent ouverts ; ne pas présenter une durée statique comme du trafic réel.

## Sources locales repérées

- [Diagnostic mobilité du Grand Annecy, tableau 4 page 19](https://www.grandannecy.fr/fileadmin/mediatheque/fichiers/Mon_quotidien/PLUI-HMB/Documents/Bibliotheque/01-RAPPORT_DE_PRESENTATION/1-DIAGNOSTIC/FICHES_DIAGNOSTICS/PLUI_DIAG_MOBILITE_COMMUNES.pdf#page=25), document mis à jour en mars 2026 : temps de trajet en heures creuses et de pointe entre secteurs. Par exemple Annecy–Poisy : 12 et 17 minutes ; Annecy–Saint-Jorioz : 20 et 28 minutes. Source indiquée : Google Maps. Ce sont des trajets intercommunaux, pas Trésums–gare ; dates exactes et conditions des relevés à vérifier. La publication gratuite ne prouve pas une licence de réutilisation libre des données sous-jacentes.
- [Bilan provisoire du plan de circulation de la ville d'Annecy, 2025](https://www.annecy.fr/fileadmin/mediatheque_annecy/Ma_ville/Am%C3%A9nagement_du_territoire/plan_de_circulation/20250825_Bilan-provisoire-plan-circulation.pdf) : comparaisons de comptages et graphiques horaires sur certains axes. Les volumes ne permettent pas d'en déduire seuls des temps de parcours.
- [Trafic routier en Haute-Savoie, DDT 74](https://www.data.gouv.fr/datasets/trafic-routier-en-haute-savoie), Licence Ouverte 2.0 : comptages annuels géolocalisés, utiles pour les flux mais pas pour établir une durée par demi-heure.

Les rapports locaux peuvent documenter des hypothèses à valider, sans transfert automatique de leurs ratios à un autre trajet. Aucune valeur n'a été choisie pour le modèle.

## Décision provisoire du propriétaire

Utiliser les temps des courses SIBRA compatibles comme première estimation selon l'heure, en attendant une méthode plus précise. Le fichier GTFS local comporte des courses de Trésum vers la gare sur les lignes 26 et 27. Pour le 10 décembre 2026, leurs temps planifiés sont respectivement d'environ 6 à 8 minutes et 7 à 9 minutes. Ils peuvent comprendre des horaires interpolés, ne constituent pas une mesure de trafic et ne garantissent pas le temps de la navette. Le retour doit être étudié séparément ; les plages sans données restent inconnues.
