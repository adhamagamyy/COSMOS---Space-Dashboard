# 🚀 COSMOS — Space Dashboard

A space dashboard built with **HTML, CSS and vanilla JavaScript** that pulls live data from three public APIs: NASA's Astronomy Picture of the Day, upcoming rocket launches, and facts about the planets of the solar system.

![HTML5](https://img.shields.io/badge/HTML5-e34f26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572b6?style=for-the-badge&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-f7df1e?style=for-the-badge&logo=javascript&logoColor=black)

<!-- Add your deployed link and screenshots here:
🌐 **Live demo:** https://your-app.netlify.app
-->

## ✨ Features

- **Today in Space:** NASA's Astronomy Picture of the Day with its title, explanation, copyright and media type. Pick any date, or jump back to today.
- **Launches:** upcoming launches from The Space Devs, with a featured launch and a grid of the next ones.
- **Planets:** a grid of the solar system's planets from the Solar System OpenData API. Click a planet for its details, or use the comparison table. Built-in fallback data is used if the API is unavailable.
- **Sidebar navigation** with a toggle for mobile screens, loading states and error handling.

## 🔌 APIs

| Section | API |
| --- | --- |
| Today in Space | [NASA APOD](https://api.nasa.gov/) |
| Launches | [Launch Library 2 (The Space Devs)](https://ll.thespacedevs.com/) |
| Planets | [Solar System OpenData](https://api.le-systeme-solaire.net/) |

The NASA requests use the shared `DEMO_KEY`, which has strict rate limits. For regular use, get a free key at [api.nasa.gov](https://api.nasa.gov) and replace it in `assets/js/index.js`.

## 📂 Project structure

```
├── index.html
└── assets/
    ├── css/style.css
    └── js/index.js
```

## 🚀 Getting started

No build step is needed.

```bash
git clone https://github.com/adhamagamyy/COSMOS---Space-Dashboard.git
cd COSMOS---Space-Dashboard
```

Open `index.html` in your browser, or use the VS Code **Live Server** extension.

## 👤 Author

**Adham Agamy** — Frontend Developer · [GitHub](https://github.com/adhamagamyy) · [LinkedIn](https://linkedin.com/in/adham-agamyy-19805b311)
