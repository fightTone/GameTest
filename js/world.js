import * as THREE from 'three';

export function setupLighting(scene) {
    // Strong ambient — textures always visible
    scene.add(new THREE.AmbientLight(0xffffff, 1.4));

    // Main directional "moon" light
    const moon = new THREE.DirectionalLight(0xc8d8ff, 3.0);
    moon.position.set(20, 40, 15);
    moon.castShadow = true;
    moon.shadow.mapSize.set(2048, 2048);
    moon.shadow.camera.near   = 0.5;
    moon.shadow.camera.far    = 200;
    moon.shadow.camera.left   = -60;
    moon.shadow.camera.right  =  60;
    moon.shadow.camera.top    =  60;
    moon.shadow.camera.bottom = -60;
    moon.shadow.bias = -0.0002;
    scene.add(moon);

    // Warm fill from opposite side so nothing is pitch-black
    const fill = new THREE.DirectionalLight(0xffaa66, 1.4);
    fill.position.set(-20, 10, -10);
    scene.add(fill);

    // Sky/ground hemisphere
    scene.add(new THREE.HemisphereLight(0x9966ff, 0xff2244, 0.9));

    // Atmospheric point lights
    const red = new THREE.PointLight(0xff2244, 5, 22);
    red.position.set(-10, 4, -8);
    scene.add(red);

    const purple = new THREE.PointLight(0xaa44ff, 4, 20);
    purple.position.set(12, 5, 12);
    scene.add(purple);
}

export function createGround(scene) {
    const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(200, 200),
        new THREE.MeshStandardMaterial({ color: 0x3d2255, roughness: 0.8, metalness: 0.05 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // Visible grid for direction sense
    const grid = new THREE.GridHelper(200, 50, 0xaa66ff, 0x6633aa);
    grid.position.y = 0.01;
    scene.add(grid);

    // Cardinal direction markers
    _marker(scene, 'N',  0, -20, 0xff4466);
    _marker(scene, 'S',  0,  20, 0x44aaff);
    _marker(scene, 'E', 20,   0, 0x44ff88);
    _marker(scene, 'W',-20,   0, 0xffaa22);
}

function _marker(scene, label, x, z, color) {
    const mat = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.7 });

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 3, 8), mat);
    pole.position.set(x, 1.5, z);
    scene.add(pole);

    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 12), mat);
    ball.position.set(x, 3.4, z);
    scene.add(ball);
}

export function createEnvironment(scene) {
    const rnd = (r) => (Math.random() - 0.5) * r;

    // Rocks
    for (let i = 0; i < 30; i++) {
        const mesh = new THREE.Mesh(
            new THREE.DodecahedronGeometry(Math.random() * 1.2 + 0.3),
            new THREE.MeshStandardMaterial({ color: 0x5a4070, roughness: 0.9 })
        );
        mesh.position.set(rnd(130), 0, rnd(130));
        mesh.rotation.set(Math.random() * 2, Math.random() * 6, Math.random() * 2);
        mesh.scale.y = 0.5 + Math.random() * 0.5;
        mesh.castShadow = mesh.receiveShadow = true;
        scene.add(mesh);
    }

    // Trees
    for (let i = 0; i < 20; i++) {
        const h = Math.random() * 4 + 3;
        const g = new THREE.Group();

        const trunk = new THREE.Mesh(
            new THREE.CylinderGeometry(0.15, 0.25, h, 8),
            new THREE.MeshStandardMaterial({ color: 0x3a1a1a })
        );
        trunk.position.y = h / 2;
        trunk.castShadow = true;
        g.add(trunk);

        const leaves = new THREE.Mesh(
            new THREE.ConeGeometry(1.8, 3.5, 8),
            new THREE.MeshStandardMaterial({ color: 0x224422, emissive: 0x112211, emissiveIntensity: 0.3 })
        );
        leaves.position.y = h + 1.5;
        leaves.castShadow = true;
        g.add(leaves);

        g.position.set(rnd(110), 0, rnd(110));
        scene.add(g);
    }

    // Stone pillars
    for (let i = 0; i < 8; i++) {
        const h   = 5 + Math.random() * 4;
        const mat = new THREE.MeshStandardMaterial({ color: 0x6644aa, roughness: 0.6, metalness: 0.3 });
        const g   = new THREE.Group();

        const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.5, h, 1.5), mat);
        pillar.position.y = h / 2;
        pillar.castShadow = pillar.receiveShadow = true;
        g.add(pillar);

        const cap = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.5, 2.2), mat);
        cap.position.y = h + 0.25;
        g.add(cap);

        g.position.set(rnd(70), 0, rnd(70));
        scene.add(g);
    }
}
