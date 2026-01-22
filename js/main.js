import { CHART_TYPES } from './config.js';
import { init3DScene, handleResize } from './three-scene.js';
import { animate, updateCharts } from './visualization.js';
import {
    loadTheme,
    loadUnit,
    toggleTheme,
    toggleUnit,
    shareCurrentState,
    setupSearchInput,
    setupLegendInteractions,
    setupDataTypeToggle,
    setupTempTypeToggles,
    initializeDecadeDropdowns,
    decodeStateFromURL
} from './ui.js';

// Initialize application
document.addEventListener('DOMContentLoaded', () => {
    // Load saved theme
    loadTheme();

    // Initialize all chart scenes
    CHART_TYPES.forEach(key => {
        init3DScene(key + 'ChartWrapper', key);
    });

    // Setup search inputs
    setupSearchInput(0);
    setupSearchInput(1);
    setupSearchInput(2);

    // Initialize decade dropdowns
    initializeDecadeDropdowns();

    // Setup toggles
    setupDataTypeToggle();
    setupTempTypeToggles();

    // Theme toggle
    document.getElementById('themeToggle').addEventListener('click', () => {
        toggleTheme();
        updateCharts();
    });

    // Unit toggle
    document.getElementById('unitToggle').addEventListener('click', toggleUnit);
    loadUnit();

    // Share button
    document.getElementById('shareBtn').addEventListener('click', shareCurrentState);

    // Legend interactions
    setupLegendInteractions();

    // Window resize
    window.addEventListener('resize', handleResize);

    // Start animation loop
    animate();

    // Load state from URL if present
    decodeStateFromURL();
});
