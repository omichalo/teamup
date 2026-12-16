# Présentation — Stages vacances (SQY Ping / Team Up)

## Fichier livré

- [`TeamUp-Stages-vacances-SQY-Ping.pptx`](./TeamUp-Stages-vacances-SQY-Ping.pptx) — 17 diapositives, branding SQY Ping (bleu / orange), captures du parcours réel.

## Fil rouge

**Stage de Noël SQY PING** (21–23 décembre 2026), illustré avec les seuls champs du parcours actuel :

| Affiche | Dans Team Up |
|---------|--------------|
| Titre | Titre |
| Dates | Début / fin |
| 10h–12h / 14h–16h | Créneaux |
| Lieu, repas, ouvert à tous, inscription | Notes |
| Tarifs | Hors parcours (non saisis) |

## Contenu

1. Titre  
2. Sommaire  
3. Pourquoi ce module  
4. Mapping affiche → Team Up  
5–6. Rôles (cartes + tableau)  
7. Parcours en 4 temps  
8–13. Secrétariat (liste, création, infos, créneaux, adhérent, extérieur)  
14. Pointage coach  
15. Fiche adhérent  
16–17. Synthèse rôles et à retenir  

## Régénération

```bash
python3 -m venv /tmp/pptx-venv
/tmp/pptx-venv/bin/pip install python-pptx Pillow
mkdir -p /tmp/pptx-assets && cp public/sqyping-logo.png /tmp/pptx-assets/
/tmp/pptx-venv/bin/python docs/club-registration-guide/camps-stages-presentation/build_pptx.py
```

Les captures sont dans `screenshots/`.
