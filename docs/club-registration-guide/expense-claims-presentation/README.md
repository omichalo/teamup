# Présentation — Notes de frais (SQY Ping / Team Up)

## Fichier livré

- [`TeamUp-Notes-de-frais-SQY-Ping.pptx`](./TeamUp-Notes-de-frais-SQY-Ping.pptx) — 16 diapositives, branding SQY Ping (bleu / orange), captures du parcours réel.

## Contenu

1. Titre  
2. Sommaire  
3. Pourquoi ce module  
4. Deux modes (émetteur / trésorier)  
5. **Accès : le rôle trésorier doit être attribué** pour voir *Notes à traiter*  
6. Cycle de vie des statuts  
7–11. Parcours émetteur (liste, création, justificatif photo/fichier, soumission, historique)  
12–14. Parcours trésorier (file, valider/refuser, marquer remboursé)  
15. E-mails, PDF, export comptable  
16. À retenir  

## Régénération

```bash
python3 -m venv /tmp/pptx-venv
/tmp/pptx-venv/bin/pip install python-pptx Pillow
/tmp/pptx-venv/bin/python docs/club-registration-guide/expense-claims-presentation/build_pptx.py
```

Les captures sont dans `screenshots/`.
