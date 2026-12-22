/* Dessin — une feuille, et quatre façons de s'en servir.

   Dessin libre, coloriage, coloriage magique et tracés partagent la même
   feuille, la même palette et les mêmes commandes. Les places, les
   pictogrammes et les mots sont ceux de Briques : qui connaît l'un doit
   se retrouver seul dans l'autre.

   Comme Briques, le jeu est statique : rien ne se redessine au repos.

   La feuille est logique (1 200 × 900 unités). Les traits sont gardés en
   unités de feuille et non en pixels : une rotation les redessine nets, à
   la même place, dans les mêmes proportions. */
(function (global) {
  'use strict';
  const L = 1200, H = 900;

  /* Les douze couleurs de Briques, mêmes teintes et même ordre. */
  const palette = [
    ['Rouge','#ec504b'],['Orange','#fa923a'],['Jaune','#ffd44a'],['Vert clair','#a2d949'],
    ['Vert','#30af6c'],['Turquoise','#32cabb'],['Bleu','#368aeb'],['Violet','#9869df'],
    ['Rose','#f47fa5'],['Marron','#a56a45'],['Blanc','#fffaf0'],['Anthracite','#465164']
  ];
  /* Une lettre par couleur dans les modèles, comme dans Briques. */
  const teintes = 'ROJVGTBLPMAN';
  const ENCRE = '#36475a';

  /* Une seule taille pour les deux outils : la gomme suit le crayon choisi.
     Elle reste un peu plus large que lui, pour effacer un trait en un seul
     passage sans emporter ses voisins. Le diamètre est gardé dans chaque trait, donc
     changer ces valeurs ne modifiera jamais un dessin déjà fait. */
  const tailles = [
    {nom:'Fin',    crayon:10, gomme:24},
    {nom:'Moyen',  crayon:24, gomme:44},
    {nom:'Épais',  crayon:54, gomme:84}
  ];

  /* ============ Les images à colorier ============

     Chaque zone est posée par-dessus les précédentes, comme du papier
     découpé : on dessine le corps entier, puis le hublot dessus, sans
     avoir à découper le corps. [couleurs, forme] — deux lettres créent en
     plus la zone symétrique, avec la seconde couleur.

     Formes : « E cx cy rx ry » une ellipse, « R x y l h r » un rectangle
     arrondi, « S cx cy r » une étoile, sinon un tracé SVG en coordonnées
     absolues. Les couleurs ne servent qu'au coloriage magique.

     Un dessin enregistré retient l'identifiant de son image et le numéro
     de chaque zone remplie. Une fois publié, ne pas renommer un id, ni
     ajouter, retirer ou déplacer une zone : les anciens coloriages
     s'ouvriraient faux. Ajouter plutôt une nouvelle image. */
  const imagesCodees = [
    {id:'coeur', nom:'Cœur', niveau:0, zones:[
      ['RP','M600 820C250 600 110 430 150 270C185 120 420 80 600 260Z'],
      ['OL','M600 694C376 553 286 444 312 342C334 246 485 220 600 336Z'],
      ['J','M600 575C495 509 453 458 465 410C475 365 546 353 600 407C654 353 725 365 735 410C747 458 705 509 600 575Z']]},
    {id:'champignon', nom:'Champignon', niveau:0, zones:[
      ['G','M100 800Q600 690 1100 800L1100 880L100 880Z'],
      ['M','M470 480C500 600 450 720 420 800Q600 860 780 800C750 720 700 600 730 480Z'],
      ['O','M448 545Q600 610 752 545L780 640Q600 710 420 640Z'],
      ['R','M200 490C190 220 400 80 600 80C800 80 1010 220 1000 490Q600 590 200 490Z'],
      ['J','E 600 235 100 78'],['JJ','E 372 365 80 66'],['J','E 600 440 78 52']]},
    {id:'maison', nom:'Maison', niveau:0, zones:[
      ['G','M90 770Q600 700 1110 770L1110 880L90 880Z'],
      ['O','R 770 120 110 240 6'],
      ['J','R 290 410 620 400 6'],
      ['R','M600 80L990 430L210 430Z'],
      ['T','E 600 310 82 68'],
      ['M','R 520 555 160 255 18'],
      ['BB','R 335 510 145 135 10']]},

    {id:'sapin', nom:'Sapin', niveau:1, zones:[
      ['M','M505 700L695 700L695 830L505 830Z'],
      ['R','M440 806L760 806L728 890L472 890Z'],
      ['G','M600 420C700 550 800 640 910 700Q600 760 290 700C400 640 500 560 600 420Z'],
      ['V','M600 280C680 390 760 470 850 530Q600 605 350 530C440 470 520 390 600 280Z'],
      ['T','M600 130C660 240 720 310 790 355Q600 415 410 355C480 310 540 240 600 130Z'],
      ['J','S 600 118 108'],
      ['OO','E 470 650 66 58']]},
    {id:'poisson', nom:'Poisson', niveau:1, zones:[
      ['M','M70 830Q340 770 600 825Q860 880 1130 810L1130 885L70 885Z'],
      ['L','M850 450C950 330 1030 250 1110 215C1070 370 1070 530 1110 685C1030 650 950 570 850 450Z'],
      ['TT','M430 270C500 100 720 95 850 180C800 250 770 300 750 350Z','bas'],
      ['O','E 540 450 380 240'],
      ['J','M330 250A380 240 0 0 0 330 650C420 520 420 380 330 250Z'],
      ['B','M540 210C620 360 620 540 540 690L715 663C785 540 785 360 715 237Z']],
      fixes:[['E 262 395 26 30','plein'],['M205 520Q245 556 292 540','trait']]},
    {id:'voilier', nom:'Voilier', niveau:1, zones:[
      ['J','E 1010 180 105 100'],
      ['T','M130 270C120 190 220 170 255 215C295 135 415 165 400 245C470 255 455 335 390 335L165 335C90 335 80 285 130 270Z'],
      ['O','M568 130L568 600L240 600C370 460 500 300 568 130Z'],
      ['P','M632 200L632 600L940 600C840 440 720 320 632 200Z'],
      ['R','M210 640L990 640C950 750 890 800 820 820L380 820C310 800 250 750 210 640Z'],
      ['B','M60 790Q195 725 330 790Q465 855 600 790Q735 725 870 790Q1005 855 1140 790L1140 885L60 885Z']],
      fixes:[['M600 100L600 640','trait']]},

    {id:'fusee', nom:'Fusée', niveau:2, zones:[
      ['P','E 195 235 118 118'],['V','E 1010 320 100 100'],
      ['O','M480 700C460 800 530 850 600 892C670 850 740 800 720 700Z'],
      ['RR','M455 440C320 530 260 640 270 780L470 690Z'],
      ['B','M600 50C760 200 790 480 720 730L480 730C410 480 440 200 600 50Z'],
      ['R','M600 50C656 102 696 170 722 251Q600 305 478 251C504 170 544 102 600 50Z'],
      ['J','E 600 420 92 88'],
      ['T','M450 578Q600 622 750 578C744 629 734 680 720 730L480 730C466 680 456 629 450 578Z']]},
    {id:'papillon', nom:'Papillon', niveau:2, zones:[
      ['TT','M580 470C460 510 320 510 260 610C210 720 310 850 420 815C525 780 575 650 590 520Z'],
      ['LL','M585 430C500 200 300 70 180 140C60 215 100 440 255 495C380 535 500 505 585 465Z'],
      ['PP','E 300 300 120 98'],
      ['JJ','E 408 672 84 72'],
      ['O','E 600 520 74 228'],
      ['M','E 600 228 98 82']],
      fixes:[['M560 155C535 100 495 72 450 70','trait'],['M640 155C665 100 705 72 750 70','trait'],
        ['E 570 186 8 11','plein'],['E 630 186 8 11','plein']]},
    {id:'renard', nom:'Renard', niveau:2, zones:[
      ['B','M330 690C400 800 500 830 600 840C700 830 800 800 870 690L950 800C870 880 720 890 600 890C480 890 330 880 250 800Z'],
      ['OO','M265 460L175 45C370 80 520 180 575 290Z'],
      ['PP','M325 345L265 125C390 155 470 220 510 300Z'],
      ['O','M600 230C800 210 940 330 965 430C1000 560 800 760 600 855C400 760 200 560 235 430C260 330 400 210 600 230Z'],
      ['JJ','M233 460C330 480 470 480 540 600C565 690 582 760 600 855C400 760 205 575 233 460Z'],
      ['M','M600 230C700 310 695 440 600 530C505 440 500 310 600 230Z']],
      fixes:[['E 405 432 26 32','plein'],['E 795 432 26 32','plein'],['E 600 800 52 36','plein']]}
  ];

  /* Dix-huit images de plus pour le coloriage seul : leurs petites zones
     n'auraient pas la place d'un code lisible sur un téléphone. */
  const images = imagesCodees.concat([
    {id:'etoile', nom:'Étoile', niveau:0, zones:[
      ['J','S 600 490 400'],['O','S 600 490 240'],['R','E 600 490 84 84'],
      ['BB','S 180 190 120']]},
    {id:'tulipe', nom:'Tulipe', niveau:0, zones:[
      ['G','M568 500L632 500L632 880L568 880Z'],
      ['VV','M568 872C470 830 320 760 250 560C420 600 540 690 568 800Z'],
      ['R','M600 80C720 200 750 380 600 540C450 380 480 200 600 80Z'],
      ['PP','M600 570C410 590 320 420 360 160C480 230 590 380 600 570Z']]},
    {id:'parapluie', nom:'Parapluie', niveau:0, zones:[
      ['M','M578 470L622 470L622 780C622 890 450 890 450 780L450 750L494 750L494 780C494 830 578 830 578 780Z'],
      ['RR','M600 90C380 90 180 240 150 510Q265 420 380 510C390 320 470 180 600 90Z'],
      ['JJ','M600 90C470 180 390 320 380 510Q490 420 600 510Z'],
      ['BB','M230 600C285 690 290 760 230 775C170 760 175 690 230 600Z']],
      fixes:[['M600 90L600 42','trait']]},
    {id:'cadeau', nom:'Cadeau', niveau:0, zones:[
      ['J','R 270 430 660 440 10'],
      ['O','R 225 330 750 130 10'],
      ['R','R 535 330 130 540 0'],
      ['PP','M600 330C530 170 330 90 290 200C260 310 450 345 600 330Z'],
      ['T','E 600 312 66 50']]},
    {id:'bougie', nom:'Bougie', niveau:0, zones:[
      ['T','E 860 790 90 66'],
      ['B','R 485 340 230 440 14'],
      ['P','M485 470L715 390L715 510L485 590Z'],
      ['V','M485 650L715 570L715 690L485 770Z'],
      ['L','M330 740L870 740C850 840 760 880 600 880C440 880 350 840 330 740Z'],
      ['O','M600 40C710 170 720 260 600 310C480 260 490 170 600 40Z'],
      ['J','M600 160C650 220 650 260 600 285C550 260 550 220 600 160Z']],
      fixes:[['M600 285L600 340','trait']]},
    {id:'cactus', nom:'Cactus', niveau:0, zones:[
      ['VV','M510 540L400 540C300 540 245 480 245 390L245 310C245 230 355 230 355 310L355 370C355 410 375 425 410 425L510 425Z'],
      ['G','M480 660L480 240C480 80 720 80 720 240L720 660Z'],
      ['O','M420 690L780 690L735 885L465 885Z'],
      ['R','R 385 625 430 90 10'],
      ['P','E 600 105 74 54']],
      fixes:[['M560 260L560 300','trait'],['M640 260L640 300','trait'],['M600 360L600 400','trait'],
        ['M560 460L560 500','trait'],['M640 460L640 500','trait']]},

    {id:'chat', nom:'Chat', niveau:1, zones:[
      ['OO','M275 440L255 80C390 130 490 210 545 290Z'],
      ['PP','M335 320L320 175C390 210 440 250 470 290Z'],
      ['O','E 600 510 385 325'],
      ['M','M545 192L655 192L625 350L575 350Z'],
      ['R','M555 720Q600 850 645 720Z'],
      ['JJ','E 505 655 118 92'],
      ['VV','E 430 450 74 60'],
      ['P','M545 560L655 560L600 628Z']],
      fixes:[['E 430 450 18 46','plein'],['E 770 450 18 46','plein'],['M330 630L120 595','trait'],['M330 680L130 705','trait'],
        ['M870 630L1080 595','trait'],['M870 680L1070 705','trait']]},
    {id:'bus', nom:'Bus', niveau:1, zones:[
      ['N','M50 800L1150 800L1150 880L50 880Z'],
      ['J','M100 240C100 180 130 150 190 150L960 150C1030 150 1060 190 1080 280L1110 480L1110 730L100 730Z'],
      ['R','M100 520L1110 520L1110 610L100 610Z'],
      ['T','R 165 230 165 200 14'],['T','R 360 230 165 200 14'],['T','R 555 230 165 200 14'],
      ['B','R 750 230 140 500 10'],
      ['T','M925 230L1000 230C1025 230 1035 250 1042 285L1066 430L925 430Z'],
      ['N','E 300 730 108 108'],['A','E 300 730 50 50'],
      ['N','E 985 730 108 108'],['A','E 985 730 50 50']],
      fixes:[['M820 230L820 730','trait']]},
    {id:'phare', nom:'Phare', niveau:1, zones:[
      ['JJ','M530 150L80 50L80 330L530 215Z'],
      ['M','M270 830C330 690 470 670 600 670C730 670 870 690 930 830Z'],
      ['R','M505 270L695 270L712 415L488 415Z'],
      ['A','M488 415L712 415L729 560L471 560Z'],
      ['R','M471 560L729 560L748 715L452 715Z'],
      ['N','R 455 230 290 52 8'],
      ['J','R 520 125 160 105 6'],
      ['R','M480 130C515 25 685 25 720 130Z'],
      ['B','M556 715L556 640C556 590 644 590 644 640L644 715Z'],
      ['B','M60 800Q195 735 330 800Q465 865 600 800Q735 735 870 800Q1005 865 1140 800L1140 888L60 888Z']]},
    {id:'panda', nom:'Panda', niveau:1, zones:[
      ['B','M320 730C400 850 800 850 880 730L960 885L240 885Z'],
      ['NN','E 320 210 130 125'],
      ['PP','E 325 215 66 62'],
      ['A','E 600 460 410 355'],
      ['NN','M330 470C320 370 420 290 510 330C560 370 530 500 460 540C390 570 340 540 330 470Z'],
      ['V','E 600 655 170 112'],
      ['JJ','E 310 630 72 54'],
      ['P','M530 590Q600 550 670 590Q650 650 600 655Q550 650 530 590Z']],
      fixes:[['E 435 430 24 30','plein'],['E 765 430 24 30','plein'],['M540 700Q600 745 660 700','trait']]},
    {id:'couronne', nom:'Couronne', niveau:1, zones:[
      ['J','M190 760L170 330L400 520L600 200L800 520L1030 330L1010 760Z'],
      ['L','M600 340L700 510L600 660L500 510Z'],
      ['O','R 170 690 860 140 12'],
      ['TT','E 350 760 62 42'],
      ['R','E 600 760 86 46'],
      ['PP','E 170 280 74 74'],
      ['B','E 600 140 84 84']]},
    {id:'tortue', nom:'Tortue', niveau:1, zones:[
      ['M','M50 830L1150 830L1150 885L50 885Z'],
      ['V','M930 640C950 480 1010 340 1090 350C1170 365 1165 500 1110 550C1060 590 1040 620 1030 690Z'],
      ['V','M210 650L70 720L240 700Z'],
      ['OO','M300 660L480 690L470 838L310 838Z'],
      ['G','M220 610C220 330 400 190 600 190C800 190 980 330 980 610Z'],
      ['J','M505 290L695 290L770 420L695 560L505 560L430 420Z'],
      ['TT','M285 565C285 470 310 400 370 335L402 420L470 565Z'],
      ['O','M175 600Q600 640 1025 600L1025 675Q600 740 175 675Z']],
      fixes:[['E 1105 430 13 17','plein'],['M1150 480Q1130 505 1100 500','trait']]},

    {id:'hibou', nom:'Hibou', niveau:2, zones:[
      ['MM','M330 330L275 60C400 90 490 130 540 190Z'],
      ['M','M600 120C830 120 940 320 920 550C900 770 770 850 600 850C430 850 300 770 280 550C260 320 370 120 600 120Z'],
      ['J','E 600 660 210 175'],
      ['OO','E 515 615 66 56'],['O','E 600 705 66 56'],
      ['LL','M285 460C190 560 190 730 320 800C390 710 400 590 350 490Z'],
      ['AA','E 470 360 135 135'],
      ['TT','E 470 360 80 80'],
      ['O','M545 430L655 430L600 545Z'],
      ['RR','E 505 860 74 26']],
      fixes:[['E 470 360 32 32','plein'],['E 730 360 32 32','plein']]},
    {id:'robot', nom:'Robot', niveau:2, zones:[
      ['J','E 600 62 44 44'],
      ['N','R 550 415 100 60 0'],
      ['OO','R 335 230 80 120 12'],
      ['T','R 390 150 420 270 36'],
      ['JJ','E 510 260 54 54'],
      ['R','R 495 340 210 48 14'],
      ['OO','R 225 480 130 230 40'],
      ['NN','E 290 755 66 58'],
      ['LL','R 430 760 110 80 0'],
      ['GG','R 380 828 180 56 18'],
      ['B','R 350 465 500 300 30'],
      ['V','R 430 500 340 130 14'],
      ['RR','E 480 695 38 38'],['J','E 600 695 38 38']],
      fixes:[['M600 106L600 150','trait'],['E 510 260 18 18','plein'],['E 690 260 18 18','plein'],
        ['M470 570L540 570L570 530L610 605L640 570L730 570','trait']]},
    {id:'chateau', nom:'Château', niveau:2, zones:[
      ['G','M50 800L1150 800L1150 885L50 885Z'],
      ['L','R 470 230 260 260 0'],
      ['O','M425 240L600 40L775 240Z'],
      ['T','M560 370L560 310C560 260 640 260 640 310L640 370Z'],
      ['J','M310 810L310 390L396 390L396 450L482 450L482 390L568 390L568 450L632 450L632 390L718 390L718 450L804 450L804 390L890 390L890 810Z'],
      ['BB','R 120 290 210 520 0'],
      ['RR','M75 300L225 80L375 300Z'],
      ['TT','M185 490L185 410C185 350 265 350 265 410L265 490Z'],
      ['PP','M390 640L390 570C390 520 460 520 460 570L460 640Z'],
      ['M','M500 810L500 650C500 530 700 530 700 650L700 810Z'],
      ['O','M500 810L700 810L780 885L420 885Z']],
      fixes:[['M600 560L600 810','trait'],['E 575 700 8 8','plein'],['E 625 700 8 8','plein']]},
    {id:'train', nom:'Petit train', niveau:2, zones:[
      ['A','E 930 150 74 54'],['A','E 1050 84 88 58'],
      ['M','M40 800L1160 800L1160 850L40 850Z'],
      ['PP','E 170 380 74 74'],['V','E 265 350 80 80'],
      ['T','R 70 400 370 280 12'],
      ['L','R 70 500 370 70 0'],
      ['N','M850 400L825 230L955 230L930 400Z'],
      ['J','M690 400C690 300 800 300 800 400Z'],
      ['O','M1000 600L1150 760L1000 760Z'],
      ['R','R 640 380 400 290 40'],
      ['J','R 800 380 60 290 0'],
      ['B','R 480 240 200 430 8'],
      ['O','R 445 190 270 64 14'],
      ['T','R 520 300 120 130 10'],
      ['N','E 165 715 82 82'],['N','E 345 715 82 82'],
      ['V','E 575 700 98 98'],['V','E 780 715 82 82'],['V','E 960 715 82 82'],
      ['J','E 575 700 42 42']],
      fixes:[['M440 640L480 640','trait'],['E 165 715 14 14','plein'],['E 345 715 14 14','plein'],
        ['E 780 715 14 14','plein'],['E 960 715 14 14','plein']]},
    {id:'crabe', nom:'Crabe', niveau:2, zones:[
      ['J','M40 820Q320 770 600 820Q880 870 1160 820L1160 888L40 888Z'],
      ['OO','M340 690L215 730L180 850L245 860L280 785L400 750Z'],
      ['OO','M300 590L130 610L75 740L140 760L180 675L320 660Z'],
      ['MM','M340 480C240 460 170 400 180 320L250 300C260 360 320 400 400 420Z'],
      ['RR','M210 340C80 320 40 180 130 60C140 130 180 165 225 180C240 120 280 85 335 75C380 190 330 320 210 340Z'],
      ['PP','R 470 230 60 170 0'],
      ['R','E 600 560 340 220'],
      ['AA','E 500 200 74 74'],
      ['OO','E 430 520 72 54'],['O','E 600 450 72 50'],
      ['M','M470 640Q600 780 730 640Q600 690 470 640Z']],
      fixes:[['E 500 200 26 26','plein'],['E 700 200 26 26','plein']]},
    {id:'montgolfiere', nom:'Montgolfière', niveau:2, zones:[
      ['J','E 1090 130 86 86'],
      ['AA','M130 610C120 530 220 510 255 555C295 475 430 490 420 560C490 580 455 675 390 675L165 675C90 675 80 625 130 610Z'],
      ['R','E 600 330 335 300'],
      ['O','E 600 330 215 300'],
      ['J','E 600 330 90 300'],
      ['B','M268 290Q600 390 932 290L934 370Q600 470 266 370Z'],
      ['L','M455 598L745 598L690 680L510 680Z'],
      ['M','R 500 740 200 140 18'],
      ['V','R 485 740 230 46 10']],
      fixes:[['M530 680L520 740','trait'],['M600 680L600 740','trait'],['M670 680L680 740','trait']]}
  ]);

  /* ============ Les codes du coloriage magique ============

     Reconnaître une lettre, reconnaître un chiffre, puis calculer : aucun
     n'est verrouillé. Pas de mots : « vélo » écrit sur l'oreille d'un
     renard semblerait nommer ce que l'on colorie. */
  const codages = [['lettres','Lettres'],['chiffres','Chiffres'],['calculs','Calculs']];

  /* ============ Les tracés ============

     Un chemin est la ligne du milieu d'un couloir, un labyrinthe est
     fabriqué à partir de sa graine : le numéro donne toujours le même
     dessin. L'espace se resserre d'un niveau à l'autre. */
  const traces = [
    {id:'ligne', nom:'Ligne', niveau:0, l:150, d:'M170 450L1030 450'},
    {id:'pont', nom:'Pont', niveau:0, l:140, d:'M160 680C280 130 920 130 1040 680'},
    {id:'vague', nom:'Vague', niveau:0, l:135, d:'M150 450C290 130 440 130 600 450C760 770 910 770 1050 450'},
    {id:'laby-1', nom:'Labyrinthe 1', niveau:0, grille:[4,3], graine:3},
    {id:'laby-2', nom:'Labyrinthe 2', niveau:0, grille:[5,4], graine:11},
    {id:'laby-3', nom:'Labyrinthe 3', niveau:0, grille:[5,4], graine:27},
    {id:'montagnes', nom:'Montagnes', niveau:1, l:105, d:'M130 700L350 220L570 700L790 220L1050 700'},
    {id:'escalier', nom:'Escalier', niveau:1, l:105, d:'M130 760L350 760L350 590L570 590L570 420L790 420L790 250L1060 250'},
    {id:'boucle', nom:'Boucle', niveau:1, l:100, d:'M130 720C560 760 900 620 830 350C770 130 430 130 370 350C300 620 640 760 1070 720'},
    {id:'laby-4', nom:'Labyrinthe 4', niveau:1, grille:[7,5], graine:5},
    {id:'laby-5', nom:'Labyrinthe 5', niveau:1, grille:[8,6], graine:14},
    {id:'laby-6', nom:'Labyrinthe 6', niveau:1, grille:[8,6], graine:31},
    {id:'vagues', nom:'Vagues', niveau:2, l:74, d:'M110 450C160 100 256 100 306 450C356 800 452 800 502 450C552 100 648 100 698 450C748 800 844 800 894 450C944 100 1040 100 1090 450'},
    {id:'serpent', nom:'Serpent', niveau:2, l:74, d:'M130 150L950 150A75 75 0 0 1 950 300L250 300A75 75 0 0 0 250 450L950 450A75 75 0 0 1 950 600L250 600A75 75 0 0 0 250 750L1070 750'},
    {id:'spirale', nom:'Spirale', niveau:2, l:74, d:'M985 450A385 385 0 0 1 215 450A327 327 0 0 1 869 450A269 269 0 0 1 331 450A211 211 0 0 1 753 450A150 150 0 0 1 453 450A85 85 0 0 1 623 450'},
    {id:'laby-7', nom:'Labyrinthe 7', niveau:2, grille:[10,7], graine:8},
    {id:'laby-8', nom:'Labyrinthe 8', niveau:2, grille:[11,8], graine:19},
    {id:'laby-9', nom:'Labyrinthe 9', niveau:2, grille:[11,8], graine:42}
  ];

  const niveaux = [['Simple','simple'],['Moyen','moyen'],['Détaillé','detaille']];
  const parties = {
    libre:     {nom:'Dessin libre', court:'Dessin', picto:'crayon'},
    coloriage: {nom:'Coloriage', court:'Coloriage', picto:'remplir', zones:true, modeles:images},
    magique:   {nom:'Coloriage magique', court:'Magique', picto:'magique', zones:true, modeles:imagesCodees},
    traces:    {nom:'Tracés', court:'Tracés', picto:'chemin', modeles:traces}
  };

  /* ============ Les pictogrammes ============
     Ceux qui existent dans Briques sont repris au trait près. */
  const formes = {
    ajouter:'M12 5v14M5 12h14', galerie:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
    avant:'M9 5 3 11l6 6 M3 11h11a6 6 0 0 1 6 6v2', apres:'M15 5l6 6-6 6 M21 11H10a6 6 0 0 0-6 6v2',
    gomme:'M3 14 14 3l7 7-10 10H9z M8 9l7 7 M10 20h11',
    image:'M3 4h18v16H3z M3 16l5-5 4 4 3-3 6 6 M16 8h.1',
    simple:'M8 16h8v5H8z', moyen:'M4 13h6v8H4z M14 8h6v13h-6z',
    detaille:'M2 15h4v6H2z M10 10h4v11h-4z M18 4h4v17h-4z',
    fermer:'M6 6l12 12M6 18 18 6', conserver:'M4 12l5 5L20 6', grille:'M4 4h16v16H4z M4 12h16 M12 4v16',
    imprimer:'M6 9V3h12v6M6 17H3V9h18v8h-3M6 14h12v7H6zM17 11.5h1',
    telecharger:'M12 3v12 M7 10l5 5 5-5 M4 16v5h16v-5',
    aide:'M9 9a3 3 0 1 1 4 2.8c-1 .4-1 1-1 2.2M12 18v.1 M22 12a10 10 0 1 0-20 0 10 10 0 0 0 20 0',
    effacer:'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
    crayon:'M4 20l1.2-4.8L16.3 4.1a2 2 0 0 1 2.8 0l.8.8a2 2 0 0 1 0 2.8L8.8 18.8z M13.8 6.6l3.6 3.6',
    remplir:'M4 11.5 11 4.5l7.5 7.5-6.5 6.5a2 2 0 0 1-2.8 0L4 13.2a1.2 1.2 0 0 1 0-1.7z M8 7.5 5.5 5 M4.4 12.4h13.7 M20.5 15.5c1 1.6 1.5 2.4 1.5 3.2a1.5 1.5 0 0 1-3 0c0-.8.5-1.6 1.5-3.2z',
    magique:'M3 4h18v16H3z M12 4v16 M3 12h18 M6.2 9.6 7.5 6.4l1.3 3.2 M16 6.6l1-.6v3.8 M6.4 14.8h2.4l-1.8 3 M15.4 16.2h3.2 M17 14.6v3.2',
    chemin:'M5 19c7 0 3-7 8-7s1-7 6-7 M6.6 19a1.6 1.6 0 1 1-3.2 0 1.6 1.6 0 1 1 3.2 0 M19 3v6 M19 3h3v2.6h-3',
    lettres:'M3 19 8 6l5 13 M4.8 14.5h6.4 M21 19v-7 M21 15.5a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
    chiffres:'M4 8l2.5-2v12 M11 8.5a2.8 2.8 0 1 1 5 1.8L11 18h5.5 M20 18v.1',
    calculs:'M7 4v7 M3.5 7.5h7 M14 7.5h7 M4.5 15l5 5 M9.5 15l-5 5 M14 16h7 M14 19.5h7'
  };
  function icone(nom){
    return '<svg class="ico" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+formes[nom]+'"/></svg>';
  }
  /* Trois traits de plus en plus gros : c'est la taille du trait qui
     change ici, pas celle du terrain comme dans Briques. */
  const icoTaille='<svg class="ico" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" aria-hidden="true"><path stroke-width="1.6" d="M4 5h16"/><path stroke-width="3.4" d="M4.5 11h15"/><path stroke-width="6" d="M6 18.5h12"/></svg>';
  function bouton(id,nom,dessin,texte=true){
    return '<button type="button" class="bt" data-action="'+id+'" aria-label="'+nom+'" title="'+nom+'">'+dessin+(texte?'<span>'+nom+'</span>':'')+'</button>';
  }

  /* ============ Le hasard, toujours le même ============
     Une graine donne une suite fixe : un labyrinthe et ses calculs ne
     changent pas d'une ouverture à l'autre. */
  function hasard(graine){
    return ()=>{
      graine=(graine+0x6D2B79F5)|0;
      let t=Math.imul(graine^graine>>>15,1|graine);
      t=t+Math.imul(t^t>>>7,61|t)^t;
      return ((t^t>>>14)>>>0)/4294967296;
    };
  }

  /* ============ Préparer une image ============ */

  function miroir(d){
    const n=d.split(' ');
    if(d[0]==='E')return ['E',L-n[1],n[2],n[3],n[4]].join(' ');
    if(d[0]==='R')return ['R',L-n[1]-n[3],n[2],n[3],n[4],n[5]].join(' ');
    return d.replace(/(-?\d+) (-?\d+)/g,(_,x,y)=>(L-x)+' '+y);
  }
  function retourne(d){return d.replace(/(-?\d+) (-?\d+)/g,(_,x,y)=>x+' '+(H-y));}
  function chemin(d){
    const n=d.split(' ').map(Number),p=new Path2D();
    if(d[0]==='E'){p.ellipse(n[1],n[2],n[3],n[4],0,0,Math.PI*2);p.closePath();return p;}
    if(d[0]==='R'){
      const [,x,y,l,h,r]=n;
      p.moveTo(x+r,y);p.arcTo(x+l,y,x+l,y+h,r);p.arcTo(x+l,y+h,x,y+h,r);
      p.arcTo(x,y+h,x,y,r);p.arcTo(x,y,x+l,y,r);p.closePath();return p;
    }
    if(d[0]==='S'){
      for(let i=0;i<10;i++){
        const a=Math.PI*(i/5-.5),r=n[3]*(i%2?.56:1);
        p.lineTo(n[1]+r*Math.cos(a),n[2]+r*Math.sin(a));
      }
      p.closePath();return p;
    }
    return new Path2D(d);
  }
  /* « dehors » est la feuille moins la zone. Peindre une zone revient à
     se limiter à sa forme et au dehors de toutes celles posées dessus. */
  function zone(couleur,d){
    const p=chemin(d),dehors=new Path2D();
    dehors.rect(-50,-50,L+100,H+100);dehors.addPath(p);
    return {c:teintes.indexOf(couleur)+1,p,dehors};
  }
  function preparerImage(m){
    if(m.liste)return m;
    /* Le fond est la zone 0 : on peut colorier autour du dessin. */
    m.liste=[zone('','R 0 0 '+L+' '+H+' 0')];
    m.zones.forEach(([couleurs,d,sens])=>{
      m.liste.push(zone(couleurs[0],d));
      if(couleurs[1])m.liste.push(zone(couleurs[1],sens==='bas'?retourne(d):miroir(d)));
    });
    m.details=(m.fixes||[]).map(([d,style])=>({p:chemin(d),plein:style==='plein'}));
    m.palette=[...new Set(m.liste.slice(1).map(z=>z.c))];
    return m;
  }
  /* La zone visible sous un point : la dernière posée l'emporte.
     isPointInPath est interrogé sur un contexte à part, sans échelle. */
  const sonde=document.createElement('canvas').getContext('2d');
  function zoneAu(m,x,y){
    for(let i=m.liste.length-1;i>0;i--)if(sonde.isPointInPath(m.liste[i].p,x,y))return i;
    return 0;
  }
  function peindreZone(c,m,z,couleur){
    c.save();
    c.globalCompositeOperation='source-over';
    c.clip(m.liste[z].p);
    for(let j=z+1;j<m.liste.length;j++)c.clip(m.liste[j].dehors,'evenodd');
    c.fillStyle=palette[couleur-1][1];
    c.fillRect(0,0,L,H);
    c.restore();
  }
  function contours(c,m,gras=9){
    c.save();
    c.lineWidth=gras;c.lineJoin=c.lineCap='round';c.strokeStyle=c.fillStyle=ENCRE;
    m.liste.forEach((z,i)=>{
      if(!i)return;
      /* Vider l'intérieur avant de tracer : les bords des zones du
         dessous disparaissent là où celle-ci les recouvre. */
      c.globalCompositeOperation='destination-out';c.fill(z.p);
      c.globalCompositeOperation='source-over';c.stroke(z.p);
    });
    m.details.forEach(f=>f.plein?c.fill(f.p):c.stroke(f.p));
    c.restore();
  }

  /* ============ Placer les codes ============
     Chercher dans chaque zone le plus grand rectangle où écrire. Un calcul
     demande de la largeur, une lettre un carré : d'où le rapport. On
     peint les zones en petit, une valeur par zone, puis on lit les
     pixels. Brave brouille légèrement cette lecture : les valeurs sont
     espacées et comparées avec une tolérance. */
  const CARTE=[150,112], PAS=8, ECART=12;
  function placer(m,rapport){
    m.places=m.places||{};
    if(m.places[rapport])return m.places[rapport];
    const cv=document.createElement('canvas');[cv.width,cv.height]=CARTE;
    const [w,h]=CARTE,c=cv.getContext('2d',{willReadFrequently:true});
    c.scale(1/PAS,1/PAS);
    m.liste.forEach((z,i)=>{c.fillStyle='rgb('+i*ECART+',0,0)';c.fill(z.p);});
    c.fillStyle=c.strokeStyle='rgb(255,0,0)';c.lineWidth=14;
    m.details.forEach(f=>{if(f.plein)c.fill(f.p);c.stroke(f.p);});
    const pixels=c.getImageData(0,0,w,h).data;
    const places=m.liste.map((z,i)=>{
      if(!i)return null;
      /* Somme cumulée : savoir d'un coup si un rectangle est plein. */
      const s=new Int32Array((w+1)*(h+1));
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const v=Math.abs(pixels[(y*w+x)*4]-i*ECART)<=2?1:0;
        s[(y+1)*(w+1)+x+1]=v+s[y*(w+1)+x+1]+s[(y+1)*(w+1)+x]-s[y*(w+1)+x];
      }
      const somme=(x0,y0,x1,y1)=>s[y1*(w+1)+x1]-s[y0*(w+1)+x1]-s[y1*(w+1)+x0]+s[y0*(w+1)+x0];
      const tient=(x,y,t)=>{
        const dx=Math.round(t*rapport),x0=x-dx,x1=x+dx+1,y0=y-t,y1=y+t+1;
        return x0>=0&&y0>=0&&x1<=w&&y1<=h&&somme(x0,y0,x1,y1)===(x1-x0)*(y1-y0);
      };
      /* À place égale, préférer le milieu de la zone. */
      let n=0,cx=0,cy=0;
      for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(somme(x,y,x+1,y+1)){n++;cx+=x;cy+=y;}
      cx/=n;cy/=n;
      let mieux={x:cx,y:cy,t:0,e:1e9};
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        let t=mieux.t;
        if(!tient(x,y,t))continue;
        while(tient(x,y,t+1))t++;
        const e=Math.hypot(x-cx,y-cy);
        if(t>mieux.t||e<mieux.e)mieux={x,y,t,e};
      }
      const t=mieux.t;
      return {x:(mieux.x+.5)*PAS,y:(mieux.y+.5)*PAS,h:(t*2+1)*PAS,l:(Math.round(t*rapport)*2+1)*PAS};
    });
    return m.places[rapport]=places;
  }
  /* Le code de chaque couleur, et ce qui s'écrit dans chaque zone. */
  function coder(m,type){
    m.codes=m.codes||{};
    if(m.codes[type])return m.codes[type];
    const rang=images.indexOf(m),tirage=hasard(rang*97+codages.findIndex(c=>c[0]===type));
    const couleurs={},textes=[''];
    let resultats=[3,4,5,6,7,8,9];
    m.palette.forEach((c,k)=>{
      if(type==='lettres')couleurs[c]='ABCDEFGH'[k];
      else if(type==='chiffres')couleurs[c]=String(k+1);
      else couleurs[c]=String(resultats.splice(Math.floor(tirage()*resultats.length),1)[0]);
    });
    m.liste.forEach((z,i)=>{
      if(!i)return;
      let texte=couleurs[z.c];
      if(type==='calculs'){
        const r=Number(texte);
        if(tirage()<.55){const a=1+Math.floor(tirage()*(r-1));texte=a+' + '+(r-a);}
        else{const b=1+Math.floor(tirage()*(10-r));texte=(r+b)+' − '+b;}
      }
      textes.push(texte);
    });
    return m.codes[type]={couleurs,textes};
  }
  function ecrireCodes(c,m,type,etat){
    const large=type==='calculs';
    const {textes}=coder(m,type),places=placer(m,large?2.1:.62);
    c.save();
    c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
    c.fillStyle='#142438';c.strokeStyle='#ffffff';
    m.liste.forEach((z,i)=>{
      /* Le code s'efface quand la zone porte sa couleur, et reste sinon.
         C'est tout le retour qu'on donne : rien ne dit « faux ». */
      if(!i||etat&&etat[i]===z.c)return;
      const p=places[i],police=n=>c.font='700 '+n+'px "Segoe UI",system-ui,sans-serif';
      let t=Math.min(large?66:78,p.h*1.1);
      police(100);
      t=Math.max(38,Math.min(t,p.l*92/c.measureText(textes[i]).width));
      police(t);
      c.lineWidth=t*.2;
      c.strokeText(textes[i],p.x,p.y+t*.04);c.fillText(textes[i],p.x,p.y+t*.04);
    });
    c.restore();
  }

  /* ============ Préparer un tracé ============ */

  function preparerTrace(m){
    if(m.depart)return m;
    if(m.d){
      const svg=document.createElementNS('http://www.w3.org/2000/svg','path');
      svg.setAttribute('d',m.d);
      const a=svg.getPointAtLength(0),b=svg.getPointAtLength(svg.getTotalLength());
      m.p=new Path2D(m.d);m.depart=[a.x,a.y];m.arrivee=[b.x,b.y];
      return m;
    }
    /* Un seul couloir relie deux cases quelconques : on avance au hasard
       vers une case neuve, on revient sur ses pas quand il n'y en a plus.
       Il existe donc toujours un chemin, et un seul. */
    const [w,h]=m.grille,tirage=hasard(m.graine);
    const vues=Array(w*h).fill(false),droite=Array(w*h).fill(true),bas=Array(w*h).fill(true);
    const pile=[0];vues[0]=true;
    while(pile.length){
      const i=pile[pile.length-1],x=i%w,libres=[];
      if(x&&!vues[i-1])libres.push(i-1);
      if(x<w-1&&!vues[i+1])libres.push(i+1);
      if(i>=w&&!vues[i-w])libres.push(i-w);
      if(i<w*(h-1)&&!vues[i+w])libres.push(i+w);
      if(!libres.length){pile.pop();continue;}
      const j=libres[Math.floor(tirage()*libres.length)];
      (Math.abs(i-j)===1?droite:bas)[Math.min(i,j)]=false;
      vues[j]=true;pile.push(j);
    }
    const t=Math.min((L-110)/w,(H-90)/h),ox=(L-w*t)/2,oy=(H-h*t)/2,p=new Path2D();
    p.rect(ox,oy,w*t,h*t);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const i=y*w+x,X=ox+x*t,Y=oy+y*t;
      if(x<w-1&&droite[i]){p.moveTo(X+t,Y);p.lineTo(X+t,Y+t);}
      if(y<h-1&&bas[i]){p.moveTo(X,Y+t);p.lineTo(X+t,Y+t);}
    }
    Object.assign(m,{p,l:t,droite,bas,depart:[ox+t/2,oy+t/2],arrivee:[ox+(w-.5)*t,oy+(h-.5)*t]});
    return m;
  }
  function parcours(c,m){
    c.save();
    c.lineCap=c.lineJoin='round';
    if(m.d){
      c.fillStyle='#e3eaf1';c.fillRect(0,0,L,H);
      c.strokeStyle='#5d7085';c.lineWidth=m.l+18;c.stroke(m.p);
      c.globalCompositeOperation='destination-out';c.lineWidth=m.l;c.stroke(m.p);
      c.globalCompositeOperation='source-over';
      c.strokeStyle='#a9b8c7';c.lineWidth=7;c.setLineDash([2,26]);c.stroke(m.p);c.setLineDash([]);
    }else{
      c.strokeStyle='#5d7085';c.lineWidth=14;c.stroke(m.p);
    }
    /* Départ et arrivée se distinguent par leur forme avant leur couleur. */
    const r=Math.min(44,m.l*.32);
    let [x,y]=m.depart;
    c.fillStyle='#1f8a52';c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
    c.fillStyle='#ffffff';c.beginPath();
    c.moveTo(x-r*.32,y-r*.5);c.lineTo(x+r*.56,y);c.lineTo(x-r*.32,y+r*.5);c.closePath();c.fill();
    [x,y]=m.arrivee;
    c.fillStyle='#c0392f';c.beginPath();
    c.moveTo(x-r*.5,y-r);c.lineTo(x+r*.85,y-r*.45);c.lineTo(x-r*.5,y+r*.1);c.closePath();c.fill();
    c.strokeStyle=ENCRE;c.lineWidth=r*.2;c.beginPath();c.moveTo(x-r*.5,y-r);c.lineTo(x-r*.5,y+r);c.stroke();
    c.restore();
  }

  /* ============ Les traits ============

     La courbe passe par le milieu de chaque paire de points : le trait
     est lisse sans aucun calcul après coup. Le tracé en direct et le
     tracé rejoué passent par la même fonction, sinon le dessin bougerait
     d'un cheveu à chaque annulation.

     Un morceau se peint toujours d'un seul tenant. Bout par bout, les
     bords adoucis se superposent et foncent : le crayon bave, et la gomme
     ronge plus large qu'elle. L'iPad, qui donne beaucoup de points, le
     montrait nettement. */
  function preparer(c,a){
    c.lineCap=c.lineJoin='round';
    c.lineWidth=a.d;
    c.globalCompositeOperation=a.gomme?'destination-out':'source-over';
    c.strokeStyle=c.fillStyle=a.gomme?'#000':palette[a.c-1][1];
  }
  function point(c,a,x,y){c.beginPath();c.arc(x,y,a.d/2,0,Math.PI*2);c.fill();}
  function tracerMorceau(c,a,m){
    const n=m.length;
    if(n===2){point(c,a,m[0],m[1]);return;}
    c.beginPath();c.moveTo(m[0],m[1]);
    c.lineTo((m[0]+m[2])/2,(m[1]+m[3])/2);
    for(let i=2;i<n-2;i+=2)c.quadraticCurveTo(m[i],m[i+1],(m[i]+m[i+2])/2,(m[i+1]+m[i+3])/2);
    c.lineTo(m[n-2],m[n-1]);
    c.stroke();
  }
  function tracer(c,a){
    preparer(c,a);
    a.p.forEach(m=>tracerMorceau(c,a,m));
    c.globalCompositeOperation='source-over';
  }
  /* ============ Garder un dessin ============

     Un geste devient un court texte : « c7,24,… » un trait de crayon
     (couleur, diamètre), « g80,… » un coup de gomme, « z5,3 » une zone
     remplie. Les points sont notés par leur écart au précédent, un à deux
     signes chacun : la mémoire de l'appareil est partagée par toute la
     suite, un dessin n'a pas à en prendre plus que nécessaire. */
  const SIGNES='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  function serrer(points){
    let texte='',x=0,y=0;
    const nombre=v=>{
      v=v<0?-v*2+1:v*2;
      do{const reste=v>31;texte+=SIGNES[v%32+(reste?32:0)];v=Math.floor(v/32);if(!reste)break;}while(true);
    };
    for(let i=0;i<points.length;i+=2){
      const a=Math.round(points[i]*2),b=Math.round(points[i+1]*2);
      nombre(a-x);nombre(b-y);x=a;y=b;
    }
    return texte;
  }
  function desserrer(texte){
    const valeurs=[];
    let v=0,rang=1;
    for(const s of texte){
      const n=SIGNES.indexOf(s);
      v+=n%32*rang;rang*=32;
      if(n<32){valeurs.push(v%2?-(v-1)/2:v/2);v=0;rang=1;}
    }
    const points=[];
    let x=0,y=0;
    for(let i=0;i+1<valeurs.length;i+=2){x+=valeurs[i];y+=valeurs[i+1];points.push(x/2,y/2);}
    return points;
  }
  function encoder(d){
    return {nom:d.nom,partie:d.partie,id:d.id,code:d.code,faits:d.faits.map(a=>a.z!==undefined?'z'+a.z+','+a.c:
      (a.gomme?'g':'c'+a.c+',')+a.d+','+a.p.map(serrer).join(','))};
  }
  function decoder(s){
    return {...s,faits:s.faits.map(t=>{
      const v=t.slice(1).split(',');
      if(t[0]==='z')return {z:Number(v[0]),c:Number(v[1])};
      return t[0]==='g'?{d:Number(v[0]),gomme:1,p:v.slice(1).map(desserrer)}:
        {d:Number(v[1]),c:Number(v[0]),p:v.slice(2).map(desserrer)};
    })};
  }
  const forme=/^(z\d{1,2},([1-9]|1[0-2])|c([1-9]|1[0-2]),\d{1,3}(,[A-Za-z0-9+/]+)+|g\d{1,3}(,[A-Za-z0-9+/]+)+)$/;
  function valide(s){
    if(!s||typeof s.nom!=='string'||!Object.prototype.hasOwnProperty.call(parties,s.partie)||!Array.isArray(s.faits))return false;
    const p=parties[s.partie],m=p.modeles&&p.modeles.find(x=>x.id===s.id);
    if(p.modeles&&!m||s.partie==='magique'&&!codages.some(c=>c[0]===s.code))return false;
    const zones=p.zones?preparerImage(m).liste.length:0;
    return s.faits.every(t=>typeof t==='string'&&forme.test(t)&&(t[0]!=='z'||parseInt(t.slice(1),10)<zones));
  }

  /* ============ Un dessin et son modèle ============ */

  function modeleDe(d){
    const p=parties[d.partie];
    if(!p.modeles)return null;
    const m=p.modeles.find(x=>x.id===d.id);
    return p.zones?preparerImage(m):preparerTrace(m);
  }
  function rejouer(c,d){
    const m=modeleDe(d);
    d.faits.forEach(a=>{if(a.z===undefined)tracer(c,a);else peindreZone(c,m,a.z,a.c);});
  }
  /* La couleur que porte chaque zone. Un passage de gomme la remet à
     zéro : son code réapparaît. */
  function etatZones(d){
    const m=modeleDe(d),e=Array(m.liste.length).fill(0);
    d.faits.forEach(a=>{
      if(a.z!==undefined)e[a.z]=a.c;
      else if(a.gomme)(a.zones||(a.zones=[...new Set(a.p.flatMap(p=>{
        const z=[];for(let i=0;i<p.length;i+=2)z.push(zoneAu(m,p[i],p[i+1]));return z;
      }))])).forEach(z=>{e[z]=0;});
    });
    return e;
  }
  function guider(c,d,codes=true,gras){
    const m=modeleDe(d);
    if(!m)return;
    if(!m.liste){parcours(c,m);return;}
    contours(c,m,gras);
    if(codes&&d.partie==='magique')ecrireCodes(c,m,d.code,etatZones(d));
  }
  /* Vignettes, image et impression : les mêmes calques que la feuille,
     posés l'un après l'autre. La gomme troue son calque et non le papier. */
  function composer(cv,d,{modele=true,codes=true,gras}={}){
    const x=cv.getContext('2d'),calque=document.createElement('canvas');
    calque.width=cv.width;calque.height=cv.height;
    const y=calque.getContext('2d');
    const poser=peindre=>{
      y.setTransform(1,0,0,1,0,0);y.clearRect(0,0,cv.width,cv.height);
      y.setTransform(cv.width/L,0,0,cv.height/H,0,0);
      peindre(y);x.drawImage(calque,0,0);
    };
    const devant=!!parties[d.partie].zones,guide=()=>poser(c=>guider(c,d,codes,gras));
    x.fillStyle='#ffffff';x.fillRect(0,0,cv.width,cv.height);
    if(modele&&!devant)guide();
    poser(c=>rejouer(c,d));
    if(modele&&devant)guide();
    calque.width=calque.height=0;
  }

  /* Où un segment qui sort de la feuille en franchit le bord. */
  function bord(x0,y0,x1,y1){
    let t=1;
    const dx=x1-x0,dy=y1-y0;
    if(dx>0)t=Math.min(t,(L-x0)/dx);else if(dx<0)t=Math.min(t,-x0/dx);
    if(dy>0)t=Math.min(t,(H-y0)/dy);else if(dy<0)t=Math.min(t,-y0/dy);
    return [x0+dx*t,y0+dy*t];
  }

  function vignette(c,w,h){
    c.save();c.scale(w/32,h/32);
    c.fillStyle='#ffffff';c.beginPath();
    if(c.roundRect)c.roundRect(5,3,21,26,3);else c.rect(5,3,21,26);
    c.fill();
    c.strokeStyle='#9fb1c4';c.lineWidth=1;c.stroke();
    c.lineCap=c.lineJoin='round';
    c.strokeStyle='#368aeb';c.lineWidth=2.6;c.beginPath();
    c.moveTo(9,10);c.bezierCurveTo(13,4,16,15,11,17);c.bezierCurveTo(8,20,11,24,15,22.5);c.stroke();
    c.translate(15,22.5);c.rotate(-.8);
    c.fillStyle='#f2cf9f';c.beginPath();c.moveTo(0,0);c.lineTo(4.4,-2.6);c.lineTo(4.4,2.6);c.closePath();c.fill();
    c.fillStyle='#ffc23d';c.fillRect(4.2,-2.6,11,5.2);
    c.fillStyle='#e59a1b';c.fillRect(4.2,.9,11,1.7);
    c.fillStyle='#ec504b';c.fillRect(15.2,-2.6,3,5.2);
    c.fillStyle='#36475a';c.beginPath();c.moveTo(0,0);c.lineTo(1.7,-1);c.lineTo(1.7,1);c.closePath();c.fill();
    c.restore();
  }

  /* Même principe que Briques : un dessin en cours, qui reste en mémoire
     pendant les changements de jeu. Seul le bouton « Dans Dessin » le
     copie dans la collection. */
  let session=null;

  function creer(hote){
    const sauve=Memoire.lireObjet('dessin-v1');
    const donnees=sauve&&Array.isArray(sauve.dessins)&&sauve.dessins.length<=12&&sauve.dessins.every(valide)?
      sauve:{dessins:[]};
    const liste=donnees.dessins;
    const prefs=Memoire.lireObjet('dessin-options')||{};
    let reperes=prefs.reperes===true;
    function nouveau(partie='libre',id='',code=''){return {nom:'',partie,id,code,faits:[]};}
    function nommer(n){
      const m=modeleDe(n);
      return m?m.nom:'Dessin '+(donnees.compteur||1);
    }
    /* L'état de départ sert à savoir si quelque chose a changé. Les gestes
       ne sont jamais modifiés après coup : comparer leur identité suffit. */
    function figer(x){return {...x,faits:x.faits.slice()};}
    let indice=Number.isInteger(donnees.actif)&&liste[donnees.actif]?donnees.actif:liste.length-1;
    let d=indice>=0?decoder(liste[indice]):nouveau();
    if(indice<0)d.nom=nommer(d);
    let initial=figer(d),hist={avant:0,apres:[]};
    let choix={couleur:7,outil:'crayon',peindre:'crayon',taille:1};
    if(session){
      ({d,initial,hist,indice,choix}=session);
      if(indice>=0&&JSON.stringify(liste[indice])!==JSON.stringify(encoder(initial)))indice=-1;
      session=null;
    }else if(aZones())choix.outil=choix.peindre='remplir';
    let geste=null,echelle=1,curseur=null,dernierStylet=-1e9;
    function modifie(){
      return d.faits.length!==initial.faits.length||d.faits.some((a,i)=>initial.faits[i]!==a);
    }

    hote.innerHTML=`
      <div class="dessin">
        <div class="atelier-d">
          <div class="barre-d">
            ${bouton('galerie','Mes dessins',icone('galerie'))}
            ${bouton('nouveau','Nouveau',icone('ajouter'))}
            ${bouton('taille','Taille',icoTaille)}
            <span class="espace-d"></span>
            ${bouton('annuler','Annuler',icone('avant'),false)}
            ${bouton('refaire','Rétablir',icone('apres'),false)}
            ${bouton('exporter','Enregistrer',icone('telecharger'))}
            ${bouton('aide','Aide',icone('aide'),false)}
          </div>
          <div class="support-d"><div class="feuille-d">
            <canvas class="guide-d" aria-hidden="true"></canvas>
            <canvas class="traits-d" tabindex="0" role="application" aria-describedby="instruction-d"></canvas>
            <div class="cercle-d" aria-hidden="true" hidden></div>
          </div></div>
          <div class="info-d"><strong></strong><span role="status" id="instruction-d"></span></div>
        </div>
        <aside class="boite-d" aria-label="Outils de dessin">
          <div class="titre-d"><strong>Couleur</strong><span></span></div>
          <div class="couleurs-d" role="group" aria-label="Couleur"></div>
          <div class="outils-d">
            ${bouton('remplir','Remplir',icone('remplir'))}
            ${bouton('crayon','Crayon',icone('crayon'))}
            ${bouton('gomme','Gomme',icone('gomme'))}
          </div>
          <div class="guides-d">
            ${bouton('modele','Modèles',icone('image'))}
            ${bouton('grille','Repères',icone('grille'))}
          </div>
        </aside>
        <dialog class="panneau choix-d" aria-labelledby="titre-d"><div class="panneau-corps"></div>
          <div class="panneau-pied"><button type="button" class="btn pousse" data-action="fermer">${icone('fermer')}Fermer</button></div>
        </dialog>
      </div>`;
    const $=q=>hote.querySelector(q),btn=id=>$('[data-action="'+id+'"]');
    const cadre=$('.dessin'),support=$('.support-d'),papier=$('.feuille-d'),guide=$('.guide-d'),toile=$('.traits-d');
    const cercle=$('.cercle-d'),dialogue=$('dialog'),corps=$('.panneau-corps'),message=$('#instruction-d');
    const boutonsCouleur=$('.couleurs-d');
    const c=toile.getContext('2d'),g=guide.getContext('2d');
    /* La feuille telle qu'elle était avant le morceau en cours. */
    const fond=document.createElement('canvas'),f=fond.getContext('2d');
    btn('exporter').title='Enregistrer ou imprimer';
    btn('exporter').setAttribute('aria-label',btn('exporter').title);

    palette.forEach(([nom,hex],k)=>{
      const b=document.createElement('button');
      b.type='button';b.title=nom;
      b.style.setProperty('--teinte',hex);
      b.style.setProperty('--coche',[1,2,3,4,5,8,10].includes(k)?'#142438':'#ffffff');
      b.innerHTML='<span class="peinture-d"></span><span class="code-d"></span>';
      b.onclick=()=>{terminer();choix.couleur=k+1;choix.outil=choix.peindre;maj();};
      boutonsCouleur.append(b);
    });

    function aZones(){return !!parties[d.partie].zones;}
    function diametre(){
      const o=choix.outil==='gomme'?'gomme':'crayon';
      return tailles[choix.taille][o];
    }

    /* ---- La collection, écrite comme celle de Briques ---- */

    function ecrire(dessins,actif,compteur=donnees.compteur){
      // Ne pas écraser une collection modifiée dans un autre onglet.
      const actuel=Memoire.lireObjet('dessin-v1');
      if(JSON.stringify(actuel?.dessins||[])!==JSON.stringify(liste))
        return 'Ta collection a changé. Enregistre une image avant de recharger la page.';
      if(!Memoire.ecrireObjet('dessin-v1',{...donnees,dessins,actif,compteur}))
        return 'Enregistrement impossible dans ce navigateur. Tu peux toujours enregistrer une image.';
      liste.splice(0,liste.length,...dessins);
      donnees.actif=actif;donnees.compteur=compteur;
      return '';
    }
    function enregistrer(){
      if(indice<0&&liste.length>=12)return 'Les 12 places sont prises. Libère une place dans Mes dessins ou choisis une image.';
      const i=indice<0?liste.length:indice;
      const dessins=liste.slice();
      dessins[i]=encoder(d);
      const erreur=ecrire(dessins,i,(donnees.compteur||1)+(indice<0?1:0));
      if(!erreur){indice=i;initial=figer(d);maj('Enregistré dans Mes dessins.');}
      return erreur;
    }

    /* ---- L'affichage ---- */

    function effacer(x){
      x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,toile.width,toile.height);
      x.setTransform(toile.width/L,0,0,toile.height/H,0,0);
    }
    function dessinerGuide(){effacer(g);guider(g,d);}
    function dessinerTraits(){effacer(c);rejouer(c,d);}
    function mesurer(){
      const r=support.getBoundingClientRect();
      if(r.width<1||r.height<1)return;
      const k=Math.min(r.width/L,r.height/H);
      const w=Math.floor(L*k),h=Math.floor(H*k),W=Math.round(w*App.ratio()),HH=Math.round(h*App.ratio());
      echelle=w/L;
      /* Appelé aussi quand rien n'a changé : ne pas couper un trait en
         cours ni redessiner pour rien. */
      const place=w+'/'+Math.round(r.width)+'/'+Math.round(r.height);
      if(toile.width===W&&toile.height===HH&&papier.dataset.place===place)return;
      papier.dataset.place=place;
      terminer();
      papier.style.width=w+'px';papier.style.height=h+'px';
      /* Des pixels entiers : une feuille à cheval sur deux pixels est floue. */
      const caler=(debut,marge)=>Math.round(debut+marge)-debut+'px';
      papier.style.left=caler(r.left,(r.width-w)/2);papier.style.top=caler(r.top,(r.height-h)/2);
      toile.width=guide.width=W;toile.height=guide.height=HH;
      dessinerGuide();dessinerTraits();
      if(curseur)montrerCercle(curseur.x,curseur.y);
    }
    function dire(texte){if(message.textContent!==texte)message.textContent=texte;}
    function touche(p,rayon){
      return d.faits.some(a=>a.p&&!a.gomme&&a.p.some(m=>{
        for(let i=0;i<m.length;i+=2)if(Math.hypot(m[i]-p[0],m[i+1]-p[1])<rayon)return true;
        return false;
      }));
    }
    function consigne(m){
      if(choix.outil==='gomme')return 'Passe sur ce que tu veux effacer.';
      if(d.partie==='traces')
        return touche(m.depart,m.l*.5)&&touche(m.arrivee,m.l*.5)?
          'Arrivée ! Tu peux continuer ou choisir un autre modèle.':'Pars du rond vert et rejoins le drapeau.';
      if(d.partie==='magique'){
        const e=etatZones(d);
        if(m.liste.every((z,i)=>!i||e[i]===z.c))return 'Coloriage terminé ! Tu peux continuer.';
        if(!m.liste.some((z,i)=>i&&z.c===choix.couleur&&e[i]!==z.c))return 'Ces zones sont coloriées. Choisis une autre couleur.';
        return 'Colorie les zones '+(d.code==='calculs'?'où le résultat est ':'marquées ')+coder(m,d.code).couleurs[choix.couleur]+'.';
      }
      if(choix.outil==='remplir')return 'Touche une zone pour la remplir.';
      return d.partie==='coloriage'?'Colorie comme tu veux.':'Trace avec ton doigt, un stylet ou la souris.';
    }
    function prevenirFermeture(e){e.preventDefault();e.returnValue=true;}
    function maj(texte){
      const m=modeleDe(d),magique=d.partie==='magique',actif=document.activeElement;
      if(modifie()&&(indice>=0||d.faits.length))global.addEventListener('beforeunload',prevenirFermeture);
      else global.removeEventListener('beforeunload',prevenirFermeture);
      cadre.dataset.partie=d.partie;
      papier.classList.toggle('reperes-d',reperes);
      btn('annuler').disabled=d.faits.length<=hist.avant;btn('refaire').disabled=!hist.apres.length;
      /* Au clavier, un bouton qui se grise emporte le focus avec lui. */
      if(actif&&actif.disabled&&cadre.contains(actif)){
        const autre=btn(actif===btn('annuler')?'refaire':'annuler');
        (autre.disabled?toile:autre).focus();
      }
      btn('exporter').disabled=!d.faits.length&&!m&&!modifie();
      btn('taille').disabled=choix.outil==='remplir';
      btn('remplir').hidden=!aZones();
      for(const id of ['remplir','crayon','gomme'])btn(id).setAttribute('aria-pressed',String(choix.outil===id));
      btn('modele').setAttribute('aria-pressed',String(!!m));
      btn('grille').setAttribute('aria-pressed',String(reperes));
      const codes=magique?coder(m,d.code).couleurs:null;
      if(codes&&!codes[choix.couleur])choix.couleur=m.palette[0];
      boutonsCouleur.classList.toggle('codes-d',magique);
      [...boutonsCouleur.children].forEach((b,k)=>{
        const code=codes&&codes[k+1];
        b.hidden=magique&&!code;
        b.lastElementChild.textContent=code||'';
        b.setAttribute('aria-label',palette[k][0]+(code?', code '+code:''));
        b.setAttribute('aria-pressed',String(choix.outil!=='gomme'&&choix.couleur===k+1));
      });
      $('.titre-d span').textContent=choix.outil==='gomme'?'Gomme':palette[choix.couleur-1][0];
      $('.info-d strong').textContent=d.nom;
      toile.setAttribute('aria-label',d.nom+'. Flèches pour déplacer le crayon, espace pour '+
        (choix.outil==='remplir'?'remplir une zone.':'commencer ou terminer un trait.'));
      toile.style.cursor=choix.outil==='remplir'?'pointer':'crosshair';
      dire(texte||consigne(m));
    }

    /* ---- L'historique : un geste, une étape ----
       « avant » compte les gestes déjà là à l'ouverture : comme dans
       Briques, Annuler ne défait que ce qu'on vient de faire. */

    function ajouterFait(a){
      d.faits.push(a);hist.apres=[];
      if(d.partie==='magique')dessinerGuide();
      maj();
    }
    function annuler(){
      if(d.faits.length<=hist.avant)return;
      hist.apres.push(d.faits.pop());redessiner();
    }
    function refaire(){
      if(!hist.apres.length)return;
      d.faits.push(hist.apres.pop());redessiner();
    }
    function redessiner(){dessinerTraits();if(d.partie==='magique')dessinerGuide();maj();}

    /* ---- Le geste ----
       Un seul pointeur à la fois. Tout ce qui interrompt (rotation,
       réglages, autre jeu, fenêtre) passe par terminer() : le trait déjà
       visible est gardé, et le contact suivant en commence un nouveau. */

    function montrerCercle(x,y){
      const D=choix.outil==='remplir'?56:diametre(),t=Math.max(6,D*echelle);
      cercle.style.width=cercle.style.height=t+'px';
      cercle.style.transform='translate('+(x*echelle-t/2)+'px,'+(y*papier.clientHeight/H-t/2)+'px)';
      cercle.hidden=x<0||y<0||x>L||y>H;
    }
    function commencer(x,y,id,type,temps){
      const m=modeleDe(d);
      let a;
      if(choix.outil==='remplir'){
        a={z:zoneAu(m,x,y),c:choix.couleur};
        const dernier=d.faits[d.faits.length-1];
        /* Retoucher la même zone de la même couleur n'est pas une étape. */
        if(dernier&&dernier.z===a.z&&dernier.c===a.c)a=null;
        else peindreZone(c,m,a.z,a.c);
      }else{
        a={d:diametre(),p:[]};
        if(choix.outil==='gomme')a.gomme=1;else a.c=choix.couleur;
      }
      geste={id,type,temps,a,x,y,dedans:false,morceau:null,image:0,pas:Math.max(1.5,2/echelle)};
      if(a&&a.p){garderFond();ouvrirMorceau(x,y);geste.dedans=true;peindreMorceau();}
    }
    function garderFond(){
      if(fond.width!==toile.width||fond.height!==toile.height){fond.width=toile.width;fond.height=toile.height;}
      else f.clearRect(0,0,fond.width,fond.height);
      f.drawImage(toile,0,0);
    }
    /* Remettre la feuille d'avant, puis peindre le morceau entier. */
    function peindreMorceau(m=geste.morceau){
      c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='source-over';
      c.clearRect(0,0,toile.width,toile.height);c.drawImage(fond,0,0);
      c.setTransform(toile.width/L,0,0,toile.height/H,0,0);
      preparer(c,geste.a);tracerMorceau(c,geste.a,m);
      c.globalCompositeOperation='source-over';
    }
    /* Une seule peinture par image, quel que soit le nombre de points.
       Le trait rejoint le doigt, même si le dernier point n'est pas gardé. */
    function peindreBientot(){
      const e=geste;
      if(!e.image)e.image=requestAnimationFrame(()=>{
        e.image=0;
        if(geste!==e||!e.dedans)return;
        const m=e.morceau,n=m.length;
        peindreMorceau(Math.hypot(e.x-m[n-2],e.y-m[n-1])<.5?m:m.concat(e.x,e.y));
      });
    }
    function ouvrirMorceau(x,y){
      geste.morceau=[];geste.a.p.push(geste.morceau);
      geste.suivi=[x,y];ajouterPoint(x,y);
    }
    function ajouterPoint(x,y,force){
      const m=geste.morceau,n=m.length;
      x=Math.round(x*2)/2;y=Math.round(y*2)/2;
      if(n&&Math.hypot(x-m[n-2],y-m[n-1])<(force?.5:geste.pas))return;
      m.push(x,y);
      /* Un très long trait continue dans un nouveau morceau : repeindre
         des milliers de points à chaque image finirait par ralentir. */
      if(!force&&n>=800){finirMorceau();ouvrirMorceau(x,y);}
    }
    function finirMorceau(){peindreMorceau();garderFond();}
    function avancer(x,y){
      const e=geste;
      if(!e.a||!e.a.p)return;
      const dedans=x>=0&&y>=0&&x<=L&&y<=H;
      if(dedans){
        /* De retour sur la feuille : repartir du bord franchi, sans
           relier l'endroit de la sortie à celui du retour. */
        if(!e.dedans)ouvrirMorceau(...bord(x,y,e.x,e.y));
        /* Suivre le doigt de très près, sans copier ses tremblements : un
           petit écart n'est rattrapé qu'en partie, un geste ample l'est
           tout de suite. */
        const s=e.suivi,dx=x-s[0],dy=y-s[1];
        const k=e.id==='clavier'?1:Math.min(1,Math.hypot(dx,dy)*echelle/5);
        s[0]+=dx*k;s[1]+=dy*k;
        ajouterPoint(s[0],s[1]);
      }else if(e.dedans){ajouterPoint(...bord(e.x,e.y,x,y),true);finirMorceau();}
      e.dedans=dedans;e.x=x;e.y=y;
      if(dedans)peindreBientot();
    }
    function terminer(){
      if(!geste)return;
      if(geste.dedans){ajouterPoint(geste.x,geste.y,true);peindreMorceau();}
      const {a,id}=geste;
      geste=null;
      c.globalCompositeOperation='source-over';
      if(!curseur)cercle.hidden=true;
      if(id!=='clavier'&&toile.hasPointerCapture(id))toile.releasePointerCapture(id);
      /* Gommer une feuille vide n'est pas une étape à annuler. */
      if(a&&!(a.gomme&&!d.faits.length))ajouterFait(a);
    }
    /* La paume s'est posée juste avant le stylet : retirer sa marque. */
    function abandonner(){geste=null;dessinerTraits();}

    function lieu(e){
      const r=toile.getBoundingClientRect();
      return [(e.clientX-r.left)*L/r.width,(e.clientY-r.top)*H/r.height];
    }
    toile.onpointerdown=e=>{
      if(e.button!==0)return;
      if(geste){
        if(geste.id==='clavier')terminer();
        else if(e.pointerType==='pen'&&geste.type==='touch'){
          if(e.timeStamp-geste.temps<1000)abandonner();else terminer();
        }else return;
      }
      if(e.pointerType==='touch'&&e.timeStamp-dernierStylet<800)return;
      if(e.pointerType==='pen')dernierStylet=e.timeStamp;
      curseur=null;
      const [x,y]=lieu(e);
      commencer(x,y,e.pointerId,e.pointerType,e.timeStamp);
      toile.setPointerCapture(e.pointerId);
      if(choix.outil!=='remplir')montrerCercle(x,y);
    };
    toile.onpointermove=e=>{
      if(e.pointerType==='pen')dernierStylet=e.timeStamp;
      if(!geste){
        /* À la souris, le cercle annonce la taille avant le premier trait. */
        if(e.pointerType!=='touch'&&choix.outil!=='remplir'&&!curseur)montrerCercle(...lieu(e));
        return;
      }
      if(geste.id!==e.pointerId)return;
      const suite=e.getCoalescedEvents?e.getCoalescedEvents():[];
      (suite.length?suite:[e]).forEach(p=>avancer(...lieu(p)));
      if(choix.outil!=='remplir')montrerCercle(...lieu(e));
    };
    toile.onpointerup=e=>{
      if(!geste||geste.id!==e.pointerId)return;
      if(e.pointerType==='pen')dernierStylet=e.timeStamp;
      avancer(...lieu(e));terminer();
    };
    toile.onpointercancel=toile.onlostpointercapture=e=>{if(geste&&geste.id===e.pointerId)terminer();};
    toile.onpointerleave=()=>{if(!geste&&!curseur)cercle.hidden=true;};
    toile.oncontextmenu=e=>e.preventDefault();
    /* iOS ajoute sa loupe et sa sélection de texte au contact prolongé.
       touch-action ne les retire pas, il faut refuser l'événement. */
    toile.addEventListener('touchstart',e=>e.preventDefault(),{passive:false});

    /* ---- Au clavier ---- */

    toile.onkeydown=e=>{
      const pas=e.shiftKey?60:15;
      if(geste&&geste.id!=='clavier')return;
      const v={ArrowLeft:[-pas,0],ArrowRight:[pas,0],ArrowUp:[0,-pas],ArrowDown:[0,pas]}[e.key];
      if(!curseur)curseur={x:L/2,y:H/2};
      if(v){
        curseur.x=Math.max(0,Math.min(L,curseur.x+v[0]));
        curseur.y=Math.max(0,Math.min(H,curseur.y+v[1]));
        if(geste)avancer(curseur.x,curseur.y);
      }else if(e.key===' '){
        if(e.repeat){e.preventDefault();return;}
        if(geste)terminer();
        else{
          commencer(curseur.x,curseur.y,'clavier','clavier',0);
          if(choix.outil==='remplir')terminer();
          else dire('Trait commencé. Espace pour le terminer.');
        }
      }else if(e.key==='Escape')terminer();
      else return;
      e.preventDefault();montrerCercle(curseur.x,curseur.y);
    };
    toile.onblur=()=>{if(geste&&geste.id==='clavier')terminer();curseur=null;if(!geste)cercle.hidden=true;};

    /* ---- Les fenêtres ---- */

    // Un ancien événement close peut arriver après la réouverture.
    dialogue.onclose=()=>{if(!dialogue.open)oublierImage();};
    function ouvrir(titre,aide){
      if(urlImage||corps.querySelector('.export-d'))oublierImage();
      corps.textContent='';
      const h=document.createElement('h2');h.id='titre-d';h.textContent=titre;corps.append(h);
      const p=document.createElement('p');p.className='aide';p.textContent=aide;p.hidden=!aide;corps.append(p);
      const cartes=document.createElement('div');cartes.className='cartes-d';corps.append(cartes);
      corps.scrollTop=0;return cartes;
    }
    function carte(parent,nom,action,{actif,image,picto,legende}={}){
      const b=document.createElement('button');b.type='button';b.className='bt';
      if(image)b.append(image);
      if(picto)b.insertAdjacentHTML('beforeend',icone(picto));
      const s=document.createElement('span');s.textContent=nom;b.append(s);
      if(legende){const l=document.createElement('small');l.textContent=legende;b.append(l);}
      if(actif!==undefined)b.setAttribute('aria-pressed',String(!!actif));
      b.onclick=action;parent.append(b);
      return b;
    }
    function miniature(dessin,codes=false){
      const cv=document.createElement('canvas');cv.width=320;cv.height=240;
      cv.setAttribute('aria-hidden','true');
      composer(cv,dessin,{codes,gras:12});
      return cv;
    }

    function choisirTaille(){
      const outil=choix.outil==='gomme'?'gomme':'crayon';
      const cartes=ouvrir(outil==='gomme'?'Taille de la gomme':'Taille du crayon','La gomme et le crayon gardent la même taille : Fin, Moyen ou Épais.');
      const reduire=Math.min(echelle,84/tailles[2][outil]);
      tailles.forEach((t,k)=>{
        const e=document.createElement('span'),i=document.createElement('i'),D=Math.max(2,t[outil]*reduire);
        e.className='trait-d';e.setAttribute('aria-hidden','true');e.append(i);
        i.style.height=D+'px';i.style.width=Math.max(72,D)+'px';
        if(outil==='crayon')i.style.background=palette[choix.couleur-1][1];
        if(outil==='gomme'||choix.couleur===11)i.classList.add('blanc-d');
        carte(cartes,t.nom,()=>{choix.taille=k;maj();dialogue.close();},{actif:choix.taille===k,image:e});
      });
    }

    /* Ouvrir un autre dessin. Le travail en cours est protégé, avec la
       question et les réponses de Briques. */
    function selection(neuf,i=-1){
      function continuer(){
        const avant=d.partie;
        if(i>=0)neuf=decoder(liste[i]);
        else if(!neuf.nom)neuf.nom=nommer(neuf);
        indice=i;d=neuf;initial=figer(d);hist={avant:d.faits.length,apres:[]};
        /* On remplit un coloriage, on suit un chemin au crayon. À
           l'intérieur d'une même partie, l'outil choisi reste. */
        if(!aZones())choix.peindre='crayon';
        else if(d.partie!==avant)choix.peindre='remplir';
        choix.outil=choix.peindre;
        maj();dessinerGuide();dessinerTraits();
        dialogue.close();
      }
      if(!modifie()||(!d.faits.length&&indice<0)){continuer();return;}
      const cartes=ouvrir('Changer de dessin ?','Veux-tu garder tes changements dans Dessin ?');
      cartes.classList.add('destinations-d');
      const info=cartes.previousSibling;
      info.setAttribute('role','status');
      carte(cartes,'Enregistrer dans Dessin',()=>{
        const erreur=enregistrer();
        if(erreur)info.textContent=erreur;else continuer();
      },{picto:'galerie'});
      carte(cartes,'Continuer sans enregistrer',continuer,{picto:'avant'});
      if(!dialogue.open)dialogue.showModal();
      cartes.firstElementChild.focus();
    }
    function creerDessin(){
      const m=modeleDe(d);
      /* Sans modèle, une seule réponse possible : ne pas poser la question. */
      if(!m){selection(nouveau());return;}
      const cartes=ouvrir('Nouveau dessin','Choisis une feuille vide ou recommence ce modèle.');
      cartes.classList.add('destinations-d');
      const vide=nouveau(),meme=nouveau(d.partie,d.id,d.code);
      carte(cartes,'Feuille vide',()=>selection(vide),{image:miniature(vide)});
      carte(cartes,m.nom,()=>selection(meme),{image:miniature(meme)});
      if(!dialogue.open)dialogue.showModal();
      cartes.firstElementChild.focus();
    }
    function galerie(){
      const cartes=ouvrir('Mes dessins',liste.length?'Tes dessins sont enregistrés dans ce navigateur sur cet appareil.':'Pour garder ton dessin ici, choisis Enregistrer puis Dans Dessin.');
      liste.forEach((s,i)=>{
        const item=document.createElement('div');item.className='creation-d';cartes.append(item);
        carte(item,s.nom,()=>{if(i===indice&&!modifie())dialogue.close();else selection(null,i);},
          {actif:i===indice,image:miniature(decoder(s))});
        const sup=document.createElement('button');sup.type='button';sup.className='bt suppression-d';
        sup.innerHTML=icone('effacer');sup.setAttribute('aria-label','Supprimer « '+s.nom+' »');
        sup.onclick=()=>{
          const confirmation=ouvrir('Supprimer « '+s.nom+' » ?','Ce dessin sera retiré de Mes dessins.');
          carte(confirmation,'Conserver',galerie,{picto:'conserver'});
          carte(confirmation,'Supprimer',()=>{
            const restants=liste.filter((_,k)=>k!==i);
            const suivant=i===indice?-1:indice>i?indice-1:indice;
            const erreur=ecrire(restants,suivant<0?restants.length-1:suivant);
            if(erreur){confirmation.previousSibling.textContent=erreur;return;}
            indice=suivant;maj();galerie();
          },{picto:'effacer'});
          confirmation.firstElementChild.focus();
        };
        item.append(sup);
      });
      carte(cartes,'Nouveau',creerDessin,{picto:'ajouter'});
    }

    function onglets(nom,elements,actif,action){
      const o=document.createElement('div');o.className='niveaux-d';
      o.setAttribute('role','group');o.setAttribute('aria-label',nom);
      o.style.setProperty('--n',elements.length);
      elements.forEach(([cle,libelle,picto,complet])=>{
        const b=carte(o,libelle,()=>action(cle),{actif:cle===actif,picto});
        if(complet)b.setAttribute('aria-label',complet);
      });
      return o;
    }
    let vue=null;
    function choisirModele(){
      const m=modeleDe(d);
      vue={partie:d.partie,niveau:m?m.niveau:0,code:d.code||'lettres'};
      afficherModeles();
    }
    function afficherModeles(focus){
      const p=parties[vue.partie],magique=vue.partie==='magique';
      const cartes=ouvrir('Modèles','');
      corps.insertBefore(onglets('Partie',Object.keys(parties).map(k=>[k,parties[k].court,parties[k].picto,parties[k].nom]),
        vue.partie,k=>{vue.partie=k;vue.niveau=0;afficherModeles('Partie');}),cartes);
      cartes.classList.add('modeles-d');
      if(!p.modeles){
        carte(cartes,'Dessin libre',()=>{if(d.partie==='libre')dialogue.close();else selection(nouveau());},
          {actif:d.partie==='libre',image:miniature(d.partie==='libre'?d:nouveau()),legende:'Une feuille pour dessiner ce que tu veux'});
        cartes.classList.add('seul-d');
      }else{
        corps.insertBefore(magique?
          onglets('Code des couleurs',codages.map(([k,n])=>[k,n,k]),vue.code,k=>{vue.code=k;afficherModeles('Code des couleurs');}):
          onglets('Difficulté du modèle',niveaux.map(([n,ico],k)=>[k,n,ico]),vue.niveau,k=>{vue.niveau=k;afficherModeles('Difficulté du modèle');}),cartes);
        p.modeles.filter(m=>magique||m.niveau===vue.niveau).forEach(m=>{
          const neuf=nouveau(vue.partie,m.id,magique?vue.code:'');
          const actif=d.partie===neuf.partie&&d.id===neuf.id&&d.code===neuf.code;
          const image=miniature(neuf);
          carte(cartes,m.nom,()=>{if(actif)dialogue.close();else selection(neuf);},
            {actif,image,legende:m.liste?(m.liste.length-1)+' zones':''});
        });
      }
      /* Le contenu vient d'être refait : rendre le focus à l'onglet. */
      if(focus)corps.querySelector('[aria-label="'+focus+'"] [aria-pressed=true]').focus();
    }

    /* ---- Une image locale, partagée par l'aperçu, le téléchargement et
       l'impression, comme dans Briques ---- */
    let urlImage='',tirage=null,revisionImage=0;
    function oublierImage(){
      revisionImage++;
      if(tirage)tirage.remove();
      tirage=null;
      document.body.classList.remove('impression-d');
      if(urlImage)URL.revokeObjectURL(urlImage);
      urlImage='';
    }
    function destination(){
      const cartes=ouvrir('Enregistrer ou imprimer','Choisis une destination. Seul « Dans Dessin » garde une version modifiable.');
      cartes.classList.add('destinations-d');
      const info=cartes.previousSibling;info.setAttribute('role','status');
      const ici=carte(cartes,'Dans Dessin',()=>{
        const erreur=enregistrer();
        if(erreur)info.textContent=erreur;
        else{info.textContent='Enregistré dans Mes dessins.';ici.disabled=true;}
      },{picto:'galerie',legende:indice<0?'Ajouter à Mes dessins':'Mettre à jour mon dessin'});
      const vide=!d.faits.length;
      carte(cartes,'Sur l’appareil',()=>{
        exporter();(corps.querySelector('input')||btn('fermer')).focus();
      },{picto:'telecharger',legende:vide?'Dessine d’abord pour créer une image':'Image PNG ou impression'}).disabled=vide;
    }
    function exporter(){
      const m=modeleDe(d);
      const zoneImage=ouvrir('Image et impression',m?'Tu peux garder le modèle sur l’image ou seulement ce que tu as dessiné.':'Seul ton dessin apparaît sur l’image.');
      zoneImage.className='export-d';
      zoneImage.innerHTML='<img alt="Aperçu du dessin">'+
        (m?'<label><input type="checkbox" checked> Inclure le modèle</label>':'')+
        '<div class="sorties-d"><a class="btn" hidden>'+icone('telecharger')+' Enregistrer l’image</a>'+
        '<button type="button" class="btn" disabled>'+icone('imprimer')+' Imprimer</button></div>'+
        '<p class="aide" role="status"></p>';
      const image=zoneImage.querySelector('img'),avec=zoneImage.querySelector('input');
      const lien=zoneImage.querySelector('a'),imprimer=zoneImage.querySelector('button');
      const info=zoneImage.querySelector('p');
      lien.download=d.nom+'.png';
      imprimer.onclick=()=>global.print();
      function actualiser(){
        oublierImage();
        const numero=revisionImage;
        imprimer.disabled=true;lien.hidden=true;lien.removeAttribute('href');
        image.removeAttribute('src');info.textContent='Préparation de l’image…';
        const grand=document.createElement('canvas');
        grand.width=2400;grand.height=1800;
        function erreur(){
          if(numero===revisionImage)info.textContent='Impossible de préparer l’image. Ferme cette fenêtre et réessaie.';
        }
        try{
          composer(grand,d,{modele:!avec||avec.checked});
          grand.toBlob(blob=>{
            grand.width=grand.height=0;
            if(numero!==revisionImage)return;
            if(!blob){erreur();return;}
            urlImage=URL.createObjectURL(blob);
            image.onerror=erreur;
            image.onload=()=>{
              if(numero!==revisionImage)return;
              lien.href=urlImage;lien.hidden=false;
              tirage=image.cloneNode();
              tirage.className='tirage-d';tirage.alt=d.nom;
              tirage.setAttribute('aria-hidden','true');
              document.body.append(tirage);
              document.body.classList.add('impression-d');
              tirage.onload=()=>{if(numero===revisionImage)imprimer.disabled=false;};
              if(tirage.complete&&tirage.naturalWidth)imprimer.disabled=false;
              info.textContent='PNG · 2 400 × 1 800 pixels. Sur tablette, tu peux aussi maintenir le doigt sur l’image pour l’enregistrer.';
            };
            image.src=urlImage;
          },'image/png');
        }catch(e){erreur();}
      }
      if(avec)avec.onchange=actualiser;
      actualiser();
    }

    /* Trois gestes montrés avant d'être expliqués. */
    function aide(){
      ouvrir('Jouer à Dessin','Tu peux dessiner ce que tu veux, sans limite de temps.');
      const onde=[180,560,300,300,470,300,600,470,730,620,900,620,1020,360];
      const trait={d:80,c:7,p:[onde]},gomme={d:230,gomme:1,p:[[600,250,600,680]]};
      const geste3=(titre,texte,faits,anneau)=>{
        const ligne=document.createElement('div');ligne.className='geste-d';
        const cv=miniature({...nouveau(),faits});
        if(anneau){
          const x=cv.getContext('2d');
          x.strokeStyle='#142438';x.lineWidth=4;x.beginPath();x.arc(160,125,31,0,Math.PI*2);x.stroke();
        }
        const p=document.createElement('p'),fort=document.createElement('strong');
        fort.textContent=titre;p.append(fort,texte);ligne.append(cv,p);corps.append(ligne);
        return ligne;
      };
      geste3('Tracer','Choisis une couleur puis glisse sur la feuille. Un simple toucher fait un point.',[trait]);
      geste3('Gommer','Choisis Gomme puis passe sur ce que tu veux effacer. Le modèle reste en place.',[trait,gomme],true);
      geste3('Annuler','La flèche vers la gauche annule le dernier geste. Celle vers la droite le rétablit.',[])
        .firstChild.replaceWith(Object.assign(document.createElement('span'),{className:'fleche-d',innerHTML:icone('avant')}));
      for(const texte of ['Dans Modèles, choisis un coloriage, un coloriage magique ou un tracé. Avec Remplir, touche une zone pour la colorier d’un coup.',
        'Avec Enregistrer, choisis Dans Dessin pour continuer plus tard sur ce navigateur, ou Sur l’appareil pour obtenir une image ou imprimer. Pense à enregistrer avant de fermer la page.',
        'Au clavier, utilise les flèches, Espace pour commencer ou terminer un trait et Échap pour lever le crayon.']){
        const p=document.createElement('p');p.textContent=texte;corps.append(p);
      }
    }

    const actions={
      annuler,refaire,galerie,aide,nouveau:creerDessin,taille:choisirTaille,modele:choisirModele,
      exporter:destination,fermer:()=>dialogue.close(),
      grille:()=>{reperes=!reperes;Memoire.ecrireObjet('dessin-options',{reperes});maj();}
    };
    cadre.onclick=e=>{
      const b=e.target.closest('[data-action]');
      if(!b)return;
      terminer();
      const id=b.dataset.action;
      if(id==='remplir'||id==='crayon'||id==='gomme'){
        choix.outil=id;if(id!=='gomme')choix.peindre=id;
        maj();return;
      }
      actions[id]();
      if(['galerie','taille','modele','exporter','aide'].includes(id))dialogue.showModal();
    };

    const observation=global.ResizeObserver&&new ResizeObserver(mesurer);
    if(observation)observation.observe(support);
    maj();
    return {statique:true,mesurer,arreter:terminer,detruire(){
      terminer();
      session={d,initial,hist,indice,choix};
      global.removeEventListener('beforeunload',prevenirFermeture);
      oublierImage();
      if(observation)observation.disconnect();
    }};
  }
  global.Jeux.dessin={nom:'Dessin',reglages:[],description:'Dessiner, colorier et tracer librement',vignette,creer};
})(window);
