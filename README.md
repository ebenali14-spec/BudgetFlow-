# BudgetFlow

Application web de gestion de budget personnel. L'utilisateur crée des **périodes budgétaires**, répartit son budget entre des **catégories** (alimentation, logement, etc.), suit ses **dépenses** et déclare des **dépenses imprévues**. Le backend propose un calcul de répartition adapté au profil de l'utilisateur (étudiant ou parent) et à sa situation de logement.

## Fonctionnalités

- Création, modification et suppression de périodes budgétaires
- Répartition automatique du budget par catégorie, selon le profil et le logement
- Détail d'une catégorie et suivi des dépenses
- Déclaration de dépenses imprévues
- Simulations enregistrées par utilisateur

## Technologies

- **Frontend** : Angular 20
- **Backend** : Spring Boot 4, Java 17, Spring Data JPA, API REST (port 8090)
- **Base de données** : PostgreSQL
- **Données de démonstration** : `Local/db.json`, servi par json-server (port 3000)

## Structure

```
BudgetFlow/
├── frontend/   Application Angular (périodes, catégories, dépenses imprévues)
├── Backend/    API Spring Boot (utilisateurs, périodes, catégories, calcul de répartition)
└── Local/      Données de démonstration (db.json)
```

## Lancer le projet

Prérequis : Node.js, Java 17, PostgreSQL.

1. **Données de démonstration** (utilisées par le frontend) :
   ```bash
   cd Local
   npx json-server db.json
   ```
   Le serveur écoute sur http://localhost:3000.
2. **Frontend** :
   ```bash
   cd frontend
   npm install
   npm start
   ```
   L'application est disponible sur http://localhost:4200.
3. **Backend** (optionnel pour la démo) : crée la base PostgreSQL `dbBudgetFlow`, renseigne ton mot de passe dans `Backend/src/main/resources/application.properties`, puis :
   ```bash
   cd Backend
   ./mvnw spring-boot:run
   ```
   L'API est disponible sur http://localhost:8090.

## Auteures

**Eya Benali**

**Arwa Barnat**
