import { COLORS, FADE_SPEED, BASE_RADIUS, RADIUS_OFFSET, MIN_HEIGHT, MAX_HEIGHT, CHART_TYPES } from './config.js';
import * as state from './state.js';
import { convertTemp } from './utils.js';
import { scenes, cameras, renderers, controls } from './three-scene.js';

// Mesh storage
export const cityMeshes = { high: [], low: [], avg: [], feelsHigh: [], feelsLow: [], feelsAvg: [], rainfall: [], sunlight: [] };
export const temperatureLabels = { high: [], low: [], avg: [], feelsHigh: [], feelsLow: [], feelsAvg: [], rainfall: [], sunlight: [] };

// Create temperature/data label sprite
export function createTemperatureLabel(tempF, color, position, dataTypeKey = 'temperature') {
    let displayValue, suffix;
    if (dataTypeKey === 'rainfall') {
        displayValue = tempF;
        suffix = 'mm';
    } else if (dataTypeKey === 'sunlight') {
        displayValue = tempF;
        suffix = 'h';
    } else {
        displayValue = convertTemp(tempF);
        suffix = '°';
    }

    const canvas = document.createElement('canvas');
    canvas.width = 96;
    canvas.height = 48;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = state.isDarkMode ? 'rgba(22, 33, 62, 0.9)' : 'rgba(255, 255, 255, 0.9)';
    ctx.beginPath();
    ctx.roundRect(8, 8, 80, 32, 12);
    ctx.fill();
    ctx.strokeStyle = state.isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.font = 'bold 22px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${displayValue}${suffix}`, 48, 24);

    const texture = new THREE.CanvasTexture(canvas);
    const spriteMaterial = new THREE.SpriteMaterial({
        map: texture,
        transparent: true,
        depthWrite: false,
        depthTest: false
    });
    const sprite = new THREE.Sprite(spriteMaterial);
    sprite.renderOrder = 999;
    sprite.position.copy(position);
    sprite.position.y += 0.5;
    sprite.scale.set(0.8, 0.4, 1);
    return sprite;
}

// Create 3D radar shape for city data
export function create3DRadarShape(scene, data, colorIndex, sceneKey, minVal, maxVal) {
    const color = COLORS[colorIndex];
    const radius = BASE_RADIUS + colorIndex * RADIUS_OFFSET;
    const range = maxVal - minVal || 1;
    const points = [];
    const dataTypeKey = sceneKey === 'rainfall' ? 'rainfall' : (sceneKey === 'sunlight' ? 'sunlight' : 'temperature');

    for (let i = 0; i < 12; i++) {
        const angle = (i / 12) * Math.PI * 2 - Math.PI / 2;
        const x = Math.sin(angle) * radius;
        const z = Math.cos(angle) * radius;
        const normalized = (data[i] - minVal) / range;
        const y = MIN_HEIGHT + normalized * (MAX_HEIGHT - MIN_HEIGHT);
        points.push(new THREE.Vector3(x, y, z));
    }

    const group = new THREE.Group();
    const labels = [];

    // Spheres and labels at each month
    for (let i = 0; i < 12; i++) {
        const sphereGeometry = new THREE.SphereGeometry(0.16, 24, 24);
        const sphereMaterial = new THREE.MeshLambertMaterial({
            color: color.hex,
            transparent: true,
            opacity: 0.85
        });
        const sphere = new THREE.Mesh(sphereGeometry, sphereMaterial);
        sphere.position.set(points[i].x, points[i].y, points[i].z);
        group.add(sphere);

        const label = createTemperatureLabel(data[i], color.css, points[i], dataTypeKey);
        label.userData.monthIndex = i;
        label.userData.basePosition = points[i].clone();
        labels.push(label);
        group.add(label);
    }

    temperatureLabels[sceneKey].push(...labels);

    // Connect with smooth tube
    const curvePoints = [...points, points[0]];
    const curve = new THREE.CatmullRomCurve3(curvePoints);
    const tubeGeometry = new THREE.TubeGeometry(curve, 72, 0.06, 12, true);
    const tubeMaterial = new THREE.MeshLambertMaterial({
        color: color.hex,
        transparent: true,
        opacity: 0.75
    });
    const tube = new THREE.Mesh(tubeGeometry, tubeMaterial);
    group.add(tube);

    scene.add(group);
    return group;
}

// Clear city meshes for a scene
export function clearCityMeshes(sceneKey) {
    cityMeshes[sceneKey].forEach(mesh => {
        scenes[sceneKey].remove(mesh);
    });
    cityMeshes[sceneKey] = [];
    temperatureLabels[sceneKey] = [];
}

// Update all charts with current city data
export function updateCharts() {
    const activeCities = state.selectedCities.filter(c => c !== null);
    const hasData = activeCities.length > 0;

    // Toggle no-data messages
    document.getElementById('noDataHigh').style.display = hasData ? 'none' : 'block';
    document.getElementById('noDataLow').style.display = hasData ? 'none' : 'block';
    document.getElementById('noDataAvg').style.display = hasData ? 'none' : 'block';
    document.getElementById('noDataFeelsHigh').style.display = hasData ? 'none' : 'block';
    document.getElementById('noDataFeelsLow').style.display = hasData ? 'none' : 'block';
    document.getElementById('noDataFeelsAvg').style.display = hasData ? 'none' : 'block';
    document.getElementById('noDataRainfall').style.display = hasData ? 'none' : 'block';
    document.getElementById('noDataSunlight').style.display = hasData ? 'none' : 'block';

    // Update legend
    for (let i = 0; i < 3; i++) {
        const legendItem = document.getElementById(`legend${i + 1}`);
        const legendText = document.getElementById(`legendText${i + 1}`);
        if (state.selectedCities[i]) {
            const city = state.selectedCities[i];
            const decadeLabel = city.decade ? ` (${city.decade}年代)` : '';
            legendItem.classList.add('visible');
            legendText.textContent = city.name + decadeLabel;
        } else {
            legendItem.classList.remove('visible');
        }
    }

    // Clear existing meshes
    CHART_TYPES.forEach(key => clearCityMeshes(key));

    // Calculate min/max for each chart type
    const getMinMax = (key) => {
        const allValues = activeCities.flatMap(city => city[key]);
        return {
            min: Math.min(...allValues),
            max: Math.max(...allValues)
        };
    };

    const ranges = {};
    CHART_TYPES.forEach(key => {
        ranges[key] = activeCities.length ? getMinMax(key) : { min: 0, max: 100 };
    });

    // Add new city data
    state.selectedCities.forEach((city, i) => {
        if (!city) return;

        CHART_TYPES.forEach(key => {
            const mesh = create3DRadarShape(scenes[key], city[key], i, key, ranges[key].min, ranges[key].max);
            cityMeshes[key].push(mesh);
        });
    });
}

// Set hovered city for opacity effects
export function setHoveredCity(cityIndex) {
    state.setHoveredCityIndex(cityIndex);
    CHART_TYPES.forEach(key => updateRingOpacity(key));
}

function updateRingOpacity(sceneKey) {
    const meshes = cityMeshes[sceneKey];
    const labels = temperatureLabels[sceneKey];
    const hovered = state.hoveredCityIndex;

    meshes.forEach((group, cityIndex) => {
        const isHovered = hovered === -1 || hovered === cityIndex;

        group.traverse((child) => {
            if (child.isMesh && child.material) {
                if (child.geometry.type === 'SphereGeometry') {
                    child.userData.targetOpacity = isHovered ? 0.85 : 0.1;
                } else if (child.geometry.type === 'TubeGeometry') {
                    child.userData.targetOpacity = isHovered ? 0.75 : 0.1;
                }
            }
        });
    });

    const labelsPerCity = 12;
    labels.forEach((label, index) => {
        const cityIndex = Math.floor(index / labelsPerCity);
        const isHovered = hovered === -1 || hovered === cityIndex;
        label.userData.targetHoverOpacity = isHovered ? 1 : 0.2;
    });
}

export function animateOpacities(sceneKey) {
    const meshes = cityMeshes[sceneKey];
    const labels = temperatureLabels[sceneKey];

    meshes.forEach((group) => {
        group.traverse((child) => {
            if (child.isMesh && child.material && child.userData.targetOpacity !== undefined) {
                const current = child.material.opacity;
                const target = child.userData.targetOpacity;
                if (Math.abs(current - target) > 0.01) {
                    child.material.opacity += (target - current) * FADE_SPEED;
                } else {
                    child.material.opacity = target;
                }
            }
        });
    });

    labels.forEach((label) => {
        if (label.userData.targetHoverOpacity === undefined) {
            label.userData.targetHoverOpacity = 1;
        }
        if (label.userData.currentHoverOpacity === undefined) {
            label.userData.currentHoverOpacity = 1;
        }
        const current = label.userData.currentHoverOpacity;
        const target = label.userData.targetHoverOpacity;
        if (Math.abs(current - target) > 0.01) {
            label.userData.currentHoverOpacity += (target - current) * FADE_SPEED;
        } else {
            label.userData.currentHoverOpacity = target;
        }
    });
}

export function updateLabelVisibility(sceneKey) {
    const camera = cameras[sceneKey];
    const labels = temperatureLabels[sceneKey];
    if (!camera || !labels.length) return;

    const cameraDir = new THREE.Vector3();
    camera.getWorldDirection(cameraDir);
    cameraDir.y = 0;
    cameraDir.normalize();

    labels.forEach(label => {
        const labelPos = label.userData.basePosition.clone();
        labelPos.y = 0;
        labelPos.normalize();

        const dot = labelPos.dot(cameraDir);
        const normalized = (dot + 1) / 2;
        const opacity = Math.pow(1 - normalized, 1.5);

        const hoverOpacity = label.userData.currentHoverOpacity !== undefined ? label.userData.currentHoverOpacity : 1;
        const finalOpacity = opacity * hoverOpacity;

        label.visible = finalOpacity > 0.01;
        label.material.opacity = finalOpacity;
    });
}

// Animation loop
export function animate() {
    requestAnimationFrame(animate);

    CHART_TYPES.forEach(key => {
        if (controls[key]) controls[key].update();
        animateOpacities(key);
        updateLabelVisibility(key);
        if (renderers[key] && scenes[key] && cameras[key]) {
            renderers[key].render(scenes[key], cameras[key]);
        }
    });
}
