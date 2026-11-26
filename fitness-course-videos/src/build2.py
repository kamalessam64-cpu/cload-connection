"""Version 2: deeper voice, burned-in captions, icons, animated diagrams.

Each scene's narration is synthesised sentence by sentence (Piper), so on-screen reveals and
captions change exactly when each sentence starts. Frames are rendered with Playwright (shoot.js).
Usage: python3 build2.py VOICE_MODEL ICON_DIR OUT_DIR [module_index ...]
"""
import html, io, json, math, os, re, subprocess, sys, wave
from piper import PiperVoice
from piper.config import SynthesisConfig
from content import MODULES
from vis import VIS, MODULE_ICON

VOICE, ICONS, OUT = sys.argv[1:4]
ONLY = [int(a) for a in sys.argv[4:]]
HERE = os.path.dirname(os.path.abspath(__file__))
os.makedirs(OUT, exist_ok=True)
e = html.escape
voice = PiperVoice.load(VOICE)
SYN = SynthesisConfig(length_scale=1.1, noise_scale=0.6, noise_w_scale=0.7)
RATE = voice.config.sample_rate

CAPTION_FIX = [("G L P one", "GLP-1"), ("A C S M", "ACSM"), ("C P R", "CPR"), ("L E D", "LED"), ("C V", "CV"),
               ("A I", "AI"), ("twenty twenty six", "2026"), ("one hundred and fifty to three hundred", "150–300"),
               ("thirty, sixty, ninety", "30-60-90")]

def icon(name, size=48, color="currentColor"):
    p = os.path.join(ICONS, name + ".svg")
    if not os.path.exists(p):
        p = os.path.join(ICONS, "circle.svg")
    s = open(p).read()
    s = re.sub(r'width="\d+"', f'width="{size}"', s, count=1)
    s = re.sub(r'height="\d+"', f'height="{size}"', s, count=1)
    s = s.replace('stroke="currentColor"', f'stroke="{color}"').replace('stroke-width="2"', 'stroke-width="1.75"')
    return re.sub(r"<!--.*?-->", "", s, flags=re.S)

CSS = """
@import url('https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700;800&family=Source+Sans+3:wght@400;600;700&family=JetBrains+Mono:wght@500&display=swap');
*{box-sizing:border-box;margin:0}
body{width:1920px;height:1080px;overflow:hidden;font-family:'Source Sans 3',sans-serif;color:#16212C;background:#F3F5F7;position:relative}
.top{position:absolute;top:0;left:0;right:0;height:12px;background:linear-gradient(90deg,#1F5FAD 0 70%,#C8502A 70%)}
.brand{position:absolute;right:100px;top:44px;font-family:'JetBrains Mono',monospace;font-size:20px;letter-spacing:.12em;text-transform:uppercase;color:#7C8A99}
.eyebrow{font-family:'JetBrains Mono',monospace;font-size:26px;letter-spacing:.1em;text-transform:uppercase;color:#C8502A}
h1,h2{font-family:'Barlow Condensed',sans-serif;text-transform:uppercase;line-height:1.02}
.cap{position:absolute;left:0;right:0;bottom:0;min-height:150px;display:flex;align-items:center;justify-content:center;padding:22px 160px 30px;background:rgba(10,20,34,.92);color:#fff;font-size:38px;line-height:1.3;text-align:center;font-weight:600}
.cap:empty{display:none}
.dark{background:#0F1E33;color:#EEF3F8}
.split{position:absolute;left:100px;right:100px;top:96px;bottom:180px;display:grid;grid-template-columns:1fr 820px;gap:70px}
.left h2{font-size:82px;margin-top:18px}
ul.pts{list-style:none;padding:0;margin-top:40px;display:grid;gap:22px}
ul.pts li{font-size:35px;line-height:1.25;padding-left:46px;position:relative;transition:none}
ul.pts li:before{content:'';position:absolute;left:0;top:15px;width:22px;height:10px;background:#1F5FAD}
.off{opacity:.16}
.cur{color:#1F5FAD;font-weight:700}
.panel{background:#fff;border:1px solid #D9DFE6;border-radius:18px;padding:36px;display:flex;flex-direction:column;justify-content:center;gap:18px;box-shadow:0 10px 40px rgba(22,33,44,.06)}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:18px}
.card{display:flex;gap:18px;align-items:center;padding:16px 18px;border-radius:12px;background:#F3F5F7}
.ic{flex:none;width:76px;height:76px;border-radius:14px;background:#E4ECF8;color:#1F5FAD;display:flex;align-items:center;justify-content:center}
.card b{display:block;font-size:29px;line-height:1.1}
.card span{font-size:22px;color:#5A6878}
.flow{display:grid;gap:0}
.step{display:grid;grid-template-columns:84px 1fr;gap:22px;align-items:center;position:relative;padding:8px 0}
.step .ic{width:84px;height:84px;border-radius:50%;background:#1F5FAD;color:#fff}
.step:not(:last-child):after{content:'';position:absolute;left:41px;top:92px;height:calc(100% - 84px);width:3px;background:#C9D6EA}
.step b{font-size:32px;display:block;line-height:1.1}
.step span{font-size:23px;color:#5A6878}
.fun{display:grid;gap:14px}
.fbar{white-space:nowrap;height:88px;border-radius:10px;background:#1F5FAD;color:#fff;display:flex;align-items:center;justify-content:space-between;padding:0 26px;font-size:30px;font-weight:700;margin:0 auto}
.fbar i{font-style:normal;font-family:'JetBrains Mono',monospace;font-size:20px;opacity:.85;font-weight:500}
.frow{display:grid;grid-template-columns:200px 1fr;gap:20px;align-items:center;padding:18px 0;border-bottom:1px solid #E5EAF0}
.frow .k{font-family:'Barlow Condensed';font-size:40px;font-weight:700;color:#C8502A;text-transform:uppercase}
.frow .v{font-family:'JetBrains Mono',monospace;font-size:29px}
.stat{padding:14px 0;border-bottom:1px solid #E5EAF0}
.stat b{font-family:'Barlow Condensed';font-size:96px;line-height:1;color:#1F5FAD;font-weight:800}
.stat span{display:block;font-size:30px;color:#3A4756;margin-top:4px}
.cmp{display:grid;grid-template-columns:1fr 1fr;gap:20px}
.cmp>div{background:#F3F5F7;border-radius:14px;padding:26px}
.cmp h3{font-family:'Barlow Condensed';font-size:46px;text-transform:uppercase;color:#1F5FAD;margin-bottom:14px}
.cmp>div:last-child h3{color:#C8502A}
.cmp p{font-size:28px;line-height:1.25;padding:10px 0;border-top:1px solid #DDE3EA}
.tiers{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;align-items:end}
.tier{background:#F3F5F7;border-radius:14px;padding:28px 18px;text-align:center}
.tier.mid{background:#1F5FAD;color:#fff;padding:46px 18px}
.tier b{font-family:'Barlow Condensed';font-size:36px;text-transform:uppercase;display:block}
.tier strong{font-family:'Barlow Condensed';font-size:84px;display:block;line-height:1.1}
.tier span{font-size:23px;opacity:.8}
.bigq{width:300px;height:300px;border-radius:50%;display:flex;align-items:center;justify-content:center}
"""

def page(body, cls="", caption=""):
    return (f"<html><head><meta charset='utf-8'><style>{CSS}</style></head><body class='{cls}'><div class='top'></div>"
            f"<div class='brand'>Fitness Manager's Playbook</div>{body}<div class='cap'>{e(caption)}</div></body></html>")

def vis_html(kind, data, frac):
    def on(i, n): return "" if i < math.ceil(frac * n - 1e-9) else " off"
    if kind == "grid":
        n = len(data); cols = "1fr 1fr"
        cards = "".join(f"<div class='card{on(i,n)}'><div class='ic'>{icon(ic,40)}</div><div><b>{e(l)}</b>{f'<span>{e(s)}</span>' if s else ''}</div></div>"
                        for i, (ic, l, s) in enumerate(data))
        return f"<div class='grid' style='grid-template-columns:{cols}'>{cards}</div>"
    if kind == "flow":
        n = len(data)
        return "<div class='flow'>" + "".join(
            f"<div class='step{on(i,n)}'><div class='ic'>{icon(ic,40,'#fff')}</div><div><b>{e(l)}</b>{f'<span>{e(s)}</span>' if s else ''}</div></div>"
            for i, (ic, l, s) in enumerate(data)) + "</div>"
    if kind == "funnel":
        n = len(data); top = data[0][1]; out = []
        for i, (l, v) in enumerate(data):
            conv = "" if i == 0 else f"<i>{round(100*v/data[i-1][1])}%</i>"
            out.append(f"<div class='fbar{on(i,n)}' style='width:{62+38*v/top:.0f}%'><span>{e(l)} · {v}</span>{conv}</div>")
        return "<div class='fun'>" + "".join(out) + "</div><div style='font-size:22px;color:#5A6878;text-align:center'>Example month</div>"
    if kind == "formula":
        n = len(data)
        return "".join(f"<div class='frow{on(i,n)}'><div class='k'>{e(k)}</div><div class='v'>{e(v)}</div></div>" for i, (k, v) in enumerate(data)) + \
               "<div style='font-size:22px;color:#5A6878'>Example: £45 fee, £8 extra spend, 60% margin, 4% churn, £90 to acquire</div>"
    if kind == "stats":
        n = len(data)
        return "".join(f"<div class='stat{on(i,n)}'><b>{e(v)}</b><span>{e(l)}</span></div>" for i, (v, l) in enumerate(data))
    if kind == "compare":
        (lt, li), (rt, ri) = data
        return (f"<div class='cmp'><div class='{'' if frac>0 else 'off'}'><h3>{e(lt)}</h3>{''.join(f'<p>{e(x)}</p>' for x in li)}</div>"
                f"<div class='{'' if frac>=0.5 else 'off'}'><h3>{e(rt)}</h3>{''.join(f'<p>{e(x)}</p>' for x in ri)}</div></div>")
    if kind == "tiers":
        n = len(data)
        return "<div class='tiers'>" + "".join(
            f"<div class='tier{' mid' if i==1 else ''}{on(i,n)}'><b>{e(a)}</b><strong>{e(p)}</strong><span>{e(f)}</span></div>"
            for i, (a, p, f) in enumerate(data)) + "</div><div style='font-size:22px;color:#5A6878;text-align:center'>Example price ladder, per month</div>"
    if kind == "breakeven":
        st = math.ceil(frac * 4 - 1e-9)
        X = lambda m: 90 + m / 1600 * 620
        Y = lambda v: 470 - v / 90000 * 420
        cost = f"M{X(0)},{Y(42000)} L{X(1600)},{Y(42000+1600*8)}"
        rev = f"M{X(0)},{Y(0)} L{X(1600)},{Y(1600*53)}"
        be = 42000 / (53 - 8)
        svg = [f"<svg viewBox='0 0 760 560' width='748'>",
               f"<line x1='90' y1='470' x2='720' y2='470' stroke='#9AA7B5' stroke-width='2'/><line x1='90' y1='40' x2='90' y2='470' stroke='#9AA7B5' stroke-width='2'/>",
               f"<text x='405' y='520' font-size='24' fill='#5A6878' text-anchor='middle' font-family='Source Sans 3'>Active members</text>",
               f"<text x='30' y='255' font-size='24' fill='#5A6878' text-anchor='middle' transform='rotate(-90 30 255)' font-family='Source Sans 3'>£ per month</text>"]
        for m in (0, 400, 800, 1200, 1600):
            svg.append(f"<text x='{X(m)}' y='498' font-size='20' fill='#5A6878' text-anchor='middle' font-family='JetBrains Mono'>{m}</text>")
        if st >= 2: svg.append(f"<path d='{cost}' stroke='#C8502A' stroke-width='6' fill='none'/><text x='{X(0)+14}' y='{Y(42000)-18}' font-size='26' fill='#C8502A' text-anchor='start' font-family='Source Sans 3' font-weight='700'>Costs (mostly fixed)</text>")
        if st >= 1: svg.append(f"<path d='{rev}' stroke='#1F5FAD' stroke-width='6' fill='none'/><text x='{X(1520)}' y='{Y(1600*53)-16}' font-size='26' fill='#1F5FAD' text-anchor='end' font-family='Source Sans 3' font-weight='700'>Revenue</text>")
        if st >= 3: svg.append(f"<line x1='{X(be)}' y1='{Y(0)}' x2='{X(be)}' y2='{Y(be*53)}' stroke='#16212C' stroke-dasharray='8 8' stroke-width='3'/><circle cx='{X(be)}' cy='{Y(be*53)}' r='12' fill='#16212C'/><text x='{X(be)-18}' y='{Y(be*53)-22}' font-size='26' fill='#16212C' text-anchor='end' font-family='Source Sans 3' font-weight='700'>Break-even ≈ {round(be,-1):.0f} members</text>")
        if st >= 4: svg.append(f"<path d='M{X(be)},{Y(be*53)} L{X(1600)},{Y(1600*53)} L{X(1600)},{Y(42000+1600*8)} Z' fill='#2E7D4F' opacity='.18'/><text x='{X(1450)}' y='{Y(70000)}' font-size='28' fill='#2E7D4F' text-anchor='middle' font-family='Source Sans 3' font-weight='700'>Profit</text>")
        svg.append("</svg>")
        return "".join(svg)
    return ""

def split_sentences(t):
    return [s for s in re.split(r"(?<=[.!?])\s+", t.strip()) if s]

def cap(s):
    for a, b in CAPTION_FIX:
        s = s.replace(a, b)
    return s

def words(s):
    return set(w for w in re.findall(r"[a-z0-9]+", s.lower()) if len(w) > 3)

def beats_for(sents, points):
    """Beat (number of revealed points) at each sentence: keyword matching, never behind a linear pace."""
    N, b, out = len(points), 0, []
    pw = [words(p) for p in points]
    m = len(sents)
    for i, s in enumerate(sents):
        sw = words(s)
        for j in range(b, N):
            if len(sw & pw[j]) >= 2 or (len(pw[j]) <= 3 and len(sw & pw[j]) >= 1):
                b = j + 1
                break
        if i >= 1:  # sentence 0 is the lesson title
            b = max(b, min(N, math.floor((i) / max(1, m - 1) * N)))
        out.append(b)
    out[-1] = N
    return out

def scenes(m, idx):
    label = f"Module {m['n']}" if m["n"] != "C" else "Capstone"
    S = []
    def title(_b, c):
        return page(f"""<div style='position:absolute;left:120px;top:210px;width:1150px'><div class='eyebrow' style='color:#F08A64'>{label}</div>
          <h1 style='font-size:140px;font-weight:800;margin-top:26px'>{e(m['title'])}</h1>
          <p style='font-size:44px;color:#9FB2C8;margin-top:36px'>{e(m['sub'])}</p></div>
          <div style='position:absolute;right:170px;top:250px;width:430px;height:430px;border-radius:50%;background:#1A3254;display:flex;align-items:center;justify-content:center'>{icon(MODULE_ICON[idx],210,'#7FAAF0')}</div>""", "dark", c)
    S.append((title, m["intro"], 0, 0))
    def new(b, c):
        n = len(m["new"])
        cards = "".join(f"<div class='card{'' if i < b else ' off'}' style='background:#fff;padding:28px'><div class='ic' style='background:#FBEAE3;color:#C8502A'>{icon('sparkles',40)}</div><div><b style='font-size:36px;font-weight:600;line-height:1.25'>{e(x)}</b></div></div>" for i, x in enumerate(m["new"]))
        return page(f"""<div style='position:absolute;left:120px;right:120px;top:110px'><div class='eyebrow'>What's new in 2026</div>
          <h2 style='font-size:96px;margin-top:20px'>The landscape has shifted</h2><div style='display:grid;gap:22px;margin-top:50px'>{cards}</div></div>""", "", c)
    S.append((new, m["new_say"], len(m["new"]), 0))
    for j, l in enumerate(m["lessons"]):
        num = f"{m['n']}.{j+1}"
        kind, data = VIS[f"{idx}.{j}"]
        def les(b, c, l=l, num=num, kind=kind, data=data):
            N = len(l["points"])
            pts = "".join(f"<li class='{'cur' if i == b-1 else ''}{'' if i < b else ' off'}'>{e(p)}</li>" for i, p in enumerate(l["points"]))
            return page(f"""<div class='split'><div class='left'><div class='eyebrow'>Lesson {num} · {label}</div><h2>{e(l['t'])}</h2><ul class='pts'>{pts}</ul></div>
              <div class='panel'>{vis_html(kind, data, b / N)}</div></div>""", "", c)
        S.append((les, l["say"], l["points"], 0))
        def task(_b, c, l=l, num=num):
            return page(f"""<div style='position:absolute;left:120px;top:230px;display:flex;gap:80px;align-items:center;right:120px'>
              <div class='bigq' style='background:#1A3254;flex:none'>{icon('clipboard-list',150,'#F08A64')}</div>
              <div><div class='eyebrow' style='color:#F08A64'>Apply it · Lesson {num}</div><h2 style='font-size:100px;margin-top:20px;color:#fff'>Your task</h2>
              <p style='font-size:52px;line-height:1.3;margin-top:30px'>{e(l['task'])}</p></div></div>""", "dark", c)
        S.append((task, "Your task for this lesson. " + l["task"], 0, 0))
    for k, (q, a, why) in enumerate(m["quiz"], 1):
        def qs(_b, c, q=q, k=k):
            return page(f"""<div style='position:absolute;left:120px;top:230px;display:flex;gap:80px;align-items:center;right:120px'>
              <div class='bigq' style='background:#E4ECF8;flex:none'>{icon('circle-help',170,'#1F5FAD')}</div>
              <div><div class='eyebrow'>Quick check · Question {k}</div><h2 style='font-size:90px;margin-top:20px;text-transform:none'>{e(q)}</h2>
              <p style='font-size:38px;color:#5A6878;margin-top:36px'>Pause and answer before the reveal.</p></div></div>""", "", c)
        S.append((qs, f"Quick check. Question {k}. {q.replace('…', ' blank.')} Pause the video and think about your answer.", 0, 2.5))
        def ans(_b, c, a=a, why=why, k=k):
            return page(f"""<div style='position:absolute;left:120px;top:230px;display:flex;gap:80px;align-items:center;right:120px'>
              <div class='bigq' style='background:#E3F2E8;flex:none'>{icon('circle-check',170,'#2E7D4F')}</div>
              <div><div class='eyebrow' style='color:#2E7D4F'>Answer · Question {k}</div><h2 style='font-size:104px;margin-top:20px;color:#2E7D4F;text-transform:none'>{e(a)}</h2>
              <p style='font-size:46px;line-height:1.3;margin-top:30px'>{e(why)}</p></div></div>""", "", c)
        S.append((ans, f"The answer: {a.replace(':', ' to ')}. {why}", 0, 0))
    nxt = MODULES[idx + 1]["title"] if idx + 1 < len(MODULES) else None
    end_say = (f"That completes {label.lower()}. Do the three tasks this week before moving on. Next up: {nxt}." if nxt
               else "That completes the course. Keep reviewing your twelve key numbers every month, and keep learning.")
    def end(_b, c):
        return page(f"""<div style='position:absolute;left:120px;top:260px;width:1150px'><div class='eyebrow' style='color:#F08A64'>{label} complete</div>
          <h1 style='font-size:120px;margin-top:26px'>{'Next: ' + e(nxt) if nxt else 'Course complete'}</h1>
          <p style='font-size:44px;color:#9FB2C8;margin-top:36px'>Do this module's {len(m['lessons'])} tasks before moving on.</p></div>
          <div style='position:absolute;right:170px;top:250px;width:430px;height:430px;border-radius:50%;background:#1A3254;display:flex;align-items:center;justify-content:center'>{icon('trophy' if not nxt else 'arrow-right',210,'#F08A64')}</div>""", "dark", c)
    S.append((end, end_say, 0, 0))
    return S

def synth(text):
    buf = io.BytesIO()
    with wave.open(buf, "wb") as w:
        voice.synthesize_wav(text, w, syn_config=SYN)
    buf.seek(0)
    with wave.open(buf) as r:
        return r.readframes(r.getnframes())

def silence(sec):
    return b"\x00\x00" * int(RATE * sec)

def run(cmd):
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

def ts(t):
    h, r = divmod(t, 3600); m_, s = divmod(r, 60)
    return f"{int(h):02}:{int(m_):02}:{int(s):02},{int(round((s % 1) * 1000)) % 1000:03}"

def build(idx):
    m = MODULES[idx]
    slug = f"{idx+1:02d}-" + re.sub(r"-+", "-", "".join(c if c.isalnum() else "-" for c in m["title"].lower())).strip("-")
    work = os.path.join(OUT, "work2", slug); os.makedirs(work, exist_ok=True)
    audio, frames, srt, t = [], [], [], 0.0
    fno = 0
    for sc_i, (render, say, reveal, hold) in enumerate(scenes(m, idx)):
        sents = split_sentences(say)
        if isinstance(reveal, list):
            beats = beats_for(sents, reveal)
        elif reveal:
            beats = [min(reveal, math.ceil((i + 1) / len(sents) * reveal)) for i in range(len(sents))]
        else:
            beats = [0] * len(sents)
        lead = 0.5 if sc_i else 0.8
        audio.append(silence(lead))
        # lead-in frame: state before the first sentence, no caption
        frames.append((render(beats[0] if not isinstance(reveal, list) else 0, ""), lead)); t += lead
        for i, s in enumerate(sents):
            pcm = synth(s); d = len(pcm) / 2 / RATE
            gap = 0.35 if i < len(sents) - 1 else 0.9 + hold
            audio.append(pcm + silence(gap))
            c = cap(s)
            # long sentences: split caption into halves at a comma near the middle
            parts = [c]
            if len(c) > 150:
                mid = len(c) // 2
                cut = min((p for p in [x.start() for x in re.finditer(r", ", c)] or [c.rfind(" ", 0, mid)]), key=lambda p: abs(p - mid))
                parts = [c[:cut + 1].strip(), c[cut + 1:].strip()]
            tot = sum(len(p) for p in parts)
            for k, p in enumerate(parts):
                pd = d * len(p) / tot + (gap if k == len(parts) - 1 else 0)
                frames.append((render(beats[i], p), pd))
                srt.append((t, t + d * len(p) / tot, p)); t += pd
    # render all frames
    files = []
    for n, (h, _) in enumerate(frames):
        f = os.path.abspath(f"{work}/f{n:04}.html"); open(f, "w").write(h); files.append(f)
    for a in range(0, len(files), 60):
        subprocess.run(["node", os.path.join(HERE, "shoot.js"), *files[a:a+60]], check=True)
    lst = f"{work}/frames.txt"
    with open(lst, "w") as fh:
        for f, (_, d) in zip(files, frames):
            fh.write(f"file '{f[:-5]}.png'\nduration {d:.4f}\n")
        fh.write(f"file '{files[-1][:-5]}.png'\n")
    raw = f"{work}/voice.wav"
    with wave.open(raw, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(RATE); w.writeframes(b"".join(audio))
    out = os.path.join(OUT, slug + ".mp4")
    af = ("rubberband=pitch=0.87:formant=shifted:pitchq=quality,highpass=f=60,equalizer=f=140:t=q:w=1:g=3,"
          "equalizer=f=3200:t=q:w=1.2:g=2.5,acompressor=threshold=-18dB:ratio=3:attack=5:release=80,loudnorm=I=-16:TP=-1.5,aresample=48000")
    run(["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", lst, "-i", raw, "-af", af, "-vf", "fps=25,format=yuv420p",
         "-c:v", "libx264", "-preset", "medium", "-tune", "stillimage", "-crf", "20", "-c:a", "aac", "-b:a", "160k", "-ac", "2",
         "-movflags", "+faststart", "-shortest", out])
    with open(os.path.join(OUT, slug + ".srt"), "w") as f:
        for n, (a, b, s) in enumerate(srt, 1):
            f.write(f"{n}\n{ts(a)} --> {ts(b)}\n{s}\n\n")
    print(json.dumps({"video": out, "minutes": round(t / 60, 1), "frames": len(frames)}), flush=True)

for i in (ONLY or range(len(MODULES))):
    build(i)
