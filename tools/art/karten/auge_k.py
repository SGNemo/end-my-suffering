import subprocess,sys
import os; S=os.environ['WERK']; os.makedirs(S+'/wk',exist_ok=True); HIER=os.path.dirname(os.path.abspath(__file__))
t=open(HIER+'/augen_quelle.ts').read().replace('/PROJEKT',os.path.abspath(HIER+'/../../..'))
i=t.index('const g='); 
open(S+'/wk/ak.ts','w').write(t[:i]+'''
const S=(n:string,f:string,f2:string,p:string,gl:string,schr=.12)=>{const c=document.createElement('canvas');c.width=1200;c.height=900;const g=c.getContext('2d')!;
const a=augenart({iris:irisAus(f,f2),pupille:p as never,haut:{licht:'#241a1c',schatten:'#120c0e',tief:'#050304',glut:gl},weiss:{oben:'#2c1a20',unten:'#c9b0a4'},schimmer:gl,licht:['#fff6e8',f,f2],form:{hoch:1,schraeg:schr,wimpern:.8,braue:0}} as never);
g.translate(600,450);g.scale(230,230);auge(g,{zu:0,x:0,y:0,pup:.8,dreh:0},1,a);(window as never as Record<string,string>)[n]=c.toDataURL();};
S('rosa','#ff4a9a','#6a0a3a','oval','#ff5aa0');S('gold','#ffb82a','#7a3a08','schlitz','#ffa030');S('wolf','#8fb4ff','#1c2a6a','schlitz','#6f9cff',.2);
''')
subprocess.run('cd '+HIER+'/../../.. && npx esbuild '+S+'/wk/ak.ts --bundle --format=iife --outfile='+S+'/wk/ak.js',shell=True)
open(S+'/wk/ak.html','w').write('<script src=ak.js></script>')
open(S+'/wk/ak.mjs','w').write('''import {createRequire} from 'node:module';import fs from 'node:fs';const {chromium}=createRequire('/opt/node22/lib/node_modules/')('playwright');const b=await chromium.launch();const p=await b.newPage();p.on('pageerror',e=>console.log(e.message));await p.goto('file://%s/wk/ak.html');for(const n of ['rosa','gold','wolf']){const d=await p.evaluate(n=>window[n],n);fs.writeFileSync('%s/r/auge_'+n+'.png',Buffer.from(d.split(',')[1],'base64'))}await b.close()'''%(S,S))
subprocess.run('node '+S+'/wk/ak.mjs',shell=True)
