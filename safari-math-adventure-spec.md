# 🦁 Safari Math Adventure — Game Design Document

A tap-to-play math game for a 4-year-old. Runs in Safari on iPad.

---

## 🎯 Core Concept

A cheerful safari adventure where **Leo the Lion Cub** guides the player through 12 levels of animal-themed math challenges, with a boss level every 3rd stage. Built for ages 3–5, with no reading required.

---

## 🎨 Theme & Style

- **Setting:** African safari (savanna, watering hole, jungle edge, mountain at the end)  
- **Mascot:** Leo the Lion Cub — friendly, smiley, encouraging  
- **Visual style:** Bright, flat, cartoon illustrations with big shapes and bold colors. Think Sago Mini / Duck Duck Moose aesthetic.  
- **Animals featured:** lions, elephants, giraffes, zebras, monkeys, parrots, hippos, rhinos

---

## 📚 Level Progression (Age-Appropriate Math)

| Level | Skill | Example Gameplay |
| :---- | :---- | :---- |
| 1 | Count to 3 | "How many giraffes?" → tap 1, 2, or 3 |
| 2 | Count to 5 | "How many zebras?" → tap 1–5 |
| **3** | **BOSS: Elephant** | Mixed counting 1–5 |
| 4 | Count to 10 | "How many monkeys?" → tap 1–10 |
| 5 | Number recognition (1–5) | "Tap the number 3" |
| **6** | **BOSS: Hippo** | Mix counting \+ number recognition |
| 7 | Number recognition (1–10) | "Tap the number 7" |
| 8 | Which has more? | Two groups shown, tap the bigger one |
| **9** | **BOSS: Rhino** | Mix all prior skills |
| 10 | Simple addition (sums to 5\) | "2 lions \+ 1 lion \= ?" with pictures |
| 11 | Simple addition (sums to 10\) | Visual addition problems |
| **12** | **BOSS: Lion King** | Grand challenge mixing everything |

---

## 🎮 Gameplay Mechanics

### Interaction

- **Tap-to-answer only** — 3 big, colorful answer buttons shown at bottom  
- Buttons are huge (min 120×120px) for small fingers  
- Each tap has satisfying visual \+ audio feedback

### Wrong Answer Handling

- Answer button gently shakes  
- Soft "try again" sound (not harsh or discouraging)  
- Problem stays on screen — she retries until she gets it  
- No scolding, no timeout, no losing progress

### Right Answer Handling

- Burst of stars ⭐ animation  
- Cheerful "ding\!" or animal sound  
- Leo the Lion Cub does a little celebration bounce  
- "Next" button appears

### Rewards System

- Earn **1 star per correct answer** on first try  
- **3 stars per level** possible (one per question, 3 questions per regular level)  
- Boss levels give **5 stars** possible  
- Star total displayed with a big friendly counter on the home screen

### Boss Battles

- Bigger, animated boss animal appears  
- 5 questions instead of 3  
- Boss "reacts" (shrinks a bit) with each correct answer  
- When defeated, boss becomes friendly and joins Leo as a companion shown on home screen

---

## 🔊 Audio

- **Background music:** Cheerful, bouncy safari-themed loop (low volume, not distracting)  
- **Sound effects needed:**  
  - Tap/button press (soft pop)  
  - Correct answer (happy chime \+ sparkle)  
  - Wrong answer (gentle "boop", not a buzzer)  
  - Level complete (triumphant fanfare)  
  - Boss defeated (big celebration sound)  
  - Star earned (twinkle)  
- **No voice narration** — visuals and numbers must communicate everything  
- **Mute button** always visible in top corner

---

## 💾 Progress Saving

- Use `localStorage` to remember:  
  - Highest level reached  
  - Total stars earned  
  - Which boss companions have been unlocked  
- Home screen shows a safari map with locked/unlocked levels  
- She can replay any unlocked level to earn more stars

---

## 📱 Technical Requirements

### Platform

- **Build as a web app** (HTML5 / CSS / JavaScript)  
- Must run in **Safari on iPad** (iPadOS 15+)  
- Responsive layout for iPad landscape orientation (primary) and portrait

### Tech Stack Recommendation

- **Vanilla JavaScript** or **React** (either is fine — vanilla keeps it simple)  
- **HTML5 Canvas** or **CSS animations** for star bursts and Leo's bounces  
- **Web Audio API** for sound effects  
- No backend required — everything runs client-side  
- No external accounts or logins

### Performance

- Target smooth 60fps on iPad (even older models)  
- Keep total assets under 10MB if possible  
- Preload all sounds and images on launch

### Accessibility for Young Users

- No small text anywhere — use icons and numbers only  
- No time pressure / no timers  
- No way to accidentally exit or navigate away (ideally designed for iPad Guided Access mode)  
- Large touch targets throughout

---

## 🖼️ Screens Needed

1. **Splash screen** — Leo waves, "tap to play" pulse animation  
2. **Home / Map screen** — Safari map with level nodes, star counter, unlocked companions  
3. **Gameplay screen** — Question area \+ 3 answer buttons \+ Leo in corner \+ star progress  
4. **Level complete screen** — Stars earned, "continue" button  
5. **Boss intro / defeat screens** — Dramatic boss reveal, then celebration when defeated

---

## 🎨 Assets Needed

If Claude Code will generate/source these:

- Leo the Lion Cub (idle, happy, cheering, thinking poses)  
- Safari animals: giraffe, zebra, elephant, monkey, hippo, rhino, lion, parrot  
- Safari background (layered for map screen)  
- Star icon, confetti particles  
- UI elements: buttons, progress bar, mute icon

**Tip:** For a first version, emoji (🦁🐘🦒🦓🐵🦛🦏🦜) can work as placeholder animals\! It'll look charming and saves asset creation time.

---

# 📋 READY-TO-USE PROMPT FOR CLAUDE CODE

Copy everything between the lines below into Claude Code:

---

Hi Claude\! I want to build a math game for my 4-year-old niece called **Safari Math Adventure**. Please build this as a web app that runs in Safari on iPad. Use vanilla HTML/CSS/JavaScript (no build tools required) so I can just open the index.html file directly.

**Target user:** 4-year-old who cannot read yet. Everything must be communicated through visuals, numbers, and sounds.

**Core game:** A safari-themed math game with 12 levels. Levels 3, 6, 9, and 12 are "boss battles" with bigger animals and more questions. Leo the Lion Cub is the mascot who cheers her on.

**Level progression:**

1. Count 1–3 animals  
2. Count 1–5 animals  
3. BOSS (Elephant) — mixed counting 1–5  
4. Count 1–10 animals  
5. Tap the number (recognize 1–5)  
6. BOSS (Hippo) — mixed counting \+ number recognition  
7. Tap the number (recognize 1–10)  
8. Which group has more?  
9. BOSS (Rhino) — mixed all skills so far  
10. Simple addition with pictures (sums to 5\)  
11. Simple addition with pictures (sums to 10\)  
12. BOSS (Lion King) — grand finale mixing everything

**Gameplay rules:**

- Tap-to-answer only, 3 huge colorful buttons  
- Each regular level has 3 questions, boss levels have 5  
- On wrong answer: gentle shake \+ soft "boop" sound, she retries the same question (no penalty)  
- On right answer: star burst animation, happy chime, Leo celebrates  
- Earn 1 star per correct answer (first try)

**Home screen:** Safari map showing levels as nodes. Locked levels are grayed out. Shows total stars earned and collected animal "companions" from defeated bosses.

**Progress saving:** Use localStorage to remember highest level reached, total stars, and unlocked companions.

**Audio:** Cheerful background music loop \+ sound effects (tap, correct, wrong, level complete, boss defeat, star earned). No voice narration. Always-visible mute button.

**Visual style:** Bright, flat, cartoon-style. Use emoji for animals to start (🦁🐘🦒🦓🐵🦛🦏) — we can swap in custom art later. Large touch targets (min 120×120px). Designed for iPad landscape primarily.

**Please:**

1. Start by creating the file structure  
2. Build the home/map screen first  
3. Then build one level as a template  
4. Then scale to all 12 levels  
5. Add audio last  
6. Test everything works by opening index.html in a browser

Use free sound effects from freesound.org or generate simple tones with the Web Audio API for now. Ask me questions if anything is unclear before making big assumptions\!  
