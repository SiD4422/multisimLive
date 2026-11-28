# Firebase Authentication & Firestore Setup

## 1. Enable Sign-In Providers

Go to: **Firebase Console -> Authentication -> Sign-in method** and enable:

1. **Google**
   - Toggle **Enable**, set project support email, save.
2. **GitHub**
   - Create a GitHub OAuth App with callback URL `https://nodesim-2c84b.firebaseapp.com/__/auth/handler`.
   - Toggle **Enable**, enter Client ID & Client Secret, save.
3. **Authorized domains**
   - Ensure `www.nodesimapp.com`, `nodesimapp.com`, and `localhost` are listed under **Settings -> Authorized domains**.

## 2. Publish Firestore Security Rules

Go to: **Firebase Console -> Firestore -> Rules tab** -> paste the contents of [firestore.rules](./firestore.rules) -> **Publish**.

## 3. Seed Curated Community Circuits (`NodeSim Team`)

The Community tab bundles 54 curated SPICE-verified ECE lab starter circuits locally and merges them with live Firestore documents by title. To also materialize these entries into Firestore under the `NodeSim Team` account:

1. Ensure Email/Password authentication is enabled in Firebase Authentication and create/obtain credentials for the `NodeSim Team` account.
2. Validate locally without writing:
   ```bash
   npm run seed:community -- --dry-run
   ```
3. Run the idempotent Firestore seed:
   ```bash
   NODESIM_SEED_EMAIL="..." NODESIM_SEED_PASSWORD="..." npm run seed:community
   ```
