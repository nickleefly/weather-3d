import { API_KEY, CACHE_PREFIX, CACHE_VERSION, DECADES } from './config.js';

// Cache functions
function getCacheKey(lat, lon, decade) {
    const roundedLat = Math.round(lat * 100) / 100;
    const roundedLon = Math.round(lon * 100) / 100;
    return `${CACHE_PREFIX}${CACHE_VERSION}${roundedLat}_${roundedLon}_${decade}`;
}

function getFromCache(lat, lon, decade) {
    try {
        const key = getCacheKey(lat, lon, decade);
        const cached = localStorage.getItem(key);
        if (cached) {
            return JSON.parse(cached);
        }
    } catch (e) {
        console.warn('Cache read error:', e);
    }
    return null;
}

function saveToCache(lat, lon, decade, data) {
    try {
        const key = getCacheKey(lat, lon, decade);
        localStorage.setItem(key, JSON.stringify(data));
    } catch (e) {
        console.warn('Cache write error:', e);
        if (e.name === 'QuotaExceededError') {
            clearOldCache();
        }
    }
}

function clearOldCache() {
    try {
        const keysToRemove = [];
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && key.startsWith(CACHE_PREFIX)) {
                keysToRemove.push(key);
            }
        }
        keysToRemove.slice(0, Math.ceil(keysToRemove.length / 2)).forEach(key => {
            localStorage.removeItem(key);
        });
    } catch (e) {
        console.warn('Cache clear error:', e);
    }
}

// Retry with exponential backoff
async function fetchWithRetry(url, maxRetries = 3) {
    let lastError;
    for (let attempt = 0; attempt < maxRetries; attempt++) {
        try {
            const response = await fetch(url);
            if (response.status === 429) {
                const waitTime = Math.pow(2, attempt) * 1000 + Math.random() * 1000;
                console.log(`Rate limited. Retrying in ${Math.round(waitTime / 1000)}s...`);
                await new Promise(resolve => setTimeout(resolve, waitTime));
                continue;
            }
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }
            return await response.json();
        } catch (error) {
            lastError = error;
            if (attempt < maxRetries - 1) {
                const waitTime = Math.pow(2, attempt) * 1000;
                await new Promise(resolve => setTimeout(resolve, waitTime));
            }
        }
    }
    throw lastError;
}

// API endpoints - use free public endpoints if no API key
const GEOCODING_BASE = API_KEY
    ? 'https://customer-geocoding-api.open-meteo.com'
    : 'https://geocoding-api.open-meteo.com';
const ARCHIVE_BASE = API_KEY
    ? 'https://customer-archive-api.open-meteo.com'
    : 'https://archive-api.open-meteo.com';

// Search cities via geocoding API
export async function searchCities(query) {
    if (query.length < 2) return [];
    const apiKeyParam = API_KEY ? `&apikey=${API_KEY}` : '';
    const url = `${GEOCODING_BASE}/v1/search?name=${encodeURIComponent(query)}&count=8&language=zh${apiKeyParam}`;
    try {
        const response = await fetch(url);
        const data = await response.json();
        return data.results || [];
    } catch (error) {
        console.error('Geocoding error:', error);
        return [];
    }
}

// Calculate monthly averages from raw data
function calculateMonthlyAverages(data) {
    const monthlyData = {
        high: Array(12).fill(null).map(() => []),
        low: Array(12).fill(null).map(() => []),
        avg: Array(12).fill(null).map(() => []),
        feelsHigh: Array(12).fill(null).map(() => []),
        feelsLow: Array(12).fill(null).map(() => []),
        feelsAvg: Array(12).fill(null).map(() => []),
        sunlight: Array(12).fill(null).map(() => [])
    };

    const rainfallByYearMonth = {};

    const dates = data.daily.time;
    const highs = data.daily.temperature_2m_max;
    const lows = data.daily.temperature_2m_min;
    const avgs = data.daily.temperature_2m_mean;
    const feelsHighs = data.daily.apparent_temperature_max;
    const feelsLows = data.daily.apparent_temperature_min;
    const feelsAvgs = data.daily.apparent_temperature_mean;
    const precipitation = data.daily.precipitation_sum;
    const sunshine = data.daily.sunshine_duration;

    for (let i = 0; i < dates.length; i++) {
        const date = new Date(dates[i]);
        const month = date.getMonth();
        const year = date.getFullYear();

        if (highs[i] !== null) monthlyData.high[month].push(highs[i]);
        if (lows[i] !== null) monthlyData.low[month].push(lows[i]);
        if (avgs[i] !== null) monthlyData.avg[month].push(avgs[i]);
        if (feelsHighs[i] !== null) monthlyData.feelsHigh[month].push(feelsHighs[i]);
        if (feelsLows[i] !== null) monthlyData.feelsLow[month].push(feelsLows[i]);
        if (feelsAvgs[i] !== null) monthlyData.feelsAvg[month].push(feelsAvgs[i]);
        if (sunshine && sunshine[i] !== null) monthlyData.sunlight[month].push(sunshine[i] / 3600);

        if (precipitation && precipitation[i] !== null) {
            const key = `${year}-${month}`;
            rainfallByYearMonth[key] = (rainfallByYearMonth[key] || 0) + precipitation[i];
        }
    }

    const monthlyRainfallTotals = Array(12).fill(null).map(() => []);
    for (const [key, sum] of Object.entries(rainfallByYearMonth)) {
        const month = parseInt(key.split('-')[1]);
        monthlyRainfallTotals[month].push(sum);
    }

    const toFahrenheit = c => Math.round((c * 9 / 5) + 32);
    const average = arr => arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;

    return {
        high: monthlyData.high.map(arr => toFahrenheit(average(arr))),
        low: monthlyData.low.map(arr => toFahrenheit(average(arr))),
        avg: monthlyData.avg.map(arr => toFahrenheit(average(arr))),
        feelsHigh: monthlyData.feelsHigh.map(arr => toFahrenheit(average(arr))),
        feelsLow: monthlyData.feelsLow.map(arr => toFahrenheit(average(arr))),
        feelsAvg: monthlyData.feelsAvg.map(arr => toFahrenheit(average(arr))),
        rainfall: monthlyRainfallTotals.map(arr => Math.round(average(arr))),
        sunlight: monthlyData.sunlight.map(arr => Math.round(average(arr) * 10) / 10)
    };
}

// Fetch temperature data for a location and decade
export async function fetchTemperatureData(lat, lon, decadeStartYear) {
    const cached = getFromCache(lat, lon, decadeStartYear);
    if (cached) {
        console.log('Using cached data for', lat, lon, decadeStartYear);
        return cached;
    }

    const decade = DECADES.find(d => d.value === decadeStartYear) || DECADES[0];
    const currentYear = new Date().getFullYear();

    let startDate, endDate;
    if (decade.endYear >= currentYear) {
        endDate = new Date();
        endDate.setDate(endDate.getDate() - 7);
        startDate = new Date(decade.startYear, 0, 1);
    } else {
        startDate = new Date(decade.startYear, 0, 1);
        endDate = new Date(decade.endYear, 11, 31);
    }

    const formatDate = d => d.toISOString().split('T')[0];
    const apiKeyParam = API_KEY ? `&apikey=${API_KEY}` : '';
    const url = `${ARCHIVE_BASE}/v1/archive?latitude=${lat}&longitude=${lon}&start_date=${formatDate(startDate)}&end_date=${formatDate(endDate)}&daily=temperature_2m_max,temperature_2m_min,temperature_2m_mean,apparent_temperature_max,apparent_temperature_min,apparent_temperature_mean,precipitation_sum,sunshine_duration&timezone=auto${apiKeyParam}`;

    try {
        const data = await fetchWithRetry(url);
        const result = calculateMonthlyAverages(data);
        saveToCache(lat, lon, decadeStartYear, result);
        return result;
    } catch (error) {
        console.error('Weather API error:', error);
        throw error;
    }
}
