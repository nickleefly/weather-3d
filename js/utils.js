import * as state from './state.js';

// Convert Fahrenheit to Celsius if needed
export function convertTemp(fahrenheit) {
    if (state.useCelsius) {
        return Math.round((fahrenheit - 32) * 5 / 9);
    }
    return fahrenheit;
}

// Get chart type key from current selections
export function getChartTypeKey() {
    if (state.dataType === 'rainfall') {
        return 'rainfall';
    }
    if (state.dataType === 'sunlight') {
        return 'sunlight';
    }
    if (state.tempType === 'actual') {
        return state.tempMetric; // 'high', 'avg', or 'low'
    } else {
        // 'feels' + capitalize metric
        const capitalized = state.tempMetric.charAt(0).toUpperCase() + state.tempMetric.slice(1);
        return 'feels' + capitalized; // 'feelsHigh', 'feelsAvg', or 'feelsLow'
    }
}
