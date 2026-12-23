import type { LowPolyProps } from "./LowPolyTrial";

// Studio preview default = content/ads/low-poly-trial/props.json (open the studio with --public-dir ../ads/low-poly-trial).
export const sampleLowPoly: LowPolyProps = {
  "src": "source/Playing_vs_Watching_Football_Short.mp4",
  "format": "9x16",
  "segments": [
    {
      "from": 0,
      "to": 29.5
    }
  ],
  "hook": {
    "kicker": "Munich · 48.14° N, 11.58° E · 2006",
    "lines": [
      "Watching is",
      "the *dangerous*",
      "part."
    ],
    "sec": 1.2
  },
  "chip": "AI voice · AI visuals",
  "end": {
    "kicker": "Cape Town · 33.92° S, 18.42° E",
    "headline": [
      "Start the",
      "game",
      "*yourself.*"
    ],
    "cta": "Post your game free",
    "site": "5sfindr.com/organise",
    "plain": "Free 5-a-side in Cape Town",
    "disclosure": "AI voice · AI visuals",
    "vo": "vo/endline.wav",
    "voAt": 0.25,
    "sec": 4.5
  },
  "sfx": [
    {
      "src": "swiss-lock",
      "at": 0,
      "vol": 0.5
    },
    {
      "src": "swiss-tick",
      "at": 1.2,
      "vol": 0.45
    },
    {
      "src": "swiss-lock",
      "at": 29.5,
      "vol": 0.7
    },
    {
      "src": "swiss-glass",
      "at": 29.88,
      "vol": 0.3
    },
    {
      "src": "swiss-out",
      "at": -0.85,
      "vol": 0.45
    }
  ]
};
