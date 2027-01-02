# Looks

Dekko has one look: black, still and plain, for the reasons in [DESIGN.md](DESIGN.md). That stays what everybody gets.

If you would like another one, you can add it yourself. It is one file with styles, `look.css`, next to your `config.json`. Dekko puts it last into every page, so it can change any colour, size or part. Without that file the pages are exactly as they were.

For other colours you need none of this: [themes](CONFIGURATION.md#themes) can do that.

## Looks by others

| | Look | By |
|---|---|---|
| <img src="media/look-glass.webp" width="420" alt="The apps and Standby on soft blue, violet and red. The dock and the cards look like glass"> | **Glass**, [`examples/looks/glass.css`](../examples/looks/glass.css). Soft colours that keep still, and glass on them, in dark and light themes. Without a live blur, so an old phone keeps up | [@ayush6447](https://github.com/ayush6447) in [#38](https://github.com/Aryan-Techie/phonebox-dekko/pull/38) |

## Add one

On a Mac or on Linux:

```sh
curl -fsSL https://raw.githubusercontent.com/Aryan-Techie/phonebox-dekko/main/examples/looks/glass.css -o ~/.config/dekko/look.css
dekko install
```

On Windows, in PowerShell:

```powershell
irm https://raw.githubusercontent.com/Aryan-Techie/phonebox-dekko/main/examples/looks/glass.css -OutFile "$env:APPDATA\Dekko\look.css"
dekko install
```

*Apply* in `dekko settings` does the same as `dekko install`, and the preview there shows your look too.

**To go back,** delete `look.css` and run `dekko install` again.

## Make one

Begin with a copy of [glass.css](../examples/looks/glass.css), and look at it on an invented computer, without changing anything of yours. The look has to lie beside the config it belongs to:

```sh
mkdir -p /tmp/mine && cp examples/decks/first.json /tmp/mine/config.json && cp examples/looks/glass.css /tmp/mine/look.css
./dekko demo --config /tmp/mine/config.json
```

- **The values** on top of [`pages/shared/base.css`](../pages/shared/base.css), such as `--card`, `--radius` or `--text-2`, are the easiest to change, and will stay. Names of parts, such as `#dock`, can change with a new version
- **A theme sets its colours on the page itself.** To be stronger than a theme, set a value further in: `#wall ~ * { --card: … }`
- **`#wall`** lies behind every page but Music, which has the cover there
- **`.light`** is on the page while the theme is a light one
- **It asks nobody on the internet.** Dekko refuses a look with an address in it, with `@import` or a `\`. Pictures and fonts go in as `data:` addresses. 60 KB are the most, because it is in every page
- **Old phones** know only what Chromium 80 knew, and a live blur or a mask makes them stutter

## Share one

Put it into `examples/looks` with your name in its first line, add it to the list above with a picture, and open a pull request. The tests look whether it asks anybody, and whether old phones know everything in it. Glass is also measured for how easy its words are to read: please look at yours with a dark and a light theme.
