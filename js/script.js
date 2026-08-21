import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.179.1/build/three.module.js';

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x8bc7f0);
scene.fog = new THREE.Fog(0x8bc7f0, 35, 115);
const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 180);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('game-shell').prepend(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xdff4ff, 0x31522e, 2.1));
const sun = new THREE.DirectionalLight(0xffffff, 2.4); sun.position.set(25,40,15); sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); scene.add(sun);

const ground = new THREE.Mesh(new THREE.PlaneGeometry(150,150),new THREE.MeshStandardMaterial({color:0x4f9b55,roughness:1}));
ground.rotation.x=-Math.PI/2; ground.receiveShadow=true; scene.add(ground);
const path = new THREE.Mesh(new THREE.PlaneGeometry(12,130),new THREE.MeshStandardMaterial({color:0xc7a978,roughness:1})); path.rotation.x=-Math.PI/2; path.position.set(0,.02,-25); scene.add(path);

function tree(x,z,s=1){const g=new THREE.Group();const t=new THREE.Mesh(new THREE.CylinderGeometry(.28*s,.4*s,2.3*s,7),new THREE.MeshStandardMaterial({color:0x70452b}));t.position.y=1.15*s;const c=new THREE.Mesh(new THREE.IcosahedronGeometry(1.45*s,1),new THREE.MeshStandardMaterial({color:0x247346,roughness:.9}));c.position.y=3*s;g.add(t,c);g.position.set(x,0,z);g.traverse(o=>{if(o.isMesh)o.castShadow=true});scene.add(g)}
for(let z=-62;z<=48;z+=10){tree(-9-Math.sin(z)*2,z,.8);tree(9+Math.cos(z)*2,z-4,.85)}
function rock(x,z,s=1){const r=new THREE.Mesh(new THREE.DodecahedronGeometry(1.1*s),new THREE.MeshStandardMaterial({color:0x64727a,roughness:1}));r.position.set(x,.7*s,z);r.scale.y=.65;r.castShadow=true;scene.add(r)}
rock(-6,-18,1.2);rock(6,-38,.9);rock(-8,-52,1.1);

const player=new THREE.Group();const body=new THREE.Mesh(new THREE.CapsuleGeometry(.65,1.35,5,10),new THREE.MeshStandardMaterial({color:0x3458d4,roughness:.65}));body.position.y=1.35;body.castShadow=true;player.add(body);const visor=new THREE.Mesh(new THREE.SphereGeometry(.42,12,8),new THREE.MeshStandardMaterial({color:0xeaf7ff,metalness:.2,roughness:.25}));visor.scale.set(1,.55,.35);visor.position.set(0,1.7,-.53);player.add(visor);player.position.set(0,0,8);scene.add(player);

function makeGate(z,label){const g=new THREE.Group();const m=new THREE.MeshStandardMaterial({color:0xffd54a,emissive:0x9b6500,emissiveIntensity:1.5});for(const x of [-3,3]){const p=new THREE.Mesh(new THREE.BoxGeometry(.65,5.5,.65),m);p.position.set(x,2.75,z);p.castShadow=true;g.add(p)}const b=new THREE.Mesh(new THREE.BoxGeometry(6.6,.7,.7),m);b.position.set(0,5.2,z);g.add(b);g.userData.label=label;scene.add(g);return g}
const gates=[makeGate(-32,'GATE 1'),makeGate(-68,'GATE 2')];
const state={xp:0,coins:0,streak:0,level:1,speed:7.5,challengeOpen:false,answered:false,gateIndex:0};
const input={forward:false,back:false,left:false,right:false}; const $=id=>document.getElementById(id);
function syncHud(){$('xp').textContent=state.xp;$('coins').textContent=state.coins;$('streak').textContent=state.streak;$('level').textContent=state.level}
const questions=[
{q:'12 + 8 = ?',a:[18,20,22,24],c:20},{q:'7 × 6 = ?',a:[36,40,42,48],c:42},{q:'45 ÷ 5 = ?',a:[7,8,9,10],c:9},{q:'15 − 7 = ?',a:[6,7,8,9],c:8},
{q:'9 × 8 = ?',a:[64,72,81,88],c:72},{q:'36 ÷ 4 = ?',a:[7,8,9,10],c:9},{q:'25% of 40 = ?',a:[5,10,15,20],c:10},{q:'14 + 27 = ?',a:[39,40,41,42],c:41}
];let qIndex=0;
function openChallenge(){if(state.challengeOpen)return;state.challengeOpen=true;state.answered=false;const item=questions[qIndex%questions.length];$('question-text').textContent=item.q;$('feedback').textContent='';$('feedback').className='feedback';const box=$('answers');box.innerHTML='';item.a.forEach(v=>{const b=document.createElement('button');b.textContent=v;b.onclick=()=>answerQuestion(v,item.c);box.appendChild(b)});$('question-card').classList.remove('hidden')}
function answerQuestion(value,correct){if(state.answered)return;state.answered=true;const good=value===correct;const f=$('feedback');if(good){state.xp+=50;state.coins+=10;state.streak++;f.textContent='Correct! +50 XP  +10 coins';f.className='feedback good';if(state.xp>=state.level*150){state.level++;state.speed+=.6;$('mission-text').textContent=`Level ${state.level}! Reach the next maths gate.`}}else{state.streak=0;f.textContent=`Not quite. The answer is ${correct}.`;f.className='feedback bad'}syncHud();setTimeout(()=>{$('question-card').classList.add('hidden');state.challengeOpen=false;if(good){gates[state.gateIndex].visible=false;state.gateIndex++;qIndex++;if(state.gateIndex>=gates.length){$('mission-text').textContent='Number Valley complete! More adventures coming soon.'}else{$('mission-text').textContent='Gate cleared! Reach the next maths gate.'}}else state.answered=false},850)}
function setInput(n,v){input[n]=v}for(const b of document.querySelectorAll('[data-move]')){const n=b.dataset.move;const down=e=>{e.preventDefault();setInput(n,true)};const up=e=>{e.preventDefault();setInput(n,false)};b.addEventListener('pointerdown',down);b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);b.addEventListener('pointerleave',up)}
window.addEventListener('keydown',e=>{const m={w:'forward',ArrowUp:'forward',s:'back',ArrowDown:'back',a:'left',ArrowLeft:'left',d:'right',ArrowRight:'right'};if(m[e.key])input[m[e.key]]=true});window.addEventListener('keyup',e=>{const m={w:'forward',ArrowUp:'forward',s:'back',ArrowDown:'back',a:'left',ArrowLeft:'left',d:'right',ArrowRight:'right'};if(m[e.key])input[m[e.key]]=false});
const clock=new THREE.Clock();function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.04);if(!state.challengeOpen){const dx=(input.right?1:0)-(input.left?1:0),dz=(input.back?1:0)-(input.forward?1:0),len=Math.hypot(dx,dz)||1;player.position.x+=dx/len*state.speed*dt;player.position.z+=dz/len*state.speed*dt;player.position.x=THREE.MathUtils.clamp(player.position.x,-7.5,7.5);player.position.z=THREE.MathUtils.clamp(player.position.z,-75,15);if(dx||dz)player.rotation.y=Math.atan2(dx,dz)}const target=new THREE.Vector3(player.position.x,player.position.y+1.2,player.position.z),desired=new THREE.Vector3(player.position.x,player.position.y+7,player.position.z+12);camera.position.lerp(desired,1-Math.pow(.001,dt));camera.lookAt(target);gates.forEach((g,i)=>{if(g.visible)g.rotation.y+=dt*.5;if(i===state.gateIndex&&g.visible&&player.position.distanceTo(new THREE.Vector3(0,0,g.position.z))<7)openChallenge()});renderer.render(scene,camera)}
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.5))});$('loading').classList.add('hidden');$('mission-text').textContent='Reach the glowing Gate 1 to start your first maths challenge.';syncHud();animate();