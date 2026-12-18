# Design fonts

Latin-subset woff2 files for the Designs feature, named `<key>-<weight>-<style>.woff2`
to match `shared/design/fonts.ts`. Copied from these @fontsource packages on
2026-12-05; every family is under the SIL Open Font License 1.1
(https://openfontlicense.org), which allows bundling and serving them.

| Key | Package |
| --- | --- |
| arimo | @fontsource/arimo 5.3.0 |
| atkinson | @fontsource/atkinson-hyperlegible 5.3.0 |
| archivo | @fontsource/archivo 5.3.0 |
| archivo-black | @fontsource/archivo-black 5.3.0 |
| barlow-condensed | @fontsource/barlow-condensed 5.3.0 |
| source-serif | @fontsource/source-serif-4 5.3.1 |
| caveat | @fontsource/caveat 5.3.0 |

To add a weight: take `files/<package>-latin-<weight>-<style>.woff2` from the package,
save it here under the key name, and add the weight in `fonts.ts`.
