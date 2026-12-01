# Awakened PoE Trade (Exile Lens fork)

The PoE 1 UI of [Exile Lens](https://github.com/vspsecond/exile-lens), a price
check overlay for Path of Exile 1 and 2. This repo is not an app on its own:
Exile Lens builds `renderer/` and ships it as `frontends/poe1`.
Download Exile Lens from its [download page](https://vspsecond.github.io/exile-lens/).

Based on [Awakened PoE Trade](https://github.com/SnosMe/awakened-poe-trade) by Alexander Drozdov (SnosMe),
trimmed to price check, settings and chat hotkeys and restyled. Only
`renderer/` (the Vue UI) and `ipc/` (the host contract) are kept; upstream's
Electron app, docs site and tooling stay in the original repo
(`scripts/trimmed-paths.txt` lists what is left out).

Not affiliated with or endorsed by Grinding Gear Games.

## License

MIT, see [LICENSE](LICENSE) (copyright of the original authors, kept as is).
