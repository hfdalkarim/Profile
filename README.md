# Muh Hafid Alkarim

Personal website of Muh Hafid Alkarim, biomedical engineer and hardware developer: Biomedical Engineering master's student at Universitas Gadjah Mada and research staff at Peneliti Teknologi Teknik Indonesia.

**Website:** https://hfdalkarim.github.io/Profile/

[Download CV](Profile.pdf) | [LinkedIn](https://www.linkedin.com/in/muhhafidalkarim) | [Instagram](https://www.instagram.com/muhhaf.id) | [X](https://x.com/MuhHaf_id) | [ORCID](https://orcid.org/0009-0007-4279-6392) | [ResearchGate](https://www.researchgate.net/profile/Muh-Hafid-Alkarim)

## Latest publication

M. H. Alkarim, S. Alifah, A. Suprajitno, and B. Arifin, "Cascaded Digital Filtering and Fixed-Gain Kalman Estimation for Low-Cost ECG and EMG Acquisition: A Multi-Subject Experimental Study with Ablation and Covariance Sensitivity Analysis," *Next Research* (Elsevier), article 102842, 2026, in press. [doi.org/10.1016/j.nexres.2026.102842](https://doi.org/10.1016/j.nexres.2026.102842)

The full list is under Publications on the website.

## Education

- Master's degree, Biomedical Engineering, Universitas Gadjah Mada (2026 to present)
- Master's degree (M.T.), Electrical Engineering, Universitas Islam Sultan Agung (2025 to 2026)
- Bachelor of Applied Science, Electromedical Engineering, UMPKU Surakarta (2021 to 2025)

## Focus

- Biosignal instrumentation: ECG, EMG, EEG, and EOG acquisition, analog front-ends, and noise reduction
- Embedded systems and healthcare IoT: ESP32, Arduino, and Raspberry Pi
- Signal processing and machine learning in Python and MATLAB
- Medical equipment maintenance and calibration

## Editing the site

The site uses the Ryker template by Marketify. There is no build step.

| File | Contents |
|---|---|
| `index.html` | All page content, including the pop-up lists |
| `css/site.css` | Changes on top of the template (`css/style.css`, `css/colors.css`), and the colours of the light and dark modes |
| `js/site.js` | Opening animation, photo wall, project view and photo transition, photo decks, stacking cards, magnetic buttons, text scramble, circuit traces, the clock and the year, the light and dark switch, the project filter, and the check for a newer version of the page |
| `js/lenis.min.js` | [Lenis](https://github.com/darkroomengineering/lenis) 1.3.4 (MIT), smooth scrolling with a mouse wheel. Touch screens keep their own scrolling |
| `video/1.mp4` | The biosignal animation inside the headline |
| `img/portfolio/`, `img/projects/`, `img/about/` | Project photos and portraits. A name ending in `-800` is the smaller copy that phones load |
| `img/experience/`, `img/education/`, `img/certs/` | Photos of jobs, community work, and studies, and certificate scans. A name ending in `-s` is the thumbnail |
| `img/hero/` | Photos in the wall on the opening screen, 620 px high. A name ending in `-s` is the 340 px copy for phones |
| `img/logo/` | The MHA logo: `mha.svg`, a bolder `favicon.svg` for browser tabs, and a PNG copy |
| `Profile.pdf` | The CV behind the "Download CV" button |

### Photos: only my own face stays visible

Before a photo goes on the site, blur the face of everyone else in it: teammates, students, lecturers, patients, residents, and people in the background, also in profile or on a wall portrait.

1. Blur the original file, strongly enough that it cannot be undone: shrink the face to a few pixels, enlarge it again, then add a Gaussian blur.
2. Make every copy (`-s`, `-800`) from the blurred file, never from the original.
3. Check the photo at full size before pushing. The repository is public, and git keeps every version that was ever pushed.

On screenshots, blur the names of other people too, children above all.

On certificate scans, hide signatures, dates of birth, addresses, parents' names, and ID or student numbers in the same way. The same goes for number plates, name tags, and student numbers on slides and banners.

### Opening screen

The logo draws itself, moves to the corner, and the photos spread out from behind the portrait. It takes about three seconds, and a tap, a key, or a scroll skips it. It does not play for links to one project, or for visitors whose device asks for less motion.

To change the photos in the wall, edit the `frame` elements inside `hero_wall` in `index.html`. `--r` is the width divided by the height, and `data-full` is the photo that opens on a click. The page repeats the rows by itself. The logo in the page is the `mha` symbol at the top of `index.html`, and it follows the accent colour.

### Photo decks

A `deck` is a hand of cards. A swipe to the left brings the next photo, a swipe to the right the one before; a mouse drag, a trackpad, and the arrow keys on its button do the same. A tap on the top card or on the button spreads all photos out into a gallery. To add a photo, copy a `deck_card` button in `index.html` without its `data-pos`, and change the count in the `deck_more` button below it. The page numbers the cards itself. The first card is the cover. A deck with the class `pile` is the large one in the side column. Without JavaScript every photo is visible.

### Circuit traces

The traces behind the sections are three drawings at the top of `index.html` (`#pcb1`, `#pcb2`, `#pcb3`). A section shows one with a `pcb` element; its classes set the corner (`tr`, `bl`, `br`, `le`). `wide` hides it on phones and tablets, and `phone` shows it only there. No traces cross, as on a real board.

### Year and clock

The year in the footer and the local time in the contact boxes come from the visitor's clock, in Surakarta time. Nothing to update in January.

### Colours

The site opens in dark mode with a blue accent. The button beside the menu switches between dark and light, and the browser remembers the choice. The colours of each mode are at the top of `css/site.css`. To change the default mode, edit `data-theme` in the first lines of `index.html`. To change the default accent, edit `data-color`.

### Notes

The bars under Services count how many of the 24 projects used each skill. Update them when the project list changes.

Each project has its own link, for example `#project/pantau`. The last part is the `data-slug` of its card in `index.html`.

After changing `css/site.css`, `js/site.js`, `js/init.js`, `js/plugins.js`, `video/1.mp4`, or `Profile.pdf`, change the `?v=` number after its name in `index.html`, so that browsers load the new file.

Every push to `main` deploys to GitHub Pages through `.github/workflows/static.yml`.

Poppins and Mulish are licensed under the SIL Open Font License (`css/font/`). Some icons come from Font Awesome Free (CC BY 4.0).
