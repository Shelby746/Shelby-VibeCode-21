# Bundled engine

`opencode-cli.exe` is not committed to git: it is 252.5 MB, above GitHub's
100 MB per-file limit.

It ships inside the encrypted release archive
(`SHELBY VIBECODER 02 SECURE.7z`) and is copied back to this folder before a
packaged build:

```
resources/engine/opencode-cli.exe
```

Rebuild steps are in the top-level `README.md`.
