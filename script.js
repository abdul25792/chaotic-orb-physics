const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
resize();
window.addEventListener('resize', resize);

// Physics constants
const GRAVITY = 0.15;
const FRICTION = 0.995;
const BOUNCE_DAMPING = 0.9; // Higher bounce retention
const GROUND_BOUNCE = 1.2; // Extra bounce on ground hits
const MIN_VELOCITY = 0.05;
const EXPLOSION_FORCE = 8; // Force of explosive bounces
const CHAIN_REACTION_CHANCE = 0.3; // 30% chance of chain reactions
const SPEED_BOOST_CHANCE = 0.002; // Random speed boost probability

const colors = ['#00f5d4','#00bbf9','#f15bb5','#fee440','#9b5de5'];
const orbs = [];

// Create orbs with physics properties
for (let i = 0; i < 25; i++) {
  const radius = 5 + Math.random() * 15;
  orbs.push({
    x: Math.random() * (canvas.width - radius * 2) + radius,
    y: Math.random() * (canvas.height * 0.3) + radius, // Start higher up
    vx: (Math.random() - 0.5) * 4, // More initial horizontal velocity
    vy: (Math.random() - 0.5) * 2,
    r: radius,
    mass: radius * 0.1, // Mass based on size
    color: colors[Math.floor(Math.random() * colors.length)],
    trail: [], // For motion trails
    energy: 1, // Energy level for effects
    lastCollisionTime: 0 // Track collision timing for chain reactions
  });
}

// Check collision between two orbs
function checkCollision(orb1, orb2) {
  const dx = orb2.x - orb1.x;
  const dy = orb2.y - orb1.y;
  const distance = Math.sqrt(dx * dx + dy * dy);
  return distance < (orb1.r + orb2.r);
}

// Handle collision response
function handleCollision(orb1, orb2) {
  const currentTime = Date.now();
  const dx = orb2.x - orb1.x;
  const dy = orb2.y - orb1.y;
  const distance = Math.sqrt(dx * dx + dy * dy);
  
  if (distance === 0) return; // Avoid division by zero
  
  // Check for explosive collision (high speed impact)
  const impactSpeed = Math.sqrt((orb1.vx - orb2.vx) ** 2 + (orb1.vy - orb2.vy) ** 2);
  const isExplosive = impactSpeed > 5 || Math.random() < 0.1; // 10% random explosion chance
  
  // Normalize collision vector
  const nx = dx / distance;
  const ny = dy / distance;
  
  // Separate overlapping orbs
  const overlap = orb1.r + orb2.r - distance;
  const separationX = nx * overlap * 0.5;
  const separationY = ny * overlap * 0.5;
  
  orb1.x -= separationX;
  orb1.y -= separationY;
  orb2.x += separationX;
  orb2.y += separationY;
  
  // Calculate relative velocity
  const relativeVelocityX = orb2.vx - orb1.vx;
  const relativeVelocityY = orb2.vy - orb1.vy;
  
  // Calculate collision impulse
  const velocityInNormal = relativeVelocityX * nx + relativeVelocityY * ny;
  
  if (velocityInNormal > 0) return; // Objects moving apart
  
  // Calculate impulse scalar
  let impulse = 2 * velocityInNormal / (orb1.mass + orb2.mass);
  
  // EXPLOSIVE COLLISION EFFECT
  if (isExplosive) {
    impulse *= EXPLOSION_FORCE;
    orb1.energy = Math.min(orb1.energy + 2, 5); // Boost energy
    orb2.energy = Math.min(orb2.energy + 2, 5);
    
    // Add random explosive velocity
    orb1.vx += (Math.random() - 0.5) * 6;
    orb1.vy += (Math.random() - 0.5) * 6;
    orb2.vx += (Math.random() - 0.5) * 6;
    orb2.vy += (Math.random() - 0.5) * 6;
  }
  
  // Apply impulse to velocities
  orb1.vx += impulse * orb2.mass * nx * BOUNCE_DAMPING;
  orb1.vy += impulse * orb2.mass * ny * BOUNCE_DAMPING;
  orb2.vx -= impulse * orb1.mass * nx * BOUNCE_DAMPING;
  orb2.vy -= impulse * orb1.mass * ny * BOUNCE_DAMPING;
  
  // CHAIN REACTION EFFECT
  if (Math.random() < CHAIN_REACTION_CHANCE && currentTime - orb1.lastCollisionTime > 100) {
    triggerChainReaction(orb1, orb2);
  }
  
  orb1.lastCollisionTime = currentTime;
  orb2.lastCollisionTime = currentTime;
}

// Trigger explosive chain reaction
function triggerChainReaction(orb1, orb2) {
  const explosionRadius = 80;
  const centerX = (orb1.x + orb2.x) / 2;
  const centerY = (orb1.y + orb2.y) / 2;
  
  orbs.forEach(orb => {
    const dx = orb.x - centerX;
    const dy = orb.y - centerY;
    const distance = Math.sqrt(dx * dx + dy * dy);
    
    if (distance < explosionRadius && distance > 0) {
      const force = (explosionRadius - distance) / explosionRadius * 4;
      orb.vx += (dx / distance) * force;
      orb.vy += (dy / distance) * force;
      orb.energy = Math.min(orb.energy + 1, 5);
    }
  });
}

// Random speed boost system
function applySpeedBoost(orb) {
  if (Math.random() < SPEED_BOOST_CHANCE) {
    const boostDirection = Math.random() * Math.PI * 2;
    const boostForce = 3 + Math.random() * 3;
    orb.vx += Math.cos(boostDirection) * boostForce;
    orb.vy += Math.sin(boostDirection) * boostForce;
    orb.energy = Math.min(orb.energy + 1, 5);
  }
}

// Apply gravitational attraction between orbs
function applyGravity(orb1, orb2) {
  const dx = orb2.x - orb1.x;
  const dy = orb2.y - orb1.y;
  const distance = Math.sqrt(dx * dx + dy * dy);
  
  if (distance < orb1.r + orb2.r + 20) return; // Skip gravity for close orbs
  
  const force = (orb1.mass * orb2.mass) / (distance * distance) * 0.5;
  const fx = (dx / distance) * force;
  const fy = (dy / distance) * force;
  
  orb1.vx += fx / orb1.mass;
  orb1.vy += fy / orb1.mass;
  orb2.vx -= fx / orb2.mass;
  orb2.vy -= fy / orb2.mass;
}

function draw() {
  ctx.fillStyle = 'rgba(10,10,10,0.15)';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Physics simulation
  for (let i = 0; i < orbs.length; i++) {
    const orb = orbs[i];
    
    // Add trail point
    orb.trail.push({ x: orb.x, y: orb.y });
    if (orb.trail.length > 8) {
      orb.trail.shift();
    }
    
    // Apply gravity (downward)
    orb.vy += GRAVITY;
    
    // Apply friction
    orb.vx *= FRICTION;
    orb.vy *= FRICTION;
    
    // Random speed boost system
    applySpeedBoost(orb);
    
    // Energy decay
    orb.energy = Math.max(orb.energy - 0.01, 1);
    
    // Gravitational attraction between orbs
    for (let j = i + 1; j < orbs.length; j++) {
      applyGravity(orb, orbs[j]);
    }
    
    // Update position
    orb.x += orb.vx;
    orb.y += orb.vy;
    
    // Boundary collision with enhanced bouncing
    if (orb.x - orb.r < 0) {
      orb.x = orb.r;
      orb.vx = Math.abs(orb.vx) * BOUNCE_DAMPING;
    }
    if (orb.x + orb.r > canvas.width) {
      orb.x = canvas.width - orb.r;
      orb.vx = -Math.abs(orb.vx) * BOUNCE_DAMPING;
    }
    if (orb.y - orb.r < 0) {
      orb.y = orb.r;
      orb.vy = Math.abs(orb.vy) * BOUNCE_DAMPING;
    }
    if (orb.y + orb.r > canvas.height) {
      orb.y = canvas.height - orb.r;
      // Enhanced ground bounce - add extra energy and random variation
      orb.vy = -Math.abs(orb.vy) * GROUND_BOUNCE;
      
      // Add some random horizontal movement on ground bounce for liveliness
      orb.vx += (Math.random() - 0.5) * 2;
      
      // SUPER BOUNCE - Chance for explosive ground bounce
      if (Math.random() < 0.15) { // 15% chance for super bounce
        orb.vy -= 5 + Math.random() * 5; // Extra upward force
        orb.vx += (Math.random() - 0.5) * 8; // Wild horizontal kick
        orb.energy = 5; // Max energy boost
      }
      
      // Minimum bounce velocity to keep things moving
      if (Math.abs(orb.vy) < 3) {
        orb.vy = -3 - Math.random() * 2;
      }
    }
    
    // Stop very slow movements to prevent jitter
    if (Math.abs(orb.vx) < MIN_VELOCITY) orb.vx = 0;
    if (Math.abs(orb.vy) < MIN_VELOCITY) orb.vy = 0;
  }
  
  // Check collisions between orbs
  for (let i = 0; i < orbs.length; i++) {
    for (let j = i + 1; j < orbs.length; j++) {
      if (checkCollision(orbs[i], orbs[j])) {
        handleCollision(orbs[i], orbs[j]);
      }
    }
  }

  // Render trails
  for (let orb of orbs) {
    for (let i = 0; i < orb.trail.length; i++) {
      const point = orb.trail[i];
      const alpha = i / orb.trail.length;
      ctx.beginPath();
      ctx.fillStyle = orb.color.replace(')', `, ${alpha * 0.3})`).replace('#', 'rgba(').replace(/^rgba\(([^)]+)\)$/, (match, p1) => {
        const hex = orb.color;
        const r = parseInt(hex.slice(1, 3), 16);
        const g = parseInt(hex.slice(3, 5), 16);
        const b = parseInt(hex.slice(5, 7), 16);
        return `rgba(${r}, ${g}, ${b}, ${alpha * 0.3})`;
      });
      ctx.arc(point.x, point.y, orb.r * alpha * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Render orbs with energy-based effects
  for (let o of orbs) {
    // Energy-based glow intensity
    const glowIntensity = 20 + (o.energy * 15);
    const energyScale = 1 + (o.energy - 1) * 0.2; // Slightly bigger when energized
    
    ctx.beginPath();
    ctx.fillStyle = o.color;
    ctx.shadowBlur = glowIntensity;
    ctx.shadowColor = o.color;
    ctx.arc(o.x, o.y, o.r * energyScale, 0, Math.PI * 2);
    ctx.fill();
    
    // Explosive energy ring effect for high-energy orbs
    if (o.energy > 3) {
      ctx.beginPath();
      ctx.strokeStyle = o.color;
      ctx.lineWidth = 2;
      ctx.shadowBlur = 30;
      ctx.arc(o.x, o.y, o.r * energyScale * 1.5, 0, Math.PI * 2);
      ctx.stroke();
    }
    
    // Add a subtle highlight for depth
    ctx.beginPath();
    ctx.fillStyle = `rgba(255,255,255,${0.3 * o.energy * 0.3})`;
    ctx.shadowBlur = 0;
    ctx.arc(o.x - o.r * 0.3, o.y - o.r * 0.3, o.r * 0.4 * energyScale, 0, Math.PI * 2);
    ctx.fill();
  }

  requestAnimationFrame(draw);
}

draw();
