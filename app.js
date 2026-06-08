// --- DOM Elements ---
const searchScreen = document.getElementById('search-screen');
const resultsScreen = document.getElementById('results-screen');
const searchBtn = document.getElementById('search-btn');
const backBtn = document.getElementById('back-btn');
const cityInput = document.getElementById('city-input');
const errorMsg = document.getElementById('error-msg');

const cityNameEl = document.getElementById('city-name');
const currentDescEl = document.getElementById('current-desc');
const currentTempEl = document.getElementById('current-temp');
const currentIconEl = document.getElementById('current-icon');
const forecastContainer = document.getElementById('forecast-container');

// --- Helper: Convert WMO Weather Codes to Emojis and Text ---
function getWeatherInterpretation(code) {
    if (code === 0) return { icon: "☀️", text: "Clear sky" };
    if (code === 1 || code === 2 || code === 3) return { icon: "⛅", text: "Partly cloudy" };
    if (code >= 45 && code <= 48) return { icon: "🌫️", text: "Fog" };
    if (code >= 51 && code <= 67) return { icon: "🌧️", text: "Rain" };
    if (code >= 71 && code <= 77) return { icon: "❄️", text: "Snow" };
    if (code >= 80 && code <= 82) return { icon: "🌦️", text: "Rain showers" };
    if (code >= 95) return { icon: "⛈️", text: "Thunderstorm" };
    return { icon: "☁️", text: "Unknown" };
}

// --- Helper: Get Day Name from Date String ---
function getDayName(dateStr, isToday = false) {
    if (isToday) return "Today";
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { weekday: 'short' });
}

// --- Event Listeners ---
searchBtn.addEventListener('click', handleSearch);

// Allow pressing "Enter" to search
cityInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') handleSearch();
});

backBtn.addEventListener('click', () => {
    resultsScreen.classList.add('hidden');
    searchScreen.classList.remove('hidden');
    cityInput.value = '';
});

// --- Main Search Logic ---
async function handleSearch() {
    const city = cityInput.value.trim();
    if (!city) return;

    errorMsg.classList.add('hidden');
    searchBtn.innerText = "⏳"; // Loading indicator

    try {
        // 1. Get Latitude and Longitude for the City
        const geoRes = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${city}&count=1`);
        const geoData = await geoRes.json();

        if (!geoData.results || geoData.results.length === 0) {
            throw new Error("City not found");
        }

        const location = geoData.results[0];
        
        // 2. Fetch Weather Data (Current + 5 Days Daily)
        const weatherRes = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${location.latitude}&longitude=${location.longitude}&current_weather=true&daily=weathercode,temperature_2m_max&timezone=auto`);
        const weatherData = await weatherRes.json();

        // 3. Update the UI with fetched data
        updateUI(location.name, weatherData);

    } catch (error) {
        errorMsg.classList.remove('hidden');
    } finally {
        searchBtn.innerText = "🔍"; // Reset button
    }
}

// --- UI Update Logic ---
function updateUI(cityName, data) {
    // 1. Update Current Weather
    const currentInfo = getWeatherInterpretation(data.current_weather.weathercode);
    cityNameEl.innerText = cityName;
    currentDescEl.innerText = currentInfo.text;
    currentIconEl.innerText = currentInfo.icon;
    currentTempEl.innerText = `${Math.round(data.current_weather.temperature)}°`;

    // 2. Clear out old forecast
    forecastContainer.innerHTML = '';

    // 3. Generate 5-Day Forecast (API returns arrays for daily data)
    // We loop through the first 5 days in the daily arrays
    for (let i = 0; i < 5; i++) {
        const date = data.daily.time[i];
        const maxTemp = Math.round(data.daily.temperature_2m_max[i]);
        const weatherInfo = getWeatherInterpretation(data.daily.weathercode[i]);
        const dayName = getDayName(date, i === 0);

        // Create the mini card HTML
        const dayCard = document.createElement('div');
        dayCard.className = 'forecast-day';
        dayCard.innerHTML = `
            <span class="day-name">${dayName}</span>
            <span class="forecast-icon">${weatherInfo.icon}</span>
            <span class="forecast-temp">${maxTemp}°</span>
        `;
        
        forecastContainer.appendChild(dayCard);
    }

    // 4. Switch Screens
    searchScreen.classList.add('hidden');
    resultsScreen.classList.remove('hidden');
}