import * as THREE from 'three';
import { UI } from '../ui.js';

/**
 * PART 4: Bunked College, 90m Dad's Radar, 320m Bike Ride to Market,
 * ₹4700 Shopping, Find-the-Bike Maze, Ramen & Ride Back
 */
export function runLevel4(world, sound, onComplete) {
  world.clearLevel();
  world.setAtmosphere('sunny');
  sound.setAmbience('sunny');

  world.addTerrain(1000, 'stone', () => 0);
  world.addRoad(0, -260, 260, 9);
  world.addBuilding(0, 240, 18, 6, 10, 0xe2e8f0, 0x334155); // College Gate

  const bike = world.addBike(0, 130, 0x111827); // Tushar's waiting bike 90m away

  // Colourful Market Stalls 320m away at z = -180
  const stallColors = [0xf43f5e, 0xf59e0b, 0x10b981, 0x8b5cf6, 0x06b6d4, 0xec4899];
  stallColors.forEach((col, i) => {
    world.addBuilding(-35 + i * 14, -195, 7, 4, 6, 0xfef3c7, col);
  });
  // Ramen Shop 180m east of Market
  world.addBuilding(140, -195, 12, 5, 8, 0xffe4e6, 0xbe123c);

  const dadLight = new THREE.Mesh(
    new THREE.SphereGeometry(1.1, 16, 16),
    new THREE.MeshBasicMaterial({ color: 0x10b981 })
  );
  dadLight.position.set(0, 8, 225);
  world.levelObjects.add(dadLight);

  world.her.group.position.set(0, 0, 220);
  world.movementEnabled = true;

  // Challenge 1: 90m 3D Squid Game Dad's Radar
  UI.setChapter('PART 4 · BUNKED COLLEGE', "Escape Dad's Radar!");
  UI.setObjective("Sneak 90m to Tushar's Bike!", 'Walk with W ONLY when Green! Freeze completely when Red!');
  const bikeStartPos = new THREE.Vector3(0, 0, 130);
  world.setTarget(bikeStartPos, "Tushar's Bike (90m)");

  let isRed = false;
  let radarActive = true;
  UI.showActionBar("🟢 DAD'S RADAR: GREEN — MOVE!", 'Walk forward (W) to Tushar’s bike! Stop when RED!', 0);

  const radarTimer = setInterval(() => {
    if (!radarActive) return;
    isRed = !isRed;
    dadLight.material.color.setHex(isRed ? 0xfb7185 : 0x10b981);
    UI.showActionBar(
      isRed ? "🔴 DAD'S RADAR: RED — FREEZE!" : "🟢 DAD'S RADAR: GREEN — MOVE!",
      isRed ? 'DO NOT MOVE!' : 'Walk toward the bike!',
      Math.max(0, Math.min(100, ((220 - world.her.group.position.z) / 90) * 100))
    );
  }, 2200);

  world.onUpdate = () => {
    if (!radarActive) return;
    const moving = world.keys['KeyW'] || world.keys['KeyS'] || world.keys['KeyA'] || world.keys['KeyD'] ||
      world.keys['ArrowUp'] || world.keys['ArrowDown'] || world.keys['ArrowLeft'] || world.keys['ArrowRight'];

    if (isRed && moving) {
      sound.playChime(220);
      world.her.group.position.z = Math.min(220, world.her.group.position.z + 6);
      UI.say('Her', "Whoa! Dad almost saw me! Gotta freeze on Red!", 2000);
    }

    const pct = Math.max(0, Math.min(100, ((220 - world.her.group.position.z) / 90) * 100));
    UI.showActionBar(
      isRed ? "🔴 DAD'S RADAR: RED — FREEZE!" : "🟢 DAD'S RADAR: GREEN — MOVE!",
      isRed ? 'DO NOT MOVE!' : 'Walk toward the bike!',
      pct
    );

    if (world.her.group.position.distanceTo(bikeStartPos) < 6) {
      radarActive = false;
      clearInterval(radarTimer);
      UI.hideActionBar();
      sound.playChime();
      UI.say('Tushar', "Phew, you made it safely! Hop on the bike, let's ride 310m to the market!");
      rideToMarket();
    }
  };

  function rideToMarket() {
    world.onUpdate = null;
    world.activeVehicleMesh = bike;
    world.her.group.visible = false;
    world.tushar.group.visible = false;
    world.inVehicle = 'bike';

    const marketPos = new THREE.Vector3(0, 0, -180);
    world.setTarget(marketPos, 'Colourful Market (310m Ride)');
    UI.setChapter('PART 4 · BIKE RIDE', 'Ride to the Market');
    UI.setObjective('Ride 310m to the Clothes Market', 'Hold W to ride, then press E to start shopping!');

    world.addInteractable({
      position: marketPos,
      radius: 9,
      label: 'Park Bike & Start Shopping (₹4700)',
      onInteract: function () {
        this.active = false;
        world.inVehicle = null;
        world.activeVehicleMesh = null;
        world.her.group.visible = true;
        world.tushar.group.visible = true;
        startShoppingPhase();
      }
    });
  }

  function startShoppingPhase() {
    world.holdingHands = true;
    UI.setHandHold(true);
    let budget = 4700;
    UI.setBudget(budget);

    UI.setChapter('PART 4 · SHOPPING', 'Drag Tushar Around the Market!');
    world.movementEnabled = false;

    const clothes = [
      { name: 'Floral Summer Dress', price: 480, emoji: '👗' },
      { name: 'Pastel Oversized Tee', price: 290, emoji: '👚' },
      { name: 'Denim Jacket', price: 499, emoji: '🧥' },
      { name: 'Cute Crop Top', price: 220, emoji: '👕' },
      { name: 'Boho Skirt', price: 380, emoji: '🩰' },
      { name: 'Funky Sunglasses', price: 150, emoji: '🕶️' },
      { name: 'Comfy Palazzo', price: 340, emoji: '👖' },
      { name: 'Scrunchie Pack', price: 100, emoji: '🎀' }
    ];

    const card = UI.openModal(`
      <div class="mg-title">🛍️ Colourful Clothes Market</div>
      <div class="mg-desc" id="shop-budget">Remaining Budget: <b>₹${budget}</b> — Pick whatever you love!</div>
      <div class="mg-grid">
        ${clothes.map((c, idx) => `
          <div class="mg-item cloth-opt" data-idx="${idx}">
            <div class="mg-emoji">${c.emoji}</div>
            <div class="mg-name">${c.name}</div>
            <div class="mg-price">₹${c.price}</div>
          </div>
        `).join('')}
      </div>
      <button id="btn-finish-shop" class="btn-primary">Done Shopping! Find Our Bike</button>
    `);

    card.querySelectorAll('.cloth-opt').forEach((el) => {
      el.onclick = () => {
        const item = clothes[Number(el.dataset.idx)];
        if (el.classList.contains('bought')) return;
        if (budget < item.price) {
          card.querySelector('#shop-budget').textContent = `Not enough budget left (₹${budget})!`;
          return;
        }
        budget -= item.price;
        el.classList.add('bought');
        UI.setBudget(budget);
        sound.playChime();
        card.querySelector('#shop-budget').innerHTML = `Remaining Budget: <b>₹${budget}</b>`;
      };
    });

    card.querySelector('#btn-finish-shop').onclick = () => {
      UI.closeModal();
      startBikeMazePuzzle();
    };
  }

  function startBikeMazePuzzle() {
    UI.showMazePuzzle({
      title: "🧭 Find the Way Back to Tushar's Bike",
      subtitle: 'Too many shopping bags! Navigate the single path from Bottom-Left to Top-Right!',
      size: 9,
      onSolve: () => {
        UI.say('Her', "Found the bike! Now let's go get Ramen!");
        startRamenPhase();
      }
    });
  }

  function startRamenPhase() {
    world.movementEnabled = true;
    const ramenPos = new THREE.Vector3(140, 0, -185);
    world.setTarget(ramenPos, 'Ramen Restaurant (140m)');
    UI.setChapter('PART 4 · RAMEN', 'Ramen Date');
    UI.setObjective('Walk 140m to the Ramen Restaurant', 'Press E to choose your ramen, eat together & head back to the bike');

    world.addInteractable({
      position: ramenPos,
      radius: 7,
      label: 'Order & Eat Ramen',
      onInteract: function () {
        this.active = false;
        world.movementEnabled = false;
        const ramens = [
          { name: 'Spicy Korean Kimchi Ramen', price: 320, emoji: '🍜' },
          { name: 'Creamy Miso Ramen', price: 290, emoji: '🍲' },
          { name: 'Classic Shoyu Ramen', price: 260, emoji: '🥢' }
        ];
        const card = UI.openModal(`
          <div class="mg-title">🍜 Ramen Restaurant</div>
          <div class="mg-desc">Choose any ramen you want!</div>
          <div class="mg-grid">
            ${ramens.map((r) => `
              <div class="mg-item ramen-opt" data-name="${r.name}">
                <div class="mg-emoji">${r.emoji}</div>
                <div class="mg-name">${r.name}</div>
                <div class="mg-price">₹${r.price}</div>
              </div>
            `).join('')}
          </div>
        `);
        card.querySelectorAll('.ramen-opt').forEach((el) => {
          el.onclick = () => {
            sound.playChime();
            UI.closeModal();
            UI.setBudget(null);
            UI.setHandHold(false);
            world.holdingHands = false;
            UI.say('Tushar', `${el.dataset.name} was delicious! Let's walk 140m back to our bike.`);
            world.movementEnabled = true;
            const parkedBikePos = new THREE.Vector3(0, 0, -180);
            world.setTarget(parkedBikePos, 'Back to Our Bike (140m)');
            UI.setObjective('Walk 140m back to our bike', 'Press E at the bike to finish the adventure');
            world.addInteractable({
              position: parkedBikePos,
              radius: 7,
              label: 'Ride Home Together',
              onInteract: () => {
                sound.playChime(784);
                world.movementEnabled = false;
                onComplete();
              }
            });
          };
        });
      }
    });
  }
}
