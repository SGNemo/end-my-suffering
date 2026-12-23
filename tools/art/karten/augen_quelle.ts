import { auge, augenart, irisAus } from '/PROJEKT/src/game/auge.ts';
const g=(document.querySelector('#a') as HTMLCanvasElement).getContext('2d')!;
const haut={licht:'#2a1c18',schatten:'#150d0c',tief:'#060304',glut:'#ff5a30'};
const arten=[['#ffb02a','oval'],['#ff3a1c','schlitz'],['#ffd24a','ringe'],['#ff7a1e','oval']].map(([f,p])=>augenart({iris:irisAus(f!,'#7a2010'),pupille:p as never,haut,weiss:{oben:'#3a1410',unten:'#c9a184'},schimmer:'#ff5a2a',licht:['#fff2cc','#ff9a3a','#c02a10'],form:{hoch:.8,schraeg:.12,wimpern:.5,braue:0}} as never));
const Z=(window as never as {ZIEL:[number,number]}).ZIEL;
const L=(window as never as {LISTE:[number,number,number,number,number][]}).LISTE; // x,y,groesse,art,zu
for(const [x,y,r,a,zu] of L) for(const s of [-1,1] as const){ const ex=x+s*r*3.1, w=Math.atan2(Z[1]-y,Z[0]-ex), k=.62; g.save(); g.translate(ex,y); g.rotate(s*.03); g.scale(s*r,r); g.globalAlpha=1;
  auge(g,{zu,x:Math.cos(w)*k*s*1,y:Math.sin(w)*k*.5,pup:.75,dreh:0},1,arten[a]!); g.restore(); }
