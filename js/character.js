import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const WALK_SPEED = 5;
const ARRIVE_THRESHOLD = 0.15; // stop when this close to target

const _state = {
    yaw:        0,
    targetYaw:  0,
    footOffset: 0,   // how much to lift so feet sit on y=0
    moving:     false,
    target:     new THREE.Vector3(), // click destination
};

let _character   = null;
let _mixer       = null;
let _animations  = {};
let _currentAnim = 'idle';

// ── Load GLB ──────────────────────────────────────────────────────────────────
export function loadCharacter(scene, onReady) {
    const loader = new GLTFLoader();
    loader.load(
        'characters/Meshy_AI_Crimson_Vanguard_Vamp_0424042311_texture.glb',
        (gltf) => {
            _character = gltf.scene;

            // 1. Scale to ~1.8 units tall
            const box  = new THREE.Box3().setFromObject(_character);
            const size = new THREE.Vector3();
            box.getSize(size);
            const scale = 1.8 / size.y;
            _character.scale.setScalar(scale);

            // 2. Compute foot offset AFTER scaling
            //    We keep the character at position.y = 0 always,
            //    but shift the mesh up internally so feet touch the ground.
            const box2 = new THREE.Box3().setFromObject(_character);
            _state.footOffset = -box2.min.y;

            // Apply offset once as a permanent local translation
            _character.position.set(0, _state.footOffset, 0);

            // Wrap in a pivot so we always move/rotate the pivot, not the mesh
            const pivot = new THREE.Group();
            pivot.add(_character);
            _character = pivot;   // from now on _character IS the pivot

            _character.traverse((child) => {
                if (child.isMesh) {
                    child.castShadow = child.receiveShadow = true;
                    if (child.material) {
                        child.material.flatShading = false;
                        child.material.needsUpdate = true;
                    }
                }
            });

            // Animations
            if (gltf.animations?.length) {
                _mixer = new THREE.AnimationMixer(pivot.children[0]);
                const map = {};
                gltf.animations.forEach((clip) => {
                    const n = clip.name.toLowerCase();
                    if      (n.includes('idle'))                       map.idle = clip;
                    else if (n.includes('run'))                        map.run  = clip;
                    else if (n.includes('walk') && n.includes('back')) map.walkBack = clip;
                    else if (n.includes('walk'))                       map.walk = clip;
                    else if (n.includes('jump'))                       map.jump = clip;
                    if (!map._first) map._first = clip;
                });
                ['idle', 'walk', 'run'].forEach((key) => {
                    const clip = map[key] || map._first;
                    if (clip) _animations[key] = _mixer.clipAction(clip);
                });
                if (_animations.idle) { _animations.idle.play(); _currentAnim = 'idle'; }
            }

            scene.add(_character);
            onReady();
        },
        undefined,
        (err) => {
            console.error('GLB load error:', err);
            _createFallback(scene);
            onReady();
        }
    );
}

// ── Set destination (called on right-click) ───────────────────────────────────
export function setDestination(point) {
    _state.target.set(point.x, 0, point.z);
    _state.moving = true;
    _playAnim('walk');
}

// ── Update every frame ────────────────────────────────────────────────────────
export function updateCharacter(delta) {
    if (!_character) return;

    if (_state.moving) {
        const pos  = _character.position;
        const dx   = _state.target.x - pos.x;
        const dz   = _state.target.z - pos.z;
        const dist = Math.sqrt(dx * dx + dz * dz);

        if (dist < ARRIVE_THRESHOLD) {
            // Arrived
            _state.moving = false;
            _character.position.set(_state.target.x, 0, _state.target.z);
            _playAnim('idle');
        } else {
            // Face destination
            _state.targetYaw = Math.atan2(dx, dz);
            let diff = _state.targetYaw - _state.yaw;
            while (diff >  Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            _state.yaw += diff * 12 * delta;
            _character.rotation.y = _state.yaw;

            // Move toward target
            const step = Math.min(WALK_SPEED * delta, dist);
            _character.position.x += (dx / dist) * step;
            _character.position.z += (dz / dist) * step;
            _character.position.y = 0;
        }
    }

    document.getElementById('speed-text').textContent = _state.moving ? 'Walking' : 'Idle';
}

export function updateMixer(delta) {
    if (_mixer) _mixer.update(delta);
}

export function getCharacter() { return _character; }
export function getYaw()       { return _state.yaw; }

// ── Animation blend ───────────────────────────────────────────────────────────
function _playAnim(name) {
    if (!_mixer || !_animations[name] || _currentAnim === name) return;
    const prev = _animations[_currentAnim];
    const next = _animations[name];
    if (prev) prev.fadeOut(0.2);
    next.reset().setLoop(THREE.LoopRepeat, Infinity).fadeIn(0.2).play();
    _currentAnim = name;
}

// ── Fallback capsule character ────────────────────────────────────────────────
function _createFallback(scene) {
    const pivot = new THREE.Group();

    const body = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.4, 1, 8, 16),
        new THREE.MeshStandardMaterial({ color: 0x880022 })
    );
    body.position.y = 1.2;
    body.castShadow = true;
    pivot.add(body);

    const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.35, 16, 16),
        new THREE.MeshStandardMaterial({ color: 0xffccaa })
    );
    head.position.y = 2.1;
    head.castShadow = true;
    pivot.add(head);

    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff0000 });
    [-0.12, 0.12].forEach((ex) => {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), eyeMat);
        eye.position.set(ex, 2.15, 0.28);
        pivot.add(eye);
    });

    _character = pivot;
    scene.add(_character);
}
