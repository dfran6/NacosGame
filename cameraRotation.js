import * as THREE from "three";
let camera;
const keys = {};
let joystickForward = 0;
let joystickRight = 0;
let movementSpeed;
let raycaster;
let collisionObjects;

// Mouse control variables
let isMouseDown = false;
let previousMousePosition = { x: 0, y: 0 };

// Camera sensitivity settings
const controls = {
  mouseSensitivity: 0.002,
  touchSensitivity: 0.002,
};

export function cameraRotation(cam, ray, CollisionObjects, Speed) {
  camera = cam;
  raycaster = ray;
  collisionObjects = CollisionObjects;

  // Set Euler order for proper rotation handling
  camera.rotation.order = "YXZ";

  // Mouse events
  const onMouseDown = (event) => {
    isMouseDown = true;
    previousMousePosition = { x: event.clientX, y: event.clientY };
    clickDetector(event);
  };

  const onMouseMove = (event) => {
    if (!isMouseDown) return;

    const deltaX = event.clientX - previousMousePosition.x;
    const deltaY = event.clientY - previousMousePosition.y;

    // Rotate camera with proper Euler order (YXZ prevents gimbal lock)
    const euler = new THREE.Euler(0, 0, 0, "YXZ");
    euler.setFromQuaternion(camera.quaternion);

    euler.setFromVector3(
      new THREE.Vector3(
        euler.x - deltaY * controls.mouseSensitivity,
        euler.y - deltaX * controls.mouseSensitivity,
        0
      )
    );

    // Clamp vertical rotation to prevent flipping
    euler.x = Math.max(-Math.PI / 2.5, Math.min(Math.PI / 2.5, euler.x));

    camera.quaternion.setFromEuler(euler);

    previousMousePosition = { x: event.clientX, y: event.clientY };
  };

  const onMouseUp = () => {
    isMouseDown = false;
  };

  document.addEventListener("mousedown", onMouseDown, false);
  document.addEventListener("mousemove", onMouseMove, false);
  document.addEventListener("mouseup", onMouseUp, false);

  // Variables for touch control
  let isTouching = false;
  let touchStartPosition = { x: 0, y: 0 };

  // Touch event handlers
  const onTouchStart = (event) => {
    // Ignore touch start if it's on the joystick zone
    if (event.target.id === 'joystick-zone' || event.target.closest('#joystick-zone')) return;
    
    isTouching = true;
    // Record initial touch position
    touchStartPosition.x = event.touches[0].clientX;
    touchStartPosition.y = event.touches[0].clientY;
  };

  const onTouchMove = (event) => {
    if (!isTouching) return;

    // Calculate the movement delta
    const deltaX = event.touches[0].clientX - touchStartPosition.x;
    const deltaY = event.touches[0].clientY - touchStartPosition.y;

    // Rotate camera with proper Euler order
    const euler = new THREE.Euler(0, 0, 0, "YXZ");
    euler.setFromQuaternion(camera.quaternion);

    euler.setFromVector3(
      new THREE.Vector3(
        euler.x - deltaY * controls.touchSensitivity,
        euler.y - deltaX * controls.touchSensitivity,
        0
      )
    );

    // Clamp vertical rotation to prevent flipping
    euler.x = Math.max(-Math.PI / 2.5, Math.min(Math.PI / 2.5, euler.x));

    camera.quaternion.setFromEuler(euler);

    // Update touch start position for the next move
    touchStartPosition.x = event.touches[0].clientX;
    touchStartPosition.y = event.touches[0].clientY;
  };

  const onTouchEnd = () => {
    isTouching = false;
  };

  // Add touch event listeners
  document.addEventListener("touchstart", onTouchStart, false);
  document.addEventListener("touchmove", onTouchMove, false);
  document.addEventListener("touchend", onTouchEnd, false);

  // Initialize Joystick
  const joystickZone = document.getElementById('joystick-zone');
  if (joystickZone && typeof nipplejs !== 'undefined') {
    const joystick = nipplejs.create({
      zone: joystickZone,
      mode: 'static',
      position: { right: '75px', bottom: '75px' },
      color: 'white',
      size: 120
    });

    joystick.on('move', (evt, data) => {
      if (data.vector) {
        joystickForward = data.vector.y;
        joystickRight = data.vector.x;
        walking = true;
      }
    });

    joystick.on('end', () => {
      joystickForward = 0;
      joystickRight = 0;
      walking = false;
    });
  }

  // Movement variables
  movementSpeed = Speed;
}

export function setSpeed(newSpeed) {
  movementSpeed = newSpeed;
}

export let walking = false;
// Keyboard controls
const onKeyDown = (event) => {
  keys[event.code] = true;
  walking = true;
};

const onKeyUp = (event) => {
  keys[event.code] = false;
  // Check if any movement keys are still pressed or joystick is active
  const anyKeyPressed = keys["KeyW"] || keys["KeyS"] || keys["KeyA"] || keys["KeyD"] || 
                       keys["ArrowUp"] || keys["ArrowDown"] || keys["ArrowLeft"] || keys["ArrowRight"];
  if (!anyKeyPressed && joystickForward === 0 && joystickRight === 0) {
    walking = false;
  }
};

// Enhanced collision detection with multiple raycasts
const checkCollisions = (direction, distance = movementSpeed) => {
  // Check with multiple raycasts for better accuracy
  const rayPositions = [
    new THREE.Vector3(0, 0, 0), // Center
    new THREE.Vector3(0.3, 0, 0), // Right
    new THREE.Vector3(-0.3, 0, 0), // Left
    new THREE.Vector3(0, 0.5, 0), // Up
  ];

  for (let pos of rayPositions) {
    const rayOrigin = camera.position.clone().add(pos);
    raycaster.set(rayOrigin, direction);
    const intersects = raycaster.intersectObjects(collisionObjects, true);

    if (intersects.length > 0 && intersects[0].distance < distance * 1.5) {
      return true;
    }
  }
  return false;
};

// Raycaster for detecting clicks
function clickDetector(event) {
  const clickRaycaster = new THREE.Raycaster();
  const mouse = new THREE.Vector2();
  isMouseDown = true;
  // Convert mouse position to normalized device coordinates
  mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
  mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

  // Set the raycaster from the camera and mouse position
  clickRaycaster.setFromCamera(mouse, camera);
}

// Add event listeners for keyboard
document.addEventListener("keydown", onKeyDown, false);
document.addEventListener("keyup", onKeyUp, false);

// Add these variables near the top with other variable declarations
const lerpFactor = 0.6; // Controls smoothness of movement (0 = no smoothing, 1 = instant)
const targetPosition = new THREE.Vector3();
const forward = new THREE.Vector3();
const right = new THREE.Vector3();

// Update movement based on inputs
export const updateMovement = () => {
  targetPosition.copy(camera.position);

  // Calculate forward and right vectors based on camera rotation
  camera.getWorldDirection(forward);
  right.crossVectors(forward, camera.up).normalize();
  forward.normalize();

  // Clear the vertical component for ground-based movement
  forward.y = 0;
  right.y = 0;
  forward.normalize();
  right.normalize();

  const tempDirection = new THREE.Vector3();

  // Keyboard Movement
  if (keys["ArrowUp"] || keys["KeyW"]) {
    tempDirection.copy(forward);
    if (!checkCollisions(tempDirection)) {
      targetPosition.addScaledVector(forward, movementSpeed);
    }
  }
  if (keys["ArrowDown"] || keys["KeyS"]) {
    tempDirection.copy(forward).multiplyScalar(-1);
    if (!checkCollisions(tempDirection)) {
      targetPosition.addScaledVector(forward, -movementSpeed);
    }
  }
  if (keys["ArrowLeft"] || keys["KeyA"]) {
    tempDirection.copy(right).multiplyScalar(-1);
    if (!checkCollisions(tempDirection)) {
      targetPosition.addScaledVector(right, -movementSpeed);
    }
  }
  if (keys["ArrowRight"] || keys["KeyD"]) {
    tempDirection.copy(right);
    if (!checkCollisions(tempDirection)) {
      targetPosition.addScaledVector(right, movementSpeed);
    }
  }

  // Joystick Movement
  if (joystickForward !== 0 || joystickRight !== 0) {
    // Forward/Backward
    tempDirection.copy(forward).multiplyScalar(joystickForward);
    if (!checkCollisions(tempDirection)) {
        targetPosition.addScaledVector(forward, movementSpeed * joystickForward);
    }
    
    // Rotation (Left/Right)
    const rotationSpeed = 0.03;
    const euler = new THREE.Euler(0, 0, 0, "YXZ");
    euler.setFromQuaternion(camera.quaternion);
    euler.y -= joystickRight * rotationSpeed;
    camera.quaternion.setFromEuler(euler);
  }

  // Smoothly move camera towards target position
  camera.position.lerp(targetPosition, lerpFactor);
};
