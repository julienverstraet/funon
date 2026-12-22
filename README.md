# Fun'On

**Des jeux, sans rien installer.** Le premier : conduire une rame de métro sur
un réseau inventé — avec un but, un trajet qui avance, et un réseau qu'on
renomme et qu'on retrouve en revenant. Sans publicité, sans score, et sans
possibilité de perdre.

→ <https://julienverstraet.github.io/funon/>

Cinquième application de la suite **Com'Pass**, après
[Pictool](https://julienverstraet.github.io/pictool/) (fabriquer et imprimer
des supports visuels), [Com'On](https://julienverstraet.github.io/comon/)
(parler avec des pictogrammes),
[Time'On](https://julienverstraet.github.io/timeon/) (montrer le temps qui
reste) et [Calm'On](https://julienverstraet.github.io/calmon/) (cinq jeux à
toucher).

**Fun'On n'est pas « le jeu du métro », c'est l'application de jeux.** Le métro
est le premier. **Briques**, **Dessin** et **Paires** l'ont rejoint, et
l'application s'ouvre sur Dessin.

**Paires** fait retrouver des images identiques de trois façons : des cartes à
retourner, un loto où l'on glisse la carte tirée, et trois images à trouver
parmi beaucoup d'autres. Douze thèmes sont prêts, et l'on peut créer ses jeux
avec des pictogrammes ou des photos.

## Pourquoi ce jeu-là

Calm'On a été testé auprès de plusieurs personnes. Le résultat, rapporté tel
quel : *dans l'ensemble ils aiment les applications, mais pour certains cela
les a intrigué cinq minutes puis plus d'intérêt.*

Ce n'est pas un défaut de Calm'On, c'est son diagnostic. Ses jouets n'ont
ni but, ni progression, ni mémoire — c'est la définition d'un jouet sensoriel,
et pour sa fonction réelle, l'apaisement, cinq minutes d'engagement sont une
réussite. Mais cela veut dire que Calm'On ne peut pas être l'application vers
laquelle on revient.

Fun'On a les trois choses qui lui manquent :

| | Calm'On | Fun'On |
|---|---|---|
| Un but | aucun, volontairement | arriver au terminus |
| Une progression | aucune | le trajet avance, il reste *n* stations |
| Quelque chose qui reste | rien entre deux visites | le réseau qu'on a nommé |

Et le métro parce que c'est un centre d'intérêt partagé par beaucoup de
personnes autistes — constat de terrain, pas supposition. L'intérêt porte
rarement sur le train seul : il porte sur le **système**, les lignes, les
correspondances, l'ordre des stations. D'où un jeu qui donne la main sur le
réseau, et pas seulement sur la rame.

Des jeux de métro existent déjà en navigateur ; aucun n'était utilisable ici.
Les uns tournent sur des plateformes saturées de publicités, les autres font
**gérer** un réseau sous pression — les voyageurs s'accumulent, on perd — ce
qui est exactement l'inverse du besoin. Le trou n'était donc pas « un jeu de
métro », c'était **un trajet calme, sans publicité, sans installation, sans
échec possible.**

## On ne peut pas perdre

C'est la propriété centrale, et elle n'est jamais négociée « pour ajouter un
peu d'enjeu » :

- **ni score, ni chronomètre, ni échec, ni message d'erreur ;**
- **les portes s'ouvrent même mal arrêté.** La précision se récompense — un
  voyant, le repère qui change de couleur — elle ne se sanctionne jamais, et on
  peut toujours repartir doucement pour se recaler ;
- dépasser une limitation de vitesse n'allume qu'un voyant ;
- on ne peut pas tamponner le heurtoir : au terminus, un frein d'arrivée
  reprend la main dans les derniers mètres, et il le dit ;
- rien ne se déverrouille, rien ne se gagne.

## Conduire

Deux zones, toujours visibles ensemble : la **cabine** — le pare-brise sur le
tunnel, et le tableau de bord — et le **plan de la ligne**, sur le côté en
paysage, en dessous en portrait. Le plan indique toujours deux choses en
clair : **la prochaine station**, et **combien il en reste** jusqu'au
terminus.

**Couché sur un téléphone, le tableau de bord passe sur le côté**, en bande
verticale à gauche, et le pare-brise prend toute la hauteur. Empilé comme en
portrait, il ne restait rien à voir : un écran de téléphone en paysage fait
trois cent quatre-vingt-dix pixels de haut, l'en-tête, le sélecteur de jeux et
le tableau de bord en prenaient trois cent quarante-six, et la vue cabine se
réduisait à une fente de quarante-quatre pixels. Elle en fait maintenant près
de trois cents. La bande défile si elle déborde — en Conduite, à l'approche
d'une bifurcation, deux boutons de direction s'ajoutent : mieux vaut un
défilement qu'un bouton hors d'atteinte.

Le tableau de bord, par ordre d'importance :

| Commande | Rôle |
|---|---|
| **Manipulateur** | une seule manette : vers le haut on tracte, vers le bas on freine, crantée des deux côtés, point mort au centre |
| **Portes** | ouvre et ferme ; n'agit qu'à l'arrêt le long d'un quai. À la fermeture, une sonnerie prévient pendant cinq secondes. En Promenade, elles s'ouvrent seules à chaque station |
| **Avertisseur** | une trompe à trois notes — sans aucune utilité de jeu, et c'est exactement pourquoi elle est là |
| **Phares** | veilleuse, phares, route : ils éclairent le tunnel plus ou moins loin |
| **Vitesse** | chiffrée et visuelle |
| **Repère** | où le nez de la rame se trouve par rapport à la marque d'arrêt |
| **Cible** | le triangle doré de la règle : le même signe que le repère peint sur le quai |
| **Voyants** | à quai, au repère, portes, frein d'arrivée |

**Pourquoi l'avertisseur.** Un relecteur pressé le supprimerait comme inutile.
Un bouton dont l'effet est immédiat, sonore, sans conséquence et entièrement à
la main du joueur est souvent le premier élément appropriable d'une interface.
Il ne sert à rien dans le trajet ; il sert à découvrir qu'on a prise sur la
machine.

## La matière et la lumière

Tout le tunnel était fait d'aplats : une couleur, multipliée par la distance.
C'est juste, c'est rapide, et c'est exactement ce qui le faisait lire comme un
dessin vectoriel plutôt que comme un tunnel. Ce qui manquait n'était pas de la
géométrie — il y en a beaucoup — mais deux choses qu'un aplat ne sait pas
dire : la matière, et la forme de la lumière.

**Rien ici n'est une image, et c'est une décision.** La tentation, pour
texturer, est d'embarquer un SVG en base64. Trois raisons de ne pas le faire :

- **le canevas 2D ne sait pas poser une image en perspective.** `drawImage` est
  affine ; une paroi vue en fuite est une homographie. C'est le mur sur lequel
  on avait déjà buté pour le nom des stations peint sur le quai, qu'il a fallu
  écrire lettre par lettre ;
- **tout est multiplié par la lumière.** La même paroi passe de cent pour cent
  à cinq en deux cents mètres. Une image doit être reteintée à chaque tranche ;
  du code qui dessine n'a qu'un nombre à changer ;
- **le poids.** L'application entière fait deux cent soixante-dix kilo-octets.
  Une seule texture de béton en base64 en coûterait la moitié à elle seule, et
  le base64 ajoute un tiers par-dessus. Ce qui suit coûte **six kilo-octets de
  code** — dix-sept avec ses commentaires, qui se compressent à presque rien —
  et fabrique n'importe quelle taille dans n'importe quelle teinte.

Le SVG reste le bon outil pour les icônes — et elles sont déjà en SVG *en
ligne*, ce qui vaut mieux que du base64 : lisible, et qui suit le thème.

**Le mouchetis.** Une tuile de taches douces, claires et sombres en nombre
strictement égal, fabriquée une fois au premier affichage. Elle n'est pas collée
telle quelle : une texture fixe sur une scène qui défile se lit comme de la
saleté sur la vitre, et l'œil ne s'y trompe pas une seconde. Elle est donc
**agrandie depuis le point de fuite**, deux exemplaires se relayant en fondu —
l'un grandit pendant que l'autre s'efface. C'est le vieux truc du zoom sans fin,
et c'est ce qui donne à la paroi l'air de couler vers nous sans qu'une seule
perspective ne soit calculée : de la 2D qui raconte de la 3D.

Deux détails qui ont demandé d'y revenir. Les opacités sont des **sinus au
carré** en opposition de phase, parce que sin² + cos² font un exactement : avec
de simples sinus, la somme oscillait et toute l'image se mettait à respirer. Et
la tuile est posée en **`overlay`**, pas en opacité ordinaire : posée
normalement, elle éclaircissait le noir — les taches claires se voyaient sur le
fond sombre, les taches sombres n'avaient rien à y assombrir, et le bout du
tunnel se voilait de brouillard. En `overlay`, le noir reste noir et la matière
n'apparaît que là où il y a de la lumière pour la révéler.

**Et le carrelage ne se marbre pas.** Signalé en jeu : en station, les deux
murs du fond prenaient des teintes de gris plus claires ou plus foncées qui se
succédaient à mesure qu'on avançait. Le défaut n'était pas dans le réglage du
mouchetis, il était dans son principe. Le zoom radial imite le défilement d'une
surface vue **de face** — la voûte, les piédroits, tout ce qui entoure le
regard et s'en écarte au même pas de tous les côtés. Un mur de quai est vu
presque **par la tranche** : sa matière devrait filer *le long* du mur,
lentement près du point de fuite et de plus en plus vite vers le bord de
l'image. La marbrure glissait donc sur le mur au lieu d'y être peinte. Le fond
n'arrangeait rien — une ondulation de quelques pour cent passe inaperçue sur du
béton sombre, courbe et encombré d'anneaux, et saute aux yeux sur une grande
surface claire, lisse et plate, où elle ne se lit pas comme de la matière mais
comme un mur sale.

Mais surtout : un mur de station est **carrelé**. Il n'a pas de marbrure à
montrer, il a des joints — et il les a déjà. Le mouchetis s'efface donc à
l'entrée en station, sur trente mètres et non sur les trois de la bouche dont
se contente l'éclairage, parce qu'une matière qui disparaît en un tiers de
seconde se remarque autant que la matière elle-même. Il en reste un sixième,
pour la voûte et le radier qui sont toujours du béton. Et il revient par
l'autre bout sur les dix derniers mètres de quai — très exactement là où la
station cesse d'être « en vue » pour le reste du dessin, les deux devant
s'éteindre ensemble.

**Le faisceau est un cône.** Un phare était jusqu'ici une *distance* : la même
clarté à droite, à gauche, au plafond et devant. Un seul dégradé radial sombre,
posé sur l'image, rend trois choses à la fois — la forme du faisceau, l'ombre
des angles (car de près, le raccord de la voûte et du piédroit *est* au bord du
cadre) et le vignettage. Il est doublé d'une flaque chaude **en addition**,
posée là où le faisceau touche le radier et non au point de fuite, qu'aucun
phare n'atteint. Assombrir seulement ne suffisait pas : l'image s'enfonçait.

**Le tremblement de caisse.** Dix lignes, aucun dessin, et c'est peut-être ce
qui se sent le plus : une rame ne roule pas sur un rail parfait. Deux sinus
rapides de fréquences incommensurables pour le roulement — un seul donnerait un
battement reconnaissable, et la cabine vibrerait comme un lave-linge — et un
sinus lent pour l'embardée. L'amplitude suit la vitesse et s'annule à l'arrêt.

**C'est le monde qui tremble, pas la lumière.** Le tunnel reçoit la secousse ;
les phares et le montant du pare-brise, non, parce qu'ils sont accrochés à la
cabine et tremblent *avec nous*. Mettre la lumière du mauvais côté se voit tout
de suite sans qu'on sache dire pourquoi : le tunnel paraît stable et c'est le
faisceau qui danse.

**La poussière.** Quarante grains, et c'est le meilleur rapport de la page. Ils
ne bougent pas : ils sont posés dans le tunnel à une cote fixe, et c'est la rame
qui les rattrape — leur vitesse de défilement est donc juste sans qu'on ait rien
à calculer.

**Les rails s'éteignent avec la distance**, ce qu'ils ne faisaient pas : un
quadrilatère unique n'a qu'une couleur, et ils étaient aussi clairs à cent
mètres qu'à trois. Un dégradé le long de leur projection coûte le même
quadrilatère. Il est tracé en coordonnées d'écran, ce qui n'est permis que
parce qu'un rail droit se projette en segment droit — sur une surface courbe, il
faudrait revenir aux tranches. Ils s'éteignent toutefois **plus lentement que
les parois** : un acier poli vu en rasant renvoie la lumière bien au-delà de ce
qu'une paroi mate en garde, et sans ce plancher ils disparaissaient à vingt
mètres.

**Le nom de station est une plaque**, et non plus des lettres peintes à même le
carrelage. C'est joli, des lettres peintes, et c'est faux : dans un métro, un
nom de station est un cartouche posé sur le mur, d'une autre couleur que lui,
avec son listel clair autour. C'est même à cela qu'on le reconnaît de loin,
bien avant de lire quoi que ce soit — une tache franche sur un mur uni. Bleu
émail, lettres crème. **Pas la couleur de la ligne** : une ligne jaune rendrait
le nom illisible, et surtout le nom d'une station ne lui appartient pas — une
station de correspondance en porte deux, et la même plaque les dit toutes les
deux. Les lettres ont pu rapetissir du quart au passage, le contraste payant
largement la différence, si bien qu'il reste du carrelage à voir autour.

**Le carrelage a enfin ses joints horizontaux.** Il n'avait que les verticaux,
et un mur qui n'a que ses joints verticaux se lit comme une palissade : ce sont
les horizontaux qui fuient vers le point de fuite, et cette convergence dit au
premier coup d'œil que le mur s'éloigne. Cinq traits suffisent pour quatre-vingts
mètres de quai — un par assise — parce qu'un trait tracé sur un plan parallèle
au regard se projette en segment droit.

**Les traverses dépassent du ballast.** Elles étaient posées à plat : dans une
image éclairée de face, rien ne venait dire qu'elles ont une épaisseur. C'est
d'ailleurs la raison de fond pour laquelle tout paraissait plat ici — nos phares
sont au niveau de l'œil, donc **aucune ombre portée n'est jamais visible**. La
parade est de donner à chaque objet une face qui nous regarde : le petit tableau
vertical prend la lumière de plein fouet, le dessus la prend en rasant, et la
différence des deux fait le relief sans une seule ombre.

> **Mais ce relief s'efface avec la vitesse, et c'est une règle de sécurité
> avant d'être une règle de dessin.** Les traverses sont tous les 2,40 m : à
> soixante-dix à l'heure, il en passe huit par seconde. Des barres franches à
> cette cadence, ce n'est plus une texture, c'est un stroboscope. Au-delà de
> quatre par seconde, la face avant reprend donc exactement la teinte du dessus
> et la traverse redevient le rectangle plat qu'elle était — on retrouve mot
> pour mot le compromis d'origine, à ceci près qu'en dessous de deux par
> seconde, à l'arrêt ou en manœuvre, on voit enfin qu'elles dépassent.

**Les panneaux sont tournés vers la cabine**, et non collés au mur. Un panneau
dans le plan de la paroi est vu *en fuite* : à dix mètres, un mètre de panneau
ne couvre plus que quelques pixels de large et le signe qu'il porte s'écrase.
C'est d'ailleurs pour cela qu'un repère d'arrêt réel est monté
perpendiculairement à la paroi, face aux rames qui arrivent. Techniquement,
c'est le cas le plus simple de toute cette page : un plan à profondeur
*constante* se projette sans déformation, à l'échelle près — pas d'homographie,
pas de découpage, pas de lettre par lettre. Le repère a donc pu **rétrécir de
moitié en se lisant mieux**.

**Les points kilométriques.** Tous les cent mètres, une petite plaque sur le
piédroit droit, avancée de trente centimètres sur sa console. Entre deux
stations, c'est la seule chose qui dise qu'on avance — les anneaux et les
traverses défilent mais se ressemblent tous — et cela donne au tunnel une
longueur plutôt qu'un couloir indéfini. Tous les cent mètres et pas plus
souvent : la portée des phares va de cinquante à cent cinquante mètres, donc on
n'en voit jamais plus de deux à la fois. C'est là toute la réponse à « sans trop
charger » — ce n'est pas une question de taille ni d'opacité, c'est une question
d'espacement.

**Le ballast a ses irrégularités.** Une cinquantaine de taches semées sur le
radier, plus claires ou plus sombres que le fond, tirées d'un **hasard
reproductible** : un sinus haché, fonction du numéro de la tache, qui redonne
toujours le même nombre pour le même numéro. C'est la condition pour qu'elles
restent clouées au sol — avec un tirage par image, elles grouilleraient, et un
sol qui grouille est pire qu'un sol uni. Aucun tableau à garder non plus : la
position se recalcule, elle ne se mémorise pas.

**Les bancs ont six faces au lieu de deux**, et la rame d'en face a son listel
de pavillon, ses encadrements de baie, la feuillure de ses portes, ses bogies,
sa girouette et un dégradé sur la caisse — un flanc de huit mètres sur trois
était la plus grande surface unie de l'image.

**Les sorties.** Une par quai, posée trente-quatre mètres avant le point
d'arrêt pour qu'on la voie en arrivant et non une fois dépassée : un trou sombre
dans le carrelage, son encadrement, deux marches devinées, et le panneau vert
qui l'annonce. Ce n'est pas décoratif — c'est ce qui fait d'un quai une station
plutôt qu'un bout de couloir carrelé : une station est un endroit par où l'on
*sort*. Dans les tunnels, une **porte de secours** tous les trois cent dix
mètres, avec son bloc vert et sa flèche. Trois cent dix et non trois cents :
avec un multiple de cent, chaque porte serait tombée sur un point kilométrique.

Les deux panneaux verts sont **éclairés de l'intérieur** : leur couleur ne passe
pas par la lumière des phares, et ils portent un halo. Ce n'est pas un effet,
c'est ce qui fait qu'on les voit — sans halo, un bloc est une tache de quelques
pixels au fond d'un tunnel noir et sa couleur se perd bien avant qu'on puisse la
nommer. C'est d'ailleurs le rôle exact d'un bloc de secours : être vu avant la
porte qu'il signale.

Quatre défauts trouvés en chemin, tous dus à l'algorithme du peintre :

- **la station se voyait à travers les parois du tunnel.** Les tranches se
  peignent du plus loin au plus près, puis l'habillage du quai se peignait
  par-dessus tout, y compris par-dessus des parois pourtant situées devant lui.
  On découpe maintenant la section du tube à l'entrée de la station et on
  n'autorise l'habillage qu'à l'intérieur — c'est exactement ce que fait l'œil :
  d'ici, une station ne se voit que par le trou au bout du tunnel ;
- **puis sa structure se voyait encore**, dalles et murs du fond, une fois le
  carrelage corrigé. La raison tient en une phrase : **une tranche de tunnel
  n'est pas un disque, c'est un anneau**. Elle ne peint que la bande entre deux
  sections, donc elle ne recouvre rien de ce qui a été peint *hors* de sa
  silhouette — et un quai, quatre mètres plus large que le tube, déborde
  justement par là. Les quais sont donc mis de côté pendant la boucle du tunnel
  et dessinés après, en une passe découpée à la bouche de la station ;
- **les bancs disparaissaient derrière les noms de station**, qui sont pourtant
  sur le mur derrière eux. Bancs et noms se dessinaient en deux passes séparées,
  les noms après. Ils sont maintenant dans une seule liste triée par profondeur,
  et le défaut ne peut plus revenir quand on ajoutera une poubelle : il suffira
  de la mettre dans la liste ;
- **de gros rectangles sombres se posaient en travers du bas de l'image.**
  C'étaient les taches du ballast : leur hauteur à l'écran était *estimée* au
  lieu d'être projetée, ce qui tenait au loin et explosait de près. Deux
  soustractions donnent la vraie hauteur. Le raccourci ne valait rien et ne
  faisait rien gagner.

> **Cinquante taches, mais quatre appels de dessin.** Chacune pour soi, la
> cadence tombait de 144 à 85 images par seconde — mesuré, pas supposé. Elles
> sont rangées en quatre casiers de clarté, et chaque casier part en un seul
> chemin et un seul remplissage ; on est revenu à 144. C'est la leçon la plus
> utile de tout ce lot : sur un canevas, ce qui coûte n'est pas la surface
> peinte, c'est le nombre de fois qu'on ouvre un chemin.

En **mouvement réduit** : pas de tremblement, pas de poussière, et le mouchetis
est là mais ne coule plus.

Mesuré avant et après, même scène, même écran : **144 images par seconde**
inchangées, pour six appels de dessin de plus par image. L'application passe de
272 à 289 kilo-octets, dont onze de commentaires.

## La courbe

Un tunnel droit se reconnaît à ceci qu'on en voit le bout. C'est ce qui
manquait le plus : quatre-vingts mètres de couloir rectiligne, répétés d'une
station à l'autre, et le trajet devient une seule image qu'on regarde pendant
dix minutes. **La ligne tourne maintenant**, et elle change de main.

**On ne construit pas une ligne courbe.** Tout le jeu — les stations, les quais,
la rame d'en face, les distances, le point d'arrêt — vit sur un axe droit repéré
par une seule cote, et il n'était pas question d'y toucher pour un effet
d'image. Ce qui est calculé, c'est uniquement le **décalage latéral de ce que
l'on voit**, par rapport à la direction où l'on regarde. Pour une courbure
connue, l'écart à la distance *d* est l'intégrale double de la courbure :

```
ecart(d) = ∫₀ᵈ (d − u) · k(x + u) du
```

Avec une courbure sinusoïdale, cette intégrale a une forme close — trois
cosinus, dont deux ne dépendent que de la position de la rame et se calculent
une fois par image. **La ligne n'existe nulle part : elle est une fonction.**
Rien à mémoriser, rien à tenir à jour, et le décalage s'ajoute dans la seule
fonction de projection — donc tout le suit sans qu'on ait rien à lui dire : les
quais, les panneaux, la poussière, la rame d'en face.

**Le réglage a demandé d'y revenir, et c'est la partie instructive.** Avec une
longueur d'onde courte — cent quatre-vingts mètres, le double de la portée des
phares —, la courbure changeait si vite dans le champ de vision que les deux
termes de l'intégrale se compensaient presque : il restait *six pixels* d'écart
au bout du tunnel. La courbe existait dans les nombres et pas dans l'image. Il
faut que la courbure soit à peu près **constante sur la distance qu'on voit** :
quatre cents mètres de longueur d'onde pour cent cinquante de portée. On
retrouve alors le cas d'école — un écart qui croît comme le carré de la
distance, donc un décalage à l'écran qui croît linéairement — et le tunnel fuit
visiblement sur le côté. Rayon le plus serré : deux cent trente-cinq mètres,
une vraie valeur de métro.

**On ne voit plus le bout, et rien n'a été ajouté pour cela.** Les tranches
lointaines sont simplement poussées hors du cadre, et les tranches proches,
peintes après, les recouvrent. L'occlusion vient de l'ordre du peintre. C'est
exactement ce que fait une courbe réelle — la paroi intérieure masque la suite —
et cela n'a coûté aucune géométrie.

**Et ce qui a dû être masqué.** Depuis que la ligne tourne, tout ce qui est
dessiné *après* le tube se posait par-dessus lui : les lampes, les panneaux, la
rame d'en face et jusqu'à la poussière traversaient les murs dans les courbes.
Le tube, lui, se masque tout seul — ses tranches se peignent du plus loin au
plus près. Ce qui vient ensuite n'a pas cette chance.

La parade est le **couloir** : d'ici, un objet à soixante mètres ne se voit que
par le trou que laissent toutes les sections du tube comprises entre lui et
nous — et en courbe, ce trou se ferme. C'est aussi la raison pour laquelle on ne
voit pas loin dans une courbe réelle.

**Ce n'est pas une découpe, c'est un test**, et il a fallu deux versions pour y
arriver. La première découpait le canevas, tranche de profondeur par tranche de
profondeur. C'était juste et c'était incomplet : seuls les objets *posés* —
lampes, panneaux — passaient par là, en laissant dehors la voie, les anneaux et
les câbles, qui traversaient donc les parois exactement comme le reste. Ce qui
est dessiné après le tube doit **tout** passer par le couloir, sans exception.

La seconde version se passe de découpe. Ce qui ferme le couloir en courbe, c'est
le décalage **latéral** — rien ne bouge en hauteur. Il suffit donc de retenir,
pour quelques profondeurs jalons, le bord gauche et le bord droit du tube à
l'écran, et d'en garder le plus restrictif à mesure qu'on s'enfonce : deux
tableaux de quatre nombres, calculés une fois par image. Vérifier qu'un objet
est visible devient alors **deux comparaisons**. Pour ce qui est long, un rail
ou un câble, on teste segment par segment, ce qui revient au même. La station
garde une vraie découpe : sa structure est trop grande pour un test par point,
et elle a de toute façon besoin de celle de sa bouche.

**Et pour ce qui est large, on teste les deux bords.** Un test par point suffit
à une lampe ou à un caillou ; il ne suffit pas à un anneau, qui fait toute la
largeur du tube, ni à une traverse, qui en fait la moitié. Leur *centre* pouvait
être dans le couloir pendant que leur bord dépassait derrière la paroi — c'est
ce qui restait à voir, un centimètre de structure en avance dans les virages.
Et un centimètre d'anneau, c'est tout l'anneau, puisqu'il n'est qu'un trait. On
exige donc des objets larges que leurs deux bords tiennent : ils disparaissent
un peu tôt plutôt qu'un peu tard, et c'est le bon sens de l'erreur — une
structure qui s'arrête un mètre trop tôt au fond d'une courbe ne se remarque
pas, une structure qui traverse un mur se remarque tout de suite.

Les jalons, enfin, se calculent plutôt qu'ils ne se devinent. Le bord du tube à
l'écran, à la profondeur *s*, vaut à peu près `XD·f/s + k·s·f/2` : le premier
terme décroît avec la distance, le second croît. **La borne la plus serrée n'est
donc ni tout près ni tout loin** — elle est au minimum de cette somme, vers
trente-cinq mètres pour une courbe de deux cent trente-cinq mètres de rayon. Un
jalon posé juste là vaut mieux que trois posés ailleurs.

**Ce qui a dû être découpé.** Tout ce qui court sur une grande longueur — les
rails, le caniveau, les joints horizontaux du carrelage — était dessiné d'un
seul quadrilatère du plan rapproché au bout de la portée. C'était juste tant que
la voie était droite ; en courbe, un quadrilatère unique coupe à travers le
tunnel comme une corde coupe un arc. Ils sont découpés en neuf segments, en
progression géométrique comme les tranches du tube. Les câbles, eux, étaient
déjà des lignes brisées échantillonnées tous les quatre mètres : ils ont suivi
sans rien changer.

## Le tunnel, et la rame d'en face

Le tunnel porte **deux voies**, et chaque station **un quai de chaque côté**.
Les métros français roulent à droite — c'est l'inverse des lignes SNCF, héritées
des Anglais : la voie d'en face est donc toujours à gauche, et notre quai à
droite. La cabine reste au centre de sa propre voie et non du tunnel, si bien
que la voûte n'est pas centrée dans le pare-brise de près et s'y recentre avec
la distance : c'est ce que voit un conducteur assis d'un côté.

**On croise des rames.** Une à la fois, et ce n'est pas un décor qui défile :
elle a sa propre conduite, dessert toutes les stations et s'y arrête. Deux
règles étaient possibles — en faire passer une à intervalles réguliers, ou lui
donner une conduite. C'est la seconde, et la raison tient en une phrase : une
rame qui ne fait que filer dans le noir passe en deux secondes et on n'en garde
rien, tandis qu'une rame arrêtée de l'autre côté des voies, éclairée et
desservant son quai, se regarde. En prime, les croisements tombent à des
endroits variés au lieu de tomber toujours au même tiers de tunnel.

**Ses portes, de notre côté, ne s'ouvrent jamais** — pas même à quai. Une rame
ouvre du côté de son quai, et son quai est de l'autre bord : le flanc tourné
vers nous donne sur l'entrevoie, et une porte ouverte là ouvrirait sur les deux
mètres de vide qui séparent les voies. La première version les ouvrait des deux
côtés, et cela se voyait. Ce qui dit maintenant qu'elle dessert la station,
c'est la lumière et non le mouvement : portes ouvertes de l'autre côté, le quai
éclaire l'intérieur de la voiture, et cela se voit d'ici par les baies.

**Elles ont une livrée, et on la choisit** — bleu, vert, rouge ou jaune, en
pastel, dans les réglages. Deux bandeaux et la face avant ; le reste de la
caisse reste gris, et c'est voulu : une rame entièrement colorée écraserait le
tunnel, qui est la chose qu'on regarde, et le gris de la tôle est ce qui fait
lire « métro » plutôt que « jouet ». Les teintes passent par la lumière du
tunnel comme tout le reste — à quatre-vingts mètres, un bandeau bleu pastel est
un bandeau gris sombre, et c'est ce qui l'empêche de flotter devant la scène.

Les bandeaux courent **d'un bout à l'autre, portes comprises**, comme sur une
vraie rame : c'est ce qui fait lire *une* rame et non cinq voitures accrochées.
Ils effaçaient du coup les montants des portes et l'intervalle entre voitures,
et on ne voyait plus qu'un long tube peint. La correction n'était pas
d'interrompre la bande mais de **redessiner les démarcations par-dessus elle**,
comme un joint de tôle reste visible sous la peinture.

**La face avant** a son encadrement de pare-brise — une vitre posée à même la
tôle est un trou, le cadre la fait rentrée —, ses essuie-glaces, qui sont les
deux seules lignes obliques de toute la rame et où l'œil s'accroche pour cette
raison, ses trois niches de feux, sa girouette portant la lettre de la ligne,
ses marchepieds de nez et **sa plaque : M1, M2… jusqu'à M8**, une par rame
croisée. Le numéro ne se lit qu'à une vingtaine de mètres, et c'est très bien :
on lit celui d'un vrai matériel au moment où il passe, pas avant.

**La couleur des rames est le premier réglage qui n'appartient pas à toute
l'application mais à un seul jeu.** Il est quand même dans le panneau commun —
c'est là qu'on règle les choses avant de tendre l'appareil, et un réglage caché
ailleurs ne se trouve pas — mais le groupe se masque quand le jeu affiché ne le
revendique pas. Avec un seul jeu la question ne se pose pas ; la mécanique est
là pour le jour où elle se posera.

**Leurs feux sont bleu azur ou rose violet, à tour de rôle** — une alternance,
et non un tirage au sort : le hasard donne deux fois la même couleur une fois
sur deux, et ne se lit alors plus comme une intention. On les voit venir de très
loin, bien avant la caisse : trois taches de couleur au fond d'un tunnel noir,
c'est tout ce qu'il y a à voir d'une rame à trois cents mètres, et c'est ce qui
fait qu'on la voit *venir* au lieu de la voir *apparaître*.

**Le cœur du feu est teinté, et pas seulement son halo.** Un point blanc cerné
de couleur redevient une lampe blanche dès qu'il est petit — et à deux cents
mètres, le point est tout ce qui reste. La couleur devait donc être dans le
point lui-même ; les halos, eux, sont montés en saturation pour ne plus se
confondre avec l'ambre des lampes de service du tunnel.

## Les trois modes

Réglables à tout moment, et aucun n'est présenté comme supérieur aux autres.
**Pas de déverrouillage, pas de progression entre les modes.**

- **Promenade** — la rame conduit seule, s'arrête d'elle-même aux quais **et
  les dessert** : elle se pose, ouvre les portes, attend le temps qu'on
  descende, fait sonner l'avertissement, referme et repart. Il reste à
  klaxonner, allumer les phares, rouvrir les portes si l'on veut — rouvrir
  annule le départ. Pour qui veut le trajet sans la charge. *C'est le mode par
  défaut.*
- **Conduite** — la manette répond, la zone d'arrêt est large et indulgente.
- **Précision** — zone d'arrêt étroite, et des limitations de vitesse
  signalées dans le tunnel.

**Le risque du mode par défaut, et comment il est traité.** Ouvrir sur
*Conduite* ferait buter d'emblée une partie des gens sur la manette. Mais le
mode le plus accueillant est aussi celui qui cache la fonction centrale : si on
ne découvre jamais qu'on peut conduire, l'application redevient une vidéo, et
elle décrochera en cinq minutes. D'où trois exigences, qui ne sont pas des
détails de confort :

1. **le manipulateur reste visible en Promenade** — ni masqué, ni grisé. Il
   bouge même tout seul : on voit ce qu'il fait ;
2. **le toucher prend la main**, immédiatement, sans confirmation à valider ni
   réglage à aller chercher. Au clavier, une flèche fait la même chose ;
3. **on revient en arrière aussi facilement**, depuis la cabine.

Autrement dit : les trois modes ne sont pas trois réglages dans un panneau,
c'est une seule manette dont on s'empare quand on veut. Le panneau ne fixe que
le mode qu'on retrouve en ouvrant l'application.

## Le réseau est à vous

Le réseau livré est **inventé** : trois lignes, vingt stations, des noms
plausibles en français — *Trois Pigeons*, *Clos Mûrier*, *Pont de Tuile*,
*Haute-Garenne*. Il ne reproduit aucun réseau réel, ni par son tracé, ni par sa
charte, ni par un enchaînement de stations qui le désignerait. Les plans de
métro réels sont des œuvres graphiques protégées ; en copier un n'était pas
envisageable, et la solution s'est révélée meilleure que le problème.

**Tout y est modifiable** : renommer une station, renommer une ligne, changer
sa couleur, ajouter une station, en retirer une, changer l'ordre. Un réseau
qu'on a nommé soi-même vaut mieux qu'une copie d'un vrai — et c'est précisément
ce qui reste entre deux visites.

**Les correspondances se fabriquent toutes seules** : une station est
identifiée par son nom, donc donner à une station le nom d'une station d'une
autre ligne crée la correspondance. L'éditeur l'affiche dès que c'est le cas.
C'est là, aux correspondances, que se trouve la vraie décision du joueur —
changer de ligne, ou continuer.

**Une ligne n'est jamais identifiée par sa seule couleur** : elle porte aussi
une lettre, affichée partout où la couleur l'est. Les couleurs étant
modifiables, cette règle compte ici double.

**Les panneaux tiennent dans la zone sûre**, et non dans l'écran. Sur un
iPhone, « cent pour cent de la hauteur » comprend ce qu'il y a derrière
l'encoche et derrière la barre d'accueil : *Trajet* et *Réseau*, qui sont les
panneaux les plus hauts, passaient dessous des deux côtés. Ils retirent
maintenant les marges système avant de se dimensionner. L'éditeur partait aussi
en travers, pour une autre raison : une ligne de station fait un numéro, un
champ et trois boutons de quarante-quatre pixels, et le `fieldset` qui les
contient refusait de descendre sous cette largeur-là.

## Les réglages

Six : le **mode de conduite**, le **son**, les **annonces de station**, le
**mouvement**, la **couleur des rames** et le **thème**. On les règle une fois,
tranquillement, avant de tendre l'appareil — jamais pendant. Le jeu est en pause
tant que le panneau est ouvert.

Le dernier de la liste mis à part, tous valent pour toute l'application. **La
couleur des rames, elle, n'appartient qu'au métro** : son groupe se masque quand
le jeu affiché ne le revendique pas. C'est le jeu qui déclare ce qui le
concerne, et le panneau qui cache le reste — sans quoi, le jour où un second jeu
arrivera, on proposerait de choisir la couleur des rames dans un jeu qui n'a pas
de rames, et le panneau entier perdrait sa crédibilité.

### Les annonces de station

Au choix : un **carillon**, ou une **voix** qui dit « prochaine station, Clos
Mûrier », puis le nom de la station où l'on s'arrête et ses correspondances.
**La voix est le réglage de départ**, comme le son sur « doux » : un métro dont
les stations ne s'annoncent pas n'est plus tout à fait un métro, et le réglage
qu'on ne découvre jamais est celui qui ne sert à rien. Rien ne se fait entendre
avant le premier contact avec la page — le contexte audio et la synthèse
restent endormis jusque-là — et deux touches suffisent à tout couper.

**La disponibilité d'une voix se demande au moment de parler, pas au
chargement.** Les voix du système arrivent après la page : Chrome les livre sur
`voiceschanged`, parfois une seconde plus tard. Figer « annonces actives = on
les veut ET il y en a » au démarrage revenait à décider qu'il n'y avait pas de
voix avant d'avoir pu les compter. Tant que le réglage se cochait à la main, on
ne voyait rien : les voix étaient là depuis longtemps. Avec « voix » par défaut,
les annonces ne partaient plus du tout.

**La voix lit du texte, pas des enregistrements.** C'est tout l'intérêt ici :
elle prononcera donc aussi bien les vingt stations livrées que le nom inventé
il y a deux minutes dans l'éditeur. Un jeu d'annonces pré-enregistrées aurait
été muet sur tout ce que l'application cherche justement à encourager.

Le jeu utilise uniquement les voix françaises que le navigateur déclare locales. Si cette information manque, le nom de la station reste lisible sur le plan.

Les annonces sont un réglage à part du son, et ce n'est pas un oubli : la voix
est celle de l'appareil, elle a son propre volume, et **elle ne passe pas par
le limiteur du jeu**. Les mêler laisserait croire que « doux » la borne aussi.

## Sécurité : mouvement, lumière, son

Cette application bouge, contrairement aux autres de la suite. Trois risques,
dont deux ne se voient pas en l'essayant cinq minutes sur un bureau.

**Le mouvement.** Un tunnel qui défile peut donner la nausée, et le public
concerné y est souvent plus sensible. `prefers-reduced-motion` est respecté, et
un réglage explicite — *Mouvement : réduit* — calme la paroi, atténue les
lampes et les feux des rames croisées, et supprime l'assombrissement de
vitesse. Il n'y a **aucun flou de vitesse en pixels** : c'est coûteux, et c'est
précisément ce qui donne la nausée.

**La lumière.** Les lampes de service qui défilent sont un clignotement.
Au-delà de **trois éclats par seconde** on entre dans le seuil photosensible de
la règle WCAG 2.3.1, avec un risque réel de crise. Le piège est qu'un
espacement correct à faible vitesse devient dangereux à grande vitesse : **leur
espacement est donc calculé en temps, pas seulement en distance**, et doublé
d'un plancher en mètres. Au plus rapide, cela fait moins d'un éclat par
seconde. À vérifier en comptant, jamais à l'œil.

**Le son.** Il démarre sur « doux » — 0,38 avant un gain de sortie de 0,25, de
quoi s'entendre et pas de quoi surprendre — et jamais avant que la page ait été
touchée : un contexte audio créé sans geste reste endormi, donc le chargement
est silencieux quoi qu'en disent les réglages. La chaîne audio est celle de
Calm'On, reprise
telle quelle : **un limiteur avant tout le reste**, un gain de sortie fixé dans
le code, un nombre de voix plafonné, aucune attaque sous dix millisecondes. Le
danger n'est pas une voix trop forte, c'est leur somme — et Fun'On en empile
plus que Calm'On : roulement, moteur, freinage, trompe, sonnerie des portes et
carillon d'annonce peuvent jouer ensemble, précisément à l'arrivée au quai.

La **trompe** est un accord de trois notes empilées en quartes, sur une onde
riche passée dans un filtre qui s'ouvre avec l'attaque, et dont la hauteur
monte de trois pour cent en soixante millisecondes avant de se poser. C'est
cette glissade qui fait la différence entre une trompe de train et un bip : un
accord parfaitement droit sonne comme un orgue. Elle reste la chose la plus
forte que le jeu produise, donc celle qu'il faut avoir écoutée avant de tendre
l'appareil à quelqu'un.

La **sonnerie des portes** se déclenche à la fermeture, jamais à l'ouverture, et
les portes ne bougent pas tout de suite : elle prévient **pendant cinq
secondes**, une note par seconde, et le bouton bat au même rythme. C'est ce que
fait un vrai métro, et ici cela sert deux choses de plus — on entend que quelque
chose arrive avant de le voir, et on a le temps de changer d'avis : appuyer de
nouveau pendant l'avertissement rouvre au lieu de fermer.

Une note et un battement par seconde, soit 1 Hz : trois fois sous le seuil
photosensible, pour le son comme pour le bouton. En **mouvement réduit**, le
bouton reste allumé au lieu de clignoter — la personne a demandé moins
d'animations, pas moins d'avertissement.

> **Une page web ne commande pas le volume de l'appareil.** Le plafond borne le
> signal, pas le niveau à l'oreille. C'est une précaution réelle, pas une
> garantie — d'où le bouton d'essai, d'où le niveau de départ le plus bas des
> trois, et d'où le silence tant que personne n'a touché la page.

## Vie privée

- **Aucun compte**, aucun identifiant, aucune inscription.
- **Pas de traceur**, pas de mesure d'audience, pas de serveur.
- **Paires est le seul jeu qui utilise le réseau.** Il demande ses pictogrammes
  à ARASAAC et lui envoie les mots cherchés, seulement quand on ouvre ce jeu.
  Les photos, réduites à 420 pixels, restent dans la base `funon` (IndexedDB) du
  navigateur. Une photo retirée de tous les jeux est effacée.
- **Aucune publicité**, et aucun lien sortant depuis l'aire de jeu.
- **Aucune dépendance extérieure** : pas de bibliothèque tierce, pas de police
  téléchargée, pas de CDN. Hors de Paires, aucun appel réseau une fois la page
  chargée : tout est dessiné par le code.

**Et la garde sur la voix, qui n'est pas un détail.** « La synthèse vocale du
navigateur est locale » est une approximation. Chrome expose aussi des voix
réseau — les « Google… » — qui envoient le texte à prononcer chez Google et
renvoient l'audio. Avec une voix pareille, le nom de chaque station traversée
sortirait de l'appareil.

Fun'On écarte donc **toute voix dont le navigateur déclare qu'elle n'est pas
locale** (`localService === false`), quitte à n'en trouver aucune — auquel cas
les annonces parlées sont annoncées comme indisponibles, et le carillon reste.
Mieux vaut un carillon qu'une promesse fausse.

Ce qui est gardé l'est dans le `localStorage` du navigateur, préfixé `funon.` :

| Clé | Contenu |
|---|---|
| `funon.reseau` | les lignes, leurs couleurs, leurs stations, dans l'ordre |
| `funon.mode` | promenade, conduite ou précision |
| `funon.reglages` | son, annonces, mouvement, thème |
| `funon.briques-v1`, `funon.briques-options` | les constructions enregistrées, l’affichage choisi |
| `funon.dessin-v1`, `funon.dessin-options` | les dessins enregistrés, l’affichage des repères |
| `funon.paires-v1`, `funon.paires-options` | les jeux créés (sans les photos), le thème, la taille et l’affichage choisis |

**Attention au quota partagé.** Les cinq applications de la suite sont servies
depuis la même origine `julienverstraet.github.io` : elles partagent **un seul
`localStorage` d'environ 5 Mo et un seul quota**. Un réseau de quelques
dizaines de stations ne pèse rien, mais `memoire.js` attrape l'échec d'écriture
et **le dit** dans un bandeau, plutôt que de laisser croire qu'un réseau est
enregistré alors qu'il ne l'est pas.

## Plein écran

Le bouton de plein écran est **masqué là où il ne marche pas**, plutôt
qu'offert sans effet : sur iPhone, `requestFullscreen` n'existe pas — Safari ne
l'autorise que pour les vidéos. Le chemin de remplacement y est **« Ajouter à
l'écran d'accueil »** : la page s'ouvre alors sans habillage de navigateur. Ce
n'est pas une installation — rien ne passe par un magasin, et l'application
marche à l'identique sans ce raccourci.

## Accessibilité

- **Commandes d'au moins 44 × 44 px** : ce sont des cibles qu'on manipule en
  mouvement, pas des boutons de formulaire.
- **Jamais la couleur seule.** Une ligne porte sa lettre ; un voyant allumé
  change de couleur *et* de libellé.
- **Le repère est le même signe partout** : un triangle pointe en bas, doré
  tant qu'il reste à l'atteindre, vert une fois atteint — peint sur le mur du
  quai, et posé au centre de la règle du tableau de bord. La ressemblance n'est
  pas décorative : elle fait qu'il n'y a pas deux choses à apprendre mais une
  seule, vue depuis le pare-brise ou depuis le tableau de bord. Les deux
  changent de couleur ensemble, et le voyant « au repère » avec eux — une
  seule fonction décide, pour que trois affichages ne se contredisent pas d'un
  demi-mètre. Ces deux couleurs-là ne suivent pas le thème : un signal doit
  être le même partout.
- **Le tableau de bord est lisible dans les deux thèmes**, sombre et clair.
- **Pas de zoom par double tape, et le pincement conservé.** Sur un iPhone,
  deux tapes rapprochées grossissent l'écran autour du point touché — or une
  commande de conduite se tape vite et plusieurs fois de suite : klaxonner
  trois coups faisait zoomer sur l'avertisseur. `touch-action: manipulation`
  retire ce seul geste. Ce n'est pas `user-scalable=no`, qui interdirait aussi
  le zoom à deux doigts : celui-là reste, et c'est celui sur lequel on compte
  pour grossir. Même famille, l'autre zoom intempestif : un champ de saisie
  sous seize pixels fait zoomer l'iPhone dès qu'on y pose le doigt, et ne
  redézoome jamais seul — les champs de l'éditeur sont donc à seize.
- **Clavier** : les flèches manœuvrent la manette, l'espace les portes, `K`
  l'avertisseur. En Promenade, une flèche prend la main — la prise en main
  n'est pas réservée au doigt. Le manipulateur est un `role="slider"` avec sa
  valeur dite en français : *traction 2*, *point mort*, *freinage 3*.
- **Le nom des stations est peint sur le mur du quai**, lettre par lettre et
  non d'un seul bloc : la projection en perspective d'un plan est une
  homographie, pas une transformation affine, et une matrice unique fait
  pencher le nom au lieu de le faire fuir.
- **Les canevas portent un nom qui dit l'état** — la ligne, la prochaine
  station, le nombre restant — mis à jour à chaque station et non à chaque
  image. La prochaine station et le compte restant sont en plus du **vrai
  texte**, au-dessus du plan.

## Les fichiers

Aucune étape de construction, aucun cadriciel, aucune dépendance. Du
JavaScript simple, des commentaires en français qui expliquent **pourquoi**.

| Fichier | Rôle |
|---|---|
| `index.html` | la page, les panneaux, les icônes en SVG |
| `css/app.css` | la palette, les thèmes, la mise en page |
| `js/memoire.js` | ce qui est gardé, et ce qu'on fait quand l'écriture échoue |
| `js/son.js` | la chaîne audio et son limiteur |
| `js/voix.js` | les annonces parlées, et la garde qui écarte les voix réseau |
| `js/reglages.js` | les réglages |
| `js/reseau.js` | le réseau et son éditeur |
| `js/metro.js` | le jeu du métro, et lui seul |
| `js/briques.js` | Briques : plateau, modèles et collection |
| `js/dessin.js` | Dessin : feuille, coloriages, tracés et collection |
| `js/paires.js` | Paires : thèmes ARASAAC, paires, loto, images à trouver et jeux créés |
| `js/app.js` | le sélecteur de jeux, la boucle, le thème |

**Le contrat des jeux** est décrit en tête de `js/app.js` : un jeu se déclare
dans le registre `Jeux`, reçoit un élément vide et y construit ce dont il a
besoin. C'est ce qui fera qu'un deuxième jeu ne coûtera qu'un fichier.

**Sept pièges à ne pas réintroduire**, documentés dans le code :

- **la position vient du temps écoulé, jamais du nombre d'images.** Une rame
  dont l'avance est incrémentée à chaque image roule deux fois plus vite sur un
  écran à 120 Hz ;
- **une rame ne rattrape pas le temps perdu.** C'est l'inverse de Time'On : un
  minuteur doit se resynchroniser sur l'horloge quand l'onglet revient au
  premier plan, une rame doit reprendre où elle en était — sinon elle se
  téléporte de trois stations ;
- **un compteur de pauses se nourrit de fronts, jamais d'états.** Les raisons
  de s'arrêter se comptent — un panneau ouvert pendant que l'onglet passe
  derrière ne doit pas relancer la rame en se refermant. Mais le compteur
  recevait `document.hidden` tel quel : deux `visibilitychange` de suite
  annonçant la même chose l'incrémentaient deux fois et ne le décrémentaient
  qu'une, et la rame restait immobile pour toujours, sans la moindre erreur à
  lire nulle part. Ce défaut était bien là, et il a fallu le chercher ;
- **on ne roule pas vers le point qu'on occupe.** La station visée ne
  basculait vers la suivante qu'une fois le quai franchi, soixante-dix mètres
  plus loin. À quai, la conduite automatique visait donc la station où elle se
  trouvait déjà, restait immobile, et ne franchissait jamais les soixante-dix
  mètres qui l'auraient libérée. **La Promenade ne quittait jamais la deuxième
  station du trajet** — la première marchait, et elle seule, parce qu'un trajet
  s'ouvre avec la cible déjà posée sur la suivante. La bascule a lieu
  maintenant quand la rame est *autorisée* à partir, et non quand elle est
  partie ;
- **une disponibilité ne se fige pas au chargement.** Ce qu'on veut et ce qui
  est possible sont deux choses, et les mêler en une seule variable au
  démarrage, c'est répondre à la question avant que la réponse existe. Les voix
  du système n'étaient pas encore arrivées ; « on veut des annonces » devenait
  « il n'y en aura pas », définitivement. La règle vaut au-delà de la voix :
  tout ce que le navigateur livre en différé se demande au moment de s'en
  servir ;
- **l'écran n'est pas la zone sûre.** `100svh` compte la hauteur sous
  l'encoche et sous la barre d'accueil. Une boîte haute calée sur cette
  valeur passe dessous aux deux bouts, et sur un iPhone cela se voit tout de
  suite. Les marges système se retirent avant de dimensionner, pas après ;
- **un `fieldset` ne rétrécit pas tout seul.** Le navigateur lui impose
  `min-inline-size: min-content` : il garde la largeur de sa ligne la plus
  longue, quoi qu'on lui donne, et le contenu flexible qu'il abrite n'est
  jamais sollicité pour se réduire. Un champ qui sait rétrécir ne rétrécit que
  si son conteneur le lui demande.

## Mise en ligne

`git push` sur `main` : GitHub Pages publie tout seul.

**À ne pas oublier** : GitHub Pages sert les fichiers avec
`Cache-Control: max-age=600`. Sans numéro de version, une mise en ligne
s'affiche cassée pendant dix minutes pour qui a déjà visité le site. Donc
`?v=N` sur chaque feuille de style **et sur chaque script**. Chaque fichier a
son propre numéro, à augmenter dans `index.html` à chaque mise en ligne où ce
fichier a changé.

## Licence

Le code de ce dépôt est sous licence **MIT**, au nom de Julien Verstraet — voir
[LICENSE](LICENSE). N'importe qui peut l'utiliser, l'héberger, le modifier et
le redistribuer, sans rien demander ni rien devoir ; en contrepartie il est
fourni sans garantie.

Fun'On n'embarque **rien d'extérieur** : aucune bibliothèque tierce, aucune
police téléchargée. Le réseau livré est inventé et ne reproduit aucun réseau
réel. Tout le dépôt est couvert par cette seule licence.

Les pictogrammes de Paires n'y figurent pas : seuls leurs numéros sont écrits
dans le code, et le navigateur les demande à ARASAAC. Ils sont de Sergio Palao
pour [ARASAAC](https://arasaac.org/), propriété du gouvernement d'Aragon, sous
licence CC BY-NC-SA.
