// Constants
export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const COLORS = [
    { hex: 0xe67e22, css: '#e67e22' },  // Orange
    { hex: 0x27ae60, css: '#27ae60' },  // Green
    { hex: 0x9b59b6, css: '#9b59b6' }   // Purple
];

export const FADE_SPEED = 0.15;
export const BASE_RADIUS = 3.2;
export const RADIUS_OFFSET = 0.35;
export const MIN_HEIGHT = 1.0;
export const MAX_HEIGHT = 5.0;

export const CHART_TYPES = ['high', 'low', 'avg', 'feelsHigh', 'feelsLow', 'feelsAvg', 'rainfall', 'sunlight'];

// API configuration
// For production: Placeholder is replaced during GitHub Actions deployment
// For local dev: Create js/config.local.js with your real API key (it's gitignored)
//
// To use locally, either:
// 1. Temporarily replace the placeholder below with your API key
// 2. Or change the import in api.js to: import { API_KEY } from './config.local.js'
const PLACEHOLDER_KEY = '__OPEN_METEO_API_KEY__';
export const API_KEY = PLACEHOLDER_KEY.startsWith('__')
    ? '' // Empty string = use free public endpoints (works without key)
    : PLACEHOLDER_KEY;
export const CACHE_PREFIX = 'weather_cache_';
export const CACHE_VERSION = 'v4_';

// Generate decades from 1940s to current decade
export const DECADES = (() => {
    const currentYear = new Date().getFullYear();
    const currentDecade = Math.floor(currentYear / 10) * 10;
    const decades = [];
    for (let year = 1940; year <= currentDecade; year += 10) {
        decades.push({
            value: year,
            label: `${year}s`,
            startYear: year,
            endYear: Math.min(year + 9, currentYear)
        });
    }
    return decades.reverse(); // Most recent first
})();
