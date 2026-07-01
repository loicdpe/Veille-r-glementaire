# Mon Patrimoine

Suivi de patrimoine personnel — inspiré de Finary, mais gratuit et auto-hébergé.

Application web mono-utilisateur pour suivre l'évolution de votre patrimoine net :
comptes bancaires, épargne, bourse (actions/ETF), crypto, immobilier, prêts.

## Pourquoi pas d'agrégation bancaire automatique ?

Une vraie agrégation bancaire automatique (à la Plaid/Powens/Budget Insight) est un
service payant chez tous les fournisseurs sérieux — l'utiliser réintroduirait des
frais. Cette app fait donc le choix :

- **Saisie manuelle** des soldes pour les comptes courants, épargne, immobilier, prêts.
- **Import CSV** des relevés bancaires pour accélérer la saisie des transactions
  (formats FR/ISO, virgule ou point-virgule, montants avec virgule décimale).
- **Cours automatiques et gratuits** pour la bourse et la crypto, via les APIs
  publiques [CoinGecko](https://www.coingecko.com/) (crypto) et Yahoo Finance
  (actions/ETF) — aucune clé API requise.

## Stack technique

- [Next.js](https://nextjs.org/) (App Router, TypeScript, Tailwind CSS v4)
- SQLite (fichier local) via [Drizzle ORM](https://orm.drizzle.team/) + `better-sqlite3`
- [Recharts](https://recharts.org/) pour les graphiques
- Authentification par mot de passe unique (pas de compte multi-utilisateurs)

## Démarrage

```bash
npm install
cp .env.example .env
# éditez .env et définissez APP_PASSWORD
npm run dev
```

L'app est disponible sur http://localhost:3000. Le mot de passe demandé est celui
défini dans `APP_PASSWORD`.

La base SQLite est créée automatiquement dans `data/app.db` au premier lancement
(pas de migration à lancer manuellement).

Pour explorer l'app avec des données de démonstration :

```bash
npm run db:seed
```

## Variables d'environnement

Voir `.env.example` :

- `APP_PASSWORD` (obligatoire) : mot de passe d'accès à l'application.
- `APP_SECRET` (optionnel) : secret de signature des cookies de session. Si absent,
  `APP_PASSWORD` est réutilisé.
- `DATABASE_PATH` (optionnel) : chemin du fichier SQLite (par défaut `./data/app.db`).

## Fonctionnement

- **Comptes** : chaque compte a un type (compte courant, épargne, bourse, crypto,
  immobilier, prêt, autre actif/dette). Les prêts et autres dettes sont soustraits
  du patrimoine net.
- **Comptes bourse/crypto** : on y ajoute des lignes (ticker Yahoo Finance pour les
  actions/ETF, identifiant CoinGecko pour la crypto) avec une quantité. Le bouton
  « Actualiser les cours » (sur le tableau de bord) récupère les derniers cours et
  recalcule la valeur du compte.
- **Autres comptes** : le solde se met à jour manuellement, ou via import CSV.
- **Historique** : chaque mise à jour de solde crée un point d'historique daté, ce
  qui permet de tracer l'évolution du patrimoine net dans le temps.
- **Import CSV** : sélectionnez le compte cible, chargez le fichier, l'app détecte
  le séparateur et propose une correspondance de colonnes (date / description /
  montant / solde). Si une colonne solde est fournie, elle sert à recaler le solde
  du compte ; sinon les montants importés sont simplement ajoutés au solde connu.

## Limitation connue : déploiement serverless (Netlify/Vercel)

Cette app utilise un fichier SQLite local, ce qui fonctionne très bien en usage
local ou sur un serveur/VPS classique (Docker, VM...). En revanche, les plateformes
serverless comme Netlify Functions ou Vercel ont un système de fichiers éphémère :
les écritures dans `data/app.db` ne persisteront pas de façon fiable entre les
invocations.

Pour un déploiement serverless, il faudrait remplacer le fichier SQLite par une
base distante compatible (ex: [Turso](https://turso.tech/), libSQL) ou une base
Postgres gérée (Neon/Supabase free tier), en adaptant `src/db/client.ts`. Pour un
usage personnel, le plus simple reste de lancer l'app en local ou de la déployer
sur un petit VPS avec un volume persistant.

## Scripts

```bash
npm run dev      # serveur de développement
npm run build    # build de production
npm run start    # lance le build de production
npm run lint     # ESLint
npm run db:seed  # insère des données de démonstration
```
