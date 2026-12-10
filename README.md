# SIGNAL

![SIGNAL: the 1925 broadcast. A small radio jumps between buildings while spare parts float above.](screenshot.jpg)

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
| `L` | Radio Log |
| `R` | Restart the broadcast |
| `M` | Mute |

On a phone, turn the screen sideways. Four buttons appear: left, right, LOG and
JUMP. JUMP also starts the game and moves on between broadcasts.

Walk to the antenna at the end of each broadcast. Then tune the mast: a needle
sweeps across the dial and a station band sits somewhere on it. Press `Space`
when the needle is inside the band. Lock three stations to clear the decade.

Radio parts are the pickups. From 1925 to 1955 they are resistors, capacitors and
valves. From 1969 they are resistors, capacitors and transistors. Each part you
take adds to the parts tally at the top right and makes the station band wider,
so the tuning is easier. Static costs a heart. A fall costs only time.

A part also tells a small piece of radio history. The first time you take one,
the note appears at the top left for a few seconds and the game keeps running.
Press `L` to open the Radio Log and read all three notes for the broadcast. The
game pauses while the log is open. Press `L` or `Escape` to close it.

The game keeps a score to beat. Each broadcast shows its best parts count at the
top right. The clear card says when you beat it. The title screen shows your best
whole run, and the closing card says if the new run beat it. The record stays in
the browser, so it survives a reload.

## Run it yourself

Open `index.html` in a browser, or serve the folder:

```
python3 -m http.server 3000
```

Then go to http://localhost:3000.
