// script.js - COSMOS Space Dashboard Logic

// State to store planet data
let planetsData = [];

const planetColors = {
  mercury: '#eab308',
  venus: '#f97316',
  earth: '#3b82f6',
  mars: '#ef4444',
  jupiter: '#fb923c',
  saturn: '#facc15',
  uranus: '#06b6d4',
  neptune: '#2563eb'
};

document.addEventListener('DOMContentLoaded', () => {
  setupNavigation();
  
  // Load data for all sections
  loadTodayInSpace();
  setupApodDateControls();
  
  loadLaunches();
  loadPlanets();
});

// --- NAVIGATION ---
function setupNavigation() {
  const navLinks = document.querySelectorAll('.nav-link');
  const sections = document.querySelectorAll('.app-section');
  const sidebarToggle = document.getElementById('sidebar-toggle');
  const sidebar = document.getElementById('sidebar');

  navLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      
      // Update active nav link styles
      navLinks.forEach(l => {
        l.classList.remove('bg-blue-500/10', 'text-blue-400');
        l.classList.add('text-slate-300');
      });
      link.classList.add('bg-blue-500/10', 'text-blue-400');
      link.classList.remove('text-slate-300');

      // Switch active section
      const targetSection = link.getAttribute('data-section');
      sections.forEach(section => {
        if (section.id === targetSection) {
          section.classList.remove('hidden');
        } else {
          section.classList.add('hidden');
        }
      });
      
      // Close mobile sidebar if open
      if (window.innerWidth < 1024 && sidebar.classList.contains('sidebar-open')) {
        sidebar.classList.remove('sidebar-open');
      }
    });
  });
  
  // Mobile sidebar toggle
  if (sidebarToggle && sidebar) {
    sidebarToggle.addEventListener('click', () => {
      sidebar.classList.toggle('sidebar-open');
    });
  }
}

// --- 1. TODAY IN SPACE (NASA APOD API) ---
async function loadTodayInSpace(date = '') {
  const loadingElement = document.getElementById('apod-loading');
  const imageElement = document.getElementById('apod-image');
  const imageContainer = document.getElementById('apod-image-container');
  
  // Show loading state
  loadingElement.classList.remove('hidden');
  imageElement.classList.add('hidden');
  
  // Remove any existing video iframe
  const existingIframe = document.getElementById('apod-video');
  if (existingIframe) existingIframe.remove();

  // Replace DEMO_KEY with your own free key from https://api.nasa.gov if you hit rate limits
  const apiKey = 'DEMO_KEY';
  let url = `https://api.nasa.gov/planetary/apod?api_key=${apiKey}`;
  if (date) {
    url += `&date=${date}`;
  }

  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`API Error: ${response.status} (Likely Rate Limit on DEMO_KEY)`);
    const data = await response.json();

    // Update DOM (Success Path)
    document.getElementById('apod-title').textContent = data.title;
    document.getElementById('apod-date').textContent = `Astronomy Picture of the Day - ${formatDate(data.date)}`;
    document.getElementById('apod-explanation').textContent = data.explanation;
    
    const copyrightEl = document.getElementById('apod-copyright');
    if (data.copyright) {
      copyrightEl.textContent = `© ${data.copyright}`;
      copyrightEl.classList.remove('hidden');
    } else {
      copyrightEl.classList.add('hidden');
    }
    
    document.getElementById('apod-date-detail').innerHTML = `<i class="far fa-calendar mr-2"></i>${data.date}`;
    document.getElementById('apod-date-info').textContent = data.date;
    document.getElementById('apod-media-type').textContent = data.media_type === 'video' ? 'Video' : 'Image';

    // Handle Media (Image vs Video)
    if (data.media_type === 'video') {
      const iframe = document.createElement('iframe');
      iframe.id = 'apod-video';
      iframe.src = data.url;
      iframe.className = 'w-full h-full object-cover';
      iframe.setAttribute('allowfullscreen', 'true');
      iframe.setAttribute('frameborder', '0');
      imageContainer.insertBefore(iframe, imageElement);
    } else {
      imageElement.src = data.hdurl || data.url;
      imageElement.alt = data.title;
      imageElement.classList.remove('hidden');
    }
  } catch (error) {
    console.error('APOD Error:', error);
    
    // Proper Error State handling in the UI instead of fake data
    document.getElementById('apod-title').textContent = 'API Rate Limit Exceeded';
    const fallbackDate = date || new Date().toISOString().split('T')[0];
    document.getElementById('apod-date').textContent = `Astronomy Picture of the Day - ${formatDate(fallbackDate)}`;
    document.getElementById('apod-explanation').textContent = "Failed to load data. The NASA APOD API rate limit for the DEMO_KEY has been reached (30 requests/hour per IP). Please try again later or replace 'DEMO_KEY' with your own free API key from api.nasa.gov.";
    
    document.getElementById('apod-copyright').classList.add('hidden');
    document.getElementById('apod-date-detail').innerHTML = `<i class="fas fa-exclamation-triangle mr-2 text-yellow-400"></i>Unavailable`;
    document.getElementById('apod-date-info').textContent = 'Unavailable';
    document.getElementById('apod-media-type').textContent = 'Error';
    
    // Hide image and show error visual in container
    imageElement.classList.add('hidden');
  }

  loadingElement.classList.add('hidden');
}

function setupApodDateControls() {
  const dateInput = document.getElementById('apod-date-input');
  const loadDateBtn = document.getElementById('load-date-btn');
  const todayBtn = document.getElementById('today-apod-btn');
  
  // Set max date to today
  const today = new Date().toISOString().split('T')[0];
  dateInput.max = today;
  
  // Update displayed date when input changes
  dateInput.addEventListener('change', (e) => {
    const displaySpan = dateInput.nextElementSibling;
    if (displaySpan) displaySpan.textContent = formatDate(e.target.value);
    // Removed setting data-date to prevent CSS from displaying duplicate text
  });

  loadDateBtn.addEventListener('click', () => {
    if (dateInput.value) {
      loadTodayInSpace(dateInput.value);
    }
  });

  todayBtn.addEventListener('click', () => {
    dateInput.value = today;
    const displaySpan = dateInput.nextElementSibling;
    if (displaySpan) displaySpan.textContent = formatDate(today);
    loadTodayInSpace();
  });
}

function formatDate(dateStr) {
  const options = { year: 'numeric', month: 'short', day: 'numeric' };
  return new Date(dateStr).toLocaleDateString('en-US', options);
}

// --- 2. LAUNCHES (SpaceDevs Launch Library 2 API) ---
async function loadLaunches() {
  const launchesCount = document.getElementById('launches-count');
  const launchesCountMobile = document.getElementById('launches-count-mobile');
  
  try {
    const limit = 10;
    const url = `https://ll.thespacedevs.com/2.2.0/launch/upcoming/?limit=${limit}`;
    const response = await fetch(url);
    if (!response.ok) throw new Error('Failed to fetch launches');
    const data = await response.json();
    
    if (data.results && data.results.length > 0) {
      // Update count indicators
      launchesCount.textContent = `${data.results.length} Launches`;
      launchesCountMobile.textContent = data.results.length;
      
      const featured = data.results[0];
      const others = data.results.slice(1);
      
      renderFeaturedLaunch(featured);
      renderLaunchesGrid(others);
    }
  } catch (error) {
    console.error('Launches Error:', error);
    document.getElementById('featured-launch').innerHTML = '<p class="text-red-400 p-4">Error loading launches data. API may be rate limited.</p>';
  }
}

function renderFeaturedLaunch(launch) {
  const featuredContainer = document.getElementById('featured-launch');
  const launchDate = new Date(launch.net);
  const diffDays = Math.max(0, Math.ceil((launchDate - new Date()) / (1000 * 60 * 60 * 24)));
  
  const provider = launch.launch_service_provider?.name || 'Unknown Provider';
  const rocket = launch.rocket?.configuration?.name || 'Unknown Rocket';
  const location = launch.pad?.name || 'Unknown Pad';
  const country = launch.pad?.location?.country_code || 'Unknown Country';
  const description = launch.mission?.description || 'No detailed mission description available.';
  const imageHtml = launch.image ? 
    `<img src="${launch.image}" alt="${launch.name}" class="w-full h-full object-cover" />` : 
    `<div class="flex items-center justify-center h-full min-h-[400px] bg-slate-800"><i class="fas fa-rocket text-9xl text-slate-700/50"></i></div>`;
  
  featuredContainer.innerHTML = `
    <div class="relative bg-slate-800/30 border border-slate-700 rounded-3xl overflow-hidden group hover:border-blue-500/50 transition-all">
      <div class="absolute inset-0 bg-gradient-to-r from-blue-500/10 via-purple-500/10 to-pink-500/10 opacity-0 group-hover:opacity-100 transition-opacity"></div>
      <div class="relative grid grid-cols-1 lg:grid-cols-2 gap-6 p-8">
        <div class="flex flex-col justify-between">
          <div>
            <div class="flex items-center gap-3 mb-4">
              <span class="px-4 py-1.5 bg-blue-500/20 text-blue-400 rounded-full text-sm font-semibold flex items-center gap-2">
                <i class="fas fa-star"></i> Featured Launch
              </span>
              <span class="px-4 py-1.5 bg-green-500/20 text-green-400 rounded-full text-sm font-semibold">
                ${launch.status?.abbrev || 'TBD'}
              </span>
            </div>
            <h3 class="text-3xl font-bold mb-3 leading-tight">${launch.name}</h3>
            <div class="flex flex-col xl:flex-row xl:items-center gap-4 mb-6 text-slate-400">
              <div class="flex items-center gap-2"><i class="fas fa-building"></i><span>${provider}</span></div>
              <div class="flex items-center gap-2"><i class="fas fa-rocket"></i><span>${rocket}</span></div>
            </div>
            <div class="inline-flex items-center gap-3 px-6 py-3 bg-gradient-to-r from-blue-500/20 to-purple-500/20 rounded-xl mb-6">
              <i class="fas fa-clock text-2xl text-blue-400"></i>
              <div>
                <p class="text-2xl font-bold text-blue-400">${diffDays}</p>
                <p class="text-xs text-slate-400">Days Until Launch</p>
              </div>
            </div>
            <div class="grid xl:grid-cols-2 gap-4 mb-6">
              <div class="bg-slate-900/50 rounded-xl p-4">
                <p class="text-xs text-slate-400 mb-1 flex items-center gap-2"><i class="fas fa-calendar"></i>Launch Date</p>
                <p class="font-semibold">${formatDate(launch.net)}</p>
              </div>
              <div class="bg-slate-900/50 rounded-xl p-4">
                <p class="text-xs text-slate-400 mb-1 flex items-center gap-2"><i class="fas fa-clock"></i>Launch Time</p>
                <p class="font-semibold">${launchDate.toLocaleTimeString([], {timeStyle: 'short'})} UTC</p>
              </div>
              <div class="bg-slate-900/50 rounded-xl p-4">
                <p class="text-xs text-slate-400 mb-1 flex items-center gap-2"><i class="fas fa-map-marker-alt"></i>Location</p>
                <p class="font-semibold text-sm truncate" title="${location}">${location}</p>
              </div>
              <div class="bg-slate-900/50 rounded-xl p-4">
                <p class="text-xs text-slate-400 mb-1 flex items-center gap-2"><i class="fas fa-globe"></i>Country</p>
                <p class="font-semibold">${country}</p>
              </div>
            </div>
            <p class="text-slate-300 leading-relaxed mb-6">${description}</p>
          </div>
          <div class="flex flex-col md:flex-row gap-3">
            <button class="flex-1 self-start md:self-center px-6 py-3 bg-blue-500 rounded-xl hover:bg-blue-600 transition-colors font-semibold flex items-center justify-center gap-2">
              <i class="fas fa-info-circle"></i> View Full Details
            </button>
          </div>
        </div>
        <div class="relative">
          <div class="relative h-full min-h-[400px] rounded-2xl overflow-hidden bg-slate-900/50">
            ${imageHtml}
            <div class="absolute inset-0 bg-gradient-to-t from-slate-900 via-transparent to-transparent"></div>
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderLaunchesGrid(launches) {
  const gridContainer = document.getElementById('launches-grid');
  gridContainer.innerHTML = '';
  
  launches.forEach(launch => {
    const provider = launch.launch_service_provider?.name || 'Unknown Provider';
    const rocket = launch.rocket?.configuration?.name || 'Unknown Rocket';
    const location = launch.pad?.name || 'Unknown Pad';
    const launchDate = new Date(launch.net);
    const status = launch.status?.abbrev || 'TBD';
    const statusColor = status === 'Go' || status === 'Success' ? 'bg-green-500/90' : 
                        status === 'TBC' ? 'bg-yellow-500/90' : 'bg-blue-500/90';
    
    const imageHtml = launch.image ? 
      `<img src="${launch.image}" class="w-full h-full object-cover" alt="Launch Image" />` : 
      `<i class="fas fa-space-shuttle text-5xl text-slate-700"></i>`;

    const card = document.createElement('div');
    card.className = 'bg-slate-800/50 border border-slate-700 rounded-2xl overflow-hidden hover:border-blue-500/30 transition-all group cursor-pointer flex flex-col';
    card.innerHTML = `
      <div class="relative h-48 bg-slate-900/50 flex items-center justify-center overflow-hidden">
        ${imageHtml}
        <div class="absolute top-3 right-3">
          <span class="px-3 py-1 ${statusColor} text-white backdrop-blur-sm rounded-full text-xs font-semibold">
            ${status}
          </span>
        </div>
      </div>
      <div class="p-5 flex-1 flex flex-col">
        <div class="mb-3">
          <h4 class="font-bold text-lg mb-2 line-clamp-2 group-hover:text-blue-400 transition-colors" title="${launch.name}">
            ${launch.name}
          </h4>
          <p class="text-sm text-slate-400 flex items-center gap-2">
            <i class="fas fa-building text-xs"></i>
            ${provider}
          </p>
        </div>
        <div class="space-y-2 mb-4 flex-1">
          <div class="flex items-center gap-2 text-sm">
            <i class="fas fa-calendar text-slate-500 w-4"></i>
            <span class="text-slate-300">${formatDate(launch.net)}</span>
          </div>
          <div class="flex items-center gap-2 text-sm">
            <i class="fas fa-clock text-slate-500 w-4"></i>
            <span class="text-slate-300">${launchDate.toLocaleTimeString([], {timeStyle: 'short'})} UTC</span>
          </div>
          <div class="flex items-center gap-2 text-sm">
            <i class="fas fa-rocket text-slate-500 w-4"></i>
            <span class="text-slate-300 line-clamp-1" title="${rocket}">${rocket}</span>
          </div>
          <div class="flex items-center gap-2 text-sm">
            <i class="fas fa-map-marker-alt text-slate-500 w-4"></i>
            <span class="text-slate-300 line-clamp-1" title="${location}">${location}</span>
          </div>
        </div>
        <div class="flex items-center gap-2 pt-4 border-t border-slate-700">
          <button class="flex-1 px-4 py-2 bg-slate-700 rounded-lg hover:bg-slate-600 transition-colors text-sm font-semibold">Details</button>
          <button class="px-3 py-2 bg-slate-700 rounded-lg hover:bg-slate-600 transition-colors"><i class="far fa-heart"></i></button>
        </div>
      </div>
    `;
    gridContainer.appendChild(card);
  });
}

// --- 3. PLANETS (Solar System OpenData API) ---
async function loadPlanets() {
  try {
    const url = 'https://api.le-systeme-solaire.net/rest/bodies/';
    const response = await fetch(url);
    if (!response.ok) {
      console.warn(`Planets API returned ${response.status}. Using fallback data as the API now requires a key.`);
      throw new Error('API requires auth or failed');
    }
    const data = await response.json();
    
    // Filter out only the 8 planets and sort them by distance from the sun
    planetsData = data.bodies
      .filter(body => body.isPlanet)
      .sort((a, b) => a.semimajorAxis - b.semimajorAxis);
  } catch (error) {
    console.error('Planets Error (falling back to local data):', error);
    // Fallback data since the Solar System OpenData API introduced a mandatory Bearer token recently
    planetsData = getFallbackPlanetsData();
  }

  renderPlanetsGrid();
  renderPlanetsTable();
  
  // Select Earth by default if available
  if (planetsData.length > 0) {
    const earth = planetsData.find(p => p.englishName.toLowerCase() === 'earth') || planetsData[0];
    displayPlanetDetails(earth.englishName.toLowerCase());
  }
}

function getFallbackPlanetsData() {
  return [
    {
      englishName: "Mercury", isPlanet: true, semimajorAxis: 57909050, meanRadius: 2439.4,
      mass: { massValue: 3.3011, massExponent: 23 }, density: 5.4291,
      sideralOrbit: 87.969, sideralRotation: 1407.6, moons: null, gravity: 3.7,
      discoveredBy: "", discoveryDate: "", bodyType: "Planet",
      vol: { volValue: 6.083, volExponent: 10 }, perihelion: 46001200, aphelion: 69816900,
      eccentricity: 0.2056, inclination: 7.0, axialTilt: 0.034, avgTemp: 440, escape: 4250
    },
    {
      englishName: "Venus", isPlanet: true, semimajorAxis: 108208000, meanRadius: 6051.8,
      mass: { massValue: 4.8675, massExponent: 24 }, density: 5.243,
      sideralOrbit: 224.701, sideralRotation: -5832.5, moons: null, gravity: 8.87,
      discoveredBy: "", discoveryDate: "", bodyType: "Planet",
      vol: { volValue: 9.2843, volExponent: 11 }, perihelion: 107477000, aphelion: 108939000,
      eccentricity: 0.0067, inclination: 3.39, axialTilt: 177.36, avgTemp: 737, escape: 10360
    },
    {
      englishName: "Earth", isPlanet: true, semimajorAxis: 149598023, meanRadius: 6371.0,
      mass: { massValue: 5.9723, massExponent: 24 }, density: 5.5136,
      sideralOrbit: 365.256, sideralRotation: 23.9345, moons: [{moon: "La Lune"}], gravity: 9.8,
      discoveredBy: "", discoveryDate: "", bodyType: "Planet",
      vol: { volValue: 1.08321, volExponent: 12 }, perihelion: 147095000, aphelion: 152100000,
      eccentricity: 0.0167, inclination: 0.0, axialTilt: 23.44, avgTemp: 288, escape: 11190
    },
    {
      englishName: "Mars", isPlanet: true, semimajorAxis: 227939200, meanRadius: 3389.5,
      mass: { massValue: 6.4171, massExponent: 23 }, density: 3.9335,
      sideralOrbit: 686.98, sideralRotation: 24.6229, moons: [{}, {}], gravity: 3.71,
      discoveredBy: "", discoveryDate: "", bodyType: "Planet",
      vol: { volValue: 1.6318, volExponent: 11 }, perihelion: 206620000, aphelion: 249230000,
      eccentricity: 0.0934, inclination: 1.85, axialTilt: 25.19, avgTemp: 210, escape: 5030
    },
    {
      englishName: "Jupiter", isPlanet: true, semimajorAxis: 778570000, meanRadius: 69911,
      mass: { massValue: 1.8982, massExponent: 27 }, density: 1.3262,
      sideralOrbit: 4332.59, sideralRotation: 9.925, moons: new Array(95).fill({}), gravity: 24.79,
      discoveredBy: "", discoveryDate: "", bodyType: "Planet",
      vol: { volValue: 1.43128, volExponent: 15 }, perihelion: 740520000, aphelion: 816620000,
      eccentricity: 0.0489, inclination: 1.304, axialTilt: 3.13, avgTemp: 165, escape: 59500
    },
    {
      englishName: "Saturn", isPlanet: true, semimajorAxis: 1433250000, meanRadius: 58232,
      mass: { massValue: 5.6834, massExponent: 26 }, density: 0.687,
      sideralOrbit: 10759.22, sideralRotation: 10.656, moons: new Array(146).fill({}), gravity: 10.44,
      discoveredBy: "", discoveryDate: "", bodyType: "Planet",
      vol: { volValue: 8.2713, volExponent: 14 }, perihelion: 1352550000, aphelion: 1513325000,
      eccentricity: 0.0565, inclination: 2.485, axialTilt: 26.73, avgTemp: 134, escape: 35500
    },
    {
      englishName: "Uranus", isPlanet: true, semimajorAxis: 2870930000, meanRadius: 25362,
      mass: { massValue: 8.681, massExponent: 25 }, density: 1.27,
      sideralOrbit: 30685.4, sideralRotation: -17.14, moons: new Array(28).fill({}), gravity: 8.69,
      discoveredBy: "William Herschel", discoveryDate: "13/03/1781", bodyType: "Planet",
      vol: { volValue: 6.833, volExponent: 13 }, perihelion: 2741300000, aphelion: 3003620000,
      eccentricity: 0.0457, inclination: 0.772, axialTilt: 97.77, avgTemp: 76, escape: 21300
    },
    {
      englishName: "Neptune", isPlanet: true, semimajorAxis: 4498300000, meanRadius: 24622,
      mass: { massValue: 1.0241, massExponent: 26 }, density: 1.638,
      sideralOrbit: 60189, sideralRotation: 16.11, moons: new Array(16).fill({}), gravity: 11.15,
      discoveredBy: "Urbain Le Verrier", discoveryDate: "23/09/1846", bodyType: "Planet",
      vol: { volValue: 6.254, volExponent: 13 }, perihelion: 4444450000, aphelion: 4553950000,
      eccentricity: 0.0113, inclination: 1.769, axialTilt: 28.32, avgTemp: 72, escape: 23500
    }
  ];
}

function renderPlanetsGrid() {
  const gridContainer = document.getElementById('planets-grid');
  gridContainer.innerHTML = '';
  
  planetsData.forEach(planet => {
    const planetId = planet.englishName.toLowerCase();
    const color = planetColors[planetId] || '#ffffff';
    // Convert semimajor axis from km to Astronomical Units (AU) roughly
    const distanceAU = (planet.semimajorAxis / 149597870.7).toFixed(2);
    
    const card = document.createElement('div');
    card.className = 'planet-card bg-slate-800/50 border border-slate-700 rounded-2xl p-4 transition-all cursor-pointer group';
    card.setAttribute('data-planet-id', planetId);
    card.style.setProperty('--planet-color', color);
    
    // Inline hover styles similar to existing HTML
    card.onmouseover = function() { this.style.borderColor = color + '80'; };
    card.onmouseout = function() { this.style.borderColor = '#334155'; };
    
    card.addEventListener('click', () => displayPlanetDetails(planetId));

    card.innerHTML = `
      <div class="relative mb-3 h-24 flex items-center justify-center">
        <img class="w-20 h-20 object-contain group-hover:scale-110 transition-transform" 
             src="./assets/images/${planetId}.png" 
             onerror="this.src='./assets/images/placeholder.webp'"
             alt="${planet.englishName}" />
      </div>
      <h4 class="font-semibold text-center text-sm">${planet.englishName}</h4>
      <p class="text-xs text-slate-400 text-center">${distanceAU} AU</p>
    `;
    gridContainer.appendChild(card);
  });
}

function renderPlanetsTable() {
  const tbody = document.getElementById('planet-comparison-tbody');
  tbody.innerHTML = '';
  
  planetsData.forEach(planet => {
    const planetId = planet.englishName.toLowerCase();
    const color = planetColors[planetId] || '#ffffff';
    const distanceAU = (planet.semimajorAxis / 149597870.7).toFixed(2);
    const diameter = (planet.meanRadius * 2).toLocaleString();
    const massEarthRatio = planet.mass ? ((planet.mass.massValue * Math.pow(10, planet.mass.massExponent)) / (5.972 * Math.pow(10, 24))).toFixed(3) : 'N/A';
    const orbitDays = planet.sideralOrbit;
    const orbitalPeriod = orbitDays > 365 ? (orbitDays / 365.25).toFixed(1) + ' years' : orbitDays.toFixed(1) + ' days';
    const moonsCount = planet.moons ? planet.moons.length : 0;
    
    // Basic heuristic for type
    const isGas = ['jupiter', 'saturn'].includes(planetId);
    const isIce = ['uranus', 'neptune'].includes(planetId);
    const typeLabel = isGas ? 'Gas Giant' : isIce ? 'Ice Giant' : 'Terrestrial';
    const typeClasses = isGas ? 'bg-purple-500/50 text-purple-200' : 
                        isIce ? 'bg-cyan-500/50 text-cyan-200' : 
                        'bg-orange-500/50 text-orange-200';

    const tr = document.createElement('tr');
    tr.className = 'hover:bg-slate-800/30 transition-colors';
    
    tr.innerHTML = `
      <td class="px-4 md:px-6 py-3 md:py-4 sticky left-0 bg-slate-800 z-10">
        <div class="flex items-center space-x-2 md:space-x-3">
          <div class="w-6 h-6 md:w-8 md:h-8 rounded-full flex-shrink-0" style="background-color: ${color}"></div>
          <span class="font-semibold text-sm md:text-base whitespace-nowrap">${planet.englishName}</span>
        </div>
      </td>
      <td class="px-4 md:px-6 py-3 md:py-4 text-slate-300 text-sm md:text-base whitespace-nowrap">${distanceAU}</td>
      <td class="px-4 md:px-6 py-3 md:py-4 text-slate-300 text-sm md:text-base whitespace-nowrap">${diameter}</td>
      <td class="px-4 md:px-6 py-3 md:py-4 text-slate-300 text-sm md:text-base whitespace-nowrap">${massEarthRatio}</td>
      <td class="px-4 md:px-6 py-3 md:py-4 text-slate-300 text-sm md:text-base whitespace-nowrap">${orbitalPeriod}</td>
      <td class="px-4 md:px-6 py-3 md:py-4 text-slate-300 text-sm md:text-base whitespace-nowrap">${moonsCount}</td>
      <td class="px-4 md:px-6 py-3 md:py-4 whitespace-nowrap">
        <span class="px-2 py-1 rounded text-xs ${typeClasses}">${typeLabel}</span>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

function displayPlanetDetails(planetId) {
  const planet = planetsData.find(p => p.englishName.toLowerCase() === planetId);
  if (!planet) return;
  
  // Highlight active card
  document.querySelectorAll('.planet-card').forEach(c => c.classList.remove('ring-2', 'ring-blue-500'));
  const activeCard = document.querySelector(`.planet-card[data-planet-id="${planetId}"]`);
  if (activeCard) activeCard.classList.add('ring-2', 'ring-blue-500');

  // Update Detail View
  document.getElementById('planet-detail-name').textContent = planet.englishName;
  const imgEl = document.getElementById('planet-detail-image');
  imgEl.src = `./assets/images/${planetId}.png`;
  imgEl.alt = planet.englishName;
  
  // Create a dynamic description since API doesn't provide one
  const desc = `${planet.englishName} is a planet in our solar system, orbiting the Sun at an average distance of ${(planet.semimajorAxis / 149597870.7).toFixed(2)} Astronomical Units. It has a mean radius of ${planet.meanRadius.toLocaleString()} km and takes approximately ${planet.sideralOrbit > 365 ? (planet.sideralOrbit/365.25).toFixed(2) + ' Earth years' : planet.sideralOrbit + ' Earth days'} to complete one orbit.`;
  document.getElementById('planet-detail-description').textContent = desc;

  // Stats
  document.getElementById('planet-distance').textContent = (planet.semimajorAxis / 1000000).toFixed(1) + 'M km';
  document.getElementById('planet-radius').textContent = planet.meanRadius.toLocaleString() + ' km';
  document.getElementById('planet-mass').textContent = planet.mass ? `${planet.mass.massValue.toFixed(2)} × 10^${planet.mass.massExponent} kg` : 'Unknown';
  document.getElementById('planet-density').textContent = planet.density ? planet.density.toFixed(2) + ' g/cm³' : 'Unknown';
  
  const orbitDays = planet.sideralOrbit;
  document.getElementById('planet-orbital-period').textContent = orbitDays > 365 ? (orbitDays / 365.25).toFixed(2) + ' years' : orbitDays.toFixed(1) + ' days';
  document.getElementById('planet-rotation').textContent = Math.abs(planet.sideralRotation).toFixed(1) + ' hours';
  document.getElementById('planet-moons').textContent = planet.moons ? planet.moons.length : '0';
  document.getElementById('planet-gravity').textContent = planet.gravity ? planet.gravity + ' m/s²' : 'Unknown';

  // Discovery Info
  document.getElementById('planet-discoverer').textContent = planet.discoveredBy || 'Known since antiquity';
  document.getElementById('planet-discovery-date').textContent = planet.discoveryDate || 'Ancient';
  document.getElementById('planet-body-type').textContent = planet.bodyType || 'Planet';
  
  const volumeEl = document.getElementById('planet-volume');
  if (planet.vol) {
    volumeEl.textContent = `${planet.vol.volValue.toFixed(2)} × 10^${planet.vol.volExponent} km³`;
  } else {
    volumeEl.textContent = 'Unknown';
  }

  // Orbital Characteristics
  document.getElementById('planet-perihelion').textContent = (planet.perihelion / 1000000).toFixed(1) + 'M km';
  document.getElementById('planet-aphelion').textContent = (planet.aphelion / 1000000).toFixed(1) + 'M km';
  document.getElementById('planet-eccentricity').textContent = planet.eccentricity.toFixed(4);
  document.getElementById('planet-inclination').textContent = planet.inclination.toFixed(2) + '°';
  document.getElementById('planet-axial-tilt').textContent = (planet.axialTilt || 0).toFixed(2) + '°';
  
  const tempC = Math.round(planet.avgTemp - 273.15); // Kelvin to Celsius
  document.getElementById('planet-temp').textContent = !isNaN(tempC) ? tempC + '°C' : 'Unknown';
  document.getElementById('planet-escape').textContent = planet.escape ? (planet.escape / 1000).toFixed(1) + ' km/s' : 'Unknown';
  
  // Quick Facts (Dynamic Generation)
  const factsList = document.getElementById('planet-facts');
  factsList.innerHTML = '';
  
  const facts = [
    `Average temperature is around ${!isNaN(tempC) ? tempC + '°C' : 'Unknown'}`,
    planet.moons ? `Has a total of ${planet.moons.length} known moons` : `Has no known moons`,
    `Gravity is ${planet.gravity ? planet.gravity + ' m/s²' : 'Unknown'}`,
    `Completes a rotation every ${Math.abs(planet.sideralRotation).toFixed(1)} hours`
  ];
  
  facts.forEach(fact => {
    factsList.innerHTML += `
      <li class="flex items-start">
        <i class="fas fa-check text-green-400 mt-1 mr-2"></i>
        <span class="text-slate-300">${fact}</span>
      </li>
    `;
  });
}
