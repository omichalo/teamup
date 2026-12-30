# Utiliser un Cloud Agent TeamUp

## Prérequis console (humain)

Voir [../research/CONSOLE_ACTIONS.md](../research/CONSOLE_ACTIONS.md). Sans environnement pointant vers `.cursor/environment.json`, secrets staging et base branch `staging`, l’agent n’est pas autonome.

## Lancer

1. Depuis téléphone, tablette ou web : Cloud Agent, repo `omichalo/teamup`, branche de départ `staging`.
2. Prompt court : voir [PROMPTS.md](./PROMPTS.md). Exemple développeur : « Améliore l’ergonomie du panier boutique sur mobile. Respecte les standards TeamUp et prépare une PR vers staging. »
3. L’agent applique `teamup-cloud-agent` + skills métier, pousse une branche, ouvre une PR vers `staging`.
4. Relire preuves, CI, captures. Merger seulement après CI verte. Un agent ne merge pas.

## Reprendre

Rouvrir le même agent (suivi mobile/web) ou une PR existante. Ne pas relancer un second agent sur la même branche sans coordination.
