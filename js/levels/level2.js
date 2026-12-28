import * as THREE from 'three';
import { UI } from '../ui.js';

/**
 * PART 2: 500m Sunny Bike Ride, 3D Wrong-Turn Route & 3D 5-Point Badminton Match
 */
export function runLevel2(world, sound, onComplete) {
  world.clearLevel();
  world.setAtmosphere('sunny');
  sound.setAmbience('sunny');

  world.addTerrain(1100, 'grass', () => 0);
  world.addMountains(480, 24);
  world.addRoad(0, -280, 280, 9);
  world.addStreetLights(0, -260, 260, 55);
  world.addTrees(200, 460, (x) => Math.abs(x) < 14);

  // Badminton Court 500m away at z = -240
  const courtFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 24),
    new THREE.MeshStandardMaterial({ color: 0x065f46, roughness: 0.7 })
  );
  courtFloor.rotation.x = -Math.PI / 2;
  courtFloor.position.set(0, 0.05, -248);
  courtFloor.receiveShadow = true;
  const net = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 2.2),
    new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.65, side: THREE.DoubleSide })
  );
  net.position.set(0, 1.1, -248);
  world.levelObjects.add(courtFloor, net);

  // Her Home at z = +260
  world.addBuilding(0, 260, 14, 6, 10, 0xfef3c7, 0xb45309);
  // Funny wrong-turn landmarks along the 500m ride
  world.addBuilding(-24, 100, 8, 4, 6, 0xfde68a, 0x92400e); // Chai Stall
  world.addBuilding(24, -40, 8, 4, 6, 0xdbeafe, 0x1d4ed8); // Flower Market

  const bike = world.addBike(0, 240, 0x111827);
  world.activeVehicleMesh = bike;
  world.her.group.position.set(0, 0, 240);
  world.her.group.visible = false;
  world.tushar.group.visible = false;
  world.inVehicle = 'bike';
  world.movementEnabled = true;

  UI.setChapter('PART 2 · SUNNY DAY', 'Bike Ride to Badminton');
  UI.setObjective('Ride to the Route Junction', 'Hold W to ride on this bright sunny day, then press E to solve the route maze!');
  const j1Pos = new THREE.Vector3(0, 0, 60);
  world.setTarget(j1Pos, 'Route Maze Junction (180m)');
  UI.say('Tushar', "Bright sunny day! Wait... do you actually remember which way the badminton court is? 😂");

  world.addInteractable({
    position: j1Pos,
    radius: 8,
    label: 'Solve the Route Maze to Badminton',
    onInteract: function () {
      this.active = false;
      world.movementEnabled = false;
      UI.showMazePuzzle({
        title: '🏍️ Route Maze to Badminton',
        subtitle: 'Find the single right route through the city streets!',
        size: 9,
        onSolve: () => {
          UI.say('Her', "Hahaha we got lost a few times, but we found the route!");
          world.movementEnabled = true;
          rideToCourt();
        }
      });
    }
  });

  function rideToCourt() {
    const courtPos = new THREE.Vector3(0, 0, -230);
    world.setTarget(courtPos, 'Badminton Court (160m)');
    UI.setObjective('Ride 160m to the 3D Badminton Court', 'Press E at the court to start the 5-point match!');
    world.addInteractable({
      position: courtPos,
      radius: 8,
      label: 'Play 3D 5-Point Badminton Match',
      onInteract: function () {
        this.active = false;
        start3DBadminton();
      }
    });
  }

  function start3DBadminton() {
    world.movementEnabled = false;
    world.inVehicle = null;
    world.activeVehicleMesh = null;
    world.her.group.visible = true;
    world.tushar.group.visible = true;

    world.her.group.position.set(0, 0, -240);
    world.her.group.rotation.y = Math.PI;
    world.tushar.group.position.set(0, 0, -256);
    world.tushar.group.rotation.y = 0;

    const shuttle = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 12, 12),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    shuttle.position.set(0, 3.2, -248);
    world.levelObjects.add(shuttle);

    world.cameraOverride = {
      pos: new THREE.Vector3(0, 6.2, -231),
      lookAt: new THREE.Vector3(0, 1.4, -249)
    };

    let herScore = 0;
    let tusharScore = 0;
    let vel = new THREE.Vector3(0, 3.5, 6.5);
    let matchActive = true;

    UI.setChapter('PART 2 · BADMINTON', '5-Point Match');
    UI.setObjective('Play 3D Badminton!', 'Move with A / D and press SPACE to hit the shuttlecock!');
    UI.showActionBar('BADMINTON: YOU 0 — 0 TUSHAR', 'Move A / D & Press SPACE to swing! First to 5 wins!', 0);

    const swing = () => {
      if (!matchActive) return;
      world.her.rightArm.rotation.x = -2.2;
      setTimeout(() => { world.her.rightArm.rotation.x = 0; }, 220);
      if (shuttle.position.z > -246 && shuttle.position.z < -237 && Math.abs(shuttle.position.x - world.her.group.position.x) < 2.8) {
        sound.playRacketHit();
        vel.z = -9.5;
        vel.y = 5.4;
        vel.x = (Math.random() - 0.5) * 4.5;
      }
    };

    const keyH = (e) => { if (e.code === 'Space') { e.preventDefault(); swing(); } };
    window.addEventListener('keydown', keyH);

    world.onUpdate = (dt) => {
      if (!matchActive) return;
      let moveX = 0;
      if (world.keys['KeyA'] || world.keys['ArrowLeft']) moveX -= 1;
      if (world.keys['KeyD'] || world.keys['ArrowRight']) moveX += 1;
      world.her.group.position.x = Math.max(-5.5, Math.min(5.5, world.her.group.position.x + moveX * 9 * dt));

      vel.y -= 9.2 * dt;
      shuttle.position.addScaledVector(vel, dt);

      if (vel.z < 0) {
        world.tushar.group.position.x += (shuttle.position.x - world.tushar.group.position.x) * Math.min(1, dt * 3.5);
        if (shuttle.position.z < -253.5 && shuttle.position.y > 0.6 && Math.abs(shuttle.position.x - world.tushar.group.position.x) < 2.1) {
          if (Math.random() < 0.55) {
            sound.playRacketHit();
            world.tushar.rightArm.rotation.x = -2.0;
            setTimeout(() => { world.tushar.rightArm.rotation.x = 0; }, 220);
            vel.z = 8.5;
            vel.y = 5.4;
            vel.x = (Math.random() - 0.5) * 3.2;
          }
        }
      }

      if (shuttle.position.y <= 0.25) {
        if (shuttle.position.z < -248) herScore++;
        else tusharScore = Math.min(3, tusharScore + 1);

        sound.playChime(herScore >= 5 ? 784 : 523);
        UI.showActionBar(`BADMINTON: YOU ${herScore} — ${tusharScore} TUSHAR`, 'Move A / D & Press SPACE to swing!', (herScore / 5) * 100);

        if (herScore >= 5) {
          matchActive = false;
          window.removeEventListener('keydown', keyH);
          world.levelObjects.remove(shuttle);
          UI.hideActionBar();
          world.cameraOverride = null;
          victorySequence();
          return;
        }
        shuttle.position.set(0, 3.2, -248);
        vel.set((Math.random() - 0.5) * 2, 3.5, 6.2);
      }
    };
  }

  function victorySequence() {
    UI.say('Her', "Woooohooooo I won! I'm better than you!", 3400);
    setTimeout(() => UI.say('Tushar (smiling)', 'Always. 😊', 3400), 2500);

    setTimeout(() => {
      world.setAtmosphere('sunset');
      world.activeVehicleMesh = bike;
      world.her.group.visible = false;
      world.tushar.group.visible = false;
      world.inVehicle = 'bike';
      world.movementEnabled = true;

      const homePos = new THREE.Vector3(0, 0, 245);
      world.setTarget(homePos, 'Her Home (485m Orange Sunset Ride)');
      UI.setChapter('PART 2 · EVENING', 'Orange Sky Drop-Off');
      UI.setObjective('Ride 485m back to drop her home', 'Enjoy the orange sky & press E when you arrive');

      world.addInteractable({
        position: homePos,
        radius: 8,
        label: 'Drop Her Home',
        onInteract: function () {
          this.active = false;
          sound.playChime();
          world.movementEnabled = false;
          world.inVehicle = null;
          world.activeVehicleMesh = null;
          UI.showTransition(
            'PART 2 COMPLETE',
            'Under an Orange Sky',
            'A sunny 500m ride, wrong turns full of laughter, an undefeated badminton champion, and an orange-sky goodbye.',
            'Continue to Part 3: Olives Cafe'
          ).then(onComplete);
        }
      });
    }, 4000);
  }
}
