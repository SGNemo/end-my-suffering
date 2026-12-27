"""Umriss einer gemalten Figur vor dunklem Grund: python3 freistellen.py b|i <modell.onnx> <bild.jpg> <ziel.png>
   b = BiRefNet-general-bb_swin_v1_tiny-epoch_232 (geschlossene Flächen), i = isnet-general-use (feine Strähnen), beide aus den Releases von danielgatis/rembg. malerei.py vereint sie. b braucht etwa 10 GB, nie zwei zugleich."""
import onnxruntime as o,numpy as np,cv2,sys
k,modell,bild,ziel=sys.argv[1:]; so=o.SessionOptions(); so.enable_cpu_mem_arena=False; so.enable_mem_pattern=False; z=o.InferenceSession(modell,so)
b=cv2.imread(bild); g=((b/255.)**.6)[...,::-1]; x=cv2.resize(g,(1024,1024),interpolation=cv2.INTER_AREA); x=(x-[.485,.456,.406])/[.229,.224,.225] if k=='b' else x-.5  # aufgehellt, sonst fehlt Schwarz auf Schwarz
a=z.run(None,{z.get_inputs()[0].name:x.transpose(2,0,1)[None].astype('f4')})[0][0,0]; a=1/(1+np.exp(-a)) if k=='b' else a
cv2.imwrite(ziel,(cv2.resize(a,(b.shape[1],b.shape[0]),interpolation=cv2.INTER_CUBIC).clip(0,1)*255).astype('u1'))
