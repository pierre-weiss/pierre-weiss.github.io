# Version HTML de `ENAC_2026.tex`

Copie publiée sur le site web. Contrairement au dossier `html/` d'origine, MathJax 2.7.9 est chargé depuis
cdnjs (pas de dossier `vendor/`) : il faut une connexion réseau. Pour présenter hors ligne, utiliser le dossier `html/` d'origine.

## Clavier (télécommande compatible)
- suivant : flèche droite / bas, Espace, PageDown, Entrée — précédent : flèche gauche / haut, PageUp, Retour arrière
- `f` (ou F5, bouton « diaporama » des télécommandes) : plein écran ; Échap pour sortir
- chiffres puis Entrée : aller à la page N **du PDF** (l'URL `index.html#17` = page 17 du PDF)
- `b` ou `.` : écran noir
- vidéos : démarrent seules à l'arrivée sur la diapo ; clic sur la vidéo = pause / reprise

## Contenu
- `index.html` : les 38 frames (83 pages comme le PDF). `\pause` → `data-on="2-"` (garde la place),
  `\only<2>` → `data-only="2"` (retire du flux).
- `deck.js` : moteur de diapos maison + configuration MathJax (macros de `Preamble.tex`).
- `deck.css` : look metropolis (1 mm = 10 px, page 128 × 96 mm).
- `fonts.css` : Latin Modern Sans (= Computer Modern Sans du PDF), embarquée.
- MathJax 2.7.9 : chargé depuis https://cdnjs.cloudflare.com/ajax/libs/mathjax/2.7.9/ (Apache 2.0).
- `assets/` : images copiées de `../images/` (fig_final.pdf converti en SVG) et les trois vidéos.
  `assets/video/explications_video.txt` explique plan par plan le zoom CBI (page 2).

Le HTML est une copie manuelle : une modification du `.tex` n'est pas reportée automatiquement.
