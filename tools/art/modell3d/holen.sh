# WERK=<ordner> bash holen.sh   (Python-Pakete siehe LIES.md)
set -e; mkdir -p $WERK/gewichte; [ -d $WERK/repo ] || { git clone -q https://github.com/VAST-AI-Research/TripoSG $WERK/repo; git -C $WERK/repo checkout -q a2fce33522cebc080247ad35ab811aeeedc19581; }
cd $WERK/gewichte; R=2c1c516d22d58db486a058d98d31bb6177344e06; U=https://huggingface.co/VAST-AI/TripoSG/resolve/$R
f() { mkdir -p $(dirname $1); curl -fsSL --retry 4 -C - -o $1 $U/$1; h=$(curl -sSI $U/$1 | tr -d '\r"' | awk 'tolower($1)=="x-linked-etag:"{print $2}'); [ -z "$h" ] || { [ "$(sha256sum $1 | cut -c1-64)" = "$h" ] && echo "ok $1" || echo "FALSCH $1"; }; }
for x in feature_extractor_dinov2/preprocessor_config.json image_encoder_dinov2/config.json model_index.json scheduler/scheduler_config.json transformer/config.json vae/config.json; do f $x; done
f vae/diffusion_pytorch_model.safetensors & f image_encoder_dinov2/model.safetensors & f transformer/diffusion_pytorch_model.safetensors & wait; ls -laR . | grep safetensors
