"""Bilder der eigenen Karten der Helden, mit dem freien Bildmodell SDXL (Lizenz siehe ../bildki/LIES.md) und der Beschleunigung SDXL-Lightning (ByteDance, OpenRAIL++), beide von huggingface.co.
   python heldenkarten.py <modellordner> <lora.safetensors> <ziel> [karte:saat,…]   etwa 40 s je Bild auf vier Kernen. Danach heldenkarten_fertig.py."""
import sys, time
STIL = ', dark fantasy still life photograph, single object centered in the upper half, isolated on pure black background, dramatic %s rim light, faint %s smoke and drifting sparks, sharp focus, highly detailed, empty black lower third'
F = dict(feuer=('warm orange', 'orange'), schild=('teal', 'turquoise'), krit=('magenta', 'magenta pink'), treffer=('cold silver', 'pale blue grey'), blitz=('golden yellow', 'yellow'), trupp=('ghostly blue', 'blue'), gift=('violet', 'purple'), blutung=('crimson red', 'dark red'))
K = dict(
  wachsklinge=('feuer', 'an ornate longsword blade dripping with melted candle wax, the edge burning with small flames'),
  heisseswachs=('feuer', 'thick molten candle wax pouring down from above, glowing hot orange, splashing'),
  laternenglas=('schild', 'an old iron lantern with thick glass panes protecting one calm candle flame inside'),
  dochtschere=('feuer', 'an antique brass candle wick trimmer scissors, cutting a burning candle wick, flames'),
  ewigeslicht=('feuer', 'a golden thorn crown with five burning candles standing on it, bright flames'),
  gezinkt=('krit', 'one single old gold coin with a skull face engraved, spinning in the air, bent rim'),
  kehrseite=('treffer', 'one single tarnished black silver coin, cracked down the middle, light bursting out of the crack'),
  straehne=('krit', 'a rising column of many gold coins floating upward in a spiral, glowing trails'),
  russgewitter=('blitz', 'an old chimney sweep brush, black soot cloud above it with golden lightning bolts striking'),
  doppeltnichts=('krit', 'two gold coins colliding in mid air, huge explosion of sparks'),
  frischeerde=('trupp', 'a shovel stuck in a fresh mound of dark grave soil, glowing light from inside the earth'),
  leichengift=('gift', 'a skeleton hand reaching up, dripping glowing violet poison from its bone fingers'),
  faulerboden=('gift', 'cracked rotten earth with glowing violet poison bubbling out of the cracks, small mushrooms and bones'),
  massengrab=('trupp', 'three crooked old gravestones close together, ghostly light rising from the graves'),
  keinerliegt=('trupp', 'an open wooden coffin standing upright, lid flung open, bright ghostly light pouring out'),
  feinenadel=('blutung', 'one long silver sewing needle with a red thread through its eye, a drop of blood at the tip'),
  flickwerk=('schild', 'a round shield made of leather patches sewn together with thick red thread'),
  doppelnaht=('blutung', 'dark leather with two parallel rows of red cross stitches, sewn seam glowing'),
  kupferfaden=('blitz', 'an old wooden spool wound with shining copper wire, golden lightning crackling along the wire'),
  meisterschere=('blutung', 'a pair of huge ornate black iron tailor scissors, wide open blades, sharp shining steel'))
if __name__ == '__main__':
    import torch; from diffusers import StableDiffusionXLPipeline, EulerDiscreteScheduler
    torch.set_num_threads(4); p = StableDiffusionXLPipeline.from_pretrained(sys.argv[1], torch_dtype=torch.bfloat16, variant='fp16'); p.vae.to(torch.float32)
    p.load_lora_weights(sys.argv[2]); p.fuse_lora(); p.scheduler = EulerDiscreteScheduler.from_config(p.scheduler.config, timestep_spacing='trailing'); p.set_progress_bar_config(disable=True); p.vae.enable_tiling()
    for w in (sys.argv[4].split(',') if len(sys.argv) > 4 else K):
        k, _, s = w.partition(':'); s = int(s or 1); f, was = K[k]; t = time.time()
        l = p(was + STIL % F[f], num_inference_steps=8, guidance_scale=0, width=704, height=1008, generator=torch.Generator().manual_seed(s), output_type='latent').images.to(torch.float32)
        with torch.no_grad(): b = p.vae.decode(l / p.vae.config.scaling_factor).sample
        p.image_processor.postprocess(b)[0].save(f'{sys.argv[3]}/{k}_{s}.png'); print(k, s, round(time.time() - t), flush=True)
