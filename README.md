# LaunchIQ

**Quel soin lancer, pour qui et à quel prix ?**

LaunchIQ est une application de Business Intelligence pour les marques de cosmétiques. Elle lit plus d'un million d'avis de clientes, compare 326 segments du marché et recommande un produit à lancer.

**Application : https://yosraftiss.github.io/launchiq/**

![Aperçu de LaunchIQ](apercu.jpg)

## Ce que fait l'application

- Tableau de bord interactif : un clic sur un graphique met les autres à jour.
- Assistant : il répond à une question avec un produit, un prix et un défaut à éviter.
- Studio : on teste une idée, le score change avec le prix et le type de peau.
- Arbre des reproches, concurrents, ingrédients.
- Exports en PDF, Excel et CSV.

## Comment c'est fait

- Python et Pandas pour nettoyer les données.
- Entrepôt en étoile en SQL : 10 tables, 1 093 888 avis.
- Rapport Power BI de 7 pages, avec les mêmes chiffres que le site.
- Site en JavaScript, avec ECharts et jsPDF.

## Limites

- Un avis montre un intérêt, pas une vente.
- Les données viennent d'un seul vendeur, surtout américain, jusqu'en mars 2023.

## Données

« Sephora Products and Skincare Reviews », Nady Inky, Kaggle, licence CC BY 4.0. Les données ont été nettoyées et regroupées.

## Autrice

Yosra Ftiss, étudiante en Business Intelligence, ISG Sousse.
