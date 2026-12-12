# 產生三種共振氛圍音效（9 秒，對齊動畫時間軸），全部自行合成，沒有版權問題
import numpy as np, subprocess, sys
SR = 44100; DUR = 9.0; N = int(SR * DUR)
t = np.arange(N) / SR
rng = np.random.default_rng(7)

def env(start, att, dec, length=None):
    e = np.zeros(N); i0 = int(start * SR)
    L = int((att + dec) * SR); x = np.arange(L) / SR
    seg = np.where(x < att, x / max(att, 1e-4), np.exp(-(x - att) / max(dec / 4, 1e-4)))
    e[i0:i0 + L] = seg[:max(0, min(L, N - i0))]
    return e

def lowpass(x, a):  # 單極低通
    y = np.zeros_like(x); acc = 0.0
    for i in range(len(x)):
        acc += a * (x[i] - acc); y[i] = acc
    return y

def blip(start, f0, f1, dur, vol):
    i0 = int(start * SR); L = int(dur * SR); x = np.arange(L) / SR
    f = f0 * (f1 / f0) ** (x / dur); ph = 2 * np.pi * np.cumsum(f) / SR
    s = np.sin(ph) * np.exp(-x / (dur / 4)) * vol
    out = np.zeros(N); out[i0:i0 + L] = s[:max(0, min(L, N - i0))]; return out

def thump(start, f=55, vol=0.5, dur=0.45):
    return blip(start, f * 2.2, f, dur, vol)

def pad(freqs, vol, beat=0.0):
    s = np.zeros(N)
    for f in freqs:
        s += np.sin(2 * np.pi * f * t) + np.sin(2 * np.pi * (f + beat) * t)
    s /= (2 * len(freqs))
    fade = np.clip(t / 1.2, 0, 1) * np.clip((DUR - t) / 0.8, 0, 1)
    return s * fade * vol

def noise_swell(start, length, vol, a=0.08):
    n = lowpass(rng.standard_normal(N), a)
    e = np.clip((t - start) / length, 0, 1) ** 2 * (t < start + length)
    return n * e * vol

def chime(start, freqs, vol):
    s = np.zeros(N)
    for k, f in enumerate(freqs):
        s += blip(start + k * 0.04, f, f, 1.6, vol / len(freqs))
    return s

def common(vol_ticks, pop_f):
    s = np.zeros(N)
    s += noise_swell(0, 0.9, 0.25)                       # 開場氣流
    p = lambda x: 1 - (1 - x) ** 3                          # 數字跳動節奏（跟動畫 easing 一樣）
    for k in range(1, 15):
        tt = 0.4 + 1.8 * (1 - (1 - k / 15) ** (1 / 3))
        s += blip(tt, 2400, 2200, 0.03, vol_ticks)
    for i in range(6):                                      # 六個資產彈出
        s += blip(1.0 + i * 0.15 + 0.12, pop_f * (1 + 0.06 * i), pop_f * 0.55, 0.12, 0.28)
    return s

def calm():
    s = common(0.05, 720)
    s += pad([220, 277.18, 329.63, 440], 0.16)              # A 大調，安穩
    for k in range(4): s += thump(2.2 + k * 1.8, 70, 0.18, 0.35)
    s += chime(3.7, [880, 1108.7, 1318.5], 0.22)
    return s

def tension():
    s = common(0.06, 620)
    s += pad([220, 261.63, 329.63], 0.18, beat=1.8)         # A 小調，1.8Hz 拍頻＝共振的嗡嗡感
    s += pad([110], 0.12, beat=0.9)
    for k in range(4): s += thump(2.2 + k * 1.8, 60, 0.35, 0.45)
    s += noise_swell(2.4, 0.7, 0.12)
    s += chime(3.7, [659.3, 784.0, 987.8], 0.2)
    return s

def intense():
    s = common(0.07, 520)
    s += pad([55, 110], 0.3, beat=1.6)                      # 低頻共振轟鳴
    s += pad([164.8, 233.1], 0.12, beat=2.3)                # 不協和，壓迫感
    for k in range(4):                                       # 心跳：咚咚
        s += thump(2.2 + k * 1.8, 48, 0.55, 0.5) + thump(2.2 + k * 1.8 + 0.22, 48, 0.35, 0.45)
    s += noise_swell(1.8, 1.3, 0.35, 0.15)                   # 上升到亮線閃爍
    s += thump(3.1, 40, 0.9, 1.2) + noise_swell(3.1, 0.05, 0.4) * 0  # 亮線瞬間的重擊
    hit = np.zeros(N); i0 = int(3.1 * SR); L = int(0.6 * SR)
    hit[i0:i0 + L] = lowpass(rng.standard_normal(L), 0.2) * np.exp(-np.arange(L) / SR / 0.12) * 0.5
    s += hit
    s += chime(3.7, [440, 466.2, 659.3], 0.16)
    return s

for name, fn in [('calm', calm), ('tension', tension), ('intense', intense)]:
    s = fn()
    s = s / (np.max(np.abs(s)) + 1e-9) * 0.85
    st = np.stack([s, np.roll(s, int(0.012 * SR)) * 0.92], axis=1)   # 一點立體感
    pcm = (st * 32767).astype('<i2').tobytes()
    out = sys.argv[1] + f'/{name}.m4a'
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '2', '-i', '-',
                    '-af', 'loudnorm=I=-18:TP=-1.5:LRA=11', '-ar', '44100', '-c:a', 'aac', '-b:a', '160k', out], input=pcm, check=True)
    print('ok', out)
