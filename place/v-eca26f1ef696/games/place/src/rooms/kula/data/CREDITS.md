# The room at the top: what is not ours

| file | what | from | licence |
|---|---|---|---|
| `stars.bin`, `names.json` | 10,256 stars: all to magnitude 6.5, and every one within 60 light years | HYG database v4.1, David Nash (astronexus), https://github.com/astronexus/HYG-Database (now https://codeberg.org/astronexus/hyg) | CC BY-SA 4.0, https://creativecommons.org/licenses/by-sa/4.0/ . Changed: thinned, turned to the room's axes, packed. These two files are under the same licence |
| `sky.jpg` | the colour of the sky from Gaia's Early Data Release 3, equirectangular | ESA/Gaia/DPAC, https://sci.esa.int/web/gaia/-/the-colour-of-the-sky-from-gaia-s-early-data-release-3-equirectangular-projection | CC BY-SA 3.0 IGO, https://creativecommons.org/licenses/by-sa/3.0/igo/ . Changed: made smaller, softened, its black made black. This file is under the same licence |
| `earth.jpg`, `night.jpg` | the Earth by day (Blue Marble), the towns' lights by night | NASA Visible Earth, as packed in three-globe 2.45.7 (MIT), https://www.npmjs.com/package/three-globe | NASA pictures: no copyright. Changed: `night.jpg` keeps only the lights |
| `dome.jpg` | the figures on the painted dome and the lines in them | the Western sky culture of Stellarium, illustrations by Johan Meuris, https://github.com/Stellarium/stellarium-skycultures (`western`) | illustrations: Free Art License, https://artlibre.org/licence/lal/en/ ; lines: CC BY-SA. Changed: only outlines and inner lines kept, laid on the sky. This file is under the same licences |
| `dome-sr.jpg`, `dome-en.jpg` | the names beside them | set in the typeface Fondamento, Brian J. Bonislawsky DBA Astigmatic, https://github.com/google/fonts/tree/main/ofl/fondamento | the typeface: SIL Open Font License 1.1 (it is not in here) |
| `lines.json` | the figures drawn between the stars | d3-celestial, Olaf Frohn, https://github.com/ofrohn/d3-celestial | BSD 3-Clause, below. Changed: turned to the room's axes |

Made by `tools/kula-sky.py`, `dome*` and `marks.json` by `tools/kula-dome.py`. Everything else in the room is drawn by its code. The sounds are recordings that were in the house already (`src/sound/ride/CREDITS.md`, `src/sound/bilijar/CREDITS.md`, all CC0).

d3-celestial:

Copyright (c) 2015, Olaf Frohn
All rights reserved.

Redistribution and use in source and binary forms, with or without modification, are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice, this list of conditions and the following disclaimer.

2. Redistributions in binary form must reproduce the above copyright notice, this list of conditions and the following disclaimer in the documentation and/or other materials provided with the distribution.

3. Neither the name of the copyright holder nor the names of its contributors may be used to endorse or promote products derived from this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
`land.jpg`, `land-mask.jpg`, `land.bin`: the land behind the glass, worked out by `tools/kula-land.py`; nothing in it is anybody else's.
