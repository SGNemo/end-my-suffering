"""Querbilder aus Text (1344×768) mit demselben Modell wie heldenkarten.py: python quer.py <modellordner> <lora.safetensors> <ziel> name:saat,…
Platzhalter für Rotkappe (Ende der Geschichte, zwei Bilder zum Build Jagd), bis die Bilder des Auftraggebers da sind."""
import sys, time
K = dict(
  ende_rot='outside of a small old timber cottage in a dark birch forest at night, front view of the wooden wall, half open wooden door in the middle with warm orange firelight streaming out onto the stone doorstep, wicker basket with red cloth standing on the doorstep, cold blue moonlight, dark fairy tale, low key cinematic photograph, detailed',
  jagd='huge grey wolf with glowing amber eyes stepping out of black forest fog between birch trunks at night, a red cloak lying torn in front of it on the ground, dark fairy tale, low key cinematic photograph, amber rim light, detailed',
  jagd_gross='close up of the open jaws of a huge grey wolf, long white fangs, glowing amber eyes, breath steaming in cold night air, forest darkness behind, low key cinematic photograph, amber rim light, detailed')
import torch; from diffusers import StableDiffusionXLPipeline, EulerDiscreteScheduler
torch.set_num_threads(4); p = StableDiffusionXLPipeline.from_pretrained(sys.argv[1], torch_dtype=torch.bfloat16, variant='fp16'); p.vae.to(torch.float32)
p.load_lora_weights(sys.argv[2]); p.fuse_lora(); p.scheduler = EulerDiscreteScheduler.from_config(p.scheduler.config, timestep_spacing='trailing'); p.set_progress_bar_config(disable=True)
for w in sys.argv[4].split(','):
    k, _, s = w.partition(':'); t = time.time()
    with torch.no_grad():
        l = p(K[k], width=1344, height=768, num_inference_steps=8, guidance_scale=0, generator=torch.Generator().manual_seed(int(s or 1)), output_type='latent').images.to(torch.float32)
        b = p.vae.decode(l / p.vae.config.scaling_factor).sample
    p.image_processor.postprocess(b)[0].save(f'{sys.argv[3]}/{k}_{s or 1}.png'); print(k, s, round(time.time() - t), flush=True)
