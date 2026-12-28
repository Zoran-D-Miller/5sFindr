"""Low-poly episode narration: luvvoice MP3 -> tightened, levelled WAV + word timings for the captions.

  .kokoro-venv/bin/python scripts/lowpoly_vo.py ../ads/lowpoly-ep02 [stretch]

Reads <ep>/vo/raw-luvvoice.mp3 and <ep>/script.txt. Writes <ep>/vo/narration.wav (48 kHz mono, pauses over
0.3 s squeezed, optional speed-up without pitch change, light EQ + compression, active level about -16 dBFS)
and <ep>/vo/words.json (faster-whisper word timestamps, plus a transcript score against the script).
Also levels <ep>/vo/endline.wav to the same active level when it exists.
"""
import json
import os
import sys

import av
import numpy as np
import soundfile as sf

sys.path.insert(0, os.path.dirname(__file__))
from audio_tools import SR, _score, _transcribe, squeeze_pauses  # noqa: E402

TARGET = -16.0  # dBFS, RMS over the active (speech) frames


def decode(path):
    c = av.open(path)
    rs = av.AudioResampler(format="flt", layout="mono", rate=SR)
    out = []
    for fr in c.decode(audio=0):
        for r in rs.resample(fr):
            out.append(r.to_ndarray()[0])
    return np.concatenate(out).astype(np.float32)


def active_db(a):
    fr = int(0.02 * SR)
    rms = np.array([np.sqrt(np.mean(a[i : i + fr] ** 2)) for i in range(0, len(a) - fr, fr)])
    act = rms[rms > 10 ** (-40 / 20)]
    return 20 * np.log10(np.sqrt(np.mean(act**2)))


def level(a):
    a = a * 10 ** ((TARGET - active_db(a)) / 20)
    ceil = 10 ** (-1 / 20)
    if np.abs(a).max() > ceil:  # soft clip the few peaks instead of turning everything down
        a = np.tanh(a / ceil) * ceil
    return a.astype(np.float32)


def main(ep, stretch=1.0):
    from pedalboard import Compressor, HighpassFilter, HighShelfFilter, Pedalboard, PeakFilter, time_stretch

    a = decode(os.path.join(ep, "vo/raw-luvvoice.mp3"))
    a = squeeze_pauses(a, SR, longest=0.3, keep=0.22)
    if stretch != 1.0:
        a = time_stretch(a[None], SR, stretch)[0].astype(np.float32)
    chain = Pedalboard([
        HighpassFilter(90),
        PeakFilter(250, -2.0, 1.0),
        PeakFilter(3500, 2.0, 0.9),
        HighShelfFilter(9000, 1.5),
        Compressor(threshold_db=-22, ratio=3, attack_ms=4, release_ms=90),
    ])
    a = chain(a[None], SR)[0]
    idx = np.where(np.abs(a) > 0.01)[0]  # trim the edges, keep a little air
    a = a[max(0, idx[0] - int(0.06 * SR)) : idx[-1] + int(0.12 * SR)]
    a = level(a)
    # stereo: a mono WAV comes out ~3 dB quieter in the Remotion mix
    sf.write(os.path.join(ep, "vo/narration.wav"), np.stack([a, a], 1), SR, subtype="PCM_16")

    end = os.path.join(ep, "vo/endline.wav")
    if os.path.exists(end):
        e, r = sf.read(end, dtype="float32")
        if e.ndim > 1:
            e = e.mean(1)
        sf.write(end, level(e), r, subtype="PCM_16")

    text = open(os.path.join(ep, "script.txt")).read().strip()
    heard, words = _transcribe(a, SR, words=True)
    score, ok = _score(text, heard)
    json.dump(
        {"sec": round(len(a) / SR, 3), "score": float(score), "ok": bool(ok), "heard": heard,
         "words": [{"w": w.strip(), "s": round(float(s), 3), "e": round(float(e2), 3)} for w, s, e2 in words]},
        open(os.path.join(ep, "vo/words.json"), "w"), indent=1)
    print(json.dumps({"ep": ep, "sec": round(len(a) / SR, 2), "active_db": round(float(active_db(a)), 1), "score": float(score), "ok": bool(ok)}))


if __name__ == "__main__":
    main(sys.argv[1], float(sys.argv[2]) if len(sys.argv) > 2 else 1.0)
