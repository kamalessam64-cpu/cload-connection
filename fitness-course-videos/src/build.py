"""Build narrated slide videos for each module.

Pipeline per scene: HTML slide -> PNG (Playwright) ; narration -> WAV (Piper) ;
PNG + WAV -> MP4 segment (ffmpeg). Segments are concatenated per module and an SRT is written.
Usage: python3 build.py VOICE_MODEL OUT_DIR [module_index ...]
"""
import html, json, os, subprocess, sys, wave
from content import MODULES

VOICE, OUT = sys.argv[1], sys.argv[2]
ONLY = [int(a) for a in sys.argv[3:]]
os.makedirs(OUT, exist_ok=True)
e = html.escape

CSS = """
@import url('https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700;800&family=Source+Sans+3:wght@400;600;700&family=JetBrains+Mono:wght@500&display=swap');
*{box-sizing:border-box;margin:0}
body{width:1920px;height:1080px;overflow:hidden;font-family:'Source Sans 3',sans-serif;color:#16212C;background:#F3F5F7;position:relative}
.top{position:absolute;top:0;left:0;right:0;height:14px;background:linear-gradient(90deg,#1F5FAD 0 70%,#C8502A 70%)}
.brand{position:absolute;left:120px;bottom:56px;font-family:'JetBrains Mono',monospace;font-size:22px;letter-spacing:.12em;text-transform:uppercase;color:#5A6878}
.pos{position:absolute;right:120px;bottom:56px;font-family:'JetBrains Mono',monospace;font-size:22px;color:#5A6878}
.eyebrow{font-family:'JetBrains Mono',monospace;font-size:28px;letter-spacing:.1em;text-transform:uppercase;color:#C8502A}
h1,h2{font-family:'Barlow Condensed',sans-serif;text-transform:uppercase;line-height:1}
.pad{position:absolute;left:120px;right:120px;top:120px}
ul{list-style:none;padding:0;margin-top:56px;display:grid;gap:30px}
li{font-size:44px;line-height:1.25;padding-left:56px;position:relative}
li:before{content:'';position:absolute;left:0;top:18px;width:26px;height:12px;background:#1F5FAD}
.dark{background:#0F1E33;color:#EEF3F8}
.dark .brand,.dark .pos{color:#8FA3BA}
.big{font-size:240px;font-weight:800;color:#7FAAF0}
"""

def page(body, cls="", pos=""):
    return f"<html><head><meta charset='utf-8'><style>{CSS}</style></head><body class='{cls}'><div class='top'></div>{body}<div class='brand'>Fitness Manager's Playbook</div><div class='pos'>{e(pos)}</div></body></html>"

def scenes(m, idx):
    label = f"Module {m['n']}" if m["n"] != "C" else "Capstone"
    S = []
    S.append((page(f"""<div class='pad' style='top:200px'><div class='eyebrow'>{label}</div>
      <h1 style='font-size:150px;font-weight:800;margin-top:30px;max-width:1500px'>{e(m['title'])}</h1>
      <p style='font-size:46px;color:#8FA3BA;margin-top:40px;max-width:1400px'>{e(m['sub'])}</p></div>""", "dark", label), m["intro"]))
    S.append((page(f"""<div class='pad'><div class='eyebrow'>What's new in 2026</div>
      <h2 style='font-size:100px;margin-top:24px'>The landscape has shifted</h2>
      <ul>{''.join(f'<li>{e(x)}</li>' for x in m['new'])}</ul></div>""", "", label), m["new_say"]))
    n = len(m["lessons"])
    for j, l in enumerate(m["lessons"], 1):
        num = f"{m['n']}.{j}"
        S.append((page(f"""<div class='pad'><div class='eyebrow'>Lesson {num}</div>
          <h2 style='font-size:96px;margin-top:24px;max-width:1650px'>{e(l['t'])}</h2>
          <ul>{''.join(f'<li>{e(x)}</li>' for x in l['points'])}</ul></div>""", "", f"{label} · Lesson {j} of {n}"), l["say"]))
        S.append((page(f"""<div class='pad' style='top:260px'><div class='eyebrow' style='color:#F08A64'>Apply it · Lesson {num}</div>
          <h2 style='font-size:110px;margin-top:30px;color:#fff'>Your task</h2>
          <p style='font-size:56px;line-height:1.3;margin-top:40px;max-width:1550px'>{e(l['task'])}</p></div>""", "dark", f"{label} · Lesson {j} of {n}"),
          "Your task for this lesson. " + l["task"]))
    for k, (q, a, why) in enumerate(m["quiz"], 1):
        S.append((page(f"""<div class='pad' style='top:260px'><div class='eyebrow'>Quick check · Question {k}</div>
          <h2 style='font-size:96px;margin-top:30px;max-width:1650px;text-transform:none'>{e(q)}</h2>
          <p style='font-size:40px;color:#5A6878;margin-top:50px'>Pause and answer before the reveal.</p></div>""", "", label),
          f"Quick check. Question {k}. {q.replace('…', ' blank.')} Pause the video and think about your answer.", 2.5))
        S.append((page(f"""<div class='pad' style='top:260px'><div class='eyebrow' style='color:#2E7D4F'>Answer · Question {k}</div>
          <h2 style='font-size:110px;margin-top:30px;color:#2E7D4F;text-transform:none'>{e(a)}</h2>
          <p style='font-size:50px;line-height:1.3;margin-top:40px;max-width:1550px'>{e(why)}</p></div>""", "", label),
          f"The answer: {a.replace(':', ' to ')}. {why}"))
    nxt = MODULES[idx + 1]["title"] if idx + 1 < len(MODULES) else None
    end_say = (f"That completes {label.lower()}. Do the three tasks this week before moving on. Next up: {nxt}." if nxt
               else "That completes the course. Keep reviewing your twelve key numbers every month, and keep learning.")
    S.append((page(f"""<div class='pad' style='top:300px'><div class='eyebrow' style='color:#F08A64'>{label} complete</div>
      <h1 style='font-size:130px;margin-top:30px;max-width:1600px'>{'Next: ' + e(nxt) if nxt else 'Course complete'}</h1>
      <p style='font-size:46px;color:#8FA3BA;margin-top:40px'>Do this module's {len(m['lessons'])} tasks before moving on.</p></div>""", "dark", label), end_say))
    return S

def run(cmd):
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

def tts(text, path):
    subprocess.run([sys.executable, "-m", "piper", "-m", VOICE, "-f", path, "--sentence-silence", "0.35", "--length-scale", "1.05"],
                   input=text.encode(), check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    with wave.open(path) as w:
        return w.getnframes() / w.getframerate()

def ts(t):
    h, r = divmod(t, 3600); m_, s = divmod(r, 60)
    return f"{int(h):02}:{int(m_):02}:{int(s):02},{int((s % 1) * 1000):03}"

def build(idx):
    m = MODULES[idx]
    slug = f"{idx+1:02d}-" + "".join(c if c.isalnum() else "-" for c in m["title"].lower()).strip("-").replace("--", "-")
    work = os.path.join(OUT, "work", slug); os.makedirs(work, exist_ok=True)
    segs, srt, t = [], [], 0.0
    S = scenes(m, idx)
    files = []
    for i, sc in enumerate(S):
        f = os.path.abspath(f"{work}/s{i:02}.html"); open(f, "w").write(sc[0]); files.append(f)
    subprocess.run(["node", os.path.join(os.path.dirname(os.path.abspath(__file__)), "shoot.js"), *files], check=True)
    for i, sc in enumerate(S):
        htm, say = sc[0], sc[1]
        hold = sc[2] if len(sc) > 2 else 0
        png = f"{work}/s{i:02}.png"
        wav = f"{work}/s{i:02}.wav"; dur = tts(say, wav)
        total = 0.6 + dur + 0.9 + hold
        seg = f"{work}/s{i:02}.mp4"
        run(["ffmpeg", "-y", "-loop", "1", "-framerate", "25", "-i", png, "-i", wav,
             "-filter_complex", f"[1:a]adelay=600|600,apad=whole_dur={total:.3f},aresample=48000[a];[0:v]scale=1920:1080,format=yuv420p,fade=t=in:st=0:d=0.4,fade=t=out:st={total-0.4:.3f}:d=0.4[v]",
             "-map", "[v]", "-map", "[a]", "-t", f"{total:.3f}", "-c:v", "libx264", "-preset", "medium", "-tune", "stillimage", "-crf", "20",
             "-c:a", "aac", "-b:a", "160k", "-ac", "2", seg])
        segs.append(seg)
        # subtitles: split narration into ~2-sentence cues spread across the spoken duration
        import re
        sents = [s for s in re.split(r"(?<=[.!?])\s+", say.strip()) if s]
        chars = sum(len(s) for s in sents) or 1; c0 = t + 0.6
        for s in sents:
            d = dur * len(s) / chars
            srt.append((c0, c0 + d, s)); c0 += d
        t += total
    lst = f"{work}/list.txt"
    open(lst, "w").write("".join(f"file '{os.path.abspath(s)}'\n" for s in segs))
    out = os.path.join(OUT, slug + ".mp4")
    run(["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", "-movflags", "+faststart", out])
    with open(os.path.join(OUT, slug + ".srt"), "w") as f:
        for n, (a, b, s) in enumerate(srt, 1):
            f.write(f"{n}\n{ts(a)} --> {ts(b)}\n{s}\n\n")
    # thumbnail = title slide
    run(["cp", f"{work}/s00.png", os.path.join(OUT, slug + "-thumb.png")])
    print(json.dumps({"video": out, "minutes": round(t / 60, 1)}), flush=True)

for i in (ONLY or range(len(MODULES))):
    build(i)
