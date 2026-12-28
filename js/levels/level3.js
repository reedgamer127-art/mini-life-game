import * as THREE from 'three';
import { UI } from '../ui.js';

/**
 * PART 3: 320m Drive to Olives Cafe + Proposal
 */
export function runLevel3(world, sound, onComplete) {
  world.clearLevel();
  world.setAtmosphere('morning');
  sound.setAmbience('sunny');

  world.addTerrain(900, 'stone', () => 0);
  world.addRoad(0, -160, 220, 9);
  world.addStreetLights(0, -140, 200, 50);
  world.addTrees(140, 380, (x) => Math.abs(x) < 16);

  // Olives Cafe at z = -140
  world.addBuilding(0, -155, 18, 6, 12, 0xfef3c7, 0x65a30d);
  const patio = new THREE.Mesh(
    new THREE.BoxGeometry(18, 0.25, 10),
    new THREE.MeshStandardMaterial({ map: world.tex.wood, roughness: 0.7 })
  );
  patio.position.set(0, 0.12, -142);
  const table = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 0.95, 0.85, 16),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 })
  );
  table.position.set(0, 0.55, -141);
  world.levelObjects.add(patio, table);

  const car = world.addCar(0, 180, 0xdc2626);
  world.activeVehicleMesh = car;
  world.her.group.position.set(0, 0, 180);
  world.her.group.visible = false;
  world.tushar.group.visible = false;
  world.inVehicle = 'car';
  world.movementEnabled = true;

  UI.setChapter('PART 3 · OLIVES CAFE', 'Drive to Olives Cafe');
  const counterPos = new THREE.Vector3(0, 0, -138);
  world.setTarget(counterPos, 'Olives Cafe (320m Drive)');
  UI.setObjective('Drive 320m to Olives Cafe', 'Park at the cafe & press E to order 2 drinks of your choice');
  UI.say('Tushar', "Today's a special day... let's drive to Olives Cafe together.");

  let chosenDrinks = [];

  world.addInteractable({
    position: counterPos,
    radius: 8,
    label: 'Park & Order 2 Drinks at Olives Cafe',
    onInteract: function () {
      this.active = false;
      world.movementEnabled = false;
      world.inVehicle = null;
      world.activeVehicleMesh = null;
      world.her.group.visible = true;
      world.tushar.group.visible = true;
      openDrinksMenu();
    }
  });

  function openDrinksMenu() {
    const drinks = [
      { name: 'Iced Caramel Latte', emoji: '🧋' },
      { name: 'Classic Cold Coffee', emoji: '☕' },
      { name: 'Strawberry Mojito', emoji: '🍓' },
      { name: 'Peach Iced Tea', emoji: '🍑' },
      { name: 'Belgian Hot Chocolate', emoji: '🍫' }
    ];

    const card = UI.openModal(`
      <div class="mg-title">🫒 Olives Cafe — Choose 2 Drinks</div>
      <div class="mg-desc" id="drink-sub">Pick 2 drinks of your choice (0 / 2 selected)</div>
      <div class="mg-grid">
        ${drinks.map((d) => `
          <div class="mg-item drink-opt" data-name="${d.name}">
            <div class="mg-emoji">${d.emoji}</div>
            <div class="mg-name">${d.name}</div>
          </div>
        `).join('')}
      </div>
    `);

    card.querySelectorAll('.drink-opt').forEach((el) => {
      el.onclick = () => {
        if (chosenDrinks.length >= 2) return;
        chosenDrinks.push(el.dataset.name);
        el.classList.add('bought');
        sound.playChime();
        card.querySelector('#drink-sub').textContent = `Pick 2 drinks (${chosenDrinks.length} / 2 selected)`;
        if (chosenDrinks.length === 2) {
          setTimeout(() => { UI.closeModal(); startProposalChallenge(); }, 450);
        }
      };
    });
  }

  function startProposalChallenge() {
    world.her.group.position.set(-1.3, 0, -141);
    world.her.group.rotation.y = Math.PI / 2;
    world.tushar.group.position.set(1.3, 0, -141);
    world.tushar.group.rotation.y = -Math.PI / 2;
    world.cameraOverride = {
      pos: new THREE.Vector3(0, 2.4, -136.5),
      lookAt: new THREE.Vector3(0, 1.3, -141)
    };

    UI.setObjective('Sit outside at Olives Cafe', 'Reject Tushar 7–10 times as he gets more nervous & convincing!');

    const lines = [
      "Okay, hear me out... are you a parking ticket? Because you've got FINE written all over you. Will you go out with me?",
      "Wait, that was cheesy. Do you have a map? Because I keep getting lost in your eyes... say yes?",
      "Third time's the charm: my coffee is sweet, but you're sweeter. Be mine?",
      "Tough crowd! Uh... if beauty were time, you'd be eternity. Please go out with me?",
      "I'm running out of smooth lines... my heart literally skips a beat when you laugh. Will you date me?",
      "Okay I'm getting nervous now... I don't care about looking cool anymore, I just really like you.",
      "Please? Remember Kalsa... I promise to always let you win at badminton. Say yes?",
      "My hands are shaking a little... nobody has ever made me feel this way. Will you be my girlfriend?",
      "Nine tries in and I'm still here — because you're the girl of my dreams. Please say yes? ❤️",
      "I'll keep trying forever if I have to... you're my whole world. Will you be mine?"
    ];

    let rejections = 0;

    function renderProposal() {
      const line = lines[Math.min(rejections, lines.length - 1)];
      const canAccept = rejections >= 7;
      const card = UI.openModal(`
        <div class="mg-title">💐 Outside Olives Cafe</div>
        <div class="mg-desc">Drinking: <b>${chosenDrinks.join(' & ')}</b></div>
        <div style="background:rgba(255,255,255,0.06);border-radius:14px;padding:18px;margin:14px 0;font-size:16px;line-height:1.5;">
          “${line}”
        </div>
        <div class="mg-desc" id="rej-hint">Rejections so far: <b>${rejections}</b> ${canAccept ? '(You can Accept now, or tease him more!)' : '(Reject him at least 7 times!)'}</div>
        <div style="display:flex;gap:14px;justify-content:center;">
          <button id="btn-reject" class="btn-secondary">🙅‍♀️ Reject (${rejections})</button>
          <button id="btn-accept" class="btn-primary">❤️ Accept Proposal</button>
        </div>
      `);

      card.querySelector('#btn-reject').onclick = () => {
        rejections++;
        sound.playChime(360);
        renderProposal();
      };

      card.querySelector('#btn-accept').onclick = () => {
        if (!canAccept) {
          card.querySelector('#rej-hint').textContent = `He's only tried ${rejections} times! Reject him ${7 - rejections} more time(s) first 😉`;
          return;
        }
        sound.playChime(784);
        callFriendForApproval();
      };
    }

    renderProposal();
  }

  function callFriendForApproval() {
    const card = UI.openModal(`
      <div class="mg-title">📱 Calling Your Friend...</div>
      <div class="mg-desc">You pressed Accept! Now call your friend to ask for approval!</div>
      <div id="call-status" style="font-size:20px;margin:18px 0;">📞 Ringing...</div>
      <button id="btn-ask-friend" class="btn-primary">Ask Friend for Approval</button>
    `);
    card.querySelector('#btn-ask-friend').onclick = () => {
      sound.playChime(880);
      card.querySelector('#call-status').innerHTML = 'Friend: <b style="color:#10b981;">“YES!! Of course, you two are perfect together!”</b>';
      card.querySelector('#btn-ask-friend').textContent = 'Hang Up & Celebrate! 💃';
      card.querySelector('#btn-ask-friend').onclick = () => {
        UI.closeModal();
        world.isDancing = true;
        UI.say('Tushar', "SHE SAID YES!! Best day of my life! Cheers to us! 🧋💃", 4000);
        setTimeout(() => {
          world.isDancing = false;
          world.cameraOverride = null;
          UI.showTransition(
            'PART 3 COMPLETE',
            'She Said Yes at Olives Cafe!',
            'After 7+ rejections, nervous pickup lines, and a friend’s "Yes!", we celebrated dancing and sipping our drinks.',
            'Continue to Part 4: Bunk & Shop'
          ).then(onComplete);
        }, 3800);
      };
    };
  }
}
