# Promo sting — "Pull over somewhere wild."

An 8-second animated logo sting built from Wishwas's original Caravan Tribe animation: the same hand-drawn motorhome and hand-lettered wordmark, and the same idea of the name appearing as the van drives past. It is restaged in the Padav design direction.

**Exports** (`exports/`, not in git): 16:9 1920×1080, 9:16 1080×1920 (Reels, Shorts, Stories, WhatsApp Status), 1:1 1080×1080 (feed). H.264 at 30 fps, AAC stereo at −16 LUFS. Plus end-frame stills and transparent brand assets.

**Rebuild:** serve this folder (`python3 -m http.server 8130`), then run `python3 audio.py` and `python3 render.py land|vert|sq` (needs Playwright), and encode with ffmpeg:

    ffmpeg -framerate 30 -i frames_land/%04d.png -i sting.wav -c:v libx264 -crf 20 -pix_fmt yuv420p -c:a aac -b:a 192k -af loudnorm=I=-16:TP=-1.5 -shortest out.mp4

`promo.html?f=land&t=4.5` previews any format at any second. Copy and timing live in `setT()`; colours follow `assets/css/padav.css`.
