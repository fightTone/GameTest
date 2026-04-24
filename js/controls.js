import * as THREE from 'three';

const _raycaster  = new THREE.Raycaster();
const _groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0); // y=0 plane
const _mouse      = new THREE.Vector2();
const _hitPoint   = new THREE.Vector3();

// Click indicator ring shown at destination
let _indicator    = null;
let _indicatorAge = 0;

export function setupControls(camera, scene, onRightClick) {
    // Build a small glowing ring to show where you clicked
    _indicator = _buildIndicator(scene);

    window.addEventListener('contextmenu', (e) => {
        e.preventDefault(); // stop browser right-click menu

        // NDC coords
        _mouse.x =  (e.clientX / window.innerWidth)  * 2 - 1;
        _mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;

        _raycaster.setFromCamera(_mouse, camera);
        const hit = _raycaster.ray.intersectPlane(_groundPlane, _hitPoint);

        if (hit) {
            onRightClick(_hitPoint.clone());
            _showIndicator(_hitPoint);
        }
    });
}

export function updateIndicator(delta) {
    if (!_indicator || !_indicator.visible) return;
    _indicatorAge += delta;
    // Fade out over 0.8s
    const alpha = Math.max(0, 1 - _indicatorAge / 0.8);
    _indicator.material.opacity = alpha * 0.85;
    _indicator.scale.setScalar(1 + _indicatorAge * 1.5);
    if (alpha <= 0) _indicator.visible = false;
}

function _showIndicator(pos) {
    _indicator.position.set(pos.x, 0.02, pos.z);
    _indicator.scale.setScalar(1);
    _indicator.material.opacity = 0.85;
    _indicator.visible = true;
    _indicatorAge = 0;
}

function _buildIndicator(scene) {
    const geo = new THREE.RingGeometry(0.25, 0.45, 32);
    const mat = new THREE.MeshBasicMaterial({
        color: 0x00ffcc,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.visible = false;
    scene.add(mesh);
    return mesh;
}
