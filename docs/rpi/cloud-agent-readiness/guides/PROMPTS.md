# Prompts agents TeamUp

Prompts courts. L’agent applique les skills du dépôt.

## Développeur cloud

> Développe [besoin] sur TeamUp. Pars de staging, respecte les standards, fournis les preuves, ouvre une PR vers staging. Ne merge pas.

Skill : `teamup-cloud-agent`.

## QA

> Fais une passe QA indépendante de [PR ou parcours]. Joue rules, Playwright, et le smoke utile. Ne change pas le métier pour faire passer un test.

Skill : `teamup-qa-agent`.

## Sécurité

> Fais une revue sécurité de [PR ou surface]. Auth, rôles, rules, API, Stripe test, secrets. N’affiche aucun secret.

Skill : `teamup-security-agent`.

## Release manager

> Prépare la release prod du lot staging. Inventaire, CI, smoke staging, Dependabot, brouillon de version. Ne merge pas main et ne déploie pas.

Skill : `teamup-release-agent`.
