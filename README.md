# Muh Hafid Alkarim

Personal website of Muh Hafid Alkarim, Biomedical Engineering master's student at Universitas Gadjah Mada and research staff at Peneliti Teknologi Teknik Indonesia.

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
| `css/site.css` | Changes on top of the template (`css/style.css`, `css/colors.css`) |
| `js/site.js` | Project view and photo transition, stacking cards, magnetic buttons, text scramble, the project filter, and the check for a newer version of the page |
| `video/1.mp4` | The biosignal animation inside the headline |
| `img/portfolio/`, `img/projects/`, `img/about/` | Project photos and portraits. A name ending in `-800` is the smaller copy that phones load |
| `img/experience/`, `img/certs/` | Photos of jobs and community work, and certificate scans. A name ending in `-s` is the thumbnail |
| `Profile.pdf` | The CV behind the "Download CV" button |

The bars under Services count how many of the 23 projects used each skill. Update them when the project list changes.

Each project has its own link, for example `#project/pantau`. The last part is the `data-slug` of its card in `index.html`.

After changing `css/site.css`, `js/site.js`, `js/init.js`, `js/plugins.js`, or `Profile.pdf`, change the `?v=` number after its name in `index.html`, so that browsers load the new file.

Every push to `main` deploys to GitHub Pages through `.github/workflows/static.yml`.

Poppins and Mulish are licensed under the SIL Open Font License (`css/font/`). Some icons come from Font Awesome Free (CC BY 4.0).
