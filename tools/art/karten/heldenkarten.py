"""Bilder der eigenen Karten der Helden, mit dem freien Bildmodell SDXL (Lizenz siehe ../bildki/LIES.md) und der Beschleunigung SDXL-Lightning (ByteDance, OpenRAIL++), beide von huggingface.co.
   python heldenkarten.py <modellordner> <lora.safetensors> <ziel> [karte:saat,…]   etwa 40 s je Bild auf vier Kernen. Danach heldenkarten_fertig.py."""
import os, sys, time
STIL = ', centered, floating in total darkness, pitch black background, low key cinematic photograph, %s rim light, thin %s smoke, tiny glowing sparks, realistic, sharp, detailed'
TON = dict(feuer=(1, .42, .08), schild=(.05, .85, .75), krit=(1, .15, .62), treffer=(.55, .65, .85), blitz=(1, .72, .12), trupp=(.2, .42, 1), gift=(.55, .15, 1), blutung=(1, .06, .08), heilung=(.15, .85, .30))
F = dict(feuer=('warm orange', 'orange'), schild=('teal', 'turquoise'), krit=('magenta', 'magenta pink'), treffer=('cold silver', 'pale blue grey'), blitz=('golden yellow', 'yellow'), trupp=('ghostly blue', 'blue'), gift=('violet', 'purple'), blutung=('crimson red', 'dark red'), heilung=('emerald green', 'green'))
K = dict(
  wachsklinge=('feuer', 'an ornate longsword blade dripping with melted candle wax, the edge burning with small flames'),
  heisswachs=('feuer', 'thick molten candle wax pouring down from above, glowing hot orange, splashing'),
  laternenglas=('schild', 'an old iron lantern with thick glass panes protecting one calm candle flame inside'),
  dochtschere=('feuer', 'open antique brass scissors, the two blades closing around one bright candle flame'),
  ewigeslicht=('feuer', 'a golden thorn crown with five burning candles standing on it, bright flames'),
  gezinkt=('krit', 'one single old gold coin with a skull face engraved, spinning in the air, bent rim'),
  kehrseite=('treffer', 'one single tarnished black silver coin, cracked down the middle, light bursting out of the crack'),
  straehne=('krit', 'five old gold coins floating upward one above the other in a curved line, magenta glowing trails'),
  russgewitter=('blitz', 'an old round chimney sweep brush with black wire bristles on a wooden pole, golden lightning bolts striking the brush, black soot cloud'),
  doppeltnichts=('krit', 'two gold coins colliding in mid air, huge explosion of sparks'),
  frischeerde=('trupp', 'an old iron digging spade with a wooden handle stuck in a mound of dark grave soil, blue light glowing out of the earth'),
  leichengift=('gift', 'a skeleton hand reaching up, dripping glowing violet poison from its bone fingers'),
  faulboden=('gift', 'cracked rotten earth with glowing violet poison bubbling out of the cracks, small mushrooms and bones'),
  massengrab=('trupp', 'three crooked old gravestones close together, ghostly light rising from the graves'),
  keinerliegt=('trupp', 'an old wooden coffin with six sides standing upright, open, ghostly blue light pouring out of it'),
  feinenadel=('blutung', 'one long silver sewing needle, red thread running through its eye, one drop of blood at the tip'),
  flickwerk=('schild', 'an old round shield covered with brown leather patches, sewn together with big red cross stitches, iron rim'),
  doppelnaht=('blutung', 'two parallel seams of thick red thread sewn into dark black leather, red cross stitches, close up'),
  kupferfaden=('blitz', 'an old wooden thread spool wound with shining copper wire, golden lightning crackling around the wire'),
  meisterschere=('blutung', 'one pair of huge ornate black iron tailor scissors, open blades crossing, sharp shining steel'),
  reisszahn=('treffer', 'one single huge curved wolf fang tooth on a leather cord, old ivory, fresh blood on its sharp tip'),
  trommelwirbel=('treffer', 'two wooden drumsticks blurred in fast motion above an old military snare drum, the drum skin vibrating, dust jumping off it'),
  gleichschritt=('trupp', 'three pairs of old black leather soldier boots marching in line, one step frozen in mid air, dust under the soles'),
  donnerfell=('blitz', 'an old military snare drum with tension rods, a golden lightning bolt striking the middle of the drum skin, cracks of light'),
  zugabe=('treffer', 'one single wooden drumstick bouncing off a drum skin, circular shockwave rings rising from the skin'),
  generalmarsch=('blitz', 'a huge old black war drum on a battlefield with a torn flag behind it, golden light bursting out of the drum'),
  korb=('heilung', 'an old woven wicker basket with a handle, red checkered cloth over it, a loaf of bread and a dark wine bottle inside'),
  vomweg=('treffer', 'three wild red poppy flowers growing beside a dark crooked forest path, moonlight, old black trees'),
  grossezaehne=('treffer', 'the wide open jaws of a huge black wolf seen from the front, long sharp teeth, black fur, saliva'),
  wolfsstunde=('treffer', 'the head of a huge grey wolf in front of a big full moon, glowing amber eyes, howling fog'),
  rachen=('treffer', 'side view profile of a gigantic black wolf head facing right, mouth wide open, snarling, long sharp white teeth, red tongue, thick black fur'))
def skizze(k, b):  # Grobe Formen für alles, was das Modell sonst falsch baut (Spaten, Sarg, Naht). Es übermalt sie, die Form bleibt
    from PIL import Image, ImageDraw, ImageFilter; import math, random; g = b.copy(); d = ImageDraw.Draw(g); R = random.Random(3); z = lambda p, w, c: d.line(p, fill=c, width=w, joint='curve')
    kreuz = lambda x, y, r, w, c=(225, 30, 35): (z([(x - r, y - r), (x + r, y + r)], w, c), z([(x + r, y - r), (x - r, y + r)], w, c))
    if k == 'straehne':
        for i in range(5):
            x, y, r = 320 + 120 * math.sin(i * 1.15 - .6), 640 - i * 125, 74 - i * 5; d.ellipse([x - r + 8, y - r * .8 + 6, x + r + 8, y + r * .8 + 6], fill=(90, 50, 10)); d.ellipse([x - r, y - r * .8, x + r, y + r * .8], fill=(205, 150, 45)); d.ellipse([x - r * .75, y - r * .58, x + r * .75, y + r * .58], outline=(120, 75, 15), width=6)
    elif k == 'russgewitter':
        z([(320, 420), (320, 900)], 26, (110, 70, 35))
        for i in range(150): a = math.pi * 2 * i / 150; r = 175 + R.random() * 35; z([(320, 370), (320 + r * math.cos(a), 370 + r * .8 * math.sin(a))], 4, R.choice([(28, 24, 22), (70, 58, 48), (12, 10, 10)]))
        d.ellipse([280, 335, 360, 405], fill=(125, 85, 45))
        for q in ([(120, 0), (190, 120), (150, 170), (250, 330)], [(540, 0), (470, 130), (515, 180), (400, 330)]): z(q, 10, (255, 215, 90))
    elif k == 'frischeerde':
        d.ellipse([60, 610, 580, 1050], fill=(38, 28, 24)); z([(320, 120), (320, 480)], 26, (125, 85, 50)); z([(250, 112), (390, 112)], 26, (125, 85, 50))
        d.polygon([(225, 450), (415, 450), (410, 640), (320, 730), (230, 640)], fill=(120, 130, 145)); d.polygon([(225, 450), (320, 450), (320, 730), (230, 640)], fill=(75, 84, 100)); d.ellipse([160, 640, 480, 800], fill=(45, 33, 28))
    elif k == 'keinerliegt':
        s = lambda m: [(320 - 90 * m, 440 - 330 * m), (320 + 90 * m, 440 - 330 * m), (320 + 165 * m, 440 - 170 * m), (320 + 100 * m, 440 + 330 * m), (320 - 100 * m, 440 + 330 * m), (320 - 165 * m, 440 - 170 * m)]
        d.polygon([(x + 95, y + 14) for x, y in s(1)], fill=(52, 34, 22)); d.polygon(s(1), fill=(105, 68, 40)); d.polygon(s(.84), fill=(120, 185, 255))
    elif k == 'feinenadel':
        d.polygon([(425, 110), (452, 122), (212, 700)], fill=(205, 212, 225)); z([(428, 150), (438, 126)], 7, (10, 10, 12)); z([(434, 138), (520, 190), (500, 330), (380, 350), (330, 470), (460, 560), (540, 700)], 9, (205, 20, 28)); d.ellipse([190, 690, 232, 750], fill=(190, 8, 14))
    elif k == 'flickwerk':
        d.ellipse([90, 150, 550, 610], fill=(70, 74, 82)); d.ellipse([112, 172, 528, 588], fill=(92, 58, 36))
        for p, c in (([(130, 330), (300, 190), (330, 380), (170, 470)], (128, 82, 48)), ([(330, 185), (480, 250), (510, 400), (345, 370)], (74, 46, 32)), ([(200, 480), (340, 390), (500, 420), (420, 560), (270, 570)], (112, 66, 40))): d.polygon(p, fill=c)
        for a, e in (((130, 460), (330, 385)), ((330, 385), (510, 410)), ((330, 385), (320, 190)), ((340, 390), (300, 570))):
            for i in range(7): u = (i + .5) / 7; kreuz(a[0] + (e[0] - a[0]) * u, a[1] + (e[1] - a[1]) * u, 13, 6)
    elif k == 'doppelnaht':
        d.polygon([(60, 60), (590, 20), (610, 800), (40, 850)], fill=(34, 27, 28))
        for x in (225, 415):
            z([(x - 20, 40), (x + 20, 840)], 8, (8, 6, 7))
            for i in range(9): kreuz(x - 20 + i * 5, 80 + i * 88, 34, 13)
    elif k == 'kupferfaden':
        d.rounded_rectangle([190, 200, 450, 640], 20, fill=(150, 78, 32))
        for i in range(24): z([(190, 215 + i * 18), (450, 222 + i * 18)], 7, R.choice([(235, 140, 65), (185, 95, 40), (110, 55, 22)]))
        for y in (170, 630): d.ellipse([140, y - 34, 500, y + 48], fill=(82, 52, 30)); d.ellipse([140, y - 44, 500, y + 32], fill=(128, 84, 48))
        z([(60, 80), (170, 260), (120, 330), (240, 430)], 9, (255, 220, 110)); z([(590, 120), (480, 300), (540, 380), (420, 520)], 9, (255, 220, 110))
    elif k == 'meisterschere':
        for v in (-1, 1): X = lambda x: 320 + v * x; d.polygon([(X(-150), 70), (X(-95), 90), (X(38), 520), (X(-12), 540)], fill=(150, 156, 170) if v > 0 else (98, 104, 118)); z([(X(8), 510), (X(80), 650)], 34, (50, 50, 58)); d.ellipse([min(X(40), X(190)), 630, max(X(40), X(190)), 810], outline=(58, 58, 66), width=30)
        d.ellipse([298, 490, 342, 534], fill=(190, 150, 80))
    else: return b, .88
    import numpy as np; r = np.random.default_rng(5); a = np.asarray(g.filter(ImageFilter.GaussianBlur(3)), np.float32)  # Glatte Flächen übernimmt das Modell glatt: Licht von oben links, Korn und Flecken davor
    fl = sum(np.asarray(Image.fromarray((r.random((H // n, W // n)) * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC), np.float32) / 255 - .5 for n in (60, 22, 8)); yy, xx = np.mgrid[0:H, 0:W]
    a = a * (1.15 - .75 * np.clip((xx / W + yy / H) / 1.6, 0, 1) + .75 * fl)[..., None] + r.normal(0, 13, (H, W, 1)); return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)), .8
W, H = 640, 912
if __name__ == '__main__':
    import numpy as np, torch; from PIL import Image; from diffusers import StableDiffusionXLImg2ImgPipeline, EulerDiscreteScheduler
    yy, xx = np.mgrid[0:H, 0:W]
    def grund(f, saat):  # Dunkel mit einem schwachen Schein in der Farbe der Karte: Sonst malt das Modell graue Studiowände
        r = np.random.default_rng(saat); d = np.exp(-(((xx - W / 2) / 190) ** 2 + ((yy - H * .42) / 260) ** 2)); b = d[..., None] * np.array(TON[f]) * 95 + 4 + r.normal(0, 3, (H, W, 1)); return Image.fromarray(np.clip(b, 0, 255).astype(np.uint8))
    torch.set_num_threads(4); p = StableDiffusionXLImg2ImgPipeline.from_pretrained(sys.argv[1], torch_dtype=torch.bfloat16, variant='fp16'); p.vae.to(torch.float32)
    p.load_lora_weights(sys.argv[2]); p.fuse_lora(); p.scheduler = EulerDiscreteScheduler.from_config(p.scheduler.config, timestep_spacing='trailing'); p.set_progress_bar_config(disable=True)
    for w in (sys.argv[4].split(',') if len(sys.argv) > 4 else K):
        k, _, s = w.partition(':'); s = int(s or 1); f, was = K[k]; t = time.time()
        if os.path.exists(f'{sys.argv[3]}/{k}_{s}.png'): continue
        with torch.no_grad():
            bild, st = skizze(k, grund(f, s)); x = p.image_processor.preprocess(bild); l0 = (p.vae.encode(x).latent_dist.mean * p.vae.config.scaling_factor).to(torch.bfloat16)
            l = p(was + STIL % F[f], image=l0, strength=st, num_inference_steps=8, guidance_scale=0, generator=torch.Generator().manual_seed(s), output_type='latent').images.to(torch.float32)
            b = p.vae.decode(l / p.vae.config.scaling_factor).sample
        p.image_processor.postprocess(b)[0].save(f'{sys.argv[3]}/{k}_{s}.png'); print(k, s, round(time.time() - t), flush=True)
