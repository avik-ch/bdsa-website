# BDSA website

The website of the Bangladeshi Student Association at the University of Minnesota, Twin Cities.

It is a static site: no build step, no dependencies, no backend. Open `index.html`, or put the folder on any static host (GitHub Pages, Netlify, Cloudflare Pages).

| File | What it does |
| --- | --- |
| `index.html` | All the words and pictures |
| `css/site.css` | Styling |
| `js/stitch.js` | The embroidery engine (WebGL2) the three stitched pictures, the two cities, and the dancer made of thread |
| `js/patches.js` | Small embroidered pictures: the drum, moon and owl in the events, a board member's initial, and the two shores in the footer |
| `js/events.js` | The row of events, and Bangladesh Night (the countdown, the dancer and the acts) |
| `js/names.js` | English to Bangla name guesses. Add names to `KNOWN` to fix one |
| `js/bangla.js` | Words that turn into Bangla: `<bn-w bn="নদী">rivers</bn-w>` |
| `js/site.js` | Scrolling, the two-city clock, the name cloth |
| `assets/` | Compressed photos, one short video, the Anek font (SIL Open Font License) |

The original photos and videos live in `pictures_and_videos/`, which git ignores.

## Things you will want to change

- **The next Bangladesh Night.** In `index.html`, find the section with the id `bangladesh-night` and set `data-date`. The place is just below it, in `night-where`. The countdown and the wording update themselves.
- **Event photos.** An event card can show a photo on hover or tap. Copy the `peek` button and the `look` block from the Durga Puja card in `index.html`. Eid and Pohela Boishakh have none yet.
- **The board.** Names, roles and photos are in the list inside `new-here`. Photos are 640 by 800 `.webp` files in `assets/images/`. Md Syfullah Fahim has an embroidered initial instead of a photo for now: replace the `<canvas>` with an `<img>` like the others.
- **Questions for new students.** Three questions and short answers, in the section with the id `new-here`.
- **Who is welcome.** The line "You don't need to be from Bangladesh, or speak Bangla" is in the third verse of `journey`.

To look at it on your own computer, run `python3 -m http.server 5488` in this folder and open http://localhost:5488. Opening the file directly works too, but the browser then shows the dance as plain video instead of thread.

After you publish, change the `og:image` address in `index.html` to a full URL so link previews show the picture.
