# SIGNAL

![SIGNAL: the 1925 broadcast. A small radio jumps between buildings while glowing signals float above.](screenshot.jpg)

A small 2D platformer about vintage radios. You play a radio that hops across six
decades of the 20th century: 1925, 1940, 1955, 1969, 1977 and 1985. Each decade
has its own colours, scenery and music. All art and sound are made in the browser,
so the game is a few text files and nothing else.

**Play it here:** https://livewiredepot.github.io/signal-game/

## How to play

| Key | Action |
| --- | --- |
| `←` `→` or `A` `D` | Move |
| `Space` | Jump. Press again in the air for a second hop |
| `Space` at the mast | Lock a station |
| `R` | Restart the broadcast |
| `M` | Mute |

Walk to the antenna at the end of each broadcast. Then tune the mast: a needle
sweeps across the dial and a station band sits somewhere on it. Press `Space`
when the needle is inside the band. Lock three stations to clear the decade.

Signals (the glowing notes) are optional. Each one you collect makes the station
band wider, so the tuning is easier. Static costs a heart. A fall costs only time.

## Run it yourself

Open `index.html` in a browser, or serve the folder:

```
python3 -m http.server 3000
```

Then go to http://localhost:3000.
