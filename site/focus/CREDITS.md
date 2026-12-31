# Focus space media: sources and licences

Every file in this folder is free to use, change and pass on, also in a program under GPL-3.0: public domain, CC0, or a Creative
Commons licence that asks for a credit (CC BY, CC BY-SA). The app shows the credits in Settings ▸ Licences (`licences.html`).

The photos are from Wikimedia Commons. On 1 January 2027 the licence of each one was read on its own page there. They replace the photos of
version 337 and earlier, which came from Unsplash and Pexels: free of charge, but not under a free licence.

## Background photos (1200×1600 WebP, 3:4 portrait)

| File | Scene | Title | Author | Licence | What was changed |
|---|---|---|---|---|---|
| library.webp | Old library | [Library - Ham House - London, UK - DSC07812.jpg](https://commons.wikimedia.org/wiki/File:Library_-_Ham_House_-_London,_UK_-_DSC07812.jpg) | Daderot | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) | cropped to 3:4, resized to 1200×1600 |
| cafe.webp | Rainy café | [Fresh coffee served in a glass cup on a wooden table.jpg](https://commons.wikimedia.org/wiki/File:Fresh_coffee_served_in_a_glass_cup_on_a_wooden_table.jpg) | Shixart1985 | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) | cropped to 3:4, resized to 1200×1600, darkened to 80 % |
| snow.webp | Snow cabin | [Cozy cabin at night (51080375076).jpg](https://commons.wikimedia.org/wiki/File:Cozy_cabin_at_night_(51080375076).jpg) | Lisa Hupp, U.S. Fish and Wildlife Service | [Public domain](https://creativecommons.org/publicdomain/mark/1.0/) | cropped to 3:4, resized to 1200×1600 |
| city.webp | Rainy city night | [Clear glass with water dews.jpg](https://commons.wikimedia.org/wiki/File:Clear_glass_with_water_dews.jpg) | Juairiaa | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | cropped to 3:4, resized to 1200×1600 |
| space.webp | Starship window | [Orion nebula tõrva.jpg](https://commons.wikimedia.org/wiki/File:Orion_nebula_t%C3%B5rva.jpg) | Taavi Niittee | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | cropped to 3:4, resized to 1200×1600, darkened to 80 % |
| forest.webp | Forest cabin | [Eldrige Guard Station under stars Custer Gallatin NF 5 (54148952683).jpg](https://commons.wikimedia.org/wiki/File:Eldrige_Guard_Station_under_stars_Custer_Gallatin_NF_5_(54148952683).jpg) | U.S. Forest Service, Northern Region | [Public domain](https://creativecommons.org/publicdomain/mark/1.0/) | cropped to 3:4, resized to 1200×1600, darkened to 80 % |
| ocean.webp | Ocean pier | [Sandgate Pier at dusk Moora Park Shorncliffe IMGP0274.jpg](https://commons.wikimedia.org/wiki/File:Sandgate_Pier_at_dusk_Moora_Park_Shorncliffe_IMGP0274.jpg) | John Robert McPherson | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) | cropped to 3:4, resized to 1200×1600, darkened to 98 % |
| mountain.webp | Mountain camp | [Milky way in Elbrus.jpg](https://commons.wikimedia.org/wiki/File:Milky_way_in_Elbrus.jpg) | oliwok | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | cropped to 3:4, resized to 1200×1600, softened slightly so that the file stays small |

`<scene>-t.webp` (150×200) is the small picture in the list of scenes, made from the file above it: same author, same licence. The changed
versions of photos under CC BY-SA 4.0 (space.webp, space-t.webp) are under CC BY-SA 4.0 again.

The moving layers on top of each scene (rain on glass, snow, dust, fireflies, stars, embers, city
lights, sparkles) are drawn by Daylog's own code on a canvas: no third-party media.

## Ambient sound loops (AAC-LC .m4a, mono, 44.1 kHz, 48 kb/s, 36.000 s)

Rain, wind, ocean waves, brown noise and pink noise are not files: Daylog makes them in the
browser with Web Audio (`fsNoise` / `fsChain` in app.js). Only these three are recordings.

| File | Title on source page | Author | Source page | Licence | Retrieved | What was done |
|---|---|---|---|---|---|---|
| cafe.m4a | Dutch restaurant busy walla coffee cups indoor Singer Laren april 2026 | hz37 | https://freesound.org/people/hz37/sounds/852103/ | Creative Commons 0 (https://creativecommons.org/publicdomain/zero/1.0/) | 2026-12-02 | From the Freesound HQ preview: 40 Hz high-pass, mono; 39 s clip from 18 s; seamless 36 s loop (first 3 s replaced by an equal-power crossfade of clip[36:39] into clip[0:3]); gain to −20 LUFS integrated; AAC 48 kb/s. |
| birds.m4a | Bird ambience. Coniferous forest dawn chorus. | SamsterBirdies | https://freesound.org/people/SamsterBirdies/sounds/745273/ | Creative Commons 0 (https://creativecommons.org/publicdomain/zero/1.0/) | 2026-12-02 | From the Freesound HQ preview: 120 Hz high-pass, mono; 39 s clip from 34 s; seamless 36 s loop (same crossfade method); gain to −20 LUFS integrated; AAC 48 kb/s. |
| fire.m4a | Crackling fireplace | nielstii | https://freesound.org/people/nielstii/sounds/346321/ | Creative Commons 0 (https://creativecommons.org/publicdomain/zero/1.0/) | 2026-12-02 | From the Freesound HQ preview: 30 Hz high-pass, mono, peak limiter on the crackles (so it can reach −20 LUFS without clipping); 39 s clip from 10 s; seamless 36 s loop (same crossfade method); gain to −20 LUFS integrated (true peak −2 dBTP); AAC 48 kb/s. |
