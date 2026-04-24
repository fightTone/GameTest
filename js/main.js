import * as THREE from 'three';
import { setupLighting, createGround, createEnvironment } from './world.js';
import { loadCharacter, updateCharacter, updateMixer, getCharacter, getYaw, setDestination } from './character.js';
import { setupControls, updateIndicator } from './controls.js';
import { drawCompass } from './compass.js';

// ── Renderer ──────────────────────────────────────────────────────────────────
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.8;
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);

// ── Scene & Camera ────────────────────────────────────────────────────────────
const scene  = new THREE.Scene();
scene.background = new THREE.Color(0x1a0d2e);
scene.fog = new THREE.FogExp2(0x1a0d2e, 0.012);

const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 1000);
// Dota-style: fixed isometric-ish angle, follows character
camera.position.set(0, 14, 14);
camera.lookAt(0, 0, 0);

const clock = new THREE.Clock();

// ── World ─────────────────────────────────────────────────────────────────────
setupLighting(scene);
createGround(scene);
createEnvironment(scene);

// ── Controls (right-click to move) ───────────────────────────────────────────
setupControls(camera, scene, (point) => {
    setDestination(point);
});

// ── Load character ────────────────────────────────────────────────────────────
loadCharacter(scene, () => {
    document.getElementById('loading').style.display = 'none';
});

// ── Camera: fixed offset follow (Dota style) ──────────────────────────────────
const CAM_OFFSET = new THREE.Vector3(0, 14, 14);
const _camPos    = new THREE.Vector3();

function updateCamera(delta) {
    const char = getCharacter();
    if (!char) return;

    const target = new THREE.Vector3(
        char.position.x + CAM_OFFSET.x,
        CAM_OFFSET.y,
        char.position.z + CAM_OFFSET.z
    );

    // Smooth follow
    const t = 1 - Math.pow(0.001, delta);
    camera.position.lerp(target, t);
    camera.lookAt(char.position.x, 0, char.position.z);
}

// ── Resize ────────────────────────────────────────────────────────────────────
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

// ── Loop ──────────────────────────────────────────────────────────────────────
function animate() {
    requestAnimationFrame(animate);
    const delta = Math.min(clock.getDelta(), 0.1);

    updateMixer(delta);
    updateCharacter(delta);
    updateCamera(delta);
    updateIndicator(delta);
    drawCompass(getYaw());

    renderer.render(scene, camera);
}

animate();
