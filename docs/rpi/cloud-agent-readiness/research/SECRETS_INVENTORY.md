# Inventaire des secrets — cloud-agent-readiness

Aucune valeur. Rotation : révoquer l’ancienne après bascule, jamais logger la nouvelle.

| Nom | Usage | Env | Gestionnaire cible | Permissions | Obligatoire | Rotation |
|-----|-------|-----|--------------------|-------------|-------------|----------|
| `NEXT_PUBLIC_FIREBASE_*` | Config client | local / staging / prod (valeurs distinctes) | `.env.local` / App Hosting / GitHub vars / Cloud env vars | publiques | oui | régénérer app web si fuite abusive |
| `FIREBASE_WEBAPP_CONFIG` | Injecté App Hosting | staging / prod | Firebase | lecture config | auto | n/a |
| `GOOGLE_APPLICATION_CREDENTIALS` | Admin SDK local | local staging | fichier gitignoré | SA `sqyping-teamup-dev` | local oui | nouvelle clé, supprimer l’ancienne |
| `FB_PRIVATE_KEY` / `FB_CLIENT_EMAIL` / `FB_PROJECT_ID` | Admin alternatif | local | env | SA du projet choisi | optionnel | idem |
| `FIREBASE_SERVICE_ACCOUNT` | Deploy rules/functions/storage | GitHub Actions | GitHub secret | aujourd’hui documenté multi-projets | CI deploy | scinder staging/prod |
| `CSRF_SECRET` | Tokens CSRF | local / staging / prod distincts | env / Secret Manager / Runtime Secret cloud | serveur | oui | générer 64+ ; invalider sessions |
| `STRIPE_SECRET_KEY` | Checkout | test hors prod, live prod | env / SM / Runtime Secret | Stripe | oui paiements | rotate dashboard Stripe |
| `STRIPE_WEBHOOK_SECRET` | Signature webhook | local CLI ≠ staging ≠ prod | `.env.staging` / SM | Stripe | oui | rotate endpoint |
| `SMTP_HOST` `SMTP_PORT` `SMTP_USER` `SMTP_PASS` `SMTP_FROM` `SMTP_SECURE` | Mails | staging / prod | env / SM | boîte M365 | oui mails | reset mot de passe applicatif |
| `DISCORD_TOKEN` `DISCORD_PUBLIC_KEY` `DISCORD_APPLICATION_ID` `DISCORD_SERVER_ID` | Bot | staging / prod | env / SM | bot | si Discord | rotate token bot |
| `DISCORD_WEBHOOK_SECRET` `DISCORD_LICENSE_CHANNEL_ID` | Webhooks | idem | env | optionnel | optionnel | rotate secret |
| `ID_FFTT` `PWD_FFTT` | API FFTT | staging / prod | env / SM Functions | compte FFTT | sync | changer mot de passe FFTT |
| `CLUB_CODE` | Code club public | tous | env | public | non | n/a |
| `APP_URL` `NEXT_PUBLIC_APP_URL` | Origine CSRF / liens | local / staging / prod | env | public URL | oui | n/a |
| `GITHUB_TOKEN` / `GH_TOKEN` | `gh` dans la VM | cloud | token VM étroit ; PAT en secret perso si besoin | repo | PR | PAT courte durée |
| `TEAMUP_RECETTE_*_PASSWORD` | Login recette / Playwright | staging cloud + local gitignoré | Runtime Secret dashboard / `.env.recette.local` | rôles app | P1.3 | régénérer puis `recette:provision --apply` |
| MCP Firebase | Ops console | local aujourd’hui | login user ; cloud = identité staging least privilege | staging only | non P0 | logout / revoke |
| MCP Gmail | Ancien reset recette | local | compte perso | boîte mail | hors chemin P1 | n/a |

Règles :

- Cloud P0 : pas de secret prod, pas de `sk_live`, pas de SMTP/Discord prod
- Runtime Secret pour toute valeur sensible
- Environment Variable pour URLs et flags
- OIDC GCP à étudier en P1/P2 plutôt qu’une clé JSON dans la VM
- Ne pas copier `.env.local` du Mac vers un snapshot
