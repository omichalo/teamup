#!/usr/bin/env python3
"""Présentation Stages vacances — branding SQY Ping / Team Up."""

from __future__ import annotations

from pathlib import Path

from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import PP_ALIGN
from pptx.util import Pt

NAVY = RGBColor(0x1A, 0x21, 0x47)
NAVY2 = RGBColor(0x28, 0x30, 0x6D)
ORANGE = RGBColor(0xF1, 0x86, 0x1F)
ORANGE_D = RGBColor(0xD1, 0x6A, 0x0A)
TEXT = RGBColor(0x1F, 0x22, 0x33)
MUTED = RGBColor(0x52, 0x58, 0x71)
CARD = RGBColor(0xFF, 0xFF, 0xFF)
SOFT_ORANGE = RGBColor(0xFF, 0xF3, 0xE8)
SOFT_BLUE = RGBColor(0xEE, 0xF2, 0xFF)
WHITE = RGBColor(0xFF, 0xFF, 0xFF)
LINE = RGBColor(0xDF, 0xE3, 0xEE)
LIGHT_TEXT = RGBColor(0xF4, 0xF6, 0xFF)
GREEN = RGBColor(0x16, 0xA3, 0x4A)

W = 12_192_000
H = 6_858_000
MARGIN = 685_800
TOTAL = 17

ROOT = Path(__file__).resolve().parent
SHOTS = ROOT / "screenshots"
OUT = ROOT / "TeamUp-Stages-vacances-SQY-Ping.pptx"
LOGO = Path("/tmp/pptx-assets/sqyping-logo.png")
if not LOGO.exists():
    LOGO = ROOT.parents[2] / "public" / "sqyping-logo.png"


def add_rect(slide, l, t, w, h, fill, line=None):
    sh = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, l, t, w, h)
    sh.fill.solid()
    sh.fill.fore_color.rgb = fill
    if line is None:
        sh.line.fill.background()
    else:
        sh.line.color.rgb = line
    return sh


def add_round(slide, l, t, w, h, fill, line=None):
    sh = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, l, t, w, h)
    sh.fill.solid()
    sh.fill.fore_color.rgb = fill
    if line is None:
        sh.line.fill.background()
    else:
        sh.line.color.rgb = line
    try:
        sh.adjustments[0] = 0.08
    except Exception:
        pass
    return sh


def set_run(run, text, size=18, bold=False, color=TEXT):
    run.text = text
    run.font.size = Pt(size)
    run.font.bold = bold
    run.font.color.rgb = color
    run.font.name = "Calibri"


def add_lines(slide, l, t, w, h, lines, align=PP_ALIGN.LEFT):
    box = slide.shapes.add_textbox(l, t, w, h)
    tf = box.text_frame
    tf.word_wrap = True
    for i, item in enumerate(lines):
        text, size, bold, color = item[:4]
        space_before = item[4] if len(item) > 4 else 0
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.alignment = align
        p.space_before = Pt(space_before)
        p.space_after = Pt(2)
        run = p.add_run()
        set_run(run, text, size, bold, color)
    return box


def footer(slide, page: int):
    add_lines(
        slide,
        MARGIN,
        6_419_850,
        6_000_000,
        228_600,
        [("SQY Ping  ·  Team Up  ·  Stages vacances", 10, False, MUTED)],
    )
    add_rect(slide, 10_020_300, 6_515_100, 1_485_900, 38_100, ORANGE)
    add_lines(
        slide,
        10_500_000,
        6_380_000,
        1_200_000,
        228_600,
        [(f"{page} / {TOTAL}", 10, False, MUTED)],
        align=PP_ALIGN.RIGHT,
    )


def header_bar(slide, eyebrow: str, title: str):
    add_lines(
        slide,
        MARGIN,
        320_000,
        9_000_000,
        220_000,
        [(eyebrow.upper(), 11, True, ORANGE_D)],
    )
    add_lines(
        slide,
        MARGIN,
        560_000,
        9_500_000,
        600_000,
        [(title, 26, True, NAVY2)],
    )
    add_rect(slide, MARGIN, 1_180_000, 1_714_500, 47_625, ORANGE)
    if LOGO.exists():
        slide.shapes.add_picture(str(LOGO), 10_744_200, 280_000, 781_050, 781_050)


def chrome(slide, eyebrow: str, title: str, page: int):
    add_rect(slide, 0, 0, W, H, WHITE)
    header_bar(slide, eyebrow, title)
    footer(slide, page)


def fit_picture(slide, path: Path, l, t, max_w, max_h):
    from PIL import Image

    add_round(slide, l, t, max_w, max_h, CARD, LINE)
    with Image.open(path) as im:
        iw, ih = im.size
    scale = min((max_w - 160_000) / iw, (max_h - 160_000) / ih)
    pw = int(iw * scale)
    ph = int(ih * scale)
    left = l + (max_w - pw) // 2
    top = t + (max_h - ph) // 2
    slide.shapes.add_picture(str(path), left, top, pw, ph)


def shot(name: str) -> Path:
    return SHOTS / name


def role_card(slide, x, y, w, h, title, who, can, cannot, accent):
    add_round(slide, x, y, w, h, CARD, LINE)
    add_rect(slide, x, y, w, 420_000, accent)
    add_lines(
        slide,
        x + 160_000,
        y + 110_000,
        w - 320_000,
        280_000,
        [(title, 15, True, WHITE)],
    )
    add_lines(
        slide,
        x + 160_000,
        y + 500_000,
        w - 320_000,
        h - 620_000,
        [
            ("Qui ?", 12, True, NAVY2),
            (who, 11, False, MUTED, 2),
            ("Peut", 12, True, GREEN, 10),
            (can, 11, False, MUTED, 2),
            ("Ne peut pas", 12, True, ORANGE_D, 10),
            (cannot, 11, False, MUTED, 2),
        ],
    )


def build() -> Path:
    prs = Presentation()
    prs.slide_width = W
    prs.slide_height = H
    blank = prs.slide_layouts[6]

    # 1 Title
    s = prs.slides.add_slide(blank)
    add_rect(s, 0, 0, W, H, NAVY)
    add_rect(s, 0, 0, W, 95_250, ORANGE)
    if LOGO.exists():
        add_round(s, MARGIN, 500_000, 1_100_000, 1_100_000, WHITE)
        s.shapes.add_picture(str(LOGO), MARGIN + 90_000, 590_000, 920_000, 920_000)
    add_round(s, MARGIN, 1_800_000, 2_400_000, 320_000, SOFT_ORANGE)
    add_lines(
        s,
        MARGIN + 120_000,
        1_860_000,
        2_200_000,
        250_000,
        [("Guide utilisateur", 12, True, ORANGE)],
        align=PP_ALIGN.CENTER,
    )
    add_lines(
        s,
        MARGIN,
        2_300_000,
        10_000_000,
        1_200_000,
        [
            ("Stages vacances", 40, True, WHITE),
            (
                "Créer un stage, poser les créneaux, inscrire et pointer",
                18,
                False,
                LIGHT_TEXT,
                12,
            ),
        ],
    )
    add_lines(
        s,
        MARGIN,
        3_900_000,
        9_000_000,
        700_000,
        [
            ("Exemple fil rouge : Stage de Noël SQY PING (21–23 décembre 2026)", 15, False, LIGHT_TEXT),
            ("Documentation métier · SQY Ping · Team Up", 13, False, LIGHT_TEXT, 8),
        ],
    )
    add_round(s, MARGIN, 5_100_000, 7_200_000, 480_000, ORANGE)
    add_lines(
        s,
        MARGIN + 180_000,
        5_220_000,
        6_900_000,
        300_000,
        [("Admin · Secrétaire · Coach · Secrétaire adjoint · Bureau", 13, True, WHITE)],
        align=PP_ALIGN.CENTER,
    )

    # 2 Sommaire
    s = prs.slides.add_slide(blank)
    chrome(s, "Sommaire", "Ce que vous allez découvrir", 2)
    items = [
        ("01", "À quoi sert Stages", "Organiser un stage daté, sans papier ni tableur."),
        ("02", "Exemple Stage de Noël", "Ce qui entre dans Team Up à partir de l’affiche."),
        ("03", "Qui fait quoi", "Droits par rôle, clairement séparés."),
        ("04", "Parcours secrétariat", "Créer → créneaux → inscrits."),
        ("05", "Pointage & fiche adhérent", "Présences séance et suivi sur la fiche."),
        ("06", "À retenir", "Ce qui est inclus… et ce qui reste hors outil."),
    ]
    for i, (num, title, desc) in enumerate(items):
        col, row = i % 2, i // 2
        x = MARGIN + col * 5_600_000
        y = 1_450_000 + row * 1_450_000
        add_round(s, x, y, 5_200_000, 1_250_000, CARD, LINE)
        badge = SOFT_BLUE if i % 2 == 0 else SOFT_ORANGE
        add_round(s, x + 200_000, y + 300_000, 700_000, 700_000, badge)
        add_lines(
            s,
            x + 200_000,
            y + 450_000,
            700_000,
            400_000,
            [(num, 18, True, NAVY2 if i % 2 == 0 else ORANGE)],
            align=PP_ALIGN.CENTER,
        )
        add_lines(
            s,
            x + 1_100_000,
            y + 320_000,
            3_800_000,
            800_000,
            [(title, 16, True, NAVY2), (desc, 12, False, MUTED, 6)],
        )

    # 3 Pourquoi
    s = prs.slides.add_slide(blank)
    chrome(s, "Pourquoi ce module", "Un stage clair pour le club et les coachs", 3)
    points = [
        (
            "Avant",
            "Listes dispersées, créneaux sur papier, pointage approximatif, info difficile à retrouver.",
        ),
        (
            "Avec Team Up",
            "Un stage daté, des créneaux horaires, des inscrits (adhérents ou extérieurs), un pointage séance.",
        ),
        (
            "Pour le club",
            "Le secrétariat prépare ; le coach pointe le jour J ; la fiche adhérent montre les stages.",
        ),
    ]
    for i, (title, desc) in enumerate(points):
        y = 1_500_000 + i * 1_400_000
        add_round(s, MARGIN, y, 10_800_000, 1_200_000, CARD, LINE)
        add_rect(s, MARGIN, y, 90_000, 1_200_000, ORANGE if i == 1 else NAVY2)
        add_lines(
            s,
            MARGIN + 300_000,
            y + 280_000,
            10_000_000,
            800_000,
            [(title, 18, True, ORANGE if i == 1 else NAVY2), (desc, 14, False, MUTED, 8)],
        )

    # 4 Mapping flyer → Team Up
    s = prs.slides.add_slide(blank)
    chrome(s, "Exemple fil rouge", "Stage de Noël SQY PING dans le parcours actuel", 4)
    add_lines(
        s,
        MARGIN,
        1_350_000,
        10_800_000,
        350_000,
        [
            (
                "On reprend uniquement ce qui existe déjà dans Team Up — sans changer le produit.",
                13,
                False,
                MUTED,
            )
        ],
    )
    rows = [
        ("Affiche / organisation", "Dans Team Up"),
        ("Titre « Stage de Noël SQY PING »", "Champ Titre à la création"),
        ("Du 21 au 23 décembre 2026", "Dates de début et de fin"),
        ("10h–12h et 14h–16h chaque jour", "6 créneaux (matin / après-midi)"),
        ("Lieu, repas, ouvert à tous, inscription", "Champ Notes du stage"),
        ("Tarifs adhérents / non-adhérents", "Hors parcours actuel (pas de paiement stage)"),
    ]
    for i, (left, right) in enumerate(rows):
        y = 1_800_000 + i * 680_000
        fill = SOFT_BLUE if i == 0 else CARD
        add_round(s, MARGIN, y, 5_200_000, 580_000, fill, LINE)
        add_round(s, MARGIN + 5_500_000, y, 5_300_000, 580_000, fill, LINE)
        add_lines(
            s,
            MARGIN + 180_000,
            y + 160_000,
            4_800_000,
            300_000,
            [(left, 13, True if i == 0 else False, NAVY2 if i == 0 else TEXT)],
        )
        add_lines(
            s,
            MARGIN + 5_680_000,
            y + 160_000,
            4_900_000,
            300_000,
            [(right, 13, True if i == 0 else False, NAVY2 if i == 0 else TEXT)],
        )

    # 5 Qui fait quoi — overview
    s = prs.slides.add_slide(blank)
    chrome(s, "Rôles", "Chacun voit et fait ce qui lui correspond", 5)
    role_card(
        s,
        MARGIN,
        1_450_000,
        3_400_000,
        4_300_000,
        "Admin & Secrétaire",
        "Pilotage du stage",
        "Créer / modifier stage, créneaux, inscrits ; pointer",
        "— (accès complet Stages)",
        NAVY2,
    )
    role_card(
        s,
        MARGIN + 3_700_000,
        1_450_000,
        3_400_000,
        4_300_000,
        "Coach",
        "Jour J sur place",
        "Voir stages, inscrits ; pointer les présences",
        "Créer un stage, modifier les inscrits",
        ORANGE,
    )
    role_card(
        s,
        MARGIN + 7_400_000,
        1_450_000,
        3_400_000,
        4_300_000,
        "Adjoint & Bureau",
        "Consultation",
        "Lire stages, créneaux, inscrits, pointages",
        "Modifier quoi que ce soit ; pointer",
        NAVY,
    )

    # 6 Matrice détaillée
    s = prs.slides.add_slide(blank)
    chrome(s, "Rôles en détail", "Tableau des actions Stages", 6)
    headers = ["Action", "Admin", "Secrétaire", "Coach", "Adjoint", "Bureau"]
    matrix = [
        ["Voir la liste / la fiche", "Oui", "Oui", "Oui", "Oui", "Oui"],
        ["Créer / modifier un stage", "Oui", "Oui", "Non", "Non", "Non"],
        ["Ajouter des créneaux", "Oui", "Oui", "Non", "Non", "Non"],
        ["Inscrire / désinscrire", "Oui", "Oui", "Non", "Non", "Non"],
        ["Pointer une séance", "Oui", "Oui", "Oui", "Non", "Non"],
        ["Menu Stages visible", "Oui", "Oui", "Oui", "Oui", "Oui"],
    ]
    col_w = [3_200_000, 1_400_000, 1_600_000, 1_400_000, 1_400_000, 1_400_000]
    y0 = 1_450_000
    x = MARGIN
    for i, htxt in enumerate(headers):
        add_rect(s, x, y0, col_w[i], 420_000, NAVY2)
        add_lines(
            s,
            x + 80_000,
            y0 + 110_000,
            col_w[i] - 120_000,
            250_000,
            [(htxt, 11, True, WHITE)],
            align=PP_ALIGN.CENTER if i else PP_ALIGN.LEFT,
        )
        x += col_w[i]
    for r, row in enumerate(matrix):
        y = y0 + 420_000 + r * 680_000
        x = MARGIN
        bg = SOFT_BLUE if r % 2 == 0 else CARD
        for c, cell in enumerate(row):
            add_rect(s, x, y, col_w[c], 680_000, bg, LINE)
            color = GREEN if cell == "Oui" else (ORANGE_D if cell == "Non" else TEXT)
            bold = c == 0 or cell in ("Oui", "Non")
            add_lines(
                s,
                x + 80_000,
                y + 220_000,
                col_w[c] - 120_000,
                280_000,
                [(cell, 12, bold, color if c else NAVY2)],
                align=PP_ALIGN.CENTER if c else PP_ALIGN.LEFT,
            )
            x += col_w[c]

    # 7 Parcours
    s = prs.slides.add_slide(blank)
    chrome(s, "Parcours", "Quatre temps pour préparer un stage", 7)
    steps = [
        ("1", "Créer", "Titre, dates, statut Ouvert"),
        ("2", "Créneaux", "Une séance = un jour + horaire"),
        ("3", "Inscrits", "Adhérent ou extérieur"),
        ("4", "Pointer", "Présent / dépointer sur la séance"),
    ]
    for i, (num, title, desc) in enumerate(steps):
        x = MARGIN + i * 2_700_000
        add_round(s, x, 2_000_000, 2_450_000, 2_800_000, CARD, LINE)
        add_round(s, x + 850_000, 2_250_000, 750_000, 750_000, SOFT_ORANGE if i % 2 else SOFT_BLUE)
        add_lines(
            s,
            x + 850_000,
            2_420_000,
            750_000,
            450_000,
            [(num, 22, True, ORANGE if i % 2 else NAVY2)],
            align=PP_ALIGN.CENTER,
        )
        add_lines(
            s,
            x + 160_000,
            3_250_000,
            2_100_000,
            1_200_000,
            [(title, 18, True, NAVY2), (desc, 13, False, MUTED, 10)],
            align=PP_ALIGN.CENTER,
        )

    # 8 Liste
    s = prs.slides.add_slide(blank)
    chrome(s, "Secrétariat · étape 1", "Ouvrir Stages et créer le stage", 8)
    add_lines(
        s,
        MARGIN,
        1_350_000,
        4_800_000,
        1_200_000,
        [
            ("Menu → Stages", 14, True, NAVY2),
            (
                "Le bouton « Nouveau stage » est réservé à l’admin et au secrétaire.",
                13,
                False,
                MUTED,
                8,
            ),
            (
                "Exemple : Stage de Noël SQY PING apparaît ensuite dans la liste, avec ses créneaux et inscrits.",
                13,
                False,
                MUTED,
                10,
            ),
        ],
    )
    if shot("camps-14-liste-avec-noel.png").exists():
        fit_picture(s, shot("camps-14-liste-avec-noel.png"), 5_600_000, 1_350_000, 5_900_000, 4_500_000)

    # 9 Créer
    s = prs.slides.add_slide(blank)
    chrome(s, "Secrétariat · création", "Renseigner le Stage de Noël", 9)
    add_lines(
        s,
        MARGIN,
        1_350_000,
        4_600_000,
        2_500_000,
        [
            ("À saisir", 14, True, NAVY2),
            ("• Titre : Stage de Noël SQY PING", 13, False, MUTED, 8),
            ("• Début : 21/12/2026", 13, False, MUTED, 4),
            ("• Fin : 23/12/2026", 13, False, MUTED, 4),
            ("• Statut : Ouvert", 13, False, MUTED, 4),
            ("", 10, False, MUTED, 8),
            ("Les tarifs de l’affiche ne sont pas saisis ici.", 12, True, ORANGE_D, 6),
        ],
    )
    if shot("camps-02-creer-stage-noel.png").exists():
        fit_picture(s, shot("camps-02-creer-stage-noel.png"), 5_500_000, 1_350_000, 6_000_000, 4_500_000)

    # 10 Infos / notes
    s = prs.slides.add_slide(blank)
    chrome(s, "Secrétariat · infos", "Compléter le lieu et les consignes dans Notes", 10)
    add_lines(
        s,
        MARGIN,
        1_350_000,
        4_600_000,
        3_000_000,
        [
            ("Dans Notes (parcours existant)", 14, True, NAVY2),
            ("• Gymnase de l’Aviation à Guyancourt", 13, False, MUTED, 8),
            ("• Repas possible sur place (apporter son repas)", 13, False, MUTED, 4),
            ("• Ouvert à tous", 13, False, MUTED, 4),
            ("• Inscription obligatoire", 13, False, MUTED, 4),
            ("", 10, False, MUTED, 10),
            ("Puis Enregistrer.", 13, True, NAVY2, 4),
        ],
    )
    if shot("camps-03-infos-stage-noel.png").exists():
        fit_picture(s, shot("camps-03-infos-stage-noel.png"), 5_500_000, 1_350_000, 6_000_000, 4_500_000)

    # 11 Créneaux
    s = prs.slides.add_slide(blank)
    chrome(s, "Secrétariat · créneaux", "Poser matin et après-midi sur 3 jours", 11)
    add_lines(
        s,
        MARGIN,
        1_350_000,
        4_500_000,
        2_200_000,
        [
            ("6 créneaux pour le Noël", 14, True, NAVY2),
            ("21, 22 et 23 décembre", 13, False, MUTED, 6),
            ("• 10:00 – 12:00 · Matin", 13, False, MUTED, 6),
            ("• 14:00 – 16:00 · Après-midi", 13, False, MUTED, 4),
            ("Bouton « Ajouter un créneau » : date, début, fin, libellé.", 12, False, MUTED, 12),
        ],
    )
    if shot("camps-04-creneaux.png").exists():
        fit_picture(s, shot("camps-04-creneaux.png"), 5_400_000, 1_350_000, 6_100_000, 2_700_000)
    if shot("camps-05-ajouter-creneau.png").exists():
        fit_picture(s, shot("camps-05-ajouter-creneau.png"), MARGIN, 3_700_000, 4_600_000, 2_300_000)

    # 12 Adhérent
    s = prs.slides.add_slide(blank)
    chrome(s, "Secrétariat · inscrits", "Inscrire un adhérent (sans resaisir ses coordonnées)", 12)
    add_lines(
        s,
        MARGIN,
        1_350_000,
        4_500_000,
        2_400_000,
        [
            ("Mode Adhérent", 14, True, NAVY2),
            ("1. Rechercher par nom / prénom", 13, False, MUTED, 8),
            ("2. Choisir dans la liste", 13, False, MUTED, 4),
            ("3. Tous les créneaux ou au choix", 13, False, MUTED, 4),
            ("4. Enregistrer", 13, False, MUTED, 4),
            ("", 10, False, MUTED, 10),
            ("Pas de formulaire civilité : le dossier suffit.", 12, True, GREEN, 4),
        ],
    )
    img = "camps-08-adherent-selectionne.png"
    if not shot(img).exists():
        img = "camps-07-inscrire-adherent.png"
    if shot(img).exists():
        fit_picture(s, shot(img), 5_400_000, 1_350_000, 6_100_000, 4_500_000)

    # 13 Extérieur
    s = prs.slides.add_slide(blank)
    chrome(s, "Secrétariat · inscrits", "Inscrire un extérieur (identité complète)", 13)
    add_lines(
        s,
        MARGIN,
        1_350_000,
        4_500_000,
        2_600_000,
        [
            ("Mode Extérieur", 14, True, NAVY2),
            ("Saisie obligatoire : prénom, nom, date de naissance, téléphone, e-mail.", 13, False, MUTED, 8),
            ("Ces informations servent au suivi pendant le stage (pas d’adhésion créée).", 13, False, MUTED, 8),
            ("Même choix de créneaux : tous ou au choix.", 13, False, MUTED, 8),
        ],
    )
    if shot("camps-10-inscrire-exterieur.png").exists():
        fit_picture(s, shot("camps-10-inscrire-exterieur.png"), 5_400_000, 1_350_000, 6_100_000, 4_500_000)

    # 14 Pointage
    s = prs.slides.add_slide(blank)
    chrome(s, "Coach · pointage", "Pointer les présents sur une séance", 14)
    add_lines(
        s,
        MARGIN,
        1_350_000,
        4_500_000,
        2_800_000,
        [
            ("Depuis un créneau → Pointer", 14, True, NAVY2),
            ("La liste montre adhérents et extérieurs inscrits à cette séance.", 13, False, MUTED, 8),
            ("Un tap sur « Pointer » marque « Présent » (retap = dépointer).", 13, False, MUTED, 8),
            ("Coach, secrétaire et admin peuvent pointer. Adjoint et bureau : lecture seule.", 13, False, MUTED, 8),
        ],
    )
    img = "camps-12-pointage-presents.png"
    if shot(img).exists():
        fit_picture(s, shot(img), 5_400_000, 1_350_000, 6_100_000, 4_500_000)

    # 15 Fiche adhérent
    s = prs.slides.add_slide(blank)
    chrome(s, "Suivi", "Les stages apparaissent sur la fiche adhérent", 15)
    add_lines(
        s,
        MARGIN,
        1_350_000,
        4_500_000,
        2_600_000,
        [
            ("Section Stages", 14, True, NAVY2),
            ("Titre, dates, créneaux (tous ou au choix), statut du stage.", 13, False, MUTED, 8),
            ("Le staff peut ouvrir la fiche stage depuis le titre.", 13, False, MUTED, 8),
            ("Utile pour vérifier rapidement si un adhérent est déjà inscrit.", 13, False, MUTED, 8),
        ],
    )
    if shot("camps-13-fiche-adherent-stages.png").exists():
        fit_picture(s, shot("camps-13-fiche-adherent-stages.png"), 5_400_000, 1_350_000, 6_100_000, 4_500_000)

    # 16 Récap rôles visuels
    s = prs.slides.add_slide(blank)
    chrome(s, "Synthèse rôles", "Ce que chacun retient", 16)
    blocks = [
        (NAVY2, "Admin / Secrétaire", "Prépare tout le stage et peut aussi pointer."),
        (ORANGE, "Coach", "Consulte les listes et pointe le jour J."),
        (NAVY, "Adjoint / Bureau", "Suit l’organisation en lecture seule."),
        (GREEN, "Adhérent (fiche)", "Voit ses stages sur sa fiche ; n’administre pas."),
    ]
    for i, (color, title, desc) in enumerate(blocks):
        y = 1_450_000 + i * 1_100_000
        add_round(s, MARGIN, y, 10_800_000, 950_000, CARD, LINE)
        add_rect(s, MARGIN, y, 120_000, 950_000, color)
        add_lines(
            s,
            MARGIN + 320_000,
            y + 250_000,
            10_000_000,
            500_000,
            [(title, 18, True, color), (desc, 14, False, MUTED, 6)],
        )

    # 17 À retenir
    s = prs.slides.add_slide(blank)
    chrome(s, "À retenir", "Stages vacances dans Team Up", 17)
    add_round(s, MARGIN, 1_450_000, 10_800_000, 4_300_000, CARD, LINE)
    add_lines(
        s,
        MARGIN + 350_000,
        1_700_000,
        10_100_000,
        3_800_000,
        [
            ("• Un stage = des dates + des créneaux horaires + des inscrits + un pointage.", 15, False, TEXT),
            ("• Adhérent : recherche rapide, sans resaisie d’identité.", 15, False, TEXT, 14),
            ("• Extérieur : identité complète obligatoire.", 15, False, TEXT, 14),
            ("• Droits stricts : seule la secrétaire / l’admin paramètre ; le coach pointe.", 15, False, TEXT, 14),
            ("• Paiement / tarifs de stage : hors outil pour l’instant (reste à organiser autrement).", 15, False, TEXT, 14),
            ("", 10, False, MUTED, 18),
            ("Prochaine action : créer votre prochain stage depuis Menu → Stages.", 15, True, NAVY2, 8),
        ],
    )

    OUT.parent.mkdir(parents=True, exist_ok=True)
    prs.save(str(OUT))
    return OUT


if __name__ == "__main__":
    path = build()
    print(f"Wrote {path}")
