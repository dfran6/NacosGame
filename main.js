import * as THREE from "three";
import "./style.css";
import gsap from "gsap";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/Addons.js";
import { cameraRotation, updateMovement, walking, setSpeed } from "./cameraRotation.js";
import { initAudio, playClick, playChime, playWrong, startAmbient, stopAmbient, updateFootsteps } from "./audioSystem.js";

const scene = new THREE.Scene();

const raycaster = new THREE.Raycaster();
const collisionObjects = [];

const camera = new THREE.PerspectiveCamera(
  50,
  window.innerWidth / window.innerHeight,
  0.1,
  3800
);

// const light = new THREE.PointLight(0xffffff, 2000, 120.5);
// light.position.set(0, 100, 10);
// scene.add(light);

// light.helpers = new THREE.PointLightHelper(light);
// scene.add(light.helpers);

// const sphereGeo = new THREE.SphereGeometry(10);
// const sphereMat = new THREE.MeshStandardMaterial(0xff0000);

// const sphere = new THREE.Mesh(sphereGeo, sphereMat);
// scene.add(sphere);
// sphere.position.set(0, 30, 10);

const dayAmbientLight = new THREE.AmbientLight(0xffffff, 1);
scene.add(dayAmbientLight);

// camera.position.set(5, 20, 100);
camera.position.set(129.51935367399008, 1.7, 215.242341865108);
// camera.rotation.set(-0.06600000000000043, 2.969999999999994, 0);
camera.rotateY(0.966);
scene.add(camera);

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  canvas: document.getElementById("webgl"),
});
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

// Window resize handler
window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

setTimeout(() => {
  const splash = document.getElementById("splash-screen");
  if (splash) splash.classList.add("hidden");
}, 3000);

// Game State Variables
let gameState = "LOADING"; // LOADING, START, PLAYING, PAUSE, QUESTION, END
let questions = [];
let gameBoxes = [];
let score = 0;
let maxScore = 10;
let gameTimeRemaining = 600; // 10 minutes
let lastTime = performance.now();
let selectedBox = null;
const baseCameraY = 1.7;
let playerData = { name: "", dept: "", level: "" };

// UI Elements
const loadingScreen = document.getElementById("loading-screen");
const startScreen = document.getElementById("start-screen");
const gameUi = document.getElementById("game-ui");
const questionOverlay = document.getElementById("question-overlay");
const pauseMenu = document.getElementById("pause-menu");
const resultScreen = document.getElementById("result-screen");
const interactionPrompt = document.getElementById("interaction-prompt");
const targetList = document.getElementById("target-list");
const timerEl = document.getElementById("timer");
const progressBar = document.getElementById("progress-bar");
const beginBtn = document.getElementById("begin-btn");

// Fetch questions
fetch("questions.json").then(res => res.json()).then(data => {
  questions = data.sort(() => 0.5 - Math.random()).slice(0, 40);
});

var df;
let tree;

const loader = new GLTFLoader();
const dloader = new DRACOLoader();
dloader.setDecoderPath(
  "https://www.gstatic.com/draco/versioned/decoders/1.5.7/"
);
dloader.setDecoderConfig({ type: "js" });
loader.setDRACOLoader(dloader);
let model;
let planeTrees = [];

let myBoxMeshes = [];

loader.load(
  "gltf/nacos.gltf",
  (gltf) => {
    model = gltf.scene;
    tree = model.getObjectByName("tree1");

    model.traverse((child) => {
      if (child.isMesh) {
        collisionObjects.push(child);
        child.castShadow = true;
        child.receiveShadow = true;
      }

      if (child.name.includes("df")) {
        df = child;
      }

      if (
        child.name.includes("Oak") ||
        child.name.includes("oak") ||
        child.name.includes("pine")
      ) {
        planeTrees.push(child);
      }
      
      if (child.name.includes("mybox") && child.isMesh) {
        myBoxMeshes.push(child);
      }
    });
    
    // Replace myBoxes with standard red boxes and set up game logic
    let numBoxes = Math.min(myBoxMeshes.length, maxScore);
    if(numBoxes === 0) {
      console.warn("No myBox meshes found in GLTF!");
    } else {
      maxScore = numBoxes;
    }
    
    for(let i=0; i<numBoxes; i++) {
      let oldBox = myBoxMeshes[i];
      let pos = new THREE.Vector3();
      oldBox.getWorldPosition(pos);
      
      const newBoxGeo = new THREE.BoxGeometry(0.5, 0.5, 0.5);
      const newBoxMat = new THREE.MeshStandardMaterial({color: 0xff0000});
      const newBox = new THREE.Mesh(newBoxGeo, newBoxMat);
      
      newBox.position.copy(pos);
      newBox.position.y += 0.5; // Lift up slightly
      newBox.userData = {
        isTargetBox: true,
        found: false,
        retries: 3,
        id: i,
        question: questions[i] || { question: "Bonus Question!", options: ["A", "B", "C", "D"], answerIndex: 0 }
      };
      
      gameBoxes.push(newBox);
      scene.add(newBox);
      collisionObjects.push(newBox);
      
      oldBox.visible = false;
      
      const targetItem = document.createElement("div");
      targetItem.className = "target-item";
      targetItem.id = `target-${i}`;
      targetItem.innerHTML = `<div class="target-icon"></div><span>Box ${i+1}</span>`;
      targetList.appendChild(targetItem);
    }

    scene.add(model);
    
    loadingScreen.classList.add("hidden");
    startScreen.classList.remove("hidden");
    gameState = "START";
  },
  (xhr) => {
    const percent = Math.floor((xhr.loaded / xhr.total) * 100);
    if(progressBar) progressBar.style.width = percent + "%";
    const percentEl = document.getElementById("loading-percent");
    if(percentEl) percentEl.innerText = percent + "%";
  },
  (error) => {
    console.error(error);
  }
);

// Sky Shader
const skyGeo = new THREE.SphereGeometry(3000, 64, 64);
const skyMat = new THREE.ShaderMaterial({
  uniforms: {
    topColor: { value: new THREE.Color(0x0077ff) },
    bottomColor: { value: new THREE.Color(0xffffff) },
    offset: { value: 33 },
    exponent: { value: 0.6 },
  },
  vertexShader: `
    varying vec3 vWorldPosition;
    void main() {
      vec4 worldPosition = modelMatrix * vec4(position, 1.0);
      vWorldPosition = worldPosition.xyz;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform vec3 topColor;
    uniform vec3 bottomColor;
    uniform float offset;
    uniform float exponent;
    varying vec3 vWorldPosition;
    void main() {
      float h = normalize(vWorldPosition + offset).y;
      gl_FragColor = vec4(mix(bottomColor, topColor, max(pow(max(h, 0.0), exponent), 0.0)), 1.0);
    }
  `,
  side: THREE.BackSide,
});

const sky = new THREE.Mesh(skyGeo, skyMat);
scene.add(sky);

let Speed = 4.5;
let x = 1;
document.querySelector("#increaseSpeed").addEventListener("click", () => {
  if (Speed < 1.0) {
    Speed += 1.0;
    x++;
    document.querySelector("#increaseSpeed").innerText = "x" + x;
  } else {
    Speed = 0.8;
    x = 1;
    document.querySelector("#increaseSpeed").innerText = "x" + x;
  }
  setSpeed(Speed);
  console.log(Speed);
  // console.log(camera.rotation);
  // console.log(camera.position);
});
cameraRotation(camera, raycaster, collisionObjects, Speed);

const bgm = document.getElementById("bgm");

beginBtn.addEventListener("click", () => {
  const uname = document.getElementById("username-input").value.trim();
  if (!uname) {
    document.getElementById("form-error").style.display = "block";
    return;
  }
  
  playerData.name = uname;
  playerData.dept = document.getElementById("dept-input").value.trim() || "N/A";
  playerData.level = document.getElementById("level-input").value.trim() || "N/A";

  startScreen.classList.add("hidden");
  gameUi.classList.remove("hidden");
  gameState = "PLAYING";
  lastTime = performance.now();
  
  if (bgm) {
    bgm.volume = 0.5;
    bgm.play().catch(e => console.log("Audio play failed:", e));
  }
  
  playClick();
  triggerMissionText();
});

function triggerMissionText() {
  const missionText = document.getElementById("start-mission-text");
  if (missionText) {
    missionText.classList.remove("hidden");
    missionText.classList.remove("mission-anim");
    // Trigger reflow to restart animation
    void missionText.offsetWidth;
    missionText.classList.add("mission-anim");
    
    setTimeout(() => {
      missionText.classList.add("hidden");
    }, 4000);
  }
}

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" || e.key === "p" || e.key === "P") {
    togglePause();
  }
});

document.getElementById("pause-btn-ui").addEventListener("click", () => {
  togglePause();
});

function togglePause() {
  if (gameState === "PLAYING") {
    gameState = "PAUSE";
    pauseMenu.classList.remove("hidden");
    gameUi.classList.add("hidden");
    playClick();
  } else if (gameState === "PAUSE") {
    gameState = "PLAYING";
    pauseMenu.classList.add("hidden");
    gameUi.classList.remove("hidden");
    lastTime = performance.now();
    playClick();
  }
}

document.getElementById("resume-btn").addEventListener("click", togglePause);

document.getElementById("teleport-btn").addEventListener("click", () => {
  camera.position.set(129.519, baseCameraY, 215.242);
  togglePause(); // Resume game after teleporting
});

const closeQuestionBtn = document.getElementById("close-question-btn");
closeQuestionBtn.addEventListener("click", () => {
  questionOverlay.classList.add("hidden");
  gameState = "PLAYING";
  lastTime = performance.now();
  playClick();
});

function openQuestion(box) {
  gameState = "QUESTION";
  selectedBox = box;
  const qData = box.userData.question;
  document.getElementById("question-text").innerText = qData.question;
  const optsContainer = document.getElementById("options-container");
  optsContainer.innerHTML = "";
  
  qData.options.forEach((opt, idx) => {
    const btn = document.createElement("button");
    btn.className = "option-btn";
    btn.innerText = opt;
    btn.addEventListener("click", () => handleAnswer(idx, box, btn));
    optsContainer.appendChild(btn);
  });
  
  document.getElementById("retry-info").innerText = "";
  questionOverlay.classList.remove("hidden");
}

function handleAnswer(idx, box, btn) {
  if (idx === box.userData.question.answerIndex) {
    btn.classList.add("correct");
    playChime();
    box.userData.found = true;
    box.material.color.setHex(0x4CAF50);
    box.material.emissive.setHex(0x113311);
    
    document.getElementById(`target-${box.userData.id}`).classList.add("found");
    
    score++;
    setTimeout(() => {
      questionOverlay.classList.add("hidden");
      gameState = "PLAYING";
      lastTime = performance.now();
      checkWinCondition();
    }, 1000);
  } else {
    btn.classList.add("wrong");
    playWrong();
    box.userData.retries--;
    if (box.userData.retries > 0) {
      document.getElementById("retry-info").innerText = `Wrong! You have ${box.userData.retries} retries left.`;
    } else {
      document.getElementById("retry-info").innerText = `Wrong! No retries left. This box is lost.`;
      box.material.color.setHex(0x555555);
      box.userData.found = true; 
      setTimeout(() => {
        questionOverlay.classList.add("hidden");
        gameState = "PLAYING";
        lastTime = performance.now();
      }, 1500);
    }
  }
}

function checkWinCondition() {
  if (score >= maxScore) {
    showResultScreen(true);
  }
}

function showResultScreen(isWin) {
  gameState = "END";
  gameUi.classList.add("hidden");
  resultScreen.classList.remove("hidden");
  
  document.getElementById("result-title").innerText = isWin ? "Congratulations!" : "Time's Up!";
  document.getElementById("result-title").style.color = isWin ? "#4CAF50" : "#f44336";
  
  document.getElementById("res-name").innerText = playerData.name;
  document.getElementById("res-dept").innerText = `${playerData.dept} / Lvl ${playerData.level}`;
  
  document.getElementById("res-score").innerText = `${score} / ${maxScore}`;
  
  const timeTaken = 600 - gameTimeRemaining;
  const mins = Math.floor(timeTaken / 60);
  const secs = Math.floor(timeTaken % 60);
  document.getElementById("res-time").innerText = isWin ? `${mins}:${secs.toString().padStart(2, '0')} elapsed` : "00:00 left";
  
  let totalRetriesUsed = 0;
  gameBoxes.forEach(box => {
    if (box.userData.isTargetBox) {
      totalRetriesUsed += (3 - box.userData.retries);
    }
  });
  
  document.getElementById("res-retries").innerText = totalRetriesUsed;
  
  const successRate = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0;
  document.getElementById("res-rate").innerText = `${successRate}%`;
}

document.getElementById("play-again-btn").addEventListener("click", () => {
  resetGame();
});

function resetGame() {
  // Hide result screen
  resultScreen.classList.add("hidden");
  
  // Reset Variables
  score = 0;
  gameTimeRemaining = 600;
  gameState = "PLAYING";
  lastTime = performance.now();
  
  // Reshuffle questions
  questions.sort(() => 0.5 - Math.random());
  
  // Reset UI targets
  document.querySelectorAll('.target-item').forEach(item => {
    item.classList.remove('found');
  });
  
  // Reset Boxes
  gameBoxes.forEach((box, i) => {
    box.userData.found = false;
    box.userData.retries = 3;
    box.userData.question = questions[i] || { question: "Bonus Question!", options: ["A", "B", "C", "D"], answerIndex: 0 };
    box.material.color.setHex(0xff0000); // Red
    box.material.emissive.setHex(0x000000); // Reset emissive
  });
  
  // Teleport back to start just in case
  camera.position.set(129.519, baseCameraY, 215.242);
  
  // Show UI
  gameUi.classList.remove("hidden");
  playClick();
  triggerMissionText();
}

window.addEventListener("click", (e) => {
  if (gameState === "PLAYING") {
    // 1. Try center of screen raycast
    const centerRay = new THREE.Raycaster();
    centerRay.setFromCamera(new THREE.Vector2(0, 0), camera);
    let intersects = centerRay.intersectObjects(gameBoxes);
    
    // 2. Try mouse position raycast as fallback
    if (intersects.length === 0) {
      const mouse = new THREE.Vector2();
      mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
      const mouseRay = new THREE.Raycaster();
      mouseRay.setFromCamera(mouse, camera);
      intersects = mouseRay.intersectObjects(gameBoxes);
    }

    if (intersects.length > 0) {
      const box = intersects[0].object;
      if (!box.userData.found && box.userData.retries > 0) {
        openQuestion(box);
      }
    }
  }
});
window.addEventListener("touchstart", (e) => {
  if (gameState === "PLAYING" && e.touches.length > 0) {
    const mouse = new THREE.Vector2();
    mouse.x = (e.touches[0].clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(e.touches[0].clientY / window.innerHeight) * 2 + 1;
    const mouseRay = new THREE.Raycaster();
    mouseRay.setFromCamera(mouse, camera);
    const intersects = mouseRay.intersectObjects(gameBoxes);

    if (intersects.length > 0) {
      const box = intersects[0].object;
      if (!box.userData.found && box.userData.retries > 0) {
        openQuestion(box);
      }
    }
  }
});

const minimapCanvas = document.getElementById("minimap");
const mmCtx = minimapCanvas ? minimapCanvas.getContext("2d") : null;
function drawMinimap() {
  if (!mmCtx) return;
  mmCtx.clearRect(0, 0, minimapCanvas.width, minimapCanvas.height);
  mmCtx.fillStyle = "rgba(0, 255, 0, 0.8)";
  mmCtx.beginPath();
  const mx = minimapCanvas.width / 2 + (camera.position.x / 5);
  const my = minimapCanvas.height / 2 + (camera.position.z / 5);
  mmCtx.arc(mx, my, 4, 0, Math.PI * 2);
  mmCtx.fill();
  
  mmCtx.strokeStyle = "white";
  mmCtx.beginPath();
  mmCtx.moveTo(mx, my);
  const dir = new THREE.Vector3();
  camera.getWorldDirection(dir);
  mmCtx.lineTo(mx + dir.x * 10, my + dir.z * 10);
  mmCtx.stroke();
}

const animate = () => {
  requestAnimationFrame(animate);

  if (df) {
    df.rotation.y += 0.01;
  }

  if (tree) {
    tree.quaternion.copy(camera.quaternion);
    planeTrees.forEach((t) => {
      t.quaternion.copy(camera.quaternion);
    });
  }

  if (gameState === "PLAYING") {
    const now = performance.now();
    const dt = (now - lastTime) / 1000;
    lastTime = now;
    
    gameTimeRemaining -= dt;
    if (gameTimeRemaining <= 0) {
      gameTimeRemaining = 0;
      showResultScreen(false);
    }
    
    const mins = Math.floor(gameTimeRemaining / 60);
    const secs = Math.floor(gameTimeRemaining % 60);
    timerEl.innerText = `${mins}:${secs.toString().padStart(2, '0')}`;
    if (gameTimeRemaining <= 60) timerEl.classList.add("warning");
    
    updateMovement();
    updateFootsteps(walking, Speed);
    
    if (walking) {
      const bobbingAmount = 0.1;
      const bobbingSpeed = 0.01;
      camera.position.y = baseCameraY + Math.sin(now * bobbingSpeed) * bobbingAmount;
    } else {
      camera.position.y += (baseCameraY - camera.position.y) * 0.1;
    }
    
    const centerRay = new THREE.Raycaster();
    centerRay.setFromCamera(new THREE.Vector2(0, 0), camera);
    const intersects = centerRay.intersectObjects(gameBoxes);
    
    if (intersects.length > 0) {
      const box = intersects[0].object;
      if (!box.userData.found && box.userData.retries > 0) {
        interactionPrompt.classList.remove("hidden");
      } else {
        interactionPrompt.classList.add("hidden");
      }
    } else {
      interactionPrompt.classList.add("hidden");
    }
    
    drawMinimap();
  }

  renderer.render(scene, camera);
};
animate();
