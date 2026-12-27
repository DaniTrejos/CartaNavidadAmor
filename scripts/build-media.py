#!/usr/bin/env python3
"""Generate optimized web thumbnails, display images, H.264 video copies,
and a JSON/JS manifest from the `fotos/` folder without modifying originals.
"""
import json
import os
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FOTOS_DIR = os.path.join(ROOT, "fotos")
ASSETS_DIR = os.path.join(ROOT, "assets")
THUMBS_DIR = os.path.join(ASSETS_DIR, "thumbs")
DISPLAY_DIR = os.path.join(ASSETS_DIR, "display")
VIDEOS_DIR = os.path.join(ASSETS_DIR, "videos")
MANIFEST_JS = os.path.join(ROOT, "js", "memories-data.js")

IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".webp"}
VIDEO_EXTS = {".mp4", ".mov", ".m4v"}

MONTHS_ES = {
    1: "enero",
    2: "febrero",
    3: "marzo",
    4: "abril",
    5: "mayo",
    6: "junio",
    7: "julio",
    8: "agosto",
    9: "septiembre",
    10: "octubre",
    11: "noviembre",
    12: "diciembre",
}

def extract_date_label(filename):
    # Matches IMG-20240228-..., IMG_20240806_..., PXL_20241003_...
    m = re.search(r"(?:IMG|PXL)[-_](\d{4})(\d{2})(\d{2})", filename, re.IGNORECASE)
    if not m:
        return None, None
    y, mo, d = int(m.group(1)), int(m.group(2)), int(m.group(3))
    if 2000 <= y <= 2030 and 1 <= mo <= 12 and 1 <= d <= 31:
        iso = f"{y:04d}-{mo:02d}-{d:02d}"
        label = f"{d} de {MONTHS_ES[mo]} de {y}"
        return iso, label
    return None, None

def slugify(name, idx):
    return f"recuerdo-{idx:02d}"

def ffprobe_video(path):
    cmd = [
        "ffprobe", "-v", "error", "-select_streams", "v:0",
        "-show_entries", "stream=codec_name,width,height,duration",
        "-of", "json", path,
    ]
    raw = subprocess.check_output(cmd, text=True)
    data = json.loads(raw)
    stream = data["streams"][0]
    return (
        stream.get("codec_name", ""),
        int(stream.get("width", 720)),
        int(stream.get("height", 1280)),
        float(stream.get("duration", 0.0) or 0.0),
    )

def ffprobe_image_dims(path):
    cmd = [
        "ffprobe", "-v", "error", "-select_streams", "v:0",
        "-show_entries", "stream=width,height",
        "-of", "json", path,
    ]
    try:
        raw = subprocess.check_output(cmd, text=True)
        stream = json.loads(raw)["streams"][0]
        return int(stream["width"]), int(stream["height"])
    except Exception:
        return 1000, 1000

def run_ffmpeg(args):
    subprocess.run(
        ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error"] + args,
        check=True,
    )

def process_image(src, thumb_dst, display_dst):
    # Square 512x512 crop focused slightly toward upper-center so faces aren't cut off
    vf_thumb = "crop='min(iw,ih)':'min(iw,ih)':'(iw-min(iw,ih))/2':'(ih-min(iw,ih))*0.28',scale=512:512:flags=lanczos"
    if not os.path.exists(thumb_dst):
        run_ffmpeg(["-i", src, "-vf", vf_thumb, "-q:v", "3", "-map_metadata", "-1", thumb_dst])

    # Display image max 1280px preserving orientation & aspect ratio
    vf_display = "scale='min(1280,iw)':'min(1280,ih)':force_original_aspect_ratio=decrease:flags=lanczos"
    if not os.path.exists(display_dst):
        run_ffmpeg(["-i", src, "-vf", vf_display, "-q:v", "3", "-map_metadata", "-1", display_dst])

def process_video(src, thumb_dst, video_dst):
    codec, w, h, duration = ffprobe_video(src)
    seek_t = min(max(duration * 0.25, 0.2), max(duration - 0.1, 0.0))

    # Extract 512x512 poster thumbnail for the 3D ornament
    vf_thumb = "crop='min(iw,ih)':'min(iw,ih)':'(iw-min(iw,ih))/2':'(ih-min(iw,ih))*0.28',scale=512:512:flags=lanczos"
    if not os.path.exists(thumb_dst):
        run_ffmpeg(["-ss", f"{seek_t:.2f}", "-i", src, "-frames:v", "1", "-vf", vf_thumb, "-q:v", "3", thumb_dst])

    # Extract full-aspect poster image as fallback / loading frame
    poster_dst = thumb_dst.replace("_thumb.jpg", "_poster.jpg")
    if not os.path.exists(poster_dst):
        run_ffmpeg(["-ss", f"{seek_t:.2f}", "-i", src, "-frames:v", "1", "-q:v", "3", poster_dst])

    # Always write H.264 + AAC yuv420p MP4 with faststart so every browser plays it reliably
    if not os.path.exists(video_dst):
        run_ffmpeg([
            "-i", src,
            "-c:v", "libx264", "-preset", "medium", "-crf", "23",
            "-pix_fmt", "yuv420p",
            "-vf", "scale='min(960,iw)':-2",
            "-c:a", "aac", "-b:a", "128k",
            "-movflags", "+faststart",
            video_dst,
        ])
    return w, h, duration, poster_dst

def main():
    os.makedirs(THUMBS_DIR, exist_ok=True)
    os.makedirs(DISPLAY_DIR, exist_ok=True)
    os.makedirs(VIDEOS_DIR, exist_ok=True)
    os.makedirs(os.path.dirname(MANIFEST_JS), exist_ok=True)

    entries = []
    for fname in sorted(os.listdir(FOTOS_DIR)):
        if fname.startswith("."):
            continue
        ext = os.path.splitext(fname)[1].lower()
        if ext in IMAGE_EXTS:
            entries.append(("image", fname))
        elif ext in VIDEO_EXTS:
            entries.append(("video", fname))

    # Sort: dated items chronologically, undated gently interspersed later
    dated = []
    undated = []
    for kind, fname in entries:
        iso, label = extract_date_label(fname)
        if iso:
            dated.append((iso, label, kind, fname))
        else:
            undated.append((None, None, kind, fname))
    dated.sort(key=lambda x: (x[0], x[3]))
    ordered = dated + undated

    manifest = []
    for idx, (iso, date_label, kind, fname) in enumerate(ordered, start=1):
        src = os.path.join(FOTOS_DIR, fname)
        slug = slugify(fname, idx)
        thumb_name = f"{slug}_thumb.jpg"
        thumb_dst = os.path.join(THUMBS_DIR, thumb_name)

        if kind == "image":
            disp_name = f"{slug}_display.jpg"
            disp_dst = os.path.join(DISPLAY_DIR, disp_name)
            process_image(src, thumb_dst, disp_dst)
            dw, dh = ffprobe_image_dims(disp_dst)
            manifest.append({
                "id": idx,
                "slug": slug,
                "type": "image",
                "file": fname,
                "thumb": f"assets/thumbs/{thumb_name}",
                "src": f"assets/display/{disp_name}",
                "original": f"fotos/{fname}",
                "width": dw,
                "height": dh,
                "dateIso": iso,
                "dateLabel": date_label,
            })
        else:
            vid_name = f"{slug}.mp4"
            vid_dst = os.path.join(VIDEOS_DIR, vid_name)
            vw, vh, dur, poster_dst = process_video(src, thumb_dst, vid_dst)
            manifest.append({
                "id": idx,
                "slug": slug,
                "type": "video",
                "file": fname,
                "thumb": f"assets/thumbs/{thumb_name}",
                "poster": f"assets/thumbs/{os.path.basename(poster_dst)}",
                "src": f"assets/videos/{vid_name}",
                "original": f"fotos/{fname}",
                "width": vw,
                "height": vh,
                "duration": round(dur, 1),
                "dateIso": iso,
                "dateLabel": date_label,
            })
        print(f"[{idx:02d}/{len(ordered):02d}] {kind:5s} -> {slug} ({fname})")

    # Make sure generated files are world-readable
    for root_dir in (THUMBS_DIR, DISPLAY_DIR, VIDEOS_DIR):
        for fn in os.listdir(root_dir):
            os.chmod(os.path.join(root_dir, fn), 0o644)

    js_content = (
        "// Generado automáticamente desde la carpeta fotos/ por scripts/build-media.py\n"
        f"window.MEMORIES_MANIFEST = {json.dumps(manifest, ensure_ascii=False, indent=2)};\n"
    )
    with open(MANIFEST_JS, "w", encoding="utf-8") as f:
        f.write(js_content)

    print(f"Done! {len(manifest)} memories written to {MANIFEST_JS}")

if __name__ == "__main__":
    sys.exit(main())
