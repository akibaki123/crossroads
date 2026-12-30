# The guessing game: what is not ours

| what | from | licence |
|---|---|---|
| the photos (`games/place/data/places/places.json` says where each one lies; none is kept here) | Panoramax, https://panoramax.fr, and Mapillary, https://www.mapillary.com (a photo of theirs: its number, its address asked for when it is shown; their name beside it links to its page), each by its own author: name, date and licence stand on the screen with the answer, for all of them `PHOTO-CREDITS.md` | as the file says: CC BY-SA 4.0 https://creativecommons.org/licenses/by-sa/4.0/ , Licence Ouverte 2.0 https://www.etalab.gouv.fr/licence-ouverte-open-licence/ , CC0 1.0 https://creativecommons.org/publicdomain/zero/1.0/ . Shown as they are, made narrower for the screen |
| `places.json`, the list itself, and `data/places/list/` made from it | made from Panoramax's weekly dump, and from Mapillary's map tiles and API | ODbL 1.0 or CC BY 4.0 |
| `dots.bin`, and the photos a click on the globe opens (asked for then, by `near.js`) | Panoramax, https://panoramax.fr ; author, date and licence stand on the screen | the squares: ODbL 1.0; the photos: each its own |
| `dots-m.bin`, and the other photos a click opens (`mly.js`) | Mapillary, https://www.mapillary.com ; author and date stand on the screen, their name links to the photo's page | the photos: CC BY-SA 4.0 https://creativecommons.org/licenses/by-sa/4.0/ . Shown as they are, made narrower, and set level where the camera hung aslant |
| `lines.bin`, `land.png`, `names.json` (countries, states, 7,342 towns) | Natural Earth, https://www.naturalearthdata.com , by way of https://github.com/nvkelso/natural-earth-vector | public domain. Changed: thinned, packed. Its lines as it draws them, disputed ones dashed |
| the smaller towns in `names.json`, `games/place/data/places/towns.json` | GeoNames, https://www.geonames.org , as shipped in the Python package `reverse_geocode` | CC BY 4.0, https://creativecommons.org/licenses/by/4.0/ . Changed: only towns over 25,000 people, only names and spots |

The names of the countries are the browser's own. Made by `games/place/tools/geo-map.py`; the list by `games/place/tools/places/` and `games/place/tools/places/mapillary/`.
