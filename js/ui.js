import { DECADES } from './config.js';
import * as state from './state.js';
import { getChartTypeKey } from './utils.js';
import { searchCities, fetchTemperatureData } from './api.js';
import { updateSceneColors, switchChart } from './three-scene.js';
import { updateCharts, setHoveredCity } from './visualization.js';

// Theme management
export function toggleTheme() {
    state.setDarkMode(!state.isDarkMode);
    document.documentElement.setAttribute('data-theme', state.isDarkMode ? 'dark' : 'light');
    localStorage.setItem('theme', state.isDarkMode ? 'dark' : 'light');
    document.getElementById('themeToggle').classList.toggle('active', state.isDarkMode);
    updateSceneColors();
}

export function loadTheme() {
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark') {
        state.setDarkMode(true);
        document.documentElement.setAttribute('data-theme', 'dark');
        document.getElementById('themeToggle').classList.add('active');
    }
}

// Unit management
export function updateUnitDisplay() {
    if (state.dataType === 'rainfall') {
        document.getElementById('unitLabel').textContent = 'mm';
        document.getElementById('footerUnit').textContent = 'mm';
    } else if (state.dataType === 'sunlight') {
        document.getElementById('unitLabel').textContent = '小时';
        document.getElementById('footerUnit').textContent = '小时';
    } else {
        const unit = state.useCelsius ? '°C' : '°F';
        document.getElementById('unitLabel').textContent = unit;
        document.getElementById('footerUnit').textContent = unit;
    }
    document.getElementById('unitToggle').classList.toggle('active', state.useCelsius);
}

export function toggleUnit() {
    state.setCelsius(!state.useCelsius);
    localStorage.setItem('unit', state.useCelsius ? 'celsius' : 'fahrenheit');
    updateUnitDisplay();
    updateCharts();
}

export function loadUnit() {
    const savedUnit = localStorage.getItem('unit');
    if (savedUnit === 'celsius') {
        state.setCelsius(true);
        updateUnitDisplay();
    }
}

// Temperature type toggle
export function updateTempTypeToggle() {
    const chartType = getChartTypeKey();
    switchChart(chartType);
}

// URL State Management
export function encodeStateToURL() {
    const params = new URLSearchParams();

    params.set('dataType', state.dataType);
    params.set('tempType', state.tempType);
    params.set('tempMetric', state.tempMetric);
    if (state.useCelsius) params.set('unit', 'c');
    if (state.isDarkMode) params.set('theme', 'dark');

    state.selectedCities.forEach((city, i) => {
        if (city) {
            params.set(`c${i}`, `${city.name}|${city.latitude}|${city.longitude}|${city.country || ''}|${city.admin1 || ''}`);
            params.set(`d${i}`, state.selectedDecades[i]);
        }
    });

    return `${window.location.origin}${window.location.pathname}?${params.toString()}`;
}

export async function decodeStateFromURL() {
    const params = new URLSearchParams(window.location.search);
    if (params.size === 0) return false;

    if (params.has('dataType')) {
        state.setDataType(params.get('dataType'));
        document.querySelectorAll('#dataTypeToggle .toggle-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.value === state.dataType);
        });
        const tempTypeSelector = document.getElementById('tempTypeSelector');
        tempTypeSelector.style.display = state.dataType === 'temperature' ? 'block' : 'none';
        const unitToggleContainer = document.getElementById('unitToggle').parentElement;
        unitToggleContainer.style.display = state.dataType === 'temperature' ? 'flex' : 'none';
    }

    if (params.has('tempType')) {
        state.setTempType(params.get('tempType'));
        document.querySelectorAll('#tempTypeToggle .toggle-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.value === state.tempType);
        });
    }

    if (params.has('tempMetric')) {
        state.setTempMetric(params.get('tempMetric'));
        document.querySelectorAll('#tempMetricToggle .toggle-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.value === state.tempMetric);
        });
    }

    if (params.get('unit') === 'c') {
        state.setCelsius(true);
        updateUnitDisplay();
    }

    if (params.get('theme') === 'dark' && !state.isDarkMode) {
        toggleTheme();
    }

    updateTempTypeToggle();

    const citiesToLoad = [];
    for (let i = 0; i < 3; i++) {
        const cityParam = params.get(`c${i}`);
        const decadeParam = params.get(`d${i}`);

        if (cityParam) {
            const [name, lat, lon, country, admin1] = cityParam.split('|');
            const decade = decadeParam ? parseInt(decadeParam) : DECADES[0].value;

            state.selectedDecades[i] = decade;
            const decadeSelect = document.getElementById(`decade${i + 1}`);
            if (decadeSelect) decadeSelect.value = decade;

            citiesToLoad.push({
                index: i,
                city: {
                    name,
                    latitude: parseFloat(lat),
                    longitude: parseFloat(lon),
                    country: country || undefined,
                    admin1: admin1 || undefined
                }
            });
        }
    }

    for (const { index, city } of citiesToLoad) {
        await loadCityFromURL(city, index);
    }

    return citiesToLoad.length > 0;
}

async function loadCityFromURL(city, index) {
    const loadingDiv = document.getElementById(`loading${index + 1}`);
    const errorDiv = document.getElementById(`error${index + 1}`);
    const decade = state.selectedDecades[index];

    errorDiv.innerHTML = '';
    loadingDiv.innerHTML = `<div class="loading-indicator"><div class="spinner"></div>正在加载 ${city.name}...</div>`;

    try {
        const tempData = await fetchTemperatureData(city.latitude, city.longitude, decade);

        state.selectedCities[index] = {
            name: city.name,
            country: city.country,
            admin1: city.admin1,
            latitude: city.latitude,
            longitude: city.longitude,
            decade: decade,
            ...tempData
        };

        loadingDiv.innerHTML = '';
        renderSelectedCity(index);
        updateCharts();
    } catch (error) {
        loadingDiv.innerHTML = '';
        errorDiv.innerHTML = `<div class="error-message">加载 ${city.name} 失败，请重试。</div>`;
    }
}

export async function shareCurrentState() {
    const url = encodeStateToURL();
    const shareBtn = document.getElementById('shareBtn');
    const shareBtnText = document.getElementById('shareBtnText');

    try {
        await navigator.clipboard.writeText(url);
        shareBtn.classList.add('copied');
        shareBtnText.textContent = '已复制！';
        window.history.replaceState({}, '', url);

        setTimeout(() => {
            shareBtn.classList.remove('copied');
            shareBtnText.textContent = '分享';
        }, 2000);
    } catch (err) {
        const textArea = document.createElement('textarea');
        textArea.value = url;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);

        shareBtn.classList.add('copied');
        shareBtnText.textContent = '已复制！';
        window.history.replaceState({}, '', url);

        setTimeout(() => {
            shareBtn.classList.remove('copied');
            shareBtnText.textContent = '分享';
        }, 2000);
    }
}

// Search input setup
export function setupSearchInput(index) {
    const input = document.getElementById(`search${index + 1}`);
    const dropdown = document.getElementById(`dropdown${index + 1}`);

    input.addEventListener('input', () => {
        clearTimeout(state.searchTimeouts[index]);
        const query = input.value.trim();

        if (query.length < 2) {
            dropdown.classList.remove('show');
            return;
        }

        state.searchTimeouts[index] = setTimeout(async () => {
            const results = await searchCities(query);
            renderDropdown(dropdown, results, index);
        }, 300);
    });

    input.addEventListener('focus', () => {
        if (dropdown.children.length > 0) {
            dropdown.classList.add('show');
        }
    });

    document.addEventListener('click', (e) => {
        if (!e.target.closest(`#search${index + 1}`) && !e.target.closest(`#dropdown${index + 1}`)) {
            dropdown.classList.remove('show');
        }
    });
}

function renderDropdown(dropdown, results, index) {
    dropdown.innerHTML = '';

    if (results.length === 0) {
        dropdown.classList.remove('show');
        return;
    }

    results.forEach(city => {
        const item = document.createElement('div');
        item.className = 'autocomplete-item';

        const admin = [city.admin1, city.country].filter(Boolean).join(', ');
        item.innerHTML = `
            <div class="city-name">${city.name}</div>
            <div class="city-details">${admin}</div>
        `;

        item.addEventListener('click', () => selectCity(city, index));
        dropdown.appendChild(item);
    });

    dropdown.classList.add('show');
}

async function selectCity(city, index) {
    const dropdown = document.getElementById(`dropdown${index + 1}`);
    const input = document.getElementById(`search${index + 1}`);
    const loadingDiv = document.getElementById(`loading${index + 1}`);
    const errorDiv = document.getElementById(`error${index + 1}`);
    const decade = state.selectedDecades[index];

    dropdown.classList.remove('show');
    input.value = '';
    errorDiv.innerHTML = '';

    loadingDiv.innerHTML = `<div class="loading-indicator"><div class="spinner"></div>正在加载 ${decade} 年代数据...</div>`;

    try {
        const tempData = await fetchTemperatureData(city.latitude, city.longitude, decade);

        state.selectedCities[index] = {
            name: city.name,
            country: city.country,
            admin1: city.admin1,
            latitude: city.latitude,
            longitude: city.longitude,
            decade: decade,
            ...tempData
        };

        loadingDiv.innerHTML = '';
        renderSelectedCity(index);
        updateCharts();

    } catch (error) {
        loadingDiv.innerHTML = '';
        errorDiv.innerHTML = `<div class="error-message">数据加载失败，请重试。</div>`;
    }
}

export async function onDecadeChange(index) {
    const decadeSelect = document.getElementById(`decade${index + 1}`);
    const newDecade = parseInt(decadeSelect.value, 10);
    state.selectedDecades[index] = newDecade;

    const city = state.selectedCities[index];
    if (city) {
        const loadingDiv = document.getElementById(`loading${index + 1}`);
        const errorDiv = document.getElementById(`error${index + 1}`);
        errorDiv.innerHTML = '';

        loadingDiv.innerHTML = `<div class="loading-indicator"><div class="spinner"></div>正在加载 ${newDecade} 年代数据...</div>`;

        try {
            const tempData = await fetchTemperatureData(city.latitude, city.longitude, newDecade);

            state.selectedCities[index] = {
                ...city,
                decade: newDecade,
                ...tempData
            };

            loadingDiv.innerHTML = '';
            renderSelectedCity(index);
            updateCharts();

        } catch (error) {
            loadingDiv.innerHTML = '';
            errorDiv.innerHTML = `<div class="error-message">数据加载失败，请重试。</div>`;
        }
    }
}

export function renderSelectedCity(index) {
    const selectedDiv = document.getElementById(`selected${index + 1}`);
    const city = state.selectedCities[index];

    if (!city) {
        selectedDiv.innerHTML = '';
        return;
    }

    const colorClass = index === 0 ? '' : `color-${index + 1}`;
    const location = [city.admin1, city.country].filter(Boolean).join(', ');
    const decadeLabel = city.decade ? `(${city.decade}年代)` : '';

    selectedDiv.innerHTML = `
        <div class="selected-city ${colorClass}">
            <div class="city-info">
                <span class="name">${city.name} ${decadeLabel}</span>
                <span class="country">${location}</span>
            </div>
            <button class="remove-btn" onclick="window.removeCity(${index})">&times;</button>
        </div>
    `;
}

export function removeCity(index) {
    state.selectedCities[index] = null;
    document.getElementById(`selected${index + 1}`).innerHTML = '';
    document.getElementById(`error${index + 1}`).innerHTML = '';
    updateCharts();
}

// Make removeCity available globally for onclick handler
window.removeCity = removeCity;

// Setup legend hover interactions
export function setupLegendInteractions() {
    for (let i = 0; i < 3; i++) {
        const legendItem = document.getElementById(`legend${i + 1}`);
        legendItem.addEventListener('mouseenter', () => setHoveredCity(i));
        legendItem.addEventListener('mouseleave', () => setHoveredCity(-1));
    }
}

// Setup data type toggle
export function setupDataTypeToggle() {
    document.querySelectorAll('#dataTypeToggle .toggle-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('#dataTypeToggle .toggle-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            state.setDataType(btn.dataset.value);

            const tempTypeSelector = document.getElementById('tempTypeSelector');
            tempTypeSelector.style.display = state.dataType === 'temperature' ? 'block' : 'none';

            const unitToggleContainer = document.getElementById('unitToggle').parentElement;
            unitToggleContainer.style.display = state.dataType === 'temperature' ? 'flex' : 'none';

            updateUnitDisplay();
            updateTempTypeToggle();
        });
    });
}

// Setup temperature type toggles
export function setupTempTypeToggles() {
    document.querySelectorAll('#tempTypeToggle .toggle-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('#tempTypeToggle .toggle-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            state.setTempType(btn.dataset.value);
            updateTempTypeToggle();
        });
    });

    document.querySelectorAll('#tempMetricToggle .toggle-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('#tempMetricToggle .toggle-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            state.setTempMetric(btn.dataset.value);
            updateTempTypeToggle();
        });
    });
}

// Initialize decade dropdowns
export function initializeDecadeDropdowns() {
    for (let i = 0; i < 3; i++) {
        const decadeSelect = document.getElementById(`decade${i + 1}`);
        DECADES.forEach(decade => {
            const option = document.createElement('option');
            option.value = decade.value;
            option.textContent = decade.label;
            if (decade.value === state.selectedDecades[i]) {
                option.selected = true;
            }
            decadeSelect.appendChild(option);
        });
        decadeSelect.addEventListener('change', () => onDecadeChange(i));
    }
}
