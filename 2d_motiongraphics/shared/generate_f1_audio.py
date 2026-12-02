import array
import asyncio
import math
import os
import random
import subprocess
import wave
import edge_tts

OUT_DIR = "/home/alvee/Desktop/2d motiongraphics"
TMP_DIR = "/tmp/f1_vo_clips_v3"
os.makedirs(TMP_DIR, exist_ok=True)

VOICE = "en-US-AndrewNeural"
DURATION = 41.5
SR = 44100

# Clean natural English VO matched to exact 5-Act 3D transitions
LINES = [
    (0.2,  "Why does a Formula One car scream?"),
    (4.3,  "An engine doesn't sing. It creates thousands of rapid pressure hits."),
    (9.6,  "Just like a playing card hitting bicycle spokes as you pedal faster."),
    (16.3, "Inside a normal Corolla, four cylinders fire slowly, then speed up."),
    (24.2, "But an F1 car packs ten cylinders, spinning six times faster!"),
    (32.7, "Nearly eight hundred hits per second. Hear it at full throttle!"),
]


async def synth_vo():
    for i, (_, txt) in enumerate(LINES):
        p = os.path.join(TMP_DIR, f"vo_{i+1:02d}.mp3")
        await edge_tts.Communicate(txt, VOICE, rate="+6%").save(p)


def add_mono(buf_l, buf_r, idx, val):
    buf_l[idx] += val
    buf_r[idx] += val


def add_stereo(buf_l, buf_r, idx, val, pan=0.0):
    # pan in [-1.0, 1.0], equal-power-ish simple law
    g_l = 0.5 * (1.0 - pan)
    g_r = 0.5 * (1.0 + pan)
    buf_l[idx] += val * g_l * 1.414
    buf_r[idx] += val * g_r * 1.414


def add_kick(buf_l, buf_r, t0, amp=0.58):
    i0 = int(t0 * SR)
    dur = int(0.23 * SR)
    n = len(buf_l)
    ph = 0.0
    for k in range(dur):
        idx = i0 + k
        if idx >= n:
            break
        p = k / dur
        # Tight punchy pitch sweep: 175 Hz -> 42 Hz
        f = 42.0 + 133.0 * math.exp(-p * 11.5)
        ph += (2.0 * math.pi * f) / SR
        env = math.exp(-p * 5.6)
        # Subtle beater click in first 4ms
        click = math.exp(-k / (0.0012 * SR)) * math.sin(2.0 * math.pi * 2400.0 * k / SR) * 0.22
        body = math.tanh(math.sin(ph) * 1.35) * env
        add_mono(buf_l, buf_r, idx, (body + click * 0.35) * amp)


def add_clap_snare(buf_l, buf_r, t0, amp=0.34):
    i0 = int(t0 * SR)
    dur = int(0.17 * SR)
    n = len(buf_l)
    # Multi-tap clap offsets (pre-flams + main hit)
    taps = [0, int(0.008 * SR), int(0.017 * SR), int(0.025 * SR)]
    hp_prev_x = 0.0
    hp_prev_y = 0.0
    for k in range(dur):
        idx = i0 + k
        if idx >= n:
            break
        p = k / dur
        # Snare body thump (190 Hz -> 115 Hz)
        f_body = 115.0 + 75.0 * math.exp(-p * 18.0)
        body = math.sin(2.0 * math.pi * f_body * k / SR) * math.exp(-p * 14.0) * 0.45

        # Crisp high-passed noise burst with multi-tap clap envelope
        noise = random.random() * 2.0 - 1.0
        hp_y = 0.86 * (hp_prev_y + noise - hp_prev_x)
        hp_prev_x = noise
        hp_prev_y = hp_y

        clap_env = 0.0
        for t_off in taps:
            if k >= t_off:
                dt = (k - t_off) / SR
                clap_env += math.exp(-dt * 42.0) * 0.38
        tail_env = math.exp(-p * 8.5) * 0.65

        snap = hp_y * max(clap_env, tail_env)
        val = (body + snap) * amp
        # Slight stereo spread on clap/snare
        add_stereo(buf_l, buf_r, idx, val, pan=0.06 if (k % 2 == 0) else -0.06)


def add_hat(buf_l, buf_r, t0, amp=0.10, dur_s=0.042, pan=0.0):
    i0 = int(t0 * SR)
    dur = int(dur_s * SR)
    n = len(buf_l)
    prev_x = 0.0
    prev_y = 0.0
    for k in range(dur):
        idx = i0 + k
        if idx >= n:
            break
        p = k / dur
        env = (1.0 - p) ** 2.6
        # Metallic partials + white noise through sharp 1-pole HPF
        t = k / SR
        metal = (
            math.sin(2.0 * math.pi * 6350.0 * t)
            + 0.7 * math.sin(2.0 * math.pi * 8120.0 * t)
            + 0.5 * math.sin(2.0 * math.pi * 10400.0 * t)
        ) * 0.18
        x = (random.random() * 2.0 - 1.0) + metal
        y = 0.92 * (prev_y + x - prev_x)
        prev_x = x
        prev_y = y
        add_stereo(buf_l, buf_r, idx, y * env * amp, pan=pan)


def add_whoosh(buf_l, buf_r, t0, dur_s=0.72, amp=0.25):
    i0 = int(t0 * SR)
    dur = int(dur_s * SR)
    n = len(buf_l)
    lp1 = 0.0
    lp2 = 0.0
    for k in range(dur):
        idx = i0 + k
        if idx >= n:
            break
        p = k / dur
        env = math.sin(math.pi * p) ** 1.45
        # Swept resonant lowpass/bandpass feel
        cutoff = 0.04 + 0.24 * math.sin(math.pi * p)
        white = random.random() * 2.0 - 1.0
        lp1 = lp1 * (1.0 - cutoff) + white * cutoff
        lp2 = lp2 * 0.92 + lp1 * 0.08
        air = (lp1 - lp2 * 0.6) * 2.2
        pan = -0.35 + 0.70 * p
        add_stereo(buf_l, buf_r, idx, air * env * amp, pan=pan)


def add_exhaust_crackle(buf_l, buf_r, t0, amp=0.38):
    # Gear-shift exhaust pop & crackle around t0 (e.g., 32.5s)
    pops = [0.0, 0.045, 0.095, 0.145, 0.21, 0.28]
    n = len(buf_l)
    for idx_p, off in enumerate(pops):
        i0 = int((t0 + off) * SR)
        dur = int(0.055 * SR)
        pop_amp = amp * (1.0 - idx_p * 0.12)
        lp = 0.0
        for k in range(dur):
            idx = i0 + k
            if idx >= n:
                break
            p = k / dur
            env = math.exp(-p * 14.0)
            thump = math.sin(2.0 * math.pi * (140.0 - 70.0 * p) * k / SR) * 0.55
            lp = lp * 0.72 + (random.random() * 2.0 - 1.0) * 0.28
            val = math.tanh((thump + lp * 1.4) * 1.5) * env * pop_amp
            add_stereo(buf_l, buf_r, idx, val, pan=0.12 if idx_p % 2 == 0 else -0.12)


def add_spoke_click(buf_l, buf_r, t0, progress, amp=0.38):
    # Crisp woody/plastic playing-card-on-spokes transient
    i0 = int(t0 * SR)
    dur = int(0.022 * SR)
    n = len(buf_l)
    f1 = 880.0 + progress * 680.0
    f2 = 2150.0 + progress * 1100.0
    pan = math.sin(t0 * 2.5) * 0.12
    for k in range(dur):
        idx = i0 + k
        if idx >= n:
            break
        t = k / SR
        # Sharp plastic snap + woody card resonance
        snap_env = math.exp(-t / 0.0014)
        body_env = math.exp(-t / 0.0042)
        snap = (random.random() * 2.0 - 1.0) * snap_env * 0.45
        card = (
            0.65 * math.sin(2.0 * math.pi * f1 * t)
            + 0.35 * math.sin(2.0 * math.pi * f2 * t)
        ) * body_env
        add_stereo(buf_l, buf_r, idx, (snap + card) * amp, pan=pan)


def v10_sample(ph, roughness=0.0):
    # Rich multi-harmonic F1 V10 scream (firing order + upper harmonics)
    raw = (
        0.40 * math.sin(ph)
        + 0.32 * math.sin(2.0 * ph)
        + 0.26 * math.sin(3.0 * ph)
        + 0.18 * math.sin(4.0 * ph)
        + 0.24 * math.sin(5.0 * ph)   # 10-cyl firing fundamental
        + 0.14 * math.sin(7.0 * ph)
        + 0.11 * math.sin(10.0 * ph)
        + 0.06 * math.sin(15.0 * ph)
        + roughness * 0.08
    )
    return math.tanh(raw * 1.15)


def corolla_sample(ph, roughness=0.0):
    # Authentic 4-cylinder thump (strong 2nd & 4th harmonics)
    raw = (
        0.52 * math.sin(ph)
        + 0.46 * math.sin(2.0 * ph)   # 4-cyl firing order
        + 0.16 * math.sin(3.0 * ph)
        + 0.22 * math.sin(4.0 * ph)
        + 0.08 * math.sin(6.0 * ph)
        + roughness * 0.05
    )
    return math.tanh(raw * 1.1)


def gen_sfx_wav(path):
    n = int(SR * DURATION)
    buf_l = array.array("d", [0.0]) * n
    buf_r = array.array("d", [0.0]) * n

    # 1. 128 BPM Studio Synthwave Groove (Kick + Clap/Snare + 16th/8th Hats + Sub-Bass)
    beat = 60.0 / 128.0  # 0.46875s
    chords = [110.0, 87.31, 130.81, 98.0]  # A2, F2, C3, G2
    b = 0
    while b * beat < DURATION:
        t0 = b * beat
        # Punchy sub-kick on every beat
        add_kick(buf_l, buf_r, t0, 0.56)

        # Crisp clap/snare on beats 2 & 4
        if b % 2 == 1:
            add_clap_snare(buf_l, buf_r, t0, 0.34)

        # Tight 16th/8th hi-hat groove (offbeat 8th accented, 16ths ghosted)
        add_hat(buf_l, buf_r, t0 + beat * 0.25, amp=0.045, dur_s=0.028, pan=-0.18)
        add_hat(buf_l, buf_r, t0 + beat * 0.50, amp=0.110, dur_s=0.048, pan=0.14)
        add_hat(buf_l, buf_r, t0 + beat * 0.75, amp=0.055, dur_s=0.030, pan=-0.12)

        # Warm driving synthwave sub-bassline (two driving 8th pulses per beat, ducked on kick)
        bass_f = chords[(b // 4) % 4]
        sub_f = bass_f * 0.5
        for sub_step in range(2):
            ts = t0 + sub_step * (beat * 0.5)
            i0 = int(ts * SR)
            dur = int(beat * 0.46 * SR)
            for k in range(dur):
                idx = i0 + k
                if idx >= n:
                    break
                p = k / dur
                t = k / SR
                # Sidechain duck on first 8th right after kick
                duck = 1.0 - 0.72 * math.exp(-t * 18.0) if sub_step == 0 else 1.0
                env = math.sin(math.pi * p) ** 0.75 * duck
                wave_val = (
                    0.75 * math.sin(2.0 * math.pi * sub_f * t)
                    + 0.45 * math.sin(2.0 * math.pi * bass_f * t)
                    + 0.22 * math.sin(4.0 * math.pi * bass_f * t) * (1.0 - 0.4 * p)
                    + 0.10 * math.sin(6.0 * math.pi * bass_f * t) * (1.0 - 0.6 * p)
                )
                add_mono(buf_l, buf_r, idx, math.tanh(wave_val) * env * 0.24)
        b += 1

    # 2. Seamless 3D Camera Fly-Through Whooshes
    for wt in [3.7, 15.5, 23.5, 32.0]:
        add_whoosh(buf_l, buf_r, wt, 0.72, 0.25)

    # 3. Act 1 (0-4.2s) & Act 4 (32.5-41.5s): Screaming V10 F1 Car
    for (s0, s1, f0, f1, amp) in [(0.0, 4.2, 235.0, 335.0, 0.23), (32.5, 41.5, 265.0, 445.0, 0.28)]:
        i0, i1 = int(s0 * SR), int(s1 * SR)
        ph = 0.0
        total = max(1, i1 - i0)
        for i in range(i0, min(i1, n)):
            p = (i - i0) / total
            f = f0 + (f1 - f0) * p
            # Subtle micro-jitter for mechanical realism
            ph += (2.0 * math.pi * f) / SR
            fade = min(1.0, (i - i0) / (0.08 * SR), (i1 - i) / (0.12 * SR))
            val = v10_sample(ph, roughness=(random.random() * 2.0 - 1.0)) * amp * fade
            add_stereo(buf_l, buf_r, i, val, pan=math.sin(p * math.pi) * 0.10)

    # Subtle exhaust crackle on gear shift at 32.5s
    add_exhaust_crackle(buf_l, buf_r, 32.5, amp=0.34)

    # 4. Act 2 (4.2-16.0s): Playing-Card-on-Spokes Clicks (Slow -> Continuous Buzz)
    t = 4.3
    while t < 15.8:
        p = (t - 4.3) / 11.5
        hz = 1.8 + (p ** 2.25) * 38.0
        amp = 0.38 * (1.0 - 0.30 * p)
        add_spoke_click(buf_l, buf_r, t, p, amp=amp)
        t += 1.0 / hz

    # 5. Act 3A (16.0-24.0s): Authentic 4-Cylinder Corolla (28 Hz -> 105 Hz)
    i0, i1 = int(16.0 * SR), int(24.0 * SR)
    ph = 0.0
    total = max(1, i1 - i0)
    for i in range(i0, min(i1, n)):
        p = (i - i0) / total
        f = 28.0 + (p ** 1.75) * 77.0  # 28 Hz -> 105 Hz
        ph += (2.0 * math.pi * f) / SR
        fade = min(1.0, (i - i0) / (0.10 * SR), (i1 - i) / (0.12 * SR))
        val = corolla_sample(ph, roughness=(random.random() * 2.0 - 1.0)) * (0.22 + p * 0.10) * fade
        add_mono(buf_l, buf_r, i, val)

    # 6. Act 3B (24.0-32.5s): F1 V10 Climb (135 Hz -> 430 Hz)
    i0, i1 = int(24.0 * SR), int(32.5 * SR)
    ph = 0.0
    total = max(1, i1 - i0)
    for i in range(i0, min(i1, n)):
        p = (i - i0) / total
        f = 135.0 + (p ** 1.6) * 295.0  # 135 Hz -> 430 Hz
        ph += (2.0 * math.pi * f) / SR
        fade = min(1.0, (i - i0) / (0.10 * SR), (i1 - i) / (0.08 * SR))
        val = v10_sample(ph, roughness=(random.random() * 2.0 - 1.0)) * (0.20 + p * 0.14) * fade
        add_stereo(buf_l, buf_r, i, val, pan=-0.08 + 0.16 * p)

    # Write stereo 16-bit PCM WAV with soft-clipping protection
    pcm = array.array("h")
    for i in range(n):
        vl = math.tanh(buf_l[i] * 0.92)
        vr = math.tanh(buf_r[i] * 0.92)
        pcm.append(max(-32767, min(32767, int(vl * 32767))))
        pcm.append(max(-32767, min(32767, int(vr * 32767))))

    with wave.open(path, "w") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())


def mix():
    sfx_wav = os.path.join(OUT_DIR, "f1_sfx.wav")
    gen_sfx_wav(sfx_wav)
    out_m4a = os.path.join(OUT_DIR, "f1_full_audio.m4a")
    cmd = ["ffmpeg", "-y", "-i", sfx_wav]
    filters = ["[0:a]volume=0.92[sfx]"]
    inputs = ["[sfx]"]
    for i, (t0, _) in enumerate(LINES):
        cmd.extend(["-i", os.path.join(TMP_DIR, f"vo_{i+1:02d}.mp3")])
        ms = int(t0 * 1000)
        filters.append(
            f"[{i+1}:a]highpass=f=85,acompressor=threshold=-16dB:ratio=2.8:attack=5:release=60,adelay={ms}|{ms},volume=1.95[v{i+1}]"
        )
        inputs.append(f"[v{i+1}]")
    fc = (
        ";".join(filters)
        + f";{''.join(inputs)}amix=inputs={len(LINES)+1}:duration=first:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11[out]"
    )
    cmd.extend([
        "-filter_complex", fc,
        "-map", "[out]",
        "-c:a", "aac",
        "-b:a", "192k",
        "-ar", "44100",
        "-ac", "2",
        "-t", str(DURATION),
        out_m4a,
    ])
    subprocess.run(cmd, check=True)
    print("Generated beat-synced 5-Act", out_m4a)


if __name__ == "__main__":
    asyncio.run(synth_vo())
    mix()
