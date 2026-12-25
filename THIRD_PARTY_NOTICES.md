# Third-party notices

What in this repository came from someone else, with its licence, and where
the pictures on the example pages came from (Levuche/app#1199). Add a line
here in the same pull request as anything new that isn't Levuche's own.

## The example pages' pictures: Levuche's own

Nothing on the example pages comes from another site or a stock library.

- **The 50 pictures** (`/examples/<category>-1` to `-4` and
  `<category>-avatar`, for food, fitness, music, art, beauty, coaching,
  digital, writers, local and travel) are flat illustrations drawn from
  shapes by Levuche's own script, `scripts/example-pictures/make.py` in
  Levuche/website (2 December 2026, Levuche/website#148). They show no real
  person and hold no photo. The WebP copies come from the same script.
- **The sample song and video** (`/examples/sample-song.mp3` and
  `/examples/sample-video.mp4`) were made for the example players
  (Levuche/website#615).

They're part of this software, so [LICENSE.md](LICENSE.md) covers them.

## Simple Icons (CC0 1.0)

The social platforms' marks in `src/atoms/brand-icons.tsx` come from
[Simple Icons](https://simpleicons.org), given to the public domain under
CC0 1.0. LinkedIn's is drawn by Levuche. Each mark is its owner's trademark,
used only to say where a link goes.

## Feather (MIT)

The music note in `src/atoms/icons.tsx` (`MusicIcon`) has the same shape as
[Feather](https://feathericons.com)'s. Its notice, as the MIT License
requires:

```
The MIT License (MIT)

Copyright (c) 2013-2023 Cole Bemis

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## qrcode-generator (MIT)

Copyright (c) 2009 Kazuhiko Arase. Installed from npm; its files carry their
MIT notice. "QR Code" is a registered trademark of DENSO WAVE INCORPORATED.

## Free fonts (SIL Open Font License 1.1, Apache License 2.0)

`src/system/font-catalogue-data.ts` lists 75 font families from
[Google Fonts](https://github.com/google/fonts). It holds their names,
measurements and file addresses, not the font files, which the app serves.
74 are under the SIL Open Font License 1.1 and Permanent Marker is under the
Apache License 2.0. Each family's entry names its licence (`licence`) and
the file that holds it (`licenceFile`).
