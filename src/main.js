import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildTruck } from './truck.js';
import './style.css';

const host = document.querySelector('#canvas-host');
const scene = new THREE.Scene();
scene.background = new THREE.Color('#182128');
scene.fog = new THREE.Fog('#182128', 17, 38);

const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
camera.position.set(9.4, 6.1, 11.6);

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
host.appendChild(renderer.domElement);
const environment = new THREE.PMREMGenerator(renderer);
scene.environment = environment.fromScene(new RoomEnvironment(), 0.04).texture;
environment.dispose();

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 1.55, 0.35);
controls.enableDamping = true;
controls.dampingFactor = 0.055;
controls.minDistance = 5.2;
controls.maxDistance = 20;
controls.maxPolarAngle = Math.PI * 0.49;

scene.add(new THREE.HemisphereLight('#d9e7f2', '#48515a', 1.35));

const key = new THREE.DirectionalLight('#fff0d9', 3.1);
key.position.set(5, 10, 7);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.camera.left = -8;
key.shadow.camera.right = 8;
key.shadow.camera.top = 8;
key.shadow.camera.bottom = -8;
key.shadow.bias = -0.0002;
key.shadow.normalBias = 0.025;
scene.add(key);

const rim = new THREE.DirectionalLight('#a9c7e2', 2.4);
rim.position.set(-7, 5, -5);
scene.add(rim);

const frontFill = new THREE.PointLight('#ffe4b9', 18, 12, 2);
frontFill.position.set(1, 3, 5);
scene.add(frontFill);

const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(200, 200),
  new THREE.MeshStandardMaterial({ color: '#313a40', roughness: 0.77, metalness: 0.08 }),
);
floor.rotation.x = -Math.PI / 2;
floor.position.y = -0.025;
floor.receiveShadow = true;
scene.add(floor);

const groundShadow = new THREE.Mesh(
  new THREE.CircleGeometry(5.2, 64),
  new THREE.ShadowMaterial({ opacity: 0.24 }),
);
groundShadow.rotation.x = -Math.PI / 2;
groundShadow.position.y = 0.002;
groundShadow.scale.set(1, 0.62, 1);
groundShadow.receiveShadow = true;
scene.add(groundShadow);

const truck = buildTruck();
scene.add(truck);

const presets = {
  'three-quarter': { position: [9.4, 6.1, 11.6], target: [0, 1.55, 0.35] },
  front: { position: [0, 4.3, 13.8], target: [0, 1.55, 0.7] },
  side: { position: [13.7, 4.1, 0.2], target: [0, 1.45, 0.2] },
  rear: { position: [-0.5, 4.7, -13.6], target: [0, 1.45, -0.1] },
};

for (const button of document.querySelectorAll('.view-button')) {
  button.addEventListener('click', () => {
    const preset = presets[button.dataset.view];
    if (!preset) return;
    camera.position.set(...preset.position);
    controls.target.set(...preset.target);
    controls.update();
    document.querySelector('.view-button.active')?.classList.remove('active');
    button.classList.add('active');
  });
}

function resize() {
  const width = host.clientWidth;
  const height = host.clientHeight;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height);
}
window.addEventListener('resize', resize);
resize();

function render() {
  controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(render);
}
render();
