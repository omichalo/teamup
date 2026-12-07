#!/usr/bin/env python3
"""Génère la présentation Notes de frais — branding SQY Ping / Team Up."""

from __future__ import annotations

import os
from pathlib import Path

from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import PP_ALIGN
from pptx.util import Pt

# Brand SQY Ping (référence template TeamUp Feature Presentation)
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
SOFT_NAVY = RGBColor(0x24, 0x2C, 0x5C)
LIGHT_TEXT = RGBColor(0xF4, 0xF6, 0xFF)
BLUE_STATUS = RGBColor(0x3B, 0x82, 0xF6)
GREEN = RGBColor(0x16, 0xA3, 0x4A)
TEAL = RGBColor(0x0F, 0x76, 0x6E)

W = 12_192_000
H = 6_858_000
MARGIN = 685_800
TOTAL = 16

ROOT = Path(__file__).resolve().parent
SHOTS = ROOT / "screenshots"
ASSETS = Path("/tmp/pptx-assets")
OUT = ROOT / "TeamUp-Notes-de-frais-SQY-Ping.pptx"
LOGO = ASSETS / "sqyping-logo.png"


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
    """lines: list of (text, size, bold, color[, space_before_pt])."""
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
        5_000_000,
        228_600,
        [("SQY Ping  ·  Team Up  ·  Notes de frais", 10, False, MUTED)],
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
        [(title, 28, True, NAVY2)],
    )
    add_rect(slide, MARGIN, 1_180_000, 1_714_500, 47_625, ORANGE)
    if LOGO.exists():
        slide.shapes.add_picture(str(LOGO), 10_744_200, 280_000, 781_050, 781_050)


def chrome(slide, eyebrow: str, title: str, page: int):
    add_rect(slide, 0, 0, W, H, WHITE)
    header_bar(slide, eyebrow, title)
    footer(slide, page)


def fit_picture(slide, path: Path, l, t, max_w, max_h):
    """Place image letterboxed inside a rounded frame."""
    from PIL import Image

    add_round(slide, l, t, max_w, max_h, CARD, LINE)
    with Image.open(path) as im:
        iw, ih = im.size
    scale = min((max_w - 200_000) / iw, (max_h - 200_000) / ih)
    pw = int(iw * scale)
    ph = int(ih * scale)
    left = l + (max_w - pw) // 2
    top = t + (max_h - ph) // 2
    slide.shapes.add_picture(str(path), left, top, pw, ph)


def build() -> Path:
    prs = Presentation()
    prs.slide_width = W
    prs.slide_height = H
    blank = prs.slide_layouts[6]

    # ----- 1 Title -----
    s = prs.slides.add_slide(blank)
    add_rect(s, 0, 0, W, H, NAVY)
    add_rect(s, 0, 0, W, 95_250, ORANGE)
    if LOGO.exists():
        add_round(s, MARGIN, 500_000, 1_100_000, 1_100_000, WHITE)
        s.shapes.add_picture(str(LOGO), MARGIN + 90_000, 590_000, 920_000, 920_000)
    add_round(s, MARGIN, 1_800_000, 2_200_000, 320_000, SOFT_ORANGE)
    add_lines(
        s,
        MARGIN + 120_000,
        1_860_000,
        2_000_000,
        250_000,
        [("Guide utilisateur", 12, True, ORANGE)],
        align=PP_ALIGN.CENTER,
    )
    add_lines(
        s,
        MARGIN,
        2_300_000,
        9_000_000,
        1_200_000,
        [
            ("Notes de frais", 40, True, WHITE),
            (
                "Déclarer, valider et rembourser les dépenses du club",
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
        7_500_000,
        800_000,
        [
            ("Parcours émetteur et trésorier dans Team Up", 16, False, LIGHT_TEXT),
            ("Documentation détaillée · SQY Ping", 14, False, LIGHT_TEXT, 8),
        ],
    )
    add_round(s, MARGIN, 5_100_000, 3_400_000, 480_000, ORANGE)
    add_lines(
        s,
        MARGIN + 150_000,
        5_220_000,
        3_100_000,
        300_000,
        [("Émetteur  ·  Trésorier  ·  Admin", 14, True, WHITE)],
        align=PP_ALIGN.CENTER,
    )

    # ----- 2 Sommaire -----
    s = prs.slides.add_slide(blank)
    chrome(s, "Sommaire", "Ce que vous allez découvrir", 2)
    items = [
        ("01", "À quoi sert le module", "Une note claire, avec justificatif et suivi."),
        ("02", "Qui fait quoi", "Émetteur, trésorier (et admin) — rôles distincts."),
        ("03", "Accès trésorier", "Le rôle « trésorier » doit être attribué pour gérer."),
        ("04", "Parcours émetteur", "Créer, joindre, soumettre, corriger, suivre."),
        ("05", "Parcours trésorier", "File à traiter, valider / refuser, rembourser."),
        ("06", "PDF, mails et export", "Ce que reçoit chaque personne à chaque étape."),
    ]
    for i, (num, title, desc) in enumerate(items):
        col, row = i % 2, i // 2
        x = MARGIN + col * 5_600_000
        y = 1_500_000 + row * 1_400_000
        add_round(s, x, y, 5_200_000, 1_200_000, CARD, LINE)
        badge = SOFT_BLUE if i % 2 == 0 else SOFT_ORANGE
        add_round(s, x + 200_000, y + 280_000, 700_000, 700_000, badge)
        add_lines(
            s,
            x + 200_000,
            y + 420_000,
            700_000,
            400_000,
            [(num, 18, True, NAVY2 if i % 2 == 0 else ORANGE)],
            align=PP_ALIGN.CENTER,
        )
        add_lines(
            s,
            x + 1_100_000,
            y + 280_000,
            3_800_000,
            800_000,
            [(title, 16, True, NAVY2), (desc, 12, False, MUTED, 6)],
        )

    # ----- 3 Besoin -----
    s = prs.slides.add_slide(blank)
    chrome(s, "Pourquoi ce module", "Remplacer les notes papier et les échanges éparpillés", 3)
    points = [
        (
            "Avant",
            "Tickets photo dans WhatsApp, tableurs, oublis de remboursement, justificatifs perdus.",
        ),
        (
            "Avec Team Up",
            "Une note structurée, un justificatif joint, un statut visible, un historique, un PDF.",
        ),
        (
            "Pour le club",
            "Traçabilité pour la compta, validation nominative, conservation des pièces.",
        ),
    ]
    for i, (title, desc) in enumerate(points):
        y = 1_500_000 + i * 1_400_000
        add_round(s, MARGIN, y, 10_800_000, 1_200_000, CARD, LINE)
        add_rect(s, MARGIN, y, 90_000, 1_200_000, ORANGE if i == 1 else NAVY2)
        add_lines(
            s,
            MARGIN + 300_000,
            y + 250_000,
            10_000_000,
            800_000,
            [(title, 18, True, ORANGE if i == 1 else NAVY2), (desc, 14, False, MUTED, 8)],
        )

    # ----- 4 Deux modes -----
    s = prs.slides.add_slide(blank)
    chrome(s, "Deux modes", "Chacun voit l’espace adapté à son rôle", 4)
    add_round(s, MARGIN, 1_500_000, 5_200_000, 4_200_000, CARD, LINE)
    add_rect(s, MARGIN, 1_500_000, 5_200_000, 520_000, NAVY2)
    add_lines(
        s,
        MARGIN + 250_000,
        1_620_000,
        4_700_000,
        350_000,
        [("Mode émetteur", 18, True, WHITE)],
    )
    add_lines(
        s,
        MARGIN + 250_000,
        2_200_000,
        4_700_000,
        3_200_000,
        [
            ("Qui ?", 14, True, NAVY2),
            (
                "Tout membre connecté qui a avancé de l’argent pour le club.",
                13,
                False,
                MUTED,
                4,
            ),
            ("Où ?", 14, True, NAVY2, 14),
            ("Menu → Mes notes de frais", 13, False, MUTED, 4),
            ("Que fait-on ?", 14, True, NAVY2, 14),
            (
                "Créer une note, joindre le justificatif, soumettre, suivre le statut, corriger si refus.",
                13,
                False,
                MUTED,
                4,
            ),
        ],
    )
    add_round(s, MARGIN + 5_600_000, 1_500_000, 5_200_000, 4_200_000, CARD, LINE)
    add_rect(s, MARGIN + 5_600_000, 1_500_000, 5_200_000, 520_000, ORANGE)
    add_lines(
        s,
        MARGIN + 5_850_000,
        1_620_000,
        4_700_000,
        350_000,
        [("Mode trésorier", 18, True, WHITE)],
    )
    add_lines(
        s,
        MARGIN + 5_850_000,
        2_200_000,
        4_700_000,
        3_200_000,
        [
            ("Qui ?", 14, True, NAVY2),
            (
                "Personnes avec le rôle trésorier (ou administrateur).",
                13,
                False,
                MUTED,
                4,
            ),
            ("Où ?", 14, True, NAVY2, 14),
            ("Menu → Notes à traiter", 13, False, MUTED, 4),
            ("Que fait-on ?", 14, True, NAVY2, 14),
            (
                "Voir la file, valider ou refuser avec motif, puis marquer le remboursement effectué.",
                13,
                False,
                MUTED,
                4,
            ),
        ],
    )

    # ----- 5 Accès rôle (critique) -----
    s = prs.slides.add_slide(blank)
    chrome(
        s,
        "Accès indispensable",
        "Attribuer le rôle trésorier pour ouvrir la gestion",
        5,
    )
    add_round(s, MARGIN, 1_450_000, 10_800_000, 1_400_000, SOFT_ORANGE)
    add_lines(
        s,
        MARGIN + 300_000,
        1_600_000,
        10_200_000,
        1_100_000,
        [
            (
                "Le rôle « trésorier » (ou « administrateur ») doit être positionné sur le compte : sinon la page Notes à traiter reste invisible.",
                15,
                True,
                NAVY2,
            ),
            (
                "Un compte membre simple voit seulement « Mes notes de frais » : il peut déclarer ses dépenses, pas valider celles des autres.",
                13,
                False,
                MUTED,
                10,
            ),
        ],
    )
    steps = [
        ("1", "Administration", "Un administrateur ouvre la gestion des utilisateurs."),
        ("2", "Choisir la personne", "Sélectionner le compte du trésorier du club."),
        ("3", "Attribuer le rôle", "Passer le rôle à « trésorier » (ou laisser « admin »)."),
        (
            "4",
            "Se reconnecter",
            "La personne se reconnecte si besoin, puis voit « Notes à traiter ».",
        ),
    ]
    for i, (num, title, desc) in enumerate(steps):
        x = MARGIN + i * 2_750_000
        add_round(s, x, 3_200_000, 2_550_000, 2_400_000, CARD, LINE)
        badge = SOFT_BLUE if i % 2 == 0 else SOFT_ORANGE
        add_round(s, x + 900_000, 3_400_000, 700_000, 700_000, badge)
        add_lines(
            s,
            x + 900_000,
            3_550_000,
            700_000,
            400_000,
            [(num, 20, True, NAVY2 if i % 2 == 0 else ORANGE)],
            align=PP_ALIGN.CENTER,
        )
        add_lines(
            s,
            x + 150_000,
            4_300_000,
            2_250_000,
            1_100_000,
            [(title, 14, True, NAVY2), (desc, 12, False, MUTED, 6)],
        )

    # ----- 6 Workflow -----
    s = prs.slides.add_slide(blank)
    chrome(s, "Cycle de vie", "Le statut d’une note, étape par étape", 6)
    statuses = [
        ("Brouillon", "En cours de rédaction. Modifiable. Peut être supprimée.", NAVY2),
        ("Soumise", "Envoyée au trésorier. En attente de validation.", BLUE_STATUS),
        ("Refusée", "À corriger (motif visible). Puis resoumission.", ORANGE),
        ("Validée", "Acceptée. En attente du paiement réel.", GREEN),
        ("Remboursée", "Paiement enregistré. Fin du parcours.", TEAL),
    ]
    for i, (title, desc, color) in enumerate(statuses):
        y = 1_450_000 + i * 850_000
        add_round(s, MARGIN, y, 10_800_000, 750_000, CARD, LINE)
        add_round(s, MARGIN + 200_000, y + 180_000, 2_200_000, 400_000, color)
        add_lines(
            s,
            MARGIN + 200_000,
            y + 250_000,
            2_200_000,
            300_000,
            [(title, 14, True, WHITE)],
            align=PP_ALIGN.CENTER,
        )
        add_lines(
            s,
            MARGIN + 2_700_000,
            y + 220_000,
            7_800_000,
            400_000,
            [(desc, 14, False, MUTED)],
        )

    # ----- 7 Emitter list -----
    s = prs.slides.add_slide(blank)
    chrome(s, "Émetteur · écran 1", "Mes notes de frais — votre tableau de bord", 7)
    add_lines(
        s,
        MARGIN,
        1_400_000,
        4_800_000,
        4_200_000,
        [
            ("Ce que vous voyez", 16, True, NAVY2),
            ("• Toutes vos notes, avec leur statut", 13, False, MUTED, 10),
            (
                "• Le prochain pas (ex. « en attente de validation »)",
                13,
                False,
                MUTED,
                4,
            ),
            ("• Le montant et l’accès au PDF", 13, False, MUTED, 4),
            ("Action principale", 16, True, NAVY2, 16),
            (
                "Bouton « Nouvelle note » pour démarrer une déclaration.",
                13,
                False,
                MUTED,
                6,
            ),
            ("Astuce", 16, True, ORANGE, 16),
            (
                "Après un refus corrigé : badge « Corrigée » et texte « en attente d’une nouvelle validation ».",
                13,
                False,
                MUTED,
                6,
            ),
        ],
    )
    fit_picture(s, SHOTS / "01-mes-notes-liste.png", 5_800_000, 1_400_000, 5_700_000, 4_300_000)

    # ----- 8 Create -----
    s = prs.slides.add_slide(blank)
    chrome(s, "Émetteur · écran 2", "Créer une note : identité et contexte", 8)
    add_lines(
        s,
        MARGIN,
        1_400_000,
        4_800_000,
        4_200_000,
        [
            ("À renseigner", 16, True, NAVY2),
            ("• Nom et prénom (repris sur la note)", 13, False, MUTED, 10),
            ("• Mission / objet de la dépense", 13, False, MUTED, 4),
            ("• Lieu", 13, False, MUTED, 4),
            (
                "• Mode de remboursement souhaité (ex. virement)",
                13,
                False,
                MUTED,
                4,
            ),
            (
                "• Une ou plusieurs lignes : date, catégorie, libellé, montant TTC",
                13,
                False,
                MUTED,
                4,
            ),
            ("Important", 16, True, ORANGE, 16),
            (
                "Le montant est celui figurant sur le justificatif (TTC). Plusieurs lignes possibles dans la même note.",
                13,
                False,
                MUTED,
                6,
            ),
        ],
    )
    fit_picture(s, SHOTS / "02-nouvelle-note-form.png", 5_800_000, 1_400_000, 5_700_000, 4_300_000)

    # ----- 9 Attachment -----
    s = prs.slides.add_slide(blank)
    chrome(
        s,
        "Émetteur · justificatif",
        "Joindre une photo ou un fichier (obligatoire pour soumettre)",
        9,
    )
    fit_picture(s, SHOTS / "03-justificatif-soumettre.png", MARGIN, 1_400_000, 5_600_000, 3_700_000)
    add_lines(
        s,
        MARGIN,
        5_250_000,
        5_600_000,
        400_000,
        [("Ordinateur : « Choisir un fichier » (image ou PDF)", 12, False, MUTED)],
        align=PP_ALIGN.CENTER,
    )
    fit_picture(s, SHOTS / "08-photo-mobile.png", 6_500_000, 1_400_000, 5_000_000, 3_700_000)
    add_lines(
        s,
        6_500_000,
        5_250_000,
        5_000_000,
        400_000,
        [("Téléphone : « Prendre une photo » ou choisir un fichier", 12, False, MUTED)],
        align=PP_ALIGN.CENTER,
    )

    # ----- 10 Submit -----
    s = prs.slides.add_slide(blank)
    chrome(s, "Émetteur · soumettre", "Attestation et envoi pour validation", 10)
    add_round(s, MARGIN, 1_450_000, 10_800_000, 4_200_000, CARD, LINE)
    cols = [
        (
            "Enregistrer",
            "Garde un brouillon pour y revenir plus tard. Pas encore visible pour le trésorier.",
            SOFT_BLUE,
        ),
        (
            "Attestation",
            "Case à cocher obligatoire : vous certifiez que les dépenses sont réelles et pour le club.",
            SOFT_BLUE,
        ),
        (
            "Soumettre",
            "La note passe en « Soumise ». Vous et le trésorier recevez un e-mail.",
            SOFT_ORANGE,
        ),
    ]
    for i, (title, desc, bg) in enumerate(cols):
        x = MARGIN + 300_000 + i * 3_500_000
        add_round(s, x, 1_750_000, 3_200_000, 3_400_000, bg)
        add_lines(
            s,
            x + 200_000,
            2_000_000,
            2_800_000,
            2_800_000,
            [
                (f"0{i + 1}", 24, True, ORANGE if i == 2 else NAVY2),
                (title, 18, True, NAVY2, 12),
                (desc, 13, False, MUTED, 12),
            ],
        )

    # ----- 11 History -----
    s = prs.slides.add_slide(blank)
    chrome(s, "Émetteur · suivi", "Consulter l’historique et le prochain pas", 11)
    add_lines(
        s,
        MARGIN,
        1_400_000,
        4_800_000,
        4_200_000,
        [
            ("Dans le détail de la note", 16, True, NAVY2),
            ("• Statut actuel et message d’attente", 13, False, MUTED, 10),
            (
                "• Historique daté : brouillon, soumise, refusée, resoumise…",
                13,
                False,
                MUTED,
                4,
            ),
            ("• Motif de refus s’il y en a un", 13, False, MUTED, 4),
            ("• PDF de la note à consulter ou télécharger", 13, False, MUTED, 4),
            ("Après un refus", 16, True, ORANGE, 16),
            (
                "Corrigez la note, puis resoumettez. Le trésorier voit alors le badge « Corrigée ».",
                13,
                False,
                MUTED,
                6,
            ),
        ],
    )
    fit_picture(s, SHOTS / "04-detail-historique.png", 5_800_000, 1_400_000, 5_700_000, 4_300_000)

    # ----- 12 Treasurer queue -----
    s = prs.slides.add_slide(blank)
    chrome(s, "Trésorier · file", "Notes à traiter — vue d’ensemble", 12)
    add_lines(
        s,
        MARGIN,
        1_400_000,
        4_800_000,
        4_200_000,
        [
            ("En haut de page", 16, True, NAVY2),
            (
                "Un résumé immédiat : notes à valider (et total €), notes à rembourser (et total €).",
                13,
                False,
                MUTED,
                8,
            ),
            ("Dans la liste", 16, True, NAVY2, 16),
            ("• Demandeur, mission, statut, montant, date", 13, False, MUTED, 6),
            (
                "• Badge « Corrigée » si resoumission après refus",
                13,
                False,
                MUTED,
                4,
            ),
            ("• Bouton « Détail » pour traiter", 13, False, MUTED, 4),
            ("Rappel accès", 16, True, ORANGE, 16),
            (
                "Cette page n’apparaît que si le rôle trésorier (ou admin) est attribué au compte.",
                13,
                False,
                MUTED,
                6,
            ),
        ],
    )
    fit_picture(s, SHOTS / "05-gestion-tresorier.png", 5_800_000, 1_400_000, 5_700_000, 4_300_000)

    # ----- 13 Validate / reject -----
    s = prs.slides.add_slide(blank)
    chrome(s, "Trésorier · décision", "Valider ou refuser une note soumise", 13)
    add_lines(
        s,
        MARGIN,
        1_400_000,
        4_800_000,
        4_200_000,
        [
            ("Avant de décider", 16, True, NAVY2),
            (
                "Vérifiez le justificatif (aperçu), le montant, la mission et l’historique.",
                13,
                False,
                MUTED,
                8,
            ),
            ("Valider", 16, True, GREEN, 16),
            (
                "La note devient « Validée ». L’émetteur est informé. Elle passe dans « à rembourser ».",
                13,
                False,
                MUTED,
                6,
            ),
            ("Refuser", 16, True, ORANGE, 16),
            (
                "Saisissez un motif clair. Le bouton Refuser s’active ensuite. L’émetteur peut corriger et resoumettre.",
                13,
                False,
                MUTED,
                6,
            ),
        ],
    )
    fit_picture(
        s, SHOTS / "06-detail-valider-refuser.png", 5_800_000, 1_400_000, 5_700_000, 4_300_000
    )

    # ----- 14 Reimburse -----
    s = prs.slides.add_slide(blank)
    chrome(s, "Trésorier · paiement", "Marquer le remboursement effectué", 14)
    add_lines(
        s,
        MARGIN,
        1_400_000,
        4_800_000,
        4_200_000,
        [
            ("Quand ?", 16, True, NAVY2),
            ("Après avoir réellement payé (virement, espèces…).", 13, False, MUTED, 8),
            ("À indiquer", 16, True, NAVY2, 16),
            ("• Date de paiement", 13, False, MUTED, 6),
            ("• Mode (ex. virement)", 13, False, MUTED, 4),
            ("• Référence optionnelle (n° de virement…)", 13, False, MUTED, 4),
            ("Résultat", 16, True, ORANGE, 16),
            (
                "La note passe en « Remboursée ». L’émetteur reçoit un e-mail. Le PDF conserve la trace.",
                13,
                False,
                MUTED,
                6,
            ),
        ],
    )
    fit_picture(s, SHOTS / "07-marquer-rembourse.png", 5_800_000, 1_400_000, 5_700_000, 4_300_000)

    # ----- 15 Emails / PDF -----
    s = prs.slides.add_slide(blank)
    chrome(s, "Notifications & documents", "E-mails, PDF et export comptable", 15)
    cards = [
        (
            "E-mails",
            "À chaque étape clé : soumission (ou resoumission), validation, refus, remboursement. Les personnes concernées sont informées.",
        ),
        (
            "PDF de la note",
            "Toujours disponible depuis la liste ou le détail. Utile pour archiver ou transmettre à la compta.",
        ),
        (
            "Export comptable",
            "Les notes peuvent être exportées depuis Export comptable (rôles admin / secrétariat), séparément de la file trésorier.",
        ),
    ]
    for i, (title, desc) in enumerate(cards):
        y = 1_450_000 + i * 1_400_000
        add_round(s, MARGIN, y, 10_800_000, 1_200_000, CARD, LINE)
        add_rect(s, MARGIN, y, 90_000, 1_200_000, ORANGE if i == 0 else NAVY2)
        add_lines(
            s,
            MARGIN + 300_000,
            y + 250_000,
            10_000_000,
            800_000,
            [(title, 18, True, NAVY2), (desc, 14, False, MUTED, 8)],
        )

    # ----- 16 Recap -----
    s = prs.slides.add_slide(blank)
    add_rect(s, 0, 0, W, H, NAVY)
    add_rect(s, 0, 0, W, 95_250, ORANGE)
    add_lines(
        s,
        MARGIN,
        700_000,
        10_000_000,
        800_000,
        [
            ("À retenir", 32, True, WHITE),
            (
                "Quatre points pour bien démarrer dans le club",
                16,
                False,
                LIGHT_TEXT,
                8,
            ),
        ],
    )
    recaps = [
        ("1", "Émetteur", "Mes notes de frais → Nouvelle note → justificatif → Soumettre."),
        ("2", "Rôle", "Attribuer « trésorier » (ou admin) pour ouvrir Notes à traiter."),
        (
            "3",
            "Décision",
            "Valider, ou refuser avec un motif clair pour permettre la correction.",
        ),
        (
            "4",
            "Paiement",
            "Marquer remboursé seulement après le virement (ou paiement) réel.",
        ),
    ]
    for i, (num, title, desc) in enumerate(recaps):
        x = MARGIN + (i % 2) * 5_600_000
        y = 2_000_000 + (i // 2) * 1_800_000
        add_round(s, x, y, 5_200_000, 1_500_000, SOFT_NAVY)
        add_lines(
            s,
            x + 250_000,
            y + 250_000,
            4_700_000,
            1_100_000,
            [
                (f"{num}  ·  {title}", 16, True, ORANGE),
                (desc, 14, False, LIGHT_TEXT, 10),
            ],
        )
    if LOGO.exists():
        s.shapes.add_picture(str(LOGO), 10_800_000, 5_600_000, 700_000, 700_000)

    prs.save(OUT)
    print(f"Saved {OUT} ({len(prs.slides)} slides)")
    return OUT


def qa_pass(path: Path) -> None:
    """Deuxième passe : vérifier textes, images, et retoucher libellés trop techniques."""
    prs = Presentation(str(path))
    assert len(prs.slides) == TOTAL, len(prs.slides)

    issues: list[str] = []
    banned = [
        "API",
        "Firestore",
        "SDK",
        "selfManaged",
        "TTC seuls",
        "bounded",
        "webhook",
        "exactOptional",
        "V1.1",
        "E2E",
    ]
    for i, slide in enumerate(prs.slides, start=1):
        texts: list[str] = []
        pics = 0
        for shape in slide.shapes:
            if shape.has_text_frame:
                for p in shape.text_frame.paragraphs:
                    if p.text.strip():
                        texts.append(p.text)
            if shape.shape_type is not None and shape.shape_type == 13:  # PICTURE
                pics += 1
        blob = " | ".join(texts)
        for b in banned:
            if b in blob:
                issues.append(f"slide {i}: banned term {b!r}")
        # screenshot slides should have pictures
        if i in {7, 8, 9, 11, 12, 13, 14} and pics < 1:
            issues.append(f"slide {i}: missing screenshot")
        if i == 9 and pics < 2:
            issues.append(f"slide {i}: expected 2 screenshots, got {pics}")
        # title slide + role slide must mention trésorier role
        if i == 5 and "trésorier" not in blob.lower():
            issues.append("slide 5: missing trésorier role explanation")

    # Soft crop QA: ensure screenshot files exist and are not tiny
    for name in [
        "01-mes-notes-liste.png",
        "02-nouvelle-note-form.png",
        "03-justificatif-soumettre.png",
        "04-detail-historique.png",
        "05-gestion-tresorier.png",
        "06-detail-valider-refuser.png",
        "07-marquer-rembourse.png",
        "08-photo-mobile.png",
    ]:
        p = SHOTS / name
        if not p.exists() or p.stat().st_size < 10_000:
            issues.append(f"screenshot weak/missing: {name}")

    if issues:
        print("QA issues:")
        for issue in issues:
            print(" -", issue)
        raise SystemExit(1)
    print("QA pass OK — ton métier, captures présentes, rôle trésorier expliqué.")


if __name__ == "__main__":
    out = build()
    qa_pass(out)
