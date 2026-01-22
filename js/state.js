import { DECADES } from './config.js';

// Application state
export const selectedCities = [null, null, null];
export const selectedDecades = [DECADES[0].value, DECADES[0].value, DECADES[0].value];
export const searchTimeouts = [null, null, null];

export let isDarkMode = false;
export let useCelsius = true;
export let hoveredCityIndex = -1;
export let isSyncing = false;
export let tempType = 'actual'; // 'actual' or 'feels'
export let tempMetric = 'high'; // 'high', 'avg', or 'low'
export let dataType = 'temperature'; // 'temperature', 'rainfall', or 'sunlight'

// State setters
export function setDarkMode(value) {
    isDarkMode = value;
}

export function setCelsius(value) {
    useCelsius = value;
}

export function setHoveredCityIndex(value) {
    hoveredCityIndex = value;
}

export function setSyncing(value) {
    isSyncing = value;
}

export function setTempType(value) {
    tempType = value;
}

export function setTempMetric(value) {
    tempMetric = value;
}

export function setDataType(value) {
    dataType = value;
}
