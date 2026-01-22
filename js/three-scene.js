import { MONTHS, CHART_TYPES } from './config.js';
import * as state from './state.js';

// Three.js scene storage
export const scenes = {};
export const cameras = {};
export const renderers = {};
export const controls = {};

// Initialize a 3D scene for a chart
export function init3DScene(containerId, sceneKey) {
    const container = document.getElementById(containerId);
    const width = container.clientWidth;
    const height = container.clientHeight;

    // Scene
    const scene = new THREE.Scene();
    scenes[sceneKey] = scene;

    // Camera
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(9, 5, 9);
    cameras[sceneKey] = camera;

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(window.devicePixelRatio);
    container.appendChild(renderer.domElement);
    renderers[sceneKey] = renderer;

    // Controls - only horizontal rotation
    const orbitControls = new THREE.OrbitControls(camera, renderer.domElement);
    orbitControls.target.set(0, 2, 0);
    orbitControls.enableDamping = true;
    orbitControls.dampingFactor = 0.05;
    orbitControls.enablePan = false;
    orbitControls.enableZoom = false;
    orbitControls.minPolarAngle = Math.PI / 2.5;
    orbitControls.maxPolarAngle = Math.PI / 2.5;
    orbitControls.update();
    controls[sceneKey] = orbitControls;

    // Sync rotation with other charts
    orbitControls.addEventListener('change', () => {
        if (state.isSyncing) return;
        state.setSyncing(true);
        syncRotation(sceneKey);
        state.setSyncing(false);
    });

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.4);
    directionalLight.position.set(5, 10, 5);
    scene.add(directionalLight);

    const directionalLight2 = new THREE.DirectionalLight(0xffffff, 0.3);
    directionalLight2.position.set(-5, 8, -5);
    scene.add(directionalLight2);

    const directionalLight3 = new THREE.DirectionalLight(0xffffff, 0.2);
    directionalLight3.position.set(0, -5, 0);
    scene.add(directionalLight3);

    // Base platform and month labels
    createBasePlatform(scene);
    createMonthLabels(scene);
}

function syncRotation(sourceKey) {
    const sourceCamera = cameras[sourceKey];
    const sourceControls = controls[sourceKey];
    if (!sourceCamera || !sourceControls) return;

    CHART_TYPES.filter(k => k !== sourceKey).forEach(key => {
        if (cameras[key] && controls[key]) {
            cameras[key].position.copy(sourceCamera.position);
            controls[key].update();
        }
    });
}

export function updateSceneColors() {
    CHART_TYPES.forEach(key => {
        if (scenes[key]) {
            const toRemove = [];
            scenes[key].children.forEach(child => {
                if (child.type === 'Mesh' || child.type === 'Line' || child.type === 'Sprite') {
                    if (child.type !== 'Group') {
                        toRemove.push(child);
                    }
                }
            });
            toRemove.forEach(obj => scenes[key].remove(obj));

            createBasePlatform(scenes[key]);
            createMonthLabels(scenes[key]);
        }
    });
}

export function createBasePlatform(scene) {
    const sunlight = [
        0.15, 0.25, 0.45, 0.65, 0.85, 1.0,
        0.95, 0.80, 0.55, 0.35, 0.20, 0.10
    ];

    const radius = 4;

    // Create 12 wedge segments
    for (let i = 0; i < 12; i++) {
        const angle1 = (i / 12) * Math.PI * 2 - Math.PI / 2;
        const angle2 = ((i + 1) / 12) * Math.PI * 2 - Math.PI / 2;

        const geometry = new THREE.BufferGeometry();
        const segments = 12;
        const vertices = [0, 0.01, 0];

        for (let j = 0; j <= segments; j++) {
            const a = angle1 + (angle2 - angle1) * (j / segments);
            vertices.push(Math.sin(a) * radius, 0.01, Math.cos(a) * radius);
        }

        const indices = [];
        for (let j = 0; j < segments; j++) {
            indices.push(0, j + 1, j + 2);
        }

        geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
        geometry.setIndex(indices);

        let brightness;
        if (state.isDarkMode) {
            brightness = Math.round(30 + sunlight[i] * 40);
        } else {
            brightness = Math.round(180 + sunlight[i] * 70);
        }
        const color = (brightness << 16) + (brightness << 8) + brightness;

        const material = new THREE.MeshBasicMaterial({
            color: color,
            side: THREE.DoubleSide
        });

        const wedge = new THREE.Mesh(geometry, material);
        scene.add(wedge);
    }

    // Draw lines from center to each month
    const lineColor = state.isDarkMode ? 0x555555 : 0x999999;
    for (let i = 0; i < 12; i++) {
        const angle = (i / 12) * Math.PI * 2 - Math.PI / 2;
        const x = Math.sin(angle) * radius;
        const z = Math.cos(angle) * radius;

        const points = [
            new THREE.Vector3(0, 0.02, 0),
            new THREE.Vector3(x, 0.02, z)
        ];
        const lineGeometry = new THREE.BufferGeometry().setFromPoints(points);
        const lineMaterial = new THREE.LineBasicMaterial({
            color: lineColor,
            transparent: true,
            opacity: 0.6
        });
        const line = new THREE.Line(lineGeometry, lineMaterial);
        scene.add(line);
    }

    // Outer ring
    const ringGeometry = new THREE.RingGeometry(3.95, 4, 64);
    const ringMaterial = new THREE.MeshBasicMaterial({
        color: state.isDarkMode ? 0x444444 : 0x888888,
        transparent: true,
        opacity: 0.5,
        side: THREE.DoubleSide
    });
    const ring = new THREE.Mesh(ringGeometry, ringMaterial);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.02;
    scene.add(ring);
}

export function createMonthLabels(scene) {
    for (let i = 0; i < 12; i++) {
        const angle = (i / 12) * Math.PI * 2 - Math.PI / 2;
        const radius = 4.3;
        const x = Math.sin(angle) * radius;
        const z = Math.cos(angle) * radius;

        const canvas = document.createElement('canvas');
        canvas.width = 100;
        canvas.height = 50;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = state.isDarkMode ? '#aaaaaa' : '#555555';
        ctx.font = 'bold 28px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(MONTHS[i], 50, 25);

        const texture = new THREE.CanvasTexture(canvas);
        const spriteMaterial = new THREE.SpriteMaterial({ map: texture });
        const sprite = new THREE.Sprite(spriteMaterial);
        sprite.position.set(x, 0.15, z);
        sprite.scale.set(1, 0.5, 1);
        scene.add(sprite);
    }
}

// Switch between chart cards
export function switchChart(chartType) {
    CHART_TYPES.forEach(key => {
        document.getElementById(key + 'Card').classList.remove('active');
    });
    document.getElementById(chartType + 'Card').classList.add('active');
    setTimeout(() => handleResize(), 10);
}

// Handle window resize
export function handleResize() {
    CHART_TYPES.forEach(key => {
        const wrapperId = key + 'ChartWrapper';
        const container = document.getElementById(wrapperId);
        if (!container || !cameras[key] || !renderers[key]) return;

        const width = container.clientWidth;
        const height = container.clientHeight;

        cameras[key].aspect = width / height;
        cameras[key].updateProjectionMatrix();
        renderers[key].setSize(width, height);
    });
}
