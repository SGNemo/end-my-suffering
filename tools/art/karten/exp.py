import os,sys
from PIL import Image
import os; S=os.environ['WERK']; os.makedirs(S+'/wk',exist_ok=True); HIER=os.path.dirname(os.path.abspath(__file__))
N=open(HIER+'/liste.txt').read().split()+['klinge','sturmauge','phoenix','bollwerk','zweites','gewitter','glocke']; f=[]
for n in N:
    q=S+f'/r/kunst_{n}.png'
    if not os.path.exists(q): f.append(n); continue
    Image.open(q).convert('RGB').resize((640,912),Image.LANCZOS).save(os.path.join(HIER,'../../../assets',f'karte_{n}.webp'),quality=88,method=6)
print('fehlt',f)
