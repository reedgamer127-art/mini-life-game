import * as THREE from 'three';
import { UI } from '../ui.js';

/**
 * PART 1: Kalsa — Epic 2 Nights, 3 Days Trip
 * Expansive 1200m world with 500m+ highway drives, pit stops, multi-stage
 * tea estate photography, waterfall splash fight, steep mountain climb,
 * swaying hanging bridge, Domino's campfire, and morning stream.
 */
export async function runLevel1(world, sound, onComplete) {
  // --- NIGHT ARRIVAL: 540m Midnight Drive with 2 Scenic Highway Pit-Stops ---
  function setupNightArrival() {
    world.clearLevel();
    world.setAtmosphere('night');
    sound.setAmbience('night');

    world.addTerrain(1200, 'grass', (x, z) => (Math.abs(x) < 12 ? 0 : Math.sin(x * 0.03) * Math.cos(z * 0.03) * 2.5));
    world.addMountains(500, 30);
    world.addRoad(0, -280, 320, 9);
    world.addStreetLights(0, -260, 300, 50);
    world.addTrees(220, 500, (x) => Math.abs(x) < 14);

    // Pit-Stop 1: Midnight Chai Stall
    world.addBuilding(-12, 110, 8, 3.8, 6, 0xfef3c7, 0x92400e);
    // Pit-Stop 2: Misty Ghat Viewpoint
    world.addBuilding(12, -80, 8, 3.5, 6, 0xe2e8f0, 0x475569);
    // Destination: Kalsa Heritage Hotel
    world.addBuilding(0, -270, 18, 7, 14, 0xf1f5f9, 0x7c2d12);

    const car = world.addCar(0, 290, 0xdc2626);
    car.rotation.y = Math.PI;
    world.activeVehicleMesh = car;
    world.her.group.position.set(0, 0, 290);
    world.her.group.rotation.y = Math.PI;
    world.her.group.visible = false;
    world.tushar.group.visible = false;
    world.inVehicle = 'car';
    world.movementEnabled = true;

    const checkpoints = [
      { pos: new THREE.Vector3(0, 0, 110), label: 'Midnight Chai Stop (180m)', msg: "Let's grab quick hot chai so we stay awake! Press E or keep driving!" },
      { pos: new THREE.Vector3(0, 0, -80), label: 'Kalsa Forest Gate (190m)', msg: "Look at the mist rolling through the Western Ghats... almost there!" },
      { pos: new THREE.Vector3(0, 0, -250), label: 'Kalsa Hotel (170m)', msg: "There's the hotel! Park the car right out front!" }
    ];
    let cpIdx = 0;

    UI.setChapter('PART 1 · NIGHT 1', 'Midnight Drive to Kalsa');
    UI.setObjective('Drive 540m through the night to Kalsa', 'Hold W / Arrow Up — follow the golden highway beacons');
    world.setTarget(checkpoints[0].pos, checkpoints[0].label);
    UI.say('Tushar', "540 meters to Kalsa! Put on your favorite playlist and drive with me under the stars.");

    world.onUpdate = () => {
      if (cpIdx >= checkpoints.length) return;
      const target = checkpoints[cpIdx];
      if (world.her.group.position.distanceTo(target.pos) < 10) {
        sound.playChime();
        cpIdx++;
        if (cpIdx < checkpoints.length) {
          UI.say('Tushar', target.msg);
          world.setTarget(checkpoints[cpIdx].pos, checkpoints[cpIdx].label);
        } else {
          world.movementEnabled = false;
          world.inVehicle = null;
          world.activeVehicleMesh = null;
          UI.showTransition(
            'MIDNIGHT ARRIVAL',
            'Welcome to Kalsa',
            'We reached the hotel room at midnight, exhausted and laughing, and fell asleep. Morning arrives with misty hills and fresh mountain air...',
            'Wake Up (Day 1)'
          ).then(setupDay1);
        }
      }
    };
  }

  // --- DAY 1: Spread across 400m of Kalsa Valley ---
  function setupDay1() {
    world.clearLevel();
    world.setAtmosphere('morning');
    sound.setAmbience('forest');

    world.addTerrain(1000, 'grass', (x, z) => Math.sin(x * 0.025) * 1.4 + Math.cos(z * 0.025) * 1.4);
    world.addMountains(440, 26);
    world.addTrees(220, 460, (x, z) => Math.hypot(x, z) < 22 || Math.hypot(x - 140, z + 80) < 42);

    world.addBuilding(0, 14, 14, 6, 10, 0xf8fafc, 0x9a3412); // Hotel
    world.addTeaBushes(192, 140, -80); // Tea Estate 160m away
    world.addBuilding(190, -110, 9, 4.5, 7, 0xfef3c7, 0x78350f); // Sweets & Coffee Shop

    // Grand Waterfall 260m away
    world.addWaterPool(-150, -160, 40, 32);
    const cliff = new THREE.Mesh(
      new THREE.BoxGeometry(28, 24, 10),
      new THREE.MeshStandardMaterial({ map: world.tex.stone, roughness: 0.9 })
    );
    cliff.position.set(-150, 11, -180);
    const falls = new THREE.Mesh(
      new THREE.PlaneGeometry(10, 23),
      new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.86, side: THREE.DoubleSide })
    );
    falls.position.set(-150, 11.5, -174.8);
    world.levelObjects.add(cliff, falls);

    // Village Dinner Restaurant 220m south
    world.addBuilding(-40, 180, 12, 5, 9, 0xffedd5, 0xc2410c);

    // Car parked outside hotel for Day 1 driving between distant spots
    const car = world.addCar(12, 22, 0xdc2626);

    world.her.group.position.set(-0.6, 0, 24);
    world.tushar.group.position.set(0.6, 0, 24);
    world.her.group.rotation.y = Math.PI / 2;
    world.tushar.group.rotation.y = -Math.PI / 2;
    world.movementEnabled = false;

    UI.setChapter('PART 1 · DAY 1', 'Getting Ready');
    startInWorldCreamChallenge(car);
  }

  function startInWorldCreamChallenge(car) {
    UI.setObjective('Challenge 1: Apply Cream on Tushar', 'Press SPACE or Click 8 times to gently apply cream all over his face!');
    const tPos = world.tushar.group.position;
    world.cameraOverride = {
      pos: new THREE.Vector3(tPos.x - 1.4, tPos.y + 2.0, tPos.z + 2.0),
      lookAt: new THREE.Vector3(tPos.x, tPos.y + 1.75, tPos.z)
    };

    const dotOffsets = [
      [-0.08, 1.85, 0.19], [0.08, 1.85, 0.19],
      [0, 1.93, 0.18], [0, 1.76, 0.20],
      [-0.1, 1.75, 0.17], [0.1, 1.75, 0.17],
      [-0.05, 1.90, 0.18], [0.05, 1.90, 0.18]
    ];
    const creamDots = dotOffsets.map(([dx, dy, dz]) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      m.position.set(tPos.x + dx, tPos.y + dy, tPos.z + dz);
      world.levelObjects.add(m);
      return m;
    });

    let done = 0;
    UI.showActionBar('APPLYING SUNSCREEN CREAM', 'Press SPACE or Click gently (0 / 8)', 0);

    const applyStep = () => {
      if (done >= 8) return;
      world.levelObjects.remove(creamDots[done]);
      done++;
      world.her.rightArm.rotation.x = -1.35;
      setTimeout(() => { world.her.rightArm.rotation.x = -0.7; }, 220);
      sound.playChime(560 + done * 35);
      UI.showActionBar('APPLYING SUNSCREEN CREAM', `Applying gently (${done} / 8)`, (done / 8) * 100);

      if (done >= 8) {
        window.removeEventListener('keydown', keyH);
        window.removeEventListener('click', clickH);
        UI.hideActionBar();
        world.her.rightArm.rotation.x = 0;
        world.cameraOverride = null;
        UI.say('Tushar', "Haha okay, I'm glowing! Hop in the car — let's drive to the Tea Estate!");
        startTeaEstateWalk(car);
      }
    };

    const keyH = (e) => { if (e.code === 'Space') { e.preventDefault(); applyStep(); } };
    const clickH = () => applyStep();
    window.addEventListener('keydown', keyH);
    setTimeout(() => window.addEventListener('click', clickH), 150);
  }

  function startTeaEstateWalk(car) {
    world.activeVehicleMesh = car;
    world.her.group.visible = false;
    world.tushar.group.visible = false;
    world.inVehicle = 'car';
    world.movementEnabled = true;
    UI.setChapter('PART 1 · DAY 1', 'Drive to Kalsa Tea Estate');
    const estateEntry = new THREE.Vector3(105, 0, -45);
    world.setTarget(estateEntry, 'Tea Estate Parking (140m Drive)');
    UI.setObjective('Drive the car to the Tea Estate', 'Hold W to drive, then press E to get out & explore');

    world.addInteractable({
      position: estateEntry,
      radius: 9,
      label: 'Park Car & Explore Tea Estate',
      onInteract: function () {
        this.active = false;
        world.inVehicle = null;
        world.activeVehicleMesh = null;
        world.her.group.visible = true;
        world.tushar.group.visible = true;
        nextPhotoSpot();
      }
    });

    const photoSpots = [
      new THREE.Vector3(115, 0, -55),
      new THREE.Vector3(140, 0, -80),
      new THREE.Vector3(165, 0, -65),
      new THREE.Vector3(150, 0, -100),
      new THREE.Vector3(125, 0, -95)
    ];
    let photoIdx = 0;

    function nextPhotoSpot() {
      if (photoIdx >= photoSpots.length) {
        UI.hideViewfinder();
        visitTeaShop();
        return;
      }
      const pos = photoSpots[photoIdx];
      world.setTarget(pos, `Tea Estate Photo Spot ${photoIdx + 1}/5`);
      UI.setObjective(`Walk to Scenic Spot ${photoIdx + 1}/5`, 'Explore the tea estate & press E at the beacon to snap!');
      UI.showViewfinder(`TEA ESTATE SPOT ${photoIdx + 1}/5 — WALK & PRESS E`);

      world.addInteractable({
        position: pos,
        radius: 5,
        label: `Snap Scenic Photo (${photoIdx + 1}/5)`,
        onInteract: function () {
          this.active = false;
          sound.playCameraShutter();
          photoIdx++;
          UI.say('Her', `Got photo ${photoIdx}/5! The mist over these hills is unreal!`);
          nextPhotoSpot();
        }
      });
    }

    function visitTeaShop() {
      const shopPos = new THREE.Vector3(190, 0, -103);
      world.setTarget(shopPos, 'Sweets & Coffee Shop');
      UI.setObjective('Walk to the Kalsa Shop', 'Press E to buy Sweets, Coffee Powder & Souvenirs');
      world.addInteractable({
        position: shopPos,
        radius: 6,
        label: 'Buy Sweets, Coffee Powder & Souvenir',
        onInteract: function () {
          this.active = false;
          world.movementEnabled = false;
          let sweets = false, coffee = false, keychain = false;
          const card = UI.openModal(`
            <div class="mg-title">🍬☕ Kalsa Local Shop</div>
            <div class="mg-desc">Grab everything we want to take back from Kalsa!</div>
            <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin:16px 0;">
              <button id="b-sw" class="btn-secondary">🍬 Kalsa Sweets (₹180)</button>
              <button id="b-cf" class="btn-secondary">☕ Fresh Coffee Powder (₹240)</button>
              <button id="b-kc" class="btn-secondary">🔑 Mountain Keychain (₹120)</button>
            </div>
          `);
          const check = () => {
            if (sweets && coffee && keychain) {
              setTimeout(() => { UI.closeModal(); startWaterfallSwim(car); }, 450);
            }
          };
          card.querySelector('#b-sw').onclick = (e) => { sweets = true; sound.playChime(); e.target.disabled = true; e.target.textContent = '🍬 Sweets ✓'; check(); };
          card.querySelector('#b-cf').onclick = (e) => { coffee = true; sound.playChime(); e.target.disabled = true; e.target.textContent = '☕ Coffee ✓'; check(); };
          card.querySelector('#b-kc').onclick = (e) => { keychain = true; sound.playChime(); e.target.disabled = true; e.target.textContent = '🔑 Keychain ✓'; check(); };
        }
      });
    }
  }

  function startWaterfallSwim(car) {
    world.activeVehicleMesh = car;
    world.her.group.visible = false;
    world.tushar.group.visible = false;
    world.inVehicle = 'car';
    world.movementEnabled = true;
    sound.setAmbience('waterfall');
    const wfPos = new THREE.Vector3(-150, 0, -155);
    world.setTarget(wfPos, 'Grand Waterfall (340m Drive)');
    UI.setChapter('PART 1 · DAY 1', 'Drive to the Grand Waterfall');
    UI.setObjective('Drive the car to the Waterfall', 'Press E when you reach the waterfall pool');

    world.addInteractable({
      position: wfPos,
      radius: 10,
      label: 'Park Car & Splash in the Waterfall',
      onInteract: function () {
        this.active = false;
        world.inVehicle = null;
        world.activeVehicleMesh = null;
        world.her.group.visible = true;
        world.tushar.group.visible = true;
        world.inWater = true;
        let splashes = 0;
        const maxSplashes = 18;
        UI.setObjective('Splash Fight!', 'Press SPACE 18 times in the water until you both get tired!');
        UI.showActionBar('WATERFALL SPLASH FIGHT', 'Press SPACE to splash Tushar! (0 / 18)', 0);

        const doSplash = () => {
          splashes++;
          sound.playSplash();
          world.triggerSplashAnimation(world.her.group.position);
          if (splashes >= 12) sound.playHuffPuff();
          UI.showActionBar('WATERFALL SPLASH FIGHT', `Keep splashing! (${splashes} / ${maxSplashes})`, (splashes / maxSplashes) * 100);
          if (splashes >= maxSplashes) {
            window.removeEventListener('keydown', keyH);
            UI.hideActionBar();
            world.inWater = false;
            UI.say('Her', "Haha I'm completely drenched and exhausted! Let's drive to the restaurant for dinner.");
            startDinnerWalk(car);
          }
        };
        const keyH = (e) => { if (e.code === 'Space') { e.preventDefault(); doSplash(); } };
        window.addEventListener('keydown', keyH);
      }
    });
  }

  function startDinnerWalk(car) {
    world.setAtmosphere('night');
    sound.setAmbience('night');
    world.activeVehicleMesh = car;
    world.her.group.visible = false;
    world.tushar.group.visible = false;
    world.inVehicle = 'car';
    const restPos = new THREE.Vector3(-40, 0, 172);
    world.setTarget(restPos, 'Village Restaurant (340m Drive)');
    UI.setChapter('PART 1 · DAY 1 EVENING', 'Drive to Dinner');
    UI.setObjective('Drive the car to the restaurant', 'Follow the golden beacon & press E to order dinner');

    world.addInteractable({
      position: restPos,
      radius: 9,
      label: 'Park & Have Dinner Together',
      onInteract: function () {
        this.active = false;
        world.inVehicle = null;
        world.activeVehicleMesh = null;
        world.her.group.visible = true;
        world.tushar.group.visible = true;
        world.movementEnabled = false;
        const card = UI.openModal(`
          <div class="mg-title">🍽️ Kalsa Village Restaurant</div>
          <div class="mg-desc">Pick our dinner after a long, fun day!</div>
          <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin:16px 0;">
            <button class="btn-secondary din-btn">🍲 Hot Tomato Soup</button>
            <button class="btn-secondary din-btn">🍛 Malnad Special Meal</button>
            <button class="btn-secondary din-btn">🍨 Warm Gulab Jamun</button>
          </div>
        `);
        let picked = 0;
        card.querySelectorAll('.din-btn').forEach((b) => {
          b.onclick = () => {
            b.disabled = true;
            picked++;
            sound.playChime();
            if (picked >= 3) {
              UI.closeModal();
              UI.showTransition(
                'DAY 1 COMPLETE',
                'Sweet Dreams in Kalsa',
                'After a hearty dinner and a full day of tea estates and waterfalls, we rested for Day 2’s mountain climb.',
                'Start Day 2'
              ).then(setupDay2);
            }
          };
        });
      }
    });
  }

  // --- DAY 2: 260m Mountain Climb + Swaying Bridge + Campfire ---
  function setupDay2() {
    world.clearLevel();
    world.setAtmosphere('morning');
    sound.setAmbience('forest');

    const hillHeight = (x, z) => {
      const dist = Math.hypot(x, z + 210);
      return Math.max(0, 38 - dist * 0.22);
    };
    world.addTerrain(1000, 'grass', hillHeight);
    world.addMountains(450, 28);
    world.addTrees(220, 440, (x, z) => Math.hypot(x, z + 210) < 30);

    // Long 50m Wooden Hanging Bridge
    const bridgeDeck = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 0.4, 52),
      new THREE.MeshStandardMaterial({ map: world.tex.wood, roughness: 0.85 })
    );
    bridgeDeck.position.set(180, 2.2, 40);
    world.levelObjects.add(bridgeDeck);

    // Campfire Grounds
    const fireLight = new THREE.PointLight(0xf97316, 5, 28);
    fireLight.position.set(-160, 2, 120);
    const fireMesh = new THREE.Mesh(new THREE.ConeGeometry(1.0, 2.0, 10), new THREE.MeshBasicMaterial({ color: 0xf97316 }));
    fireMesh.position.set(-160, 1.0, 120);
    world.levelObjects.add(fireLight, fireMesh);

    const car = world.addCar(18, 40, 0xdc2626);
    world.her.group.position.set(0, 0, 40);
    world.movementEnabled = true;

    const summitPos = new THREE.Vector3(0, hillHeight(0, -210), -210);
    world.setTarget(summitPos, 'Mountain Summit (250m)');
    UI.setChapter('PART 1 · DAY 2', 'Hill Climb Holding Hands');
    UI.setObjective('Hold H or Shift & climb 250m to the summit!', 'Never let go of Tushar’s hand on the way up!');

    let reachedTop = false;
    let climbedDown = false;

    world.onUpdate = () => {
      const holding = Boolean(world.keys['KeyH'] || world.keys['ShiftLeft'] || world.keys['ShiftRight']);
      world.holdingHands = holding;
      UI.setHandHold(holding);

      if (!reachedTop && world.her.group.position.y > 6 && (world.keys['KeyW'] || world.keys['ArrowUp'])) {
        sound.playHuffPuff();
      }

      if (!reachedTop && world.her.group.position.distanceTo(summitPos) < 8) {
        reachedTop = true;
        world.movementEnabled = false;
        sound.playChime();
        startSummitDance(() => {
          world.movementEnabled = true;
          const basePos = new THREE.Vector3(18, 0, 40);
          world.setTarget(basePos, 'Our Car at Base (250m)');
          UI.setObjective('Climb all the way down holding hands!', 'Hold H / Shift and walk back to the car for lunch');
          world.onUpdate = () => {
            world.holdingHands = Boolean(world.keys['KeyH'] || world.keys['ShiftLeft'] || world.keys['ShiftRight']);
            UI.setHandHold(world.holdingHands);
            if (!climbedDown && world.her.group.position.distanceTo(basePos) < 8) {
              climbedDown = true;
              world.holdingHands = false;
              UI.setHandHold(false);
              driveToHangingBridge(car);
            }
          };
        });
      }
    };
  }

  function startSummitDance(onDone) {
    world.isDancing = true;
    let moves = 0;
    UI.setObjective('Summit Reels & Dance!', 'Press SPACE 10 times to dance & admire the sky!');
    UI.showActionBar('HILLTOP DANCE & REELS', 'Press SPACE to dance! (0 / 10)', 0);

    const keyH = (e) => {
      if (e.code !== 'Space') return;
      e.preventDefault();
      moves++;
      sound.playChime(587 + moves * 40);
      UI.showActionBar('HILLTOP DANCE & REELS', `Dancing! (${moves} / 10)`, (moves / 10) * 100);
      if (moves >= 10) {
        window.removeEventListener('keydown', keyH);
        UI.hideActionBar();
        world.isDancing = false;
        UI.say('Tushar', "Best reel ever! Now hold my hand and let's climb back down for lunch.");
        onDone();
      }
    };
    window.addEventListener('keydown', keyH);
  }

  function driveToHangingBridge(car) {
    world.setAtmosphere('sunset');
    world.activeVehicleMesh = car;
    world.her.group.visible = false;
    world.tushar.group.visible = false;
    world.inVehicle = 'car';

    const bridgePos = new THREE.Vector3(180, 2.2, 40);
    world.setTarget(bridgePos, 'Hanging Bridge (165m Drive)');
    UI.setChapter('PART 1 · DAY 2 EVENING', 'Drive to Hanging Bridge');
    UI.setObjective('Drive to the Hanging Bridge for sunset', 'Press E on the bridge to watch the orange sky together');

    world.addInteractable({
      position: bridgePos,
      radius: 10,
      label: 'Walk on Bridge & Watch Orange Sunset',
      onInteract: function () {
        this.active = false;
        world.inVehicle = null;
        world.activeVehicleMesh = null;
        world.her.group.visible = true;
        world.tushar.group.visible = true;
        world.holdingHands = true;
        UI.setHandHold(true);
        sound.playChime(440);
        UI.say('Tushar', "Look at that orange sky... I could stand on this bridge holding your hand forever.");
        setTimeout(() => startCampfireAndPizza(car), 3200);
      }
    });
  }

  function startCampfireAndPizza(car) {
    world.setAtmosphere('campfire');
    sound.setAmbience('campfire');
    world.activeVehicleMesh = car;
    world.her.group.visible = false;
    world.tushar.group.visible = false;
    world.inVehicle = 'car';

    const firePos = new THREE.Vector3(-160, 0, 120);
    world.setTarget(firePos, 'Campfire Grounds (350m Drive)');
    UI.setChapter('PART 1 · NIGHT 2', 'Domino’s Pizza & Campfire');
    UI.setObjective('Drive 350m to the Campfire', 'Press E at the fire for Domino’s Pizza & romantic sing-along!');

    world.addInteractable({
      position: firePos,
      radius: 10,
      label: 'Eat Domino’s Pizza & Campfire Sing-Along',
      onInteract: function () {
        this.active = false;
        world.inVehicle = null;
        world.activeVehicleMesh = null;
        world.her.group.visible = true;
        world.tushar.group.visible = true;
        world.isDancing = true;
        let beats = 0;
        UI.showActionBar("DOMINO'S PIZZA & CAMPFIRE", 'Press SPACE 12 times to dance & sing around the fire! (0 / 12)', 0);
        const keyH = (e) => {
          if (e.code !== 'Space') return;
          e.preventDefault();
          beats++;
          sound.playChime(523 + (beats % 4) * 80);
          UI.showActionBar("DOMINO'S PIZZA & CAMPFIRE", `Singing & dancing! (${beats} / 12)`, (beats / 12) * 100);
          if (beats >= 12) {
            window.removeEventListener('keydown', keyH);
            UI.hideActionBar();
            world.isDancing = false;
            world.movementEnabled = false;
            UI.showTransition(
              'DAY 2 COMPLETE',
              'A Romantic Night',
              'After Domino’s pizza, dancing, and singing by the campfire, we fell asleep together. One last morning in Kalsa awaits...',
              'Wake Up (Day 3)'
            ).then(setupDay3);
          }
        };
        window.addEventListener('keydown', keyH);
      }
    });
  }

  // --- DAY 3: Morning Stream + 400m Drive Home ---
  function setupDay3() {
    world.clearLevel();
    world.setAtmosphere('morning');
    sound.setAmbience('waterfall');

    world.addTerrain(1000, 'grass', () => 0);
    world.addMountains(450, 26);
    world.addRoad(20, -20, 420, 9);
    world.addTrees(180, 420, (x, z) => Math.hypot(x, z) < 22 || Math.abs(x - 20) < 10);
    world.addBuilding(0, 0, 12, 5.5, 9, 0xf8fafc, 0x9a3412);
    world.addWaterPool(0, -80, 42, 20);
    const car = world.addCar(20, 15, 0xdc2626);

    world.her.group.position.set(0, 0, 14);
    world.movementEnabled = true;

    const streamPos = new THREE.Vector3(0, 0, -76);
    world.setTarget(streamPos, 'Stream Behind Hotel (90m)');
    UI.setChapter('PART 1 · DAY 3', 'Morning Stream');
    UI.setObjective('Walk behind the hotel to the stream', 'Press E to swim & splash one last time!');

    world.addInteractable({
      position: streamPos,
      radius: 8,
      label: 'Swim & Splash in the Stream',
      onInteract: function () {
        this.active = false;
        world.inWater = true;
        let splashes = 0;
        UI.showActionBar('MORNING STREAM SPLASH', 'Press SPACE 10 times to splash! (0 / 10)', 0);
        const keyH = (e) => {
          if (e.code !== 'Space') return;
          e.preventDefault();
          splashes++;
          sound.playSplash();
          world.triggerSplashAnimation(world.her.group.position);
          UI.showActionBar('MORNING STREAM SPLASH', `Splashing! (${splashes} / 10)`, (splashes / 10) * 100);
          if (splashes >= 10) {
            window.removeEventListener('keydown', keyH);
            UI.hideActionBar();
            world.inWater = false;
            UI.say('Her', "One last splash before we leave Kalsa! Let's get in the car and drive home.");
            const carPos = new THREE.Vector3(20, 0, 15);
            world.setTarget(carPos, 'Our Car (90m)');
            UI.setObjective('Walk back to the car', 'Press E to start the 400m drive home together');
            world.addInteractable({
              position: carPos,
              radius: 6,
              label: 'Drive Home Together',
              onInteract: function () {
                this.active = false;
                world.activeVehicleMesh = car;
                world.her.group.visible = false;
                world.tushar.group.visible = false;
                world.inVehicle = 'car';
                const homeGate = new THREE.Vector3(20, 0, 380);
                world.setTarget(homeGate, 'Highway Home (365m)');
                UI.setObjective('Drive 365m back home together', 'Hold W to drive down the highway');
                world.onUpdate = () => {
                  if (world.her.group.position.distanceTo(homeGate) < 12) {
                    world.onUpdate = null;
                    sound.playChime();
                    world.movementEnabled = false;
                    world.inVehicle = null;
                    world.activeVehicleMesh = null;
                    UI.showTransition(
                      'PART 1 COMPLETE',
                      'Heading Home Together',
                      'Kalsa was unforgettable — 2 nights, 3 days, hundreds of memories, and the start of something truly special.',
                      'Continue to Part 2: Badminton'
                    ).then(onComplete);
                  }
                };
              }
            });
          }
        };
        window.addEventListener('keydown', keyH);
      }
    });
  }

  setupNightArrival();
}
