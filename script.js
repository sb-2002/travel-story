// My Travel Story — built by Suraj Bhatta
// GitHub: github.com/sb-2002
// A personal travel map and timeline tracker
// ============================================================
// TRAVEL MAP — script.js
// What this file does (in order):
//   1. Load world map data from a CDN (TopoJSON format)
//   2. Draw the map using D3.js onto an SVG element
//   3. Handle country clicks — open the entry form
//   4. Save / remove entries to localStorage
//   5. Render the timeline from saved data
//   6. Update the stats bar
// ============================================================


// ── 1. DATA STORE ────────────────────────────────────────────
// "visits" is our main data structure.
// Shape: { "CountryName": { year: "2023", note: "...", id: 123 } }
// We read it from localStorage on load and write it back on every save.

const STORAGE_KEY = "travel-story-v1";

function loadVisits() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
  } catch {
    return {};
  }
}

function saveVisits(visits) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(visits));
}

// Our live copy of the data — everything reads/writes here
let visits = loadVisits();


// ── 2. COUNTRY NAME MAP ──────────────────────────────────────
// TopoJSON uses numeric ISO codes (e.g. 276 = Germany).
// We need a lookup table to turn those into readable names.
// This covers ~195 countries.

const COUNTRY_NAMES = {
  4:"Afghanistan",8:"Albania",12:"Algeria",24:"Angola",32:"Argentina",
  36:"Australia",40:"Austria",50:"Bangladesh",56:"Belgium",64:"Bhutan",
  68:"Bolivia",76:"Brazil",100:"Bulgaria",116:"Cambodia",120:"Cameroon",
  124:"Canada",152:"Chile",156:"China",170:"Colombia",188:"Costa Rica",
  191:"Croatia",192:"Cuba",196:"Cyprus",203:"Czech Republic",208:"Denmark",
  214:"Dominican Republic",218:"Ecuador",818:"Egypt",222:"El Salvador",
  231:"Ethiopia",246:"Finland",250:"France",266:"Gabon",276:"Germany",
  288:"Ghana",300:"Greece",320:"Guatemala",332:"Haiti",340:"Honduras",
  348:"Hungary",356:"India",360:"Indonesia",364:"Iran",368:"Iraq",
  372:"Ireland",376:"Israel",380:"Italy",388:"Jamaica",392:"Japan",
  400:"Jordan",398:"Kazakhstan",404:"Kenya",408:"North Korea",410:"South Korea",
  414:"Kuwait",418:"Laos",422:"Lebanon",430:"Liberia",434:"Libya",
  440:"Lithuania",442:"Luxembourg",484:"Mexico",504:"Morocco",508:"Mozambique",
  524:"Nepal",528:"Netherlands",554:"New Zealand",566:"Nigeria",578:"Norway",
  586:"Pakistan",591:"Panama",600:"Paraguay",604:"Peru",608:"Philippines",
  616:"Poland",620:"Portugal",630:"Puerto Rico",642:"Romania",643:"Russia",
  682:"Saudi Arabia",686:"Senegal",694:"Sierra Leone",703:"Slovakia",
  705:"Slovenia",706:"Somalia",710:"South Africa",724:"Spain",144:"Sri Lanka",
  729:"Sudan",752:"Sweden",756:"Switzerland",760:"Syria",762:"Tajikistan",
  764:"Thailand",768:"Togo",780:"Trinidad and Tobago",788:"Tunisia",792:"Turkey",
  800:"Uganda",804:"Ukraine",784:"United Arab Emirates",826:"United Kingdom",
  840:"United States",858:"Uruguay",860:"Uzbekistan",862:"Venezuela",
  704:"Vietnam",887:"Yemen",894:"Zambia",716:"Zimbabwe",
  12:"Algeria",32:"Argentina",36:"Australia",40:"Austria",50:"Bangladesh",
  112:"Belarus",204:"Benin",64:"Bhutan",68:"Bolivia",72:"Botswana",
  76:"Brazil",100:"Bulgaria",116:"Cambodia",120:"Cameroon",140:"Central African Republic",
  144:"Sri Lanka",148:"Chad",152:"Chile",156:"China",180:"DR Congo",178:"Republic of Congo",
  191:"Croatia",192:"Cuba",196:"Cyprus",203:"Czech Republic",208:"Denmark",
};

// Continent lookup by numeric ISO code (simplified)
const CONTINENT_MAP = {
  // Africa
  12:1,24:1,120:1,140:1,148:1,178:1,180:1,204:1,231:1,266:1,288:1,
  404:1,430:1,434:1,504:1,508:1,566:1,686:1,694:1,706:1,710:1,
  729:1,768:1,788:1,800:1,894:1,716:1,
  // Asia
  4:2,50:2,64:2,116:2,156:2,356:2,360:2,364:2,368:2,376:2,392:2,
  400:2,398:2,408:2,410:2,414:2,418:2,422:2,524:2,586:2,608:2,
  682:2,703:2,144:2,760:2,762:2,764:2,792:2,784:2,704:2,887:2,
  // Europe
  8:3,40:3,56:3,100:3,191:3,196:3,203:3,208:3,246:3,250:3,276:3,
  300:3,348:3,372:3,380:3,440:3,442:3,528:3,578:3,616:3,620:3,
  642:3,643:3,705:3,724:3,752:3,756:3,804:3,826:3,
  // North America
  124:4,192:4,214:4,222:4,320:4,332:4,340:4,484:4,591:4,630:4,780:4,840:4,
  // South America
  32:5,68:5,76:5,152:5,170:5,218:5,600:5,604:5,858:5,862:5,
  // Oceania
  36:6,554:6,
};


// ── 3. DRAW THE MAP WITH D3 ──────────────────────────────────
// D3 is a data-visualization library. Here we use it to:
//   a) Fetch the TopoJSON world map
//   b) Convert TopoJSON → GeoJSON features (individual country shapes)
//   c) Project those shapes onto a flat SVG using a map projection
//   d) Draw one <path> per country

const mapContainer = document.getElementById("map-container");
const mapLoading   = document.getElementById("map-loading");
const tooltip      = createTooltip();

// Dimensions — the SVG will be responsive via CSS but we set
// a logical coordinate space here (viewBox)
const WIDTH  = 960;
const HEIGHT = 500;

// Natural Earth projection: looks like a real world map
const projection = d3.geoNaturalEarth1()
  .scale(153)
  .translate([WIDTH / 2, HEIGHT / 2]);

// The path generator turns GeoJSON coordinates → SVG path strings
const pathGenerator = d3.geoPath().projection(projection);

// Create the SVG
const svg = d3.select("#map-container")
  .append("svg")
  .attr("viewBox", `0 0 ${WIDTH} ${HEIGHT}`)
  .attr("preserveAspectRatio", "xMidYMid meet")
  .attr("aria-label", "Interactive world map — click a country to log your visit");

// Ocean background
svg.append("rect")
  .attr("width", WIDTH)
  .attr("height", HEIGHT)
  .attr("fill", "#E8F0F8");

// Load the world map data from a CDN at runtime
// TopoJSON is a compact format for geographic data
fetch("https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/countries-110m.json")
  .then(res => {
    if (!res.ok) throw new Error("Map data failed to load");
    return res.json();
  })
  .then(world => {
    mapLoading.remove();

    // Convert TopoJSON → array of GeoJSON country features
    const countries = topojson.feature(world, world.objects.countries).features;

    // Draw one <path> per country
    svg.selectAll("path.country")
      .data(countries)
      .enter()
      .append("path")
      .attr("class", d => {
        const name = COUNTRY_NAMES[+d.id] || null;
        return "country" + (name && visits[name] ? " visited" : "");
      })
      .attr("d", pathGenerator)
      .attr("data-id", d => d.id)
      .attr("data-name", d => COUNTRY_NAMES[+d.id] || "Unknown territory")
      // Tooltip on hover
      .on("mousemove", function(event, d) {
        const name = COUNTRY_NAMES[+d.id];
        if (!name) return;
        const entry = visits[name];
        let tip = name;
        if (entry) tip += entry.year ? ` · ${entry.year}` : " · visited";
        showTooltip(event, tip);
      })
      .on("mouseleave", () => hideTooltip())
      // Click → open form
      .on("click", function(event, d) {
        const name = COUNTRY_NAMES[+d.id];
        if (!name || name === "Unknown territory") return;
        openForm(name);
      });
  })
  .catch(err => {
    mapLoading.textContent = "Could not load map. Check your internet connection.";
    console.error(err);
  });


// ── 4. TOOLTIP HELPERS ───────────────────────────────────────
function createTooltip() {
  const el = document.createElement("div");
  el.className = "map-tooltip";
  document.body.appendChild(el);
  return el;
}

function showTooltip(event, text) {
  tooltip.textContent = text;
  tooltip.classList.add("visible");
  moveTooltip(event);
}

function moveTooltip(event) {
  tooltip.style.left = (event.clientX + 14) + "px";
  tooltip.style.top  = (event.clientY - 28) + "px";
}

function hideTooltip() {
  tooltip.classList.remove("visible");
}


// ── 5. FORM LOGIC ────────────────────────────────────────────
// The form slides in when a country is clicked.
// It pre-fills existing data if the country is already logged.

const formOverlay     = document.getElementById("form-overlay");
const formClose       = document.getElementById("form-close");
const formCountryName = document.getElementById("form-country-name");
const formAlready     = document.getElementById("form-already");
const inputYear       = document.getElementById("input-year");
const inputNote       = document.getElementById("input-note");
const btnSave         = document.getElementById("btn-save");
const btnRemove       = document.getElementById("btn-remove");

let activeCountry = null; // which country is currently being edited

function openForm(countryName) {
  activeCountry = countryName;
  formCountryName.textContent = countryName;

  const existing = visits[countryName];
  if (existing) {
    formAlready.textContent = "Already in your story — update below";
    inputYear.value = existing.year || "";
    inputNote.value = existing.note || "";
    btnRemove.style.display = "inline-block";
  } else {
    formAlready.textContent = "";
    inputYear.value = "";
    inputNote.value = "";
    btnRemove.style.display = "none";
  }

  formOverlay.classList.add("open");
  formOverlay.setAttribute("aria-hidden", "false");
  inputYear.focus();
}

function closeForm() {
  formOverlay.classList.remove("open");
  formOverlay.setAttribute("aria-hidden", "true");
  activeCountry = null;
}

// Close on X button
formClose.addEventListener("click", closeForm);

// Close when clicking the dark backdrop (not the card itself)
formOverlay.addEventListener("click", function(e) {
  if (e.target === formOverlay) closeForm();
});

// Close with Escape key
document.addEventListener("keydown", function(e) {
  if (e.key === "Escape") closeForm();
});

// Save button
btnSave.addEventListener("click", function() {
  if (!activeCountry) return;

  // Store the entry
  visits[activeCountry] = {
    year: inputYear.value.trim(),
    note: inputNote.value.trim(),
  };

  saveVisits(visits);
  markCountryVisited(activeCountry, true);
  renderTimeline();
  updateStats();
  closeForm();
});

// Remove button
btnRemove.addEventListener("click", function() {
  if (!activeCountry) return;
  delete visits[activeCountry];
  saveVisits(visits);
  markCountryVisited(activeCountry, false);
  renderTimeline();
  updateStats();
  closeForm();
});


// ── 6. MAP STATE ─────────────────────────────────────────────
// Toggle the "visited" CSS class on a country <path>

function markCountryVisited(countryName, isVisited) {
  // Find the path whose data-name matches
  svg.selectAll("path.country")
    .filter(d => (COUNTRY_NAMES[+d.id] || "") === countryName)
    .classed("visited", isVisited);
}


// ── 7. TIMELINE RENDERER ─────────────────────────────────────
// Reads from "visits", sorts by year, and renders <li> cards.

const timelineEl    = document.getElementById("timeline");
const timelineEmpty = document.getElementById("timeline-empty");

function renderTimeline() {
  timelineEl.innerHTML = "";

  const entries = Object.entries(visits);

  if (entries.length === 0) {
    timelineEmpty.style.display = "block";
    return;
  }

  timelineEmpty.style.display = "none";

  // Sort: entries with a year come first, sorted ascending.
  // Entries with no year go to the end.
  entries.sort(([, a], [, b]) => {
    const ya = parseInt(a.year) || 9999;
    const yb = parseInt(b.year) || 9999;
    return ya - yb;
  });

  entries.forEach(([country, data]) => {
    const li = document.createElement("li");
    li.className = "timeline-item";
    li.innerHTML = `
      <p class="timeline-year">${data.year || "Year unknown"}</p>
      <p class="timeline-country">${country}</p>
      ${data.note
        ? `<p class="timeline-note">${escapeHTML(data.note)}</p>`
        : `<p class="timeline-no-note">No note added</p>`
      }
    `;
    // Click a timeline card to re-open the form for that country
    li.style.cursor = "pointer";
    li.title = "Click to edit";
    li.addEventListener("click", () => openForm(country));
    timelineEl.appendChild(li);
  });
}


// ── 8. STATS UPDATER ─────────────────────────────────────────
// Counts visited countries, unique continents, and % of world

const statCountries  = document.getElementById("stat-countries");
const statContinents = document.getElementById("stat-continents");
const statPct        = document.getElementById("stat-pct");

const TOTAL_COUNTRIES = 195; // UN-recognised + commonly tracked

function updateStats() {
  const visitedNames = Object.keys(visits);
  const count = visitedNames.length;

  // Work out which continents are represented
  // We map country names → numeric IDs → continent codes
  const nameToId = {};
  Object.entries(COUNTRY_NAMES).forEach(([id, name]) => {
    nameToId[name] = parseInt(id);
  });

  const continentSet = new Set();
  visitedNames.forEach(name => {
    const id = nameToId[name];
    const continent = CONTINENT_MAP[id];
    if (continent) continentSet.add(continent);
  });

  const pct = count === 0 ? "0%" : Math.round((count / TOTAL_COUNTRIES) * 100) + "%";

  statCountries.textContent  = count;
  statContinents.textContent = continentSet.size;
  statPct.textContent        = pct;
}


// ── 9. SECURITY HELPER ───────────────────────────────────────
// Always escape user-entered text before putting it in the DOM.
// This prevents XSS — if someone types <script> in a note, it
// renders as text, not as code.

function escapeHTML(str) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}


// ── 10. INITIALISE ────────────────────────────────────────────
// On page load, render whatever is already in localStorage.

renderTimeline();
updateStats();
