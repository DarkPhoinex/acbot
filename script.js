import * as THREE from "three";

const canvas = document.querySelector("#scene");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 0, 7.5);

const core = new THREE.Group();
scene.add(core);

const primaryMaterial = new THREE.MeshBasicMaterial({ color: 0x8ee8ff, wireframe: true, transparent: true, opacity: 0.8 });
const secondaryMaterial = new THREE.MeshBasicMaterial({ color: 0xbd9bff, wireframe: true, transparent: true, opacity: 0.3 });
const glowMaterial = new THREE.MeshBasicMaterial({ color: 0x8ee8ff, transparent: true, opacity: 0.075 });

const shell = new THREE.Mesh(new THREE.IcosahedronGeometry(1.55, 2), primaryMaterial);
const shellTwo = new THREE.Mesh(new THREE.IcosahedronGeometry(2.35, 1), secondaryMaterial);
const halo = new THREE.Mesh(new THREE.SphereGeometry(1.32, 32, 32), glowMaterial);
const ringA = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.009, 8, 120), primaryMaterial);
const ringB = new THREE.Mesh(new THREE.TorusGeometry(2.55, 0.006, 8, 120), secondaryMaterial);
ringA.rotation.set(.8, .25, .1); ringB.rotation.set(1.2, -.5, .4);
core.add(shell, shellTwo, halo, ringA, ringB);

const particleGeometry = new THREE.BufferGeometry();
const particleCount = 900;
const particlePositions = new Float32Array(particleCount * 3);
for (let i = 0; i < particleCount; i++) {
  const radius = 7 + Math.random() * 18;
  const theta = Math.random() * Math.PI * 2;
  const phi = Math.acos(2 * Math.random() - 1);
  particlePositions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
  particlePositions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
  particlePositions[i * 3 + 2] = radius * Math.cos(phi);
}
particleGeometry.setAttribute("position", new THREE.BufferAttribute(particlePositions, 3));
const particles = new THREE.Points(particleGeometry, new THREE.PointsMaterial({ color: 0x7894b0, size: .018, transparent: true, opacity: .62 }));
scene.add(particles);

const accentLight = new THREE.PointLight(0x8ee8ff, 4, 8);
accentLight.position.set(2, 2, 4);
scene.add(accentLight);

let scrollProgress = 0;
let targetScroll = 0;
let mouseX = 0;
let mouseY = 0;
let targetMouseX = 0;
let targetMouseY = 0;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const lerp = (a, b, n) => a + (b - a) * n;

function updateScroll() {
  targetScroll = window.scrollY / Math.max(1, document.body.scrollHeight - window.innerHeight);
  document.querySelector(".progress span").style.width = `${targetScroll * 100}%`;
}
window.addEventListener("scroll", updateScroll, { passive: true });
window.addEventListener("pointermove", (event) => {
  targetMouseX = (event.clientX / window.innerWidth - .5) * 2;
  targetMouseY = (event.clientY / window.innerHeight - .5) * 2;
}, { passive: true });

function animate() {
  requestAnimationFrame(animate);
  scrollProgress = lerp(scrollProgress, targetScroll, .065);
  mouseX = lerp(mouseX, targetMouseX, .04);
  mouseY = lerp(mouseY, targetMouseY, .04);

  const sceneIndex = scrollProgress * 4;
  const drift = Math.sin(scrollProgress * Math.PI * 4) * .24;
  core.rotation.x += .0025;
  core.rotation.y += .004;
  core.rotation.z = lerp(core.rotation.z, mouseX * .08 + drift, .03);
  core.position.x = lerp(core.position.x, 1.55 - sceneIndex * .68 + mouseX * .26, .04);
  core.position.y = lerp(core.position.y, mouseY * .18 + Math.sin(sceneIndex * 1.2) * .18, .04);
  core.scale.setScalar(lerp(core.scale.x, 1 + Math.sin(sceneIndex * .8) * .16 + sceneIndex * .02, .04));
  shell.rotation.x += .003; shell.rotation.y -= .005;
  shellTwo.rotation.x -= .001; shellTwo.rotation.y += .002;
  ringA.rotation.z += .004; ringB.rotation.y -= .003;
  particles.rotation.y += .00035;
  camera.position.x = lerp(camera.position.x, mouseX * .12, .04);
  camera.position.y = lerp(camera.position.y, -mouseY * .12, .04);
  camera.lookAt(core.position.x * .1, core.position.y * .06, 0);
  renderer.render(scene, camera);
}
animate();

const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => { if (entry.isIntersecting) entry.target.classList.add("is-visible"); });
}, { threshold: .15 });
document.querySelectorAll(".reveal").forEach((element) => observer.observe(element));

document.querySelectorAll("[data-tilt]").forEach((card) => {
  card.addEventListener("pointermove", (event) => {
    const rect = card.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - .5;
    const y = (event.clientY - rect.top) / rect.height - .5;
    card.style.transform = `perspective(900px) rotateX(${y * -5}deg) rotateY(${x * 5}deg) translateZ(4px)`;
  });
  card.addEventListener("pointerleave", () => { card.style.transform = ""; });
});

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

updateScroll();
