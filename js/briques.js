/* Briques — une taille par terrain. Le canevas ne se redessine qu'à la demande. */
(function (global) {
  'use strict';
  const formats = [['Grandes',10,7],['Moyennes',14,10],['Petites',18,13]];
  const palette = [
    ['Rouge','#ec504b'],['Orange','#fa923a'],['Jaune','#ffd44a'],['Vert clair','#a2d949'],
    ['Vert','#30af6c'],['Turquoise','#32cabb'],['Bleu','#368aeb'],['Violet','#9869df'],
    ['Rose','#f47fa5'],['Marron','#a56a45'],['Blanc','#fffaf0'],['Anthracite','#465164']
  ];
  // Les lettres indiquent la couleur suggérée, le point une case libre.
  const teintes='ROJVGTBLPMAN';
  // Largeurs paires pour une marge identique à gauche et à droite.
  // Les sauvegardes référencent l'indice du modèle. Ajouter les nouveaux
  // dessins à la fin, indépendamment de leur ordre dans la galerie.
  const modeles = [
    ['Sans modèle',[]],
    ['Cœur',['.RR..RR.','RRRRRRRR','RRRRRRRR','RRRRRRRR','.RRRRRR.','..RRRR..','...RR...']],
    ['Voilier',['....RR....','...AMMJ...','..AAMMJJ..','.AAAMMJJJ.','....MM....','BBBBBBBBBB','.TTTTTTTT.']],
    ['Fusée',['...RR...','..RAAR..','..ABBA..','..AAAA..','RRAAAARR','RRNNNNRR','..OJJO..']],
    ['Sapin',['...JJ...','..VVVV..','.VVVVVV.','..GGGG..','.GGGGGG.','GGGGGGGG','...MM...']],
    ['Papillon',['PP....PP','PLP..PLP','PLLNNLLP','PLLNNLLP','.TTNNTT.','BBBNNBBB','BB....BB']],
    ['Petit train',['......RRRR','.NN...RAAR','.OOJJJRRRR','ROOJJJRRRR','NNNNNNNNNN','.NN....NN.','.NN....NN.']],
    ['Maison',['...RR...','..RRRR..','.RRRRRR.','RRRRRRRR','.BJJJJB.','.JJMMJJ.','.JJMMJJ.']],
    ['Mur',['BBBB','BBBB','BBBB']],
    ['Croix',['..TT..','..TT..','TTTTTT','..TT..','..TT..']],
    ['Losange',['..LL..','.LLLL.','LLLLLL','.LLLL.','..LL..']],
    ['Pont',['.OOOOOO.','OOOOOOOO','OO....OO','OO....OO','OO....OO']],
    ['Couronne',['J..JJ..J','JJ.JJ.JJ','JJJJJJJJ']],
    ['Château',['B.B....B.B','BBB....BBB','BAB.BB.BAB','BBBBBBBBBB','TBTBBBBTBT','TTTTNNTTTT','TTTNNNNTTT']],
    ['Robot',['....JJ....','..BBBBBB..','..BAAAAB..','..BNBBNB..','TTTTTTTTTT','T.BBJJBB.T','..NN..NN..']],
    ['Hibou',['M......M','MMOOOOMM','MAAMMAAM','MANMMNAM','MMMJJMMM','.MOOOOM.','.JJ..JJ.']],
    ['Pyramide',['...JJ...','..JJJJ..','.JJJJJJ.','JJJJJJJJ']],
    ['Flèche',['...BB...','..BBBB..','.BBBBBB.','BBBBBBBB','...BB...','...BB...','...BB...']],
    ['Nœud',['P......P','PP....PP','PPPLLPPP','PP....PP','P......P']],
    ['Sablier',['TTTTTT','.TTTT.','..TT..','.TTTT.','TTTTTT']],
    ['Coupe',['OOOOOOOO','O.OOOO.O','.OOOOOO.','...OO...','..OOOO..']],
    ['Tulipe',['.P.PP.P.','.PPPPPP.','.PRRRRP.','..RRRR..','...GG...','GG.GG.GG','.GGGGGG.']],
    ['Chat',['O....O','OO..OO','OOOOOO','ONOONO','AAOOAA','AANNAA','.AAAA.']],
    ['Étoile',['....JJ....','...JJJJ...','JJJJJJJJJJ','.JJJJJJJJ.','..JJJJJJ..','..JJ..JJ..','.JJ....JJ.']],
    ['Bougie',['...JJ...','..JOOJ..','...NN...','.AAAAAA.','.PPAAPP.','.PPPPPP.','MMMMMMMM']],
    ['Parapluie',['....NN....','..RRRRRR..','.RRAAAARR.','RRAARRAARR','R.A.RR.A.R','....MM....','...MMMM...']],
    ['Panda',['NN......NN','NAAAAAAAAN','AANNAANNAA','AANAAAANAA','AAAANNAAAA','.AAAAAAAA.','..NNNNNN..']],
    ['Phare',['...RRRR...','..RRRRRR..','..NJJJJN..','NNNNNNNNNN','..AAAAAA..','.RRRRRRRR.','BBBBBBBBBB']],
    ['Crabe',['R.R....R.R','RRR.NN.RRR','.RRARRARR.','..RRRRRR..','RRRROORRRR','.RRRRRRRR.','RR.R..R.RR']],
    ['Montgolfière',['.PPRRRRPP.','PPJRRRRJPP','PPJRRRRJPP','.PJRRRRJP.','..PPRRPP..','..M.MM.M..','..MMMMMM..']],
    ['Appareil photo',['...NNNN...','NNNNNNNNNN','NAANBBNAAN','NNNBTTBNNN','NNNBTTBNNN','NNNNBBNNNN','NNNNNNNNNN']],
    ['T-shirt',['.BB..BB.','BBBBBBBB','..BBBB..','..BBBB..','..BBBB..']],
    ['Cactus',['..GG..','..GG..','G.GG.G','G.GG.G','GGGGGG','..GG..','..GG..']],
    ['Cadeau',['RR..RR','R.RR.R','RRRRRR','JJRRJJ','JJRRJJ','JJRRJJ','JJRRJJ']],
    ['Champignon',['...RR...','..RRRR..','.RRAARR.','RARRRRAR','RRRRRRRR','..AAAA..','..AAAA..']],
    ['Renard',['O........O','OO......OO','OMOOOOOOMO','OOOOOOOOOO','OAANOONAAO','AAAAOOAAAA','..AANNAA..']],
    ['Bus',['.JJJJJJ.','JNNJJNNJ','JBBBBBBJ','JTTBBTTJ','JJJJJJJJ','JANNNNAJ','.NN..NN.']]
  ];
  const niveaux = [
    ['Simple',[8,9,10,12,11,16,17,18,19,20,31,32]],
    ['Moyen',[4,3,7,1,2,21,22,23,24,25,33,34]],
    ['Détaillé',[14,5,15,6,13,26,27,28,29,30,35,36]]
  ];
  // Les grands dessins sont réservés aux nouvelles parties guidées.
  // Une sauvegarde antérieure garde le dessin sur lequel elle a été commencée.
  // Variante compacte du dernier niveau quand le terrain doit garder
  // de grandes cases. Les détails viennent surtout des motifs et couleurs.
  const compacts = {
    14:['....JJ....','.BBBBBBBB.','.BANAANAB.','.BBBTTBBB.','TTTTTTTTTT','N.BBJJBB.N','.NNN..NNN.'],
    5:['PLP.NN.PLP','PLJPNNPJLP','PPLLNNLLPP','.PPTNNTPP.','.TBBNNBBT.','.TJT..TJT.','..TT..TT..'],
    15:['MM......MM','MMMOOOOMMM','MAAAMMAAAM','MANAMMANAM','MAAAJJAAAM','MMOOJJOOMM','.MJJ..JJM.'],
    6:['..RRRRRR..','.RAARRAAR.','.RBBRRBBR.','.RRRRRRRR.','.RJJNNJJR.','.RRRRRRRR.','.NN....NN.'],
    13:['B.B....B.B','BBB.BB.BBB','BAB.BB.BAB','BBBTBBTBBB','TBTBNNBTBT','TTTNNNNTTT','TTTMMMMTTT']
  };
  const details = {
    35:['O............O','OO..........OO','OMO........OMO','OMMOOOOOOOOMMO','OOOOOOOOOOOOOO','OOOOOOOOOOOOOO','.AAANOOOONAAA.','.AAAAAOOAAAAA.','...AAANNAAA...','.....AAAA.....'], // Renard
    36:['..JJJJJJJJ..','.JRRNNNNRRJ.','.JNNAAAANNJ.','NJBBBBBBBBJN','NJTTBBBBTTJN','.JBBBBBBBBJ.','.JJJJJJJJJJ.','.JAAONNOAAJ.','.NNNNNNNNNN.','..NN....NN..'], // Bus
    26:['.NNNN....NNNN.','NNNNNAAAANNNNN','NNAAAAAAAAAANN','.AANNAAAANNAA.','AAANNAAAANNAAA','AAANAAAAAANAAA','AAAAAANNAAAAAA','.AAAAANNAAAAA.','..AAAAAAAAAA..','...NNNNNNNN...'], // Panda
    27:['.....RR.....','....RRRR....','...RRRRRR...','...NJJJJN...','.NNNNNNNNNN.','...AAAAAA...','..ARRRRRRA..','..AAAAAAAA..','.RRRRRRRRRR.','BBBBBBBBBBBB'], // Phare
    28:['RR.R......R.RR','RRRR......RRRR','.RRR.AAAA.RRR.','..R.ANAANA.R..','..RRRRRRRRRR..','...RRROORRR...','RRRRROOOORRRRR','..RRRRRRRRRR..','.RR..RRRR..RR.','RR..RR..RR..RR'], // Crabe
    29:['..PPPRRRRPPP..','.PPJPRRRRPJPP.','PPJJPRRRRPJJPP','PPJJPRRRRPJJPP','.PPJPRRRRPJPP.','..PPPRRRRPPP..','...PPPRRPPP...','....M....M....','....MMMMMM....','....MMMMMM....'], // Montgolfière
    30:['....NNNNNN....','...NNNNNNNN...','NNNNNNNNNNNNNN','NAAANBBBBNAAAN','NNNBBTTTTBBNNN','NNNBTAAAATBNNN','NNNBTABBATBNNN','NNNBBTTTTBBNNN','NNNNNBBBBNNNNN','NNNNNNNNNNNNNN'], // Appareil photo
    14:[ // Robot
      '.....JJ.....','.....NN.....','..BBBBBBBB..','..BAAAAAAB..','..BANAANAB..','..BBBTTBBB..',
      'TTTTTTTTTTTT','T.TBJJJJBT.T','N.BBBBBBBB.N','..NNN..NNN..'
    ],
    5:[ // Papillon
      'PP..N..N..PP','PLP..NN..PLP','PLLP.NN.PLLP','PLJLPNNPLJLP','PPLLPNNPLLPP',
      '.PPPPNNPPPP.','..TTTNNTTT..','.TBBTNNTBBT.','.TBJT..TJBT.','..TT....TT..'
    ],
    15:[ // Hibou
      '.MM......MM.','.MMM....MMM.','.MMMMOOMMMM.','.MAAAMMAAAM.','.MANAMMANAM.',
      '.MAAAJJAAAM.','MMOOJJJJOOMM','MMOOAOOAOOMM','.MMOOOOOOMM.','...JJ..JJ...'
    ],
    6:[ // Petit train, vu de face
      '....NNNN....','..RRRRRRRR..','.RRRJJJJRRR.','.RAAARRAAAR.','.RBBBRRBBBR.',
      '.RRRRRRRRRR.','.RJJNNNNJJR.','.RRRRRRRRRR.','..NN....NN..','.NN......NN.'
    ],
    13:[ // Château
      'B..B......B..B','BBBB..BB..BBBB','BAAB.BBBB.BAAB','BBBB.BAAB.BBBB','BTBTBBBBBBTBTB',
      'BBBBBBBBBBBBBB','BTTTBBNNBBTTTB','TBBTTNNNNTTBBT','TTTTTNNNNTTTTT','TTTTTMMMMTTTTT'
    ]
  };
  function coteCase(f,largeur,hauteur){
    const [,w,h]=formats[f];
    return Math.min(largeur/(w+.65),hauteur/(h+1.05));
  }
  function formatConseille(n,largeur,hauteur){
    // Garder au moins 24 pixels CSS quand on propose une grille plus fine.
    // Sur téléphone, réserver la plus petite taille confortable au dernier niveau.
    const fin=coteCase(2,largeur,hauteur)>=24?2:coteCase(1,largeur,hauteur)>=24?1:0;
    return n===2?fin:n===1&&fin===2?1:0;
  }
  const formes={
    taille:'M3 9V3h6M3 3l7 7M21 15v6h-6M21 21l-7-7M15 3h6v6M3 15v6h6',
    ajouter:'M12 5v14M5 12h14', galerie:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
    avant:'M9 5 3 11l6 6 M3 11h11a6 6 0 0 1 6 6v2', apres:'M15 5l6 6-6 6 M21 11H10a6 6 0 0 0-6 6v2',
    retirer:'M3 14 14 3l7 7-10 10H9z M8 9l7 7 M10 20h11',
    grille:'M4 4h16v16H4z M4 12h16 M12 4v16', image:'M3 4h18v16H3z M3 16l5-5 4 4 3-3 6 6 M16 8h.1',
    simple:'M8 16h8v5H8z',
    moyen:'M4 13h6v8H4z M14 8h6v13h-6z',
    detaille:'M2 15h4v6H2z M10 10h4v11h-4z M18 4h4v17h-4z',
    conserver:'M4 12l5 5L20 6',
    libre:'M3 3l18 18 M3 8v12h12 M9 4h12v12 M3 17l5-5 3 3 M16 8h.1',
    ici:'M19 10c0 5-7 12-7 12S5 15 5 10a7 7 0 1 1 14 0 M14.5 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
    fermer:'M6 6l12 12M6 18 18 6',
    imprimer:'M6 9V3h12v6M6 17H3V9h18v8h-3M6 14h12v7H6zM17 11.5h1',
    telecharger:'M12 3v12 M7 10l5 5 5-5 M4 16v5h16v-5',
    aide:'M9 9a3 3 0 1 1 4 2.8c-1 .4-1 1-1 2.2M12 18v.1 M22 12a10 10 0 1 0-20 0 10 10 0 0 0 20 0',
    effacer:'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7'
  };
  function icone(nom){
    return '<svg class="ico" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+formes[nom]+'"/></svg>';
  }
  function bouton(id,nom,picto,texte=true){
    return '<button type="button" class="bt" data-action="'+id+'" aria-label="'+nom+'" title="'+nom+'">'+icone(picto)+(texte?'<span>'+nom+'</span>':'')+'</button>';
  }
  function rect(c,x,y,w,h,r,couleur){
    c.fillStyle=couleur; c.beginPath();
    if(c.roundRect)c.roundRect(x,y,w,h,r);else c.rect(x,y,w,h);
    c.fill();
  }
  function rond(c,x,y,rx,ry,couleur){
    c.fillStyle=couleur;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();
  }
  function brique(c,x,y,t,couleur){
    c.save();c.translate(x,y);c.scale(t/100,t/100);
    rect(c,2,7,98,96,7,'#10294135');
    rect(c,1,1,98,99,6,couleur);
    rect(c,1,1,98,99,6,'#08183345');
    rect(c,1,0,98,92,6,couleur);
    rect(c,1,-2,98,22,6,'#ffffff51');
    rect(c,2,16,96,77,5,couleur);
    rect(c,4,16,92,3,1.5,'#ffffff73');
    rect(c,3,20,3,69,1.5,'#ffffff38');
    rect(c,94,20,3,68,1.5,'#16223b19');
    rect(c,6,89,87,3,1.5,'#16223b15');
    for(let i of [25,75]){
      rond(c,i,6,15,6,'#23334237');
      rect(c,i-14,-6,28,12,3,couleur);
      rect(c,i-14,-6,28,12,3,'#03255026');
      rond(c,i,-6,14,5.5,couleur);rond(c,i,-6,14,5.5,'#ffffff66');
    }
    c.restore();
  }
  function vignette(c,w,h){
    const t=w*.36;
    brique(c,w*.14,h*.5,t,'#f8c440'); brique(c,w*.5,h*.5,t,'#3fbca7');brique(c,w*.32,h*.14,t,'#ec504b');
  }
  function dessin(modele,w,h,enrichi=false){
    let grille=Array(w*h).fill(0);
    const variantes=w>=14?details:compacts;
    const motif=(enrichi&&variantes[modele]||modeles[modele][1]).slice();
    if(motif.length && (h-motif.length)%2){
      const milieu=Math.floor(motif.length/2);
      motif.splice(milieu,0,motif[milieu]);
    }
    motif.forEach((ligne,y)=>[...ligne].forEach((lettre,x)=>{
      const x0=Math.floor((w-ligne.length)/2),y0=Math.floor((h-motif.length)/2);
      grille[(y+y0)*w+x+x0]=teintes.indexOf(lettre)+1;
    }));
    return grille;
  }
  function nouveau(f,nom,exemple=false){
    const [,w,h]=formats[f], cases=Array(w*h).fill(0);
    if(exemple){
      const jardin=['..............','.....R........','....RRR.N.....','...RRRRRR.....','..RRRRRRRR.VV.',
        '...AAAAAA.VGGV','...JBJJBJ.GGGG','...AAMMAA..GG.','.P.JJMMJJ.P.M.','VGVJJMMJJVGVM.'];
      jardin.forEach((l,y)=>[...l].forEach((a,x)=>cases[y*w+x]=teintes.indexOf(a)+1));
    }
    return {f,nom,cases,modele:0};
  }
  // Conserver les couleurs et tous les écarts entre briques. On ne décale
  // la construction que du strict nécessaire si un bord dépasse.
  function redimensionner(d,f){
    const [,w,h]=formats[d.f],[,W,H]=formats[f];
    let gauche=w,droite=-1,haut=h,bas=-1;
    d.cases.forEach((v,i)=>{
      if(!v)return;
      const x=i%w,y=Math.floor(i/w);
      gauche=Math.min(gauche,x);droite=Math.max(droite,x);
      haut=Math.min(haut,y);bas=Math.max(bas,y);
    });
    if(droite-gauche>=W||bas-haut>=H)return null;
    const dx=Math.max(-gauche,Math.min((W-w)/2,W-1-droite));
    const dy=Math.max(-haut,Math.min(d.modele?Math.floor((H-h)/2):H-h,H-1-bas));
    const cases=Array(W*H).fill(0);
    d.cases.forEach((v,i)=>{if(v)cases[(Math.floor(i/w)+dy)*W+i%w+dx]=v;});
    return cases;
  }
  function valide(d){
    if(!d||!Number.isInteger(d.f)||!formats[d.f]||typeof d.nom!=='string'||!Number.isInteger(d.modele)||!modeles[d.modele])return false;
    const [,w,h]=formats[d.f];
    return Array.isArray(d.cases)&&d.cases.length===w*h&&d.cases.every(v=>Number.isInteger(v)&&v>=0&&v<=palette.length);
  }
  function decor(c,W,H,sol,t){
    const ciel=c.createLinearGradient(0,0,0,sol);
    ciel.addColorStop(0,'#a4d6f1');ciel.addColorStop(.83,'#e1f4ef');ciel.addColorStop(1,'#ffefd2');
    rect(c,0,0,W,H,0,ciel);
    const a=Math.min(W/17,H/11);
    rond(c,W*.84,H*.15,a*.94,a*.94,'#fff6ca55');
    rond(c,W*.84,H*.15,a*.72,a*.72,'#ffecaa');
    function nuage(x,y,k){
      c.save();c.translate(x,y);c.scale(k,k);
      rect(c,-1.55,-.37,3.1,.61,.3,'#f5fcfc');
      rond(c,-.45,-.4,.61,.6,'#f5fcfc');rond(c,.38,-.27,.45,.45,'#f5fcfc');c.restore();
    }
    nuage(W*.135,H*.21,a*.81);nuage(W*.69,H*.31,a*.53);nuage(W*.95,H*.26,a*.44);
    // Plans fixes, sans défilement ni animation.
    function coteau(x,y,w,h,color){rond(c,x*W,sol+y*a,w*W,h*a,color);}
    coteau(.14,1.4,.42,4.2,'#a1d2c7');coteau(.89,1.1,.43,3.5,'#acd8cd');
    coteau(.45,1.6,.6,3.3,'#a6d9ac');
    for (const [x,v] of [[.02,1.7],[.08,1.2],[.93,1.4],[.978,2]]){
      const y=sol-a*.42;
      rect(c,W*x-a*.06,y-v*a,a*.12,v*a,1,'#659b85');
      rond(c,W*x,y-v*a,a*v*.24,a*v*.51,'#76b79c');
    }
    coteau(.03,1.25,.48,2.4,'#86c798');coteau(.93,1.4,.51,2.32,'#92cea0');
    rect(c,0,sol,W,H-sol,0,'#478a70');
    rect(c,0,sol,W,Math.max(3,t*.13),0,'#b3da73');
    rect(c,0,sol+t*.13,W,Math.max(2,t*.06),0,'#73b166');
  }
  function peinture(canvas,d,options={}){
    const c=canvas.getContext('2d'),W=canvas.width,H=canvas.height;
    const [,w,h]=formats[d.f], t=coteCase(d.f,W,H), ox=(W-w*t)/2,oy=(H-h*t)/2+t*.05;
    const sol=oy+h*t, fond=d.modele?dessin(d.modele,w,h,d.enrichi):null;
    c.clearRect(0,0,W,H);
    if(!options.mini){
      if(options.blanc)rect(c,0,0,W,H,0,'#ffffff');
      else if(options.uni)rect(c,0,0,W,H,0,options.sombre?'#35485d':'#d9e7ed');
      else decor(c,W,H,sol,t);
    }
    if(options.grille){
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        rond(c,ox+(x+.5)*t,oy+(y+.5)*t,t*.044,t*.044,options.uni&&options.sombre?'#bfdaec70':'#2349585c');
      }
    }
    for(let i=0;i<d.cases.length;i++){
      const x=ox+(i%w)*t,y=oy+Math.floor(i/w)*t;
      if(d.cases[i]&&i!==options.soulever)brique(c,x,y,t,palette[d.cases[i]-1][1]);
      else if(fond&&fond[i]&&!options.propre){
        rect(c,x+t*.04,y+t*.04,t*.92,t*.92,t*.05,'#ffffff6b');
        rect(c,x+t*.04,y+t*.04,t*.92,t*.92,t*.05,palette[fond[i]-1][1]+'55');
        c.strokeStyle=options.uni&&options.sombre?'#d8eefaaf':'#25536596';c.lineWidth=t*.035;c.setLineDash([t*.11,t*.085]);
        c.strokeRect(x+t*.04,y+t*.04,t*.92,t*.92);c.setLineDash([]);
      }
    }
    if(options.index>=0){
      const i=options.index,x=ox+(i%w)*t,y=oy+Math.floor(i/w)*t;
      c.strokeStyle='white';c.lineWidth=t*.12;c.strokeRect(x+t*.05,y+t*.05,t*.9,t*.9);
      c.strokeStyle='#122f45';c.lineWidth=t*.055;c.strokeRect(x+t*.05,y+t*.05,t*.9,t*.9);
    }
    return {ox,oy,t,w,h};
  }
  // Le terrain de travail reste en mémoire pendant les changements de jeu.
  // Seul le bouton « Dans Briques » copie ses cases dans la collection.
  let session=null;
  function creer(hote){
    const sauve=Memoire.lireObjet('briques-v1');
    const donnees=sauve&&Array.isArray(sauve.terrains)&&sauve.terrains.length<=12&&sauve.terrains.every(valide)?
      sauve:{terrains:[],grille:true};
    const liste=donnees.terrains;
    const prefs=Memoire.lireObjet('briques-options')||donnees;
    donnees.uni=prefs.uni!==false;donnees.grille=prefs.grille!==false;
    let indice=Number.isInteger(donnees.actif)&&liste[donnees.actif]?donnees.actif:liste.length-1;
    let d=indice>=0?{...liste[indice]}:nouveau(1,'Le jardin',true);
    let initial={...d},hist={avant:[],apres:[]};
    if(session){
      ({d,initial,hist,indice}=session);
      if(indice>=0&&JSON.stringify(liste[indice])!==JSON.stringify(initial))indice=-1;
      session=null;
    }
    let couleur=1,outil='poser',source=-1,curseur=-1,repere,doigt=null;
    let adapterModeles=null;
    function historique(){return hist;}
    function modifie(){
      return d.f!==initial.f||d.modele!==initial.modele||!!d.enrichi!==!!initial.enrichi||
        d.cases.some((v,i)=>initial.cases[i]!==v);
    }

    formes.bouger='M12 2v20M2 12h20M9 5l3-3 3 3M5 9l-3 3 3 3M19 9l3 3-3 3M9 19l3 3 3-3';
    hote.innerHTML=`
      <div class="briques">
        <div class="atelier">
          <div class="barre-b">
            ${bouton('galerie','Mes constructions','galerie')}
            ${bouton('nouveau','Nouveau','ajouter')}
            ${bouton('taille','Taille','taille')}
            <span class="espace-b"></span>
            ${bouton('annuler','Annuler','avant',false)}
            ${bouton('refaire','Rétablir','apres',false)}
            ${bouton('exporter','Enregistrer','telecharger')}
            ${bouton('aide','Aide','aide',false)}
          </div>
          <div class="paysage">
            <canvas tabindex="0" role="application" aria-label="Construction" aria-describedby="instruction-b"></canvas>
          </div>
          <div class="info-b"><strong></strong><span role="status" id="instruction-b"></span></div>
        </div>
        <aside class="boite-b" aria-label="Outils de construction">
          <div class="titre-b"><strong>Couleur</strong><span></span></div>
          <div class="couleurs-b" role="group" aria-label="Couleur"></div>
          <div class="outils-b">
            ${bouton('deplacer','Déplacer','bouger')}
            ${bouton('retirer','Retirer','retirer')}
          </div>
          <div class="guides-b">
            ${bouton('modele','Modèles','image')}
            ${bouton('grille','Repères','grille')}
          </div>
        </aside>
        <div class="prise-b" aria-hidden="true" hidden><div></div><canvas></canvas></div>
        <dialog class="panneau choix-b" aria-labelledby="titre-b"><div class="panneau-corps"></div>
          <div class="panneau-pied"><button type="button" class="btn pousse" data-action="fermer">${icone('fermer')}Fermer</button></div>
        </dialog>
      </div>`;
    const $=q=>hote.querySelector(q),btn=id=>$('[data-action="'+id+'"]');
    const zone=$('.briques'),toile=$('canvas'),dialogue=$('dialog'),corps=$('.panneau-corps');
    const message=$('#instruction-b'),couleurs=$('.couleurs-b');
    btn('exporter').title='Enregistrer ou imprimer';
    btn('exporter').setAttribute('aria-label',btn('exporter').title);
    let clicApresGlisse=null;
    function choisirCouleur(valeur){
      couleur=valeur;outil='poser';source=curseur=-1;
    }
    palette.forEach(([nom,hex],k)=>{
      const b=document.createElement('button'),mini=document.createElement('canvas');
      b.type='button'; b.title=nom;b.setAttribute('aria-label',nom);
      b.style.setProperty('--coche',[2,3,5,8,10].includes(k)?'#142438':'white');
      mini.setAttribute('aria-hidden','true');
      mini.width=128;mini.height=146;
      brique(mini.getContext('2d'),2,15,124,hex);
      b.append(mini);
      b.onclick=e=>{
        // La capture peut produire un clic sur le bouton après un glissement.
        if(e.detail&&clicApresGlisse===b){clicApresGlisse=null;return;}
        terminerGeste();choisirCouleur(k+1);maj();
      };
      lierGeste(b,k+1);
      couleurs.append(b);
    });
    function options(){
      Memoire.ecrireObjet('briques-options',{uni:donnees.uni,grille:donnees.grille});
    }
    function ecrire(terrains,actif,compteur=donnees.compteur){
      // Ne pas écraser une collection modifiée dans un autre onglet.
      const actuel=Memoire.lireObjet('briques-v1');
      if(JSON.stringify(actuel?.terrains||[])!==JSON.stringify(liste))
        return 'Ta collection a changé. Enregistre une image avant de recharger la page.';
      if(!Memoire.ecrireObjet('briques-v1',{...donnees,terrains,actif,compteur}))
        return 'Enregistrement impossible dans ce navigateur. Tu peux toujours enregistrer une image.';
      liste.splice(0,liste.length,...terrains);
      donnees.actif=actif;donnees.compteur=compteur;
      return '';
    }
    function enregistrer(){
      if(indice<0&&liste.length>=12)return 'Les 12 places sont prises. Libère une place dans Mes constructions ou choisis une image.';
      const i=indice<0?liste.length:indice;
      const terrains=liste.slice();
      terrains[i]={...d};
      const erreur=ecrire(terrains,i,(donnees.compteur||1)+(indice<0?1:0));
      if(!erreur){indice=i;initial=terrains[i];maj('Enregistré dans Mes constructions.');}
      return erreur;
    }
    const paysage=document.getElementById('avec-paysage');
    paysage.checked=!donnees.uni;
    paysage.onchange=()=>{donnees.uni=!paysage.checked;options();dessiner();};
    function dessiner(){
      const glisse=doigt&&doigt.glisse;
      repere=peinture(toile,d,{grille:donnees.grille,uni:donnees.uni,sombre:Reglages.themeActuel()!=='clair',
        soulever:glisse?doigt.i:-1,index:glisse?-1:source>=0?source:curseur});
    }
    function mesurer(){
      terminerGeste();
      const r=toile.getBoundingClientRect();
      if(r.width<1||r.height<1)return;
      toile.width=Math.round(r.width*App.ratio());toile.height=Math.round(r.height*App.ratio());dessiner();
      if(dialogue.open&&adapterModeles)adapterModeles();
    }
    const theme=new MutationObserver(dessiner);
    theme.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme','class']});
    const observation=global.ResizeObserver&&new ResizeObserver(mesurer);
    if(observation)observation.observe(toile);
    function prevenirFermeture(e){e.preventDefault();e.returnValue=true;}
    function maj(texte){
      if(modifie()&&(indice>=0||d.cases.some(Boolean)))global.addEventListener('beforeunload',prevenirFermeture);
      else global.removeEventListener('beforeunload',prevenirFermeture);
      const hist=historique(),[,w,h]=formats[d.f];
      btn('annuler').disabled=!hist.avant.length;btn('refaire').disabled=!hist.apres.length;
      btn('exporter').disabled=!d.cases.some(Boolean)&&!d.modele&&!modifie();
      btn('grille').setAttribute('aria-pressed',String(!!donnees.grille));
      btn('modele').setAttribute('aria-pressed',String(!!d.modele));
      for(const id of ['deplacer','retirer'])btn(id).setAttribute('aria-pressed',String(outil===id));
      [...couleurs.children].forEach((b,k)=>b.setAttribute('aria-pressed',String(outil==='poser'&&couleur===k+1)));
      $('.titre-b span').textContent=outil==='poser'?palette[couleur-1][0]:outil==='deplacer'?'Déplacer':'Retirer';
      $('.info-b strong').textContent=d.modele?modeles[d.modele][0]:d.nom;
      let info='Glisse une brique ou touche une couleur puis une case.';
      if(d.modele){
        const fond=dessin(d.modele,w,h,d.enrichi),reste=fond.filter((v,i)=>v&&!d.cases[i]).length;
        info=reste?'Suis le modèle avec les couleurs de ton choix.':'Modèle complété ! Tu peux continuer.';
      }
      if(outil==='retirer')info='Touche une brique à retirer.';
      if(outil==='deplacer')info=source<0?'Touche la brique à déplacer.':'Touche une case libre.';
      message.textContent=texte||info;
      toile.setAttribute('aria-label',(d.modele?modeles[d.modele][0]:d.nom)+', '+w+' colonnes et '+h+' lignes. Flèches pour naviguer, espace pour construire.');
      dessiner();
    }
    function modifier(cases,f=d.f){
      if(f===d.f&&cases.every((v,i)=>v===d.cases[i]))return;
      const hist=historique();
      hist.avant.push({f:d.f,cases:d.cases});if(hist.avant.length>100)hist.avant.shift();hist.apres=[];
      const change=f!==d.f;
      d.f=f;d.cases=cases;source=-1;if(!change)Son.brique();maj();
    }
    function historiqueVers(de,vers){
      const hist=historique();if(!hist[de].length)return;
      hist[vers].push({f:d.f,cases:d.cases});Object.assign(d,hist[de].pop());
      source=curseur=-1;maj();
    }
    function jouer(i){
      if(i<0||i>=d.cases.length)return;
      const a=d.cases.slice();
      if(outil==='deplacer'){
        if(i===source){source=-1;maj();return;}
        if(a[i]){source=i;maj();return;}
        if(source<0)return;
        a[i]=a[source];a[source]=0;
      }else a[i]=outil==='retirer'?0:couleur;
      modifier(a);
    }
    function caseAuPoint(e,r){
      const {ox,oy,t,w,h}=repere;
      const x=Math.floor(((e.clientX-r.left)*toile.width/r.width-ox)/t);
      const y=Math.floor(((e.clientY-r.top)*toile.height/r.height-oy)/t);
      return x<0||y<0||x>=w||y>=h?-1:y*w+x;
    }
    // Le même aperçu suit la main depuis le terrain ou la palette.
    // Les cases et l'historique ne changent qu'au dépôt.
    const apercu=$('.prise-b'),mobile=apercu.querySelector('canvas'),cible=apercu.querySelector('div');
    const retirer=btn('retirer');
    // La capture garde les événements sur le terrain. Chercher le bouton
    // réellement sous le doigt, y compris son icône ou son texte.
    function surRetirer(x,y){
      return retirer.contains(document.elementFromPoint(x,y));
    }
    function soulever(){
      const {ox,oy,t,w}=repere,{i,r}=doigt;
      const taille=t*r.width/toile.width;
      doigt.glisse=true;
      doigt.x=doigt.teinte ? doigt.x0-taille/2 : r.left+(ox+(i%w)*t)*r.width/toile.width;
      doigt.y=doigt.teinte ? doigt.y0-taille/2 : r.top+(oy+Math.floor(i/w)*t)*r.height/toile.height;
      doigt.taille=taille;
      // Une marge autour de la brique évite de couper les tenons.
      mobile.width=mobile.height=Math.ceil(t*1.5);
      mobile.style.width=mobile.style.height=taille*1.5+'px';
      cible.style.width=cible.style.height=taille+'px';
      brique(mobile.getContext('2d'),t*.21,t*.21,t*1.08,palette[(doigt.teinte||d.cases[i])-1][1]);
      dessiner();
    }
    function suivre(){
      const {i,r,dx,dy,x,y,taille,tactile,destination}=doigt;
      doigt.image=0;
      const retrait=!doigt.teinte&&destination<0&&surRetirer(doigt.x0+dx,doigt.y0+dy);
      zone.classList.toggle('depot-retrait',retrait);
      const gauche=x+dx-taille*.25;
      const haut=y+dy-taille*(tactile ? .54 : .25);
      mobile.style.transform='translate('+gauche+'px,'+haut+'px)';
      apercu.hidden=false;
      cible.hidden=destination<0||destination===i||
        (!doigt.teinte&&(outil==='retirer'||!!d.cases[destination]));
      if(!cible.hidden){
        const {ox,oy,t,w}=repere;
        const a=r.left+(ox+destination%w*t)*r.width/toile.width;
        const b=r.top+(oy+Math.floor(destination/w)*t)*r.height/toile.height;
        cible.style.transform='translate('+a+'px,'+b+'px)';
      }
    }
    function terminerGeste(redessiner=true){
      if(!doigt)return;
      const fin=doigt;doigt=null;
      if(fin.image)cancelAnimationFrame(fin.image);
      if(fin.glisse){
        zone.classList.remove('depot-retrait');
        apercu.hidden=true;
        if(redessiner)dessiner();
      }
      if(fin.teinte&&fin.glisse)clicApresGlisse=fin.element;
      if(fin.element.hasPointerCapture(fin.id))fin.element.releasePointerCapture(fin.id);
    }
    function lierGeste(element,teinte){
      element.onpointerdown=e=>{
        if(!e.isPrimary){terminerGeste();return;}
        if(e.button!==0||!repere||doigt)return;
        clicApresGlisse=null;
        if(!teinte)curseur=-1;
        const r=toile.getBoundingClientRect();
        doigt={id:e.pointerId,element,teinte,i:teinte?-1:caseAuPoint(e,r),r,
          x0:e.clientX,y0:e.clientY,tactile:e.pointerType==='touch'};
        element.setPointerCapture(e.pointerId);
      };
      element.onpointermove=e=>{
        if(!doigt||doigt.id!==e.pointerId)return;
        if(!teinte&&!d.cases[doigt.i])return;
        doigt.dx=e.clientX-doigt.x0;doigt.dy=e.clientY-doigt.y0;
        if(!doigt.glisse){
          if(Math.hypot(doigt.dx,doigt.dy)<(doigt.tactile?5:3))return;
          soulever();
        }
        doigt.destination=caseAuPoint(e,doigt.r);
        if(!doigt.image)doigt.image=requestAnimationFrame(suivre);
      };
      element.onpointercancel=element.onlostpointercapture=e=>{
        if(doigt&&doigt.id===e.pointerId)terminerGeste();
      };
      element.onpointerup=e=>{
        if(!doigt||doigt.id!==e.pointerId)return;
        const i=caseAuPoint(e,doigt.r),debut=doigt.i,glisse=doigt.glisse;
        if(teinte){
          const poser=glisse&&i>=0;
          terminerGeste(!poser);
          if(poser){
            choisirCouleur(teinte);
            if(d.cases[i]===teinte)maj();
            else jouer(i);
          }
          return;
        }
        // Vérifier le point de relâchement même si la dernière image
        // n'a pas encore été dessinée. Un simple passage ne retire rien.
        if(glisse&&i<0&&surRetirer(e.clientX,e.clientY)){
          terminerGeste(false);
          const a=d.cases.slice();a[debut]=0;modifier(a);
          return;
        }
        const depot=i>=0&&debut!==i&&outil!=='retirer'&&d.cases[debut]&&!d.cases[i];
        terminerGeste(!depot);
        if(i<0||debut<0){if(!glisse&&donnees.grille)message.textContent='Touche un point ou une brique.';return;}
        if(depot){
          const a=d.cases.slice();a[i]=a[debut];a[debut]=0;modifier(a);
        } else if(debut===i&&!glisse)jouer(i);
      };
    }
    lierGeste(toile,0);
    couleurs.onkeydown=e=>{if(e.key==='Escape')terminerGeste();};
    toile.onkeydown=e=>{
      terminerGeste();
      const [,w,h]=formats[d.f];
      if(curseur<0)curseur=0;
      switch(e.key){
        case 'ArrowLeft':if(curseur%w)curseur--;break;
        case 'ArrowRight':if(curseur%w<w-1)curseur++;break;
        case 'ArrowUp':if(curseur>=w)curseur-=w;break;
        case 'ArrowDown':if(curseur<w*(h-1))curseur+=w;break;
        case ' ':case 'Enter':jouer(curseur);break;
        case 'Delete':case 'Backspace':{const a=d.cases.slice();a[curseur]=0;modifier(a);break;}
        case 'Escape':source=-1;maj();break;
        default:return;
      }
      e.preventDefault();dessiner();
      const v=d.cases[curseur];
      message.textContent='Colonne '+(curseur%w+1)+', ligne '+(1+Math.floor(curseur/w))+' · '+(v?palette[v-1][0]:'libre');
    };
    toile.onblur=()=>{if(doigt&&!doigt.teinte)terminerGeste(false);curseur=-1;dessiner();};
    // Un ancien événement close peut arriver après la réouverture.
    dialogue.onclose=()=>{if(!dialogue.open){adapterModeles=null;oublierImage();}};
    function ouvrir(titre,aide){
      adapterModeles=null;
      if(urlImage||corps.querySelector('.export-b'))oublierImage();
      const ancien=dialogue.querySelector('.sans-modele-b');
      if(ancien)ancien.remove();
      corps.textContent='';
      const h=document.createElement('h2');h.id='titre-b';h.textContent=titre;corps.append(h);
      const p=document.createElement('p');p.className='aide';p.textContent=aide;corps.append(p);
      const choix=document.createElement('div');choix.className='cartes-b';corps.append(choix);
      corps.scrollTop=0;return choix;
    }
    function carte(parent,nom,action,terrain,actif=false,picto){
      const b=document.createElement('button');b.type='button';b.className='bt';
      if(terrain&&(terrain.modele||terrain.cases.some(Boolean))){
        const mini=document.createElement('canvas');mini.width=240;mini.height=176;
        mini.setAttribute('aria-hidden','true');peinture(mini,terrain,{mini:true});b.append(mini);
      }
      else if(terrain&&!picto)picto='grille';
      if(picto)b.insertAdjacentHTML('beforeend',icone(picto));
      if(actif)b.setAttribute('aria-pressed','true');
      const titre=document.createElement('span');titre.textContent=nom;b.append(titre);
      b.onclick=action;parent.append(b);return b;
    }
    function selection(terrain,i=-1){
      function continuer(){
        if(i>=0)terrain=liste[i];
        else if(!terrain.nom)terrain.nom='Terrain '+(donnees.compteur||1);
        indice=i;d={...terrain};initial=terrain;hist={avant:[],apres:[]};
        source=curseur=-1;outil='poser';maj();dialogue.close();
      }
      if(!modifie()||(!d.cases.some(Boolean)&&indice<0)){continuer();return;}
      const choix=ouvrir('Changer de construction ?','Veux-tu garder tes changements dans Briques ?');
      choix.classList.add('destinations-b');
      const info=choix.previousSibling;
      info.setAttribute('role','status');
      carte(choix,'Enregistrer dans Briques',()=>{
        const erreur=enregistrer();
        if(erreur)info.textContent=erreur;else continuer();
      },null,false,'galerie');
      carte(choix,'Continuer sans enregistrer',continuer,null,false,'avant');
      choix.firstElementChild.focus();
    }
    function changerTaille(f,libre=false){
      const cases=redimensionner(d,f);
      if(!cases){
        const choix=ouvrir('Construction trop grande','Toutes les briques ne tiennent pas sur ce terrain. Ta construction est conservée.');
        carte(choix,'Autre taille',tailles,null,false,'taille');
        carte(choix,'Nouveau',creerTerrain,null,false,'ajouter');
        choix.firstElementChild.focus();return;
      }
      if(libre){d.modele=0;d.enrichi=false;}
      source=curseur=-1;outil='poser';
      if(d.f!==f)modifier(cases,f);
      else maj();
      dialogue.close();
    }
    function choixTaille(titre,aide,existant){
      const grille=ouvrir(titre,aide);
      formats.forEach(([nom,w,h],f)=>{
        const test=nouveau(f,nom);test.cases.fill(7);
        const b=carte(grille,nom,()=>{
          if(existant)changerTaille(f);
          else selection(nouveau(f,''));
        },test,existant&&d.f===f);
        const leg=document.createElement('small');leg.textContent=w+' × '+h+' cases';b.append(leg);
      });
    }
    function tailles(){
      choixTaille('Taille des briques','Choisis une taille pour toute la construction. Tu peux annuler ce changement.',true);
    }
    function creerTerrain(){
      choixTaille('Nouvelle construction','Choisis une taille pour toutes les briques.',false);
    }
    function galerie(){
      const choix=ouvrir('Mes constructions',liste.length?'Tes constructions sont enregistrées dans ce navigateur sur cet appareil.':'Pour garder ta création ici, choisis Enregistrer puis Dans Briques.');
      liste.forEach((terrain,i)=>{
        const item=document.createElement('div');item.className='creation-b';choix.append(item);
        carte(item,terrain.nom,()=>{if(i===indice&&!modifie())dialogue.close();else selection(terrain,i);},terrain,i===indice);
        const sup=document.createElement('button');sup.type='button';sup.className='bt suppression-b';
        sup.innerHTML=icone('effacer');sup.setAttribute('aria-label','Supprimer « '+terrain.nom+' »');
        sup.onclick=()=>{
          const confirmation=ouvrir('Supprimer « '+terrain.nom+' » ?','Cette construction sera retirée de Mes constructions.');
          carte(confirmation,'Conserver',galerie,null,false,'conserver');
          carte(confirmation,'Supprimer',()=>{
            const actifs=liste.filter((_,k)=>k!==i);
            const suivant=i===indice?-1:indice>i?indice-1:indice;
            const erreur=ecrire(actifs,suivant<0?actifs.length-1:suivant);
            if(erreur){confirmation.previousSibling.textContent=erreur;return;}
            indice=suivant;maj();galerie();
          },null,false,'effacer');
          confirmation.firstElementChild.focus();
        };
        item.append(sup);
      });
      carte(choix,'Nouveau',creerTerrain,null,false,'ajouter');
    }
    let niveau=0;
    function modelesFond(){
      const choix=ouvrir('Modèles','');
      const ligne=choix.previousSibling;
      const onglets=document.createElement('div');
      onglets.className='niveaux-b';
      onglets.setAttribute('role','group');
      onglets.setAttribute('aria-label','Difficulté du modèle');
      corps.insertBefore(onglets,ligne);
      choix.classList.add('modeles-b');

      const taille=document.createElement('select');
      taille.setAttribute('aria-label','Taille des briques');
      formats.forEach(([nom],f)=>taille.add(new Option(nom,f)));
      ligne.classList.add('taille-b');
      ligne.append('Briques',taille);
      const hist=historique();
      const occupe=d.cases.some(Boolean)||hist.avant.length||hist.apres.length;
      let manuel=null;
      taille.onchange=()=>{manuel=Number(taille.value);afficher(niveau);};
      function guide(f,i){
        const t=nouveau(f,modeles[i][0]);
        t.modele=i;t.enrichi=!!details[i];
        const [,w,h]=formats[f];
        t.cases=dessin(i,w,h,t.enrichi);
        return t;
      }
      function proposer(i){
        const f=Number(taille.value);
        const t=guide(f,i),nom=t.nom;
        const actif=d.modele===i&&d.f===f&&!!d.enrichi===t.enrichi;
        const b=carte(choix,nom,()=>{
          function appliquer(){
            // Une construction, même entièrement annulée, conserve son format.
            if(!occupe&&d.f!==f){
              d.f=f;d.cases=Array(t.cases.length).fill(0);curseur=-1;
            }
            if(!occupe&&d.nom===modeles[d.modele][0])d.nom=nom;
            d.enrichi=!!details[i];
            d.modele=i;source=-1;outil='poser';maj();dialogue.close();
          }
          if(!occupe||actif){appliquer();return;}
          const ou=ouvrir(nom,'Où placer le modèle ?');
          const vide=carte(ou,'Terrain vide',()=>{
            const nouveauTerrain=nouveau(f,nom);
            nouveauTerrain.modele=i;nouveauTerrain.enrichi=t.enrichi;
            selection(nouveauTerrain);
          },t,false,'ajouter');
          const ici=carte(ou,'Ici',appliquer,d,false,'ici');
          for(const [bouton,format] of [[vide,f],[ici,d.f]]){
            const leg=document.createElement('small');
            leg.textContent=formats[format][0]+' briques';
            bouton.append(leg);
          }
          ou.firstElementChild.focus();
        },t,actif);
        const nombre=document.createElement('small');
        nombre.textContent=t.cases.filter(Boolean).length+' briques';
        b.append(nombre);
      }
      const libre=document.createElement('button');
      libre.type='button';libre.className='btn sans-modele-b';
      libre.innerHTML=icone('libre')+'Sans modèle';libre.setAttribute('aria-pressed',String(!d.modele));
      // Une recommandation de niveau ne doit pas modifier le terrain à elle seule.
      libre.onclick=()=>changerTaille(manuel??d.f,true);
      $('.panneau-pied').prepend(libre);
      function formatPropose(n){
        const r=toile.getBoundingClientRect();
        return manuel??formatConseille(n,r.width,r.height);
      }
      adapterModeles=()=>{
        if(Number(taille.value)!==formatPropose(niveau))afficher(niveau);
      };
      function afficher(n){
        niveau=n;
        taille.value=String(formatPropose(n));
        [...onglets.children].forEach((b,k)=>b.setAttribute('aria-pressed',String(k===n)));
        choix.textContent='';
        niveaux[n][1].forEach(proposer);
      }
      niveaux.forEach(([libelle,ids],n)=>{
        if(ids.includes(d.modele))niveau=n;
        const b=carte(onglets,libelle,()=>afficher(n),null,false,['simple','moyen','detaille'][n]);
        b.setAttribute('aria-label',libelle);
      });
      afficher(niveau);
    }
    // Un PNG local, partagé par l'aperçu, le téléchargement et la feuille.
    let urlImage='', feuille=null, revisionImage=0;
    function oublierImage(){
      revisionImage++;
      if(feuille)feuille.remove();
      feuille=null;
      document.body.classList.remove('impression-b');
      if(urlImage)URL.revokeObjectURL(urlImage);
      urlImage='';
    }
    function destination(){
      const choix=ouvrir('Enregistrer ou imprimer','Choisis une destination. Seul « Dans Briques » garde une version modifiable.');
      choix.classList.add('destinations-b');
      const info=choix.previousSibling;info.setAttribute('role','status');
      const ici=carte(choix,'Dans Briques',()=>{
        const erreur=enregistrer();
        if(erreur)info.textContent=erreur;
        else {info.textContent='Enregistré dans Mes constructions.';ici.disabled=true;}
      },null,false,'galerie');
      const fichier=carte(choix,'Sur l’appareil',()=>{
        exporter();corps.querySelector('input').focus();
      },null,false,'telecharger');
      fichier.disabled=!d.cases.some(Boolean);
      for(const [b,texte] of [[ici,indice<0?'Ajouter à Mes constructions':'Mettre à jour ma construction'],[fichier,fichier.disabled?'Pose une brique pour créer une image':'Image PNG ou impression']]){
        const leg=document.createElement('small');leg.textContent=texte;b.append(leg);
      }
    }
    function exporter(){
      const nom=d.modele?modeles[d.modele][0]:d.nom;
      const zoneImage=ouvrir('Image et impression','Seules les briques posées apparaissent sur l’image.');
      zoneImage.className='export-b';
      zoneImage.innerHTML='<img alt="Aperçu de la construction">'+
        '<label><input type="checkbox" checked> Fond blanc</label>'+
        '<div class="sorties-b"><a class="btn" hidden>'+icone('telecharger')+' Enregistrer l’image</a>'+
        '<button type="button" class="btn" disabled>'+icone('imprimer')+' Imprimer</button></div>'+
        '<p class="aide" role="status"></p>';
      const image=zoneImage.querySelector('img'),blanc=zoneImage.querySelector('input');
      const lien=zoneImage.querySelector('a'),imprimer=zoneImage.querySelector('button');
      const etat=zoneImage.querySelector('p');
      lien.download=nom+'.png';
      imprimer.onclick=()=>global.print();
      function actualiser(){
        oublierImage();
        const numero=revisionImage;
        imprimer.disabled=true;lien.hidden=true;lien.removeAttribute('href');
        image.removeAttribute('src');etat.textContent='Préparation de l’image…';
        const dessin=document.createElement('canvas');
        dessin.width=2400;dessin.height=1680;
        function erreur(){
          if(numero===revisionImage)etat.textContent='Impossible de préparer l’image. Ferme cette fenêtre et réessaie.';
        }
        try{
          peinture(dessin,d,{propre:true,blanc:blanc.checked,uni:donnees.uni,sombre:Reglages.themeActuel()!=='clair'});
          dessin.toBlob(blob=>{
            dessin.width=dessin.height=0;
            if(numero!==revisionImage)return;
            if(!blob){erreur();return;}
            urlImage=URL.createObjectURL(blob);
            image.onerror=erreur;
            image.onload=()=>{
              if(numero!==revisionImage)return;
              lien.href=urlImage;lien.hidden=false;
              feuille=image.cloneNode();
              feuille.className='feuille-b';feuille.alt=nom;
              feuille.setAttribute('aria-hidden','true');
              document.body.append(feuille);
              document.body.classList.add('impression-b');
              feuille.onload=()=>{if(numero===revisionImage)imprimer.disabled=false;};
              if(feuille.complete&&feuille.naturalWidth)imprimer.disabled=false;
              etat.textContent='PNG · 2 400 × 1 680 pixels. Sur tablette, tu peux aussi maintenir le doigt sur l’image pour l’enregistrer.';
            };
            image.src=urlImage;
          },'image/png');
        }catch(e){erreur();}
      }
      blanc.onchange=actualiser;
      actualiser();
    }
    const actions={
      nouveau:creerTerrain,taille:tailles,galerie,modele:modelesFond,exporter:destination,fermer:()=>dialogue.close(),
      grille:()=>{donnees.grille=!donnees.grille;options();maj();},
      annuler:()=>historiqueVers('avant','apres'),refaire:()=>historiqueVers('apres','avant'),
      aide:()=>{
        ouvrir('Jouer à Briques','Tu peux construire ce que tu veux, sans limite de temps.');
        for(const ligne of ['Glisse une brique de la palette sur le terrain. Tu peux aussi toucher une couleur puis une case pour poser ou recolorer une brique.','Fais glisser une brique sur une case libre. Tu peux aussi choisir Déplacer, toucher la brique puis la case libre.','Glisse une brique sur Retirer, ou choisis Retirer puis touche la brique. La flèche vers la gauche annule le dernier geste.','Nouveau ouvre un terrain vide. Avec Taille, change la taille de toutes les briques, même sans modèle. Dans Modèles, la taille proposée dépend du niveau et de l’écran. Tu peux la changer avant de choisir un dessin.','Avec Enregistrer, choisis Dans Briques pour continuer plus tard sur ce navigateur, ou Sur l’appareil pour obtenir une image ou imprimer. Pense à enregistrer avant de fermer la page.','Au clavier, utilise les flèches, Espace pour poser et Suppr pour retirer.']){
          const p=document.createElement('p');p.textContent=ligne;corps.append(p);
        }
      }
    };
    zone.onclick=e=>{
      const b=e.target.closest('[data-action]');if(!b)return;
      terminerGeste();
      const id=b.dataset.action;
      if(id==='deplacer'||id==='retirer'){outil=outil===id?'poser':id;source=-1;maj();return;}
      actions[id]();
      if(['nouveau','taille','galerie','modele','aide','exporter'].includes(id))dialogue.showModal();
    };
    maj();
    return {statique:true,mesurer,arreter:terminerGeste,detruire(){session={d,initial,hist,indice};global.removeEventListener('beforeunload',prevenirFermeture);terminerGeste(false);oublierImage();theme.disconnect();paysage.onchange=null;if(observation)observation.disconnect();}};
  }
  global.Jeux.briques={nom:'Briques',reglages:['briques'],description:'Construire avec des briques colorées',vignette,creer};
})(window);
