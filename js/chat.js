/**
 * Soothing, comforting AI-style Companion Chat ("Tushar")
 * Responds warmly to whatever she types, aware of the current level & objective.
 */
export class CompanionChat {
  constructor(getContextFn) {
    this.getContext = getContextFn;
    this.messagesEl = document.getElementById('chat-messages');
    this.formEl = document.getElementById('chat-form');
    this.inputEl = document.getElementById('chat-input');
    this.bodyEl = document.getElementById('chat-body');
    this.chevronEl = document.getElementById('chat-chevron');

    this._bindEvents();
  }

  _bindEvents() {
    document.getElementById('chat-toggle').addEventListener('click', () => {
      const collapsed = this.bodyEl.classList.toggle('collapsed');
      this.chevronEl.textContent = collapsed ? '▸' : '▾';
    });

    this.formEl.addEventListener('submit', (e) => {
      e.preventDefault();
      const text = this.inputEl.value.trim();
      if (!text) return;
      this.inputEl.value = '';
      this.sendMessage(text);
    });

    document.querySelectorAll('.chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        this.sendMessage(chip.dataset.msg);
      });
    });
  }

  addMessage(sender, text) {
    const div = document.createElement('div');
    div.className = `chat-msg ${sender}`;
    div.textContent = text;
    this.messagesEl.appendChild(div);
    this.messagesEl.scrollTop = this.messagesEl.scrollHeight;
  }

  sendMessage(userText) {
    this.addMessage('her', userText);
    const reply = this._generateSoothingReply(userText);
    setTimeout(() => {
      this.addMessage('tushar', reply);
      window.__gameSound?.speak(reply, 'Tushar');
    }, 380);
  }

  _generateSoothingReply(raw) {
    const msg = raw.toLowerCase();
    const ctx = this.getContext();

    if (msg.includes('tired') || msg.includes('exhausted') || msg.includes('breath') || msg.includes('hard')) {
      const lines = [
        "Hey, take a deep breath. We don't have to rush at all — hold my hand and we'll go at your pace. ❤️",
        "Catch your breath for a second, okay? I've got you. Even if it's steep, I'm not letting go of your hand.",
        "Rest as much as you want. Looking at the view with you is my favorite part anyway."
      ];
      return lines[Math.floor(Math.random() * lines.length)];
    }

    if (msg.includes('where') || msg.includes('lost') || msg.includes('direction') || msg.includes('go') || msg.includes('help')) {
      return `Right now we're heading to: ${ctx.target || 'our next spot'}. Just follow the golden compass arrow at the top — and if we get lost, we'll just laugh about it together like always!`;
    }

    if (msg.includes('sweet') || msg.includes('love') || msg.includes('cute') || msg.includes('miss')) {
      const sweet = [
        "Honestly, every single place feels magical just because you're standing next to me.",
        "You know you're my favorite person in the whole world, right? Even when you beat me at badminton. 😉",
        "I still remember every detail of these days with you — I wouldn't trade them for anything."
      ];
      return sweet[Math.floor(Math.random() * sweet.length)];
    }

    if (msg.includes('scared') || msg.includes('nervous') || msg.includes('dad') || msg.includes('bunk')) {
      return "Don't worry, stay calm and follow my lead. I'm right here waiting for you — you're completely safe with me.";
    }

    if (msg.includes('hungry') || msg.includes('food') || msg.includes('pizza') || msg.includes('ramen') || msg.includes('drink')) {
      return "Anything you want to eat or drink is on me today! Pick whatever makes you happiest. 😊";
    }

    if (msg.includes('hi') || msg.includes('hey') || msg.includes('hello')) {
      return "Hey you! Smiling just seeing you here. Ready for our next little adventure?";
    }

    const fallback = [
      `I hear you! Whatever happens in ${ctx.chapter || 'this moment'}, I'm right here beside you. Just enjoy the moment with me. ❤️`,
      "Always here for you. Take your time, look around, and tell me whenever you're ready.",
      "You make even the simplest moments feel like a movie. Keep going, I've got your back!"
    ];
    return fallback[Math.floor(Math.random() * fallback.length)];
  }
}
