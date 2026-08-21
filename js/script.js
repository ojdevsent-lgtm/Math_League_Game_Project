import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.179.1/build/three.module.js';

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x8bc7f0);
scene.fog = new THREE.Fog(0x8bc7f0, 35, 115);

const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 180);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('game-shell').prepend(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xdff4ff, 0x31522e, 2.1));
const sun = new THREE.DirectionalLight(0xffffff, 2.4);
sun.position.set(25, 40, 15);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
scene.add(sun);

const valley = new THREE.Mesh(
  new THREE.PlaneGeometry(150, 150),
  new THREE.MeshStandardMaterial({ color: 0x4f9b55, roughness: 1 })
);
valley.rotation.x = -Math.PI / 2;
valley.receiveShadow = true;
scene.add(valley);

const path = new THREE.Mesh(
  new THREE.PlaneGeometry(11, 130),
  new THREE.MeshStandardMaterial({ color: 0xc7a978, roughness: 1 })
);
path.rotation.x = -Math.PI / 2;
path.position.y = 0.015;
path.position.z = -25;
scene.add(path);

function addTree(x, z, scale = 1) {
  const group = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28 * scale, 0.4 * scale, 2.3 * scale, 7),
    new THREE.MeshStandardMaterial({ color: 0x70452b })
  );
  trunk.position.y = 1.15 * scale;
  const crown = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.45 * scale, 1),
    new THREE.MeshStandardMaterial({ color: 0x247346, roughness: 0.9 })
  );
  crown.position.y = 3 * scale;
  group.add(trunk, crown);
  group.position.set(x, 0, z);
  group.traverse(o => { if (o.isMesh) o.castShadow = true; });
  scene.add(group);
}

for (let z = -62; z <= 48; z += 11) {
  addTree(-9 - Math.sin(z) * 2, z, 0.8 + ((z + 62) % 3) * 0.08);
  addTree(9 + Math.cos(z) * 2, z - 4, 0.85);
}

function addRock(x, z, s = 1) {
  const rock = new THREE.Mesh(
    new THREE.DodecahedronGeometry(1.1 * s, 0),
    new THREE.MeshStandardMaterial({ color: 0x64727a, roughness: 1 })
  );
  rock.position.set(x, 0.7 * s, z);
  rock.scale.y = 0.65;
  rock.castShadow = true;
  scene.add(rock);
}
addRock(-6, -18, 1.2); addRock(6, -38, .9); addRock(-8, -52, 1.1);

// Glowing maths gate: reaching it starts the first challenge.
const gate = new THREE.Group();
const gateMaterial = new THREE.MeshStandardMaterial({ color: 0xffd54a, emissive: 0x9b6500, emissiveIntensity: 1.5 });
for (const x of [-3, 3]) {
  const pillar = new THREE.Mesh(new THREE.BoxGeometry(.65, 5.5, .65), gateMaterial);
  pillar.position.set(x, 2.75, -52);
  pillar.castShadow = true;
  gate.add(pillar);
}
const beam = new THREE.Mesh(new THREE.BoxGeometry(6.6, .7, .7), gateMaterial);
beam.position.set(0, 5.2, -52);
gate.add(beam);
scene.add(gate);

const player = new THREE.Group();
const body = new THREE.Mesh(
  new THREE.CapsuleGeometry(.65, 1.35, 5, 10),
  new THREE.MeshStandardMaterial({ color: 0x3458d4, roughness: .65 })
);
body.position.y = 1.35;
body.castShadow = true;
player.add(body);
const visor = new THREE.Mesh(
  new THREE.SphereGeometry(.42, 12, 8),
  new THREE.MeshStandardMaterial({ color: 0xeaf7ff, metalness: .2, roughness: .25 })
);
visor.scale.set(1, .55, .35);
visor.position.set(0, 1.7, -.53);
player.add(visor);
player.position.set(0, 0, 8);
scene.add(player);

camera.position.set(0, 7.5, 14);

const state = { xp: 0, coins: 0, streak: 0, speed: 7.5, challengeOpen: false, answered: false };
const input = { forward: false, back: false, left: false, right: false };
const $ = id => document.getElementById(id);

function syncHud() {
  $('xp').textContent = state.xp;
  $('coins').textContent = state.coins;
  $('streak').textContent = state.streak;
}

const questions = [
  { q: '12 + 8 = ?', answers: [18, 20, 22, 24], correct: 20 },
  { q: '7 × 6 = ?', answers: [36, 40, 42, 48], correct: 42 },
  { q: '45 ÷ 5 = ?', answers: [7, 8, 9, 10], correct: 9 },
  { q: '15 − 7 = ?', answers: [6, 7, 8, 9], correct: 8 }
];
let questionIndex = 0;

function openChallenge() {
  if (state.challengeOpen) return;
  state.challengeOpen = true;
  state.answered = false;
  const item = questions[questionIndex % questions.length];
  $('question-text').textContent = item.q;
  $('feedback').textContent = '';
  $('feedback').className = 'feedback';
  const answers = $('answers');
  answers.innerHTML = '';
  item.answers.forEach(answer => {
    const button = document.createElement('button');
    button.textContent = answer;
    button.addEventListener('click', () => answerQuestion(answer, item.correct));
    answers.appendChild(button);
  });
  $('question-card').classList.remove('hidden');
}

function answerQuestion(answer, correct) {
  if (state.answered) return;
  state.answered = true;
  const feedback = $('feedback');
  if (answer === correct) {
    state.xp += 50;
    state.coins += 10;
    state.streak += 1;
    feedback.textContent = 'Correct! +50 XP  +10 coins';
    feedback.className = 'feedback good';
    $('mission-text').textContent = 'The valley gate is open. Keep exploring!';
    gate.visible = false;
  } else {
    state.streak = 0;
    feedback.textContent = `Not quite. The answer is ${correct}.`;
    feedback.className = 'feedback bad';
  }
  syncHud();
  setTimeout(() => {
    $('question-card').classList.add('hidden');
    state.challengeOpen = false;
    if (answer !== correct) state.answered = false;
    else questionIndex += 1;
  }, 850);
}

function setInput(name, value) { input[name] = value; }
for (const button of document.querySelectorAll('[data-move]')) {
  const name = button.dataset.move;
  const down = e => { e.preventDefault(); setInput(name, true); };
  const up = e => { e.preventDefault(); setInput(name, false); };
  button.addEventListener('pointerdown', down);
  button.addEventListener('pointerup', up);
  button.addEventListener('pointercancel', up);
  button.addEventListener('pointerleave', up);
}

window.addEventListener('keydown', e => {
  const map = { w: 'forward', ArrowUp: 'forward', s: 'back', ArrowDown: 'back', a: 'left', ArrowLeft: 'left', d: 'right', ArrowRight: 'right' };
  if (map[e.key]) input[map[e.key]] = true;
});
window.addEventListener('keyup', e => {
  const map = { w: 'forward', ArrowUp: 'forward', s: 'back', ArrowDown: 'back', a: 'left', ArrowLeft: 'left', d: 'right', ArrowRight: 'right' };
  if (map[e.key]) input[map[e.key]] = false;
});

const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), .04);
  const moving = !state.challengeOpen;
  if (moving) {
    const dx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const dz = (input.back ? 1 : 0) - (input.forward ? 1 : 0);
    const len = Math.hypot(dx, dz) || 1;
    player.position.x += (dx / len) * state.speed * dt;
    player.position.z += (dz / len) * state.speed * dt;
    player.position.x = THREE.MathUtils.clamp(player.position.x, -7.5, 7.5);
    player.position.z = THREE.MathUtils.clamp(player.position.z, -70, 15);
    if (dx || dz) player.rotation.y = Math.atan2(dx, dz);
  }
  const target = new THREE.Vector3(player.position.x, player.position.y + 1.2, player.position.z);
  const desiredCamera = new THREE.Vector3(player.position.x, player.position.y + 7, player.position.z + 12);
  camera.position.lerp(desiredCamera, 1 - Math.pow(.001, dt));
  camera.lookAt(target);
  gate.rotation.y += dt * .5;
  if (player.position.distanceTo(new THREE.Vector3(0, 0, -52)) < 7 && gate.visible) openChallenge();
  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
});

$('loading').classList.add('hidden');
$('mission-text').textContent = 'Walk to the glowing gate to start your first challenge.';
syncHud();
animate();
