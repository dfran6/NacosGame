# Dfran6 Park: NACOS CS Trivia Hunt

**Dfran6 Park** is an interactive, browser-based 3D exploration and trivia game. Originally a peaceful park simulation, it has been transformed into a fast-paced challenge where players must navigate a lush environment to find hidden objects, solve Computer Science trivia, and race against the clock!

Created by **Awulor Chukwudi Francis**.

---

## 🚀 Recent Major Updates
We recently overhauled the entire experience to shift from a static 3D scene to a fully gamified experience. Key improvements include:
- **Gamification**: Added a "Hidden Object" system combined with CS trivia to provide educational value and engagement.
- **Mobile-First Navigation**: Replaced clunky button controls with a smooth **Analog Virtual Joystick** and "tank-style" rotation for a premium mobile experience.
- **Visual Excellence**: Implemented a **Glassmorphism UI** system and integrated **Font Awesome 6** for a sleek, modern, and professional aesthetic.
- **Performance Optimization**: Developed a custom **Synthesized Audio System** using the Web Audio API, providing rich ambient sounds and SFX without the heavy bandwidth cost of traditional audio files.

## ✨ Key Features
- **3D Environment:** Fully interactive park built with Three.js, featuring optimized GLTF assets and real-time lighting.
- **Trivia Challenge:** Find 10 hidden red boxes scattered throughout the park. Each box triggers a technical question from a pool of 40+ Computer Science topics.
- **Dynamic Controls:** 
  - **Desktop:** Full mouse/keyboard support with head-bobbing animations.
  - **Mobile:** Intuitive virtual joystick (powered by Nipple.js) that handles both movement and camera rotation.
- **Glassmorphism UI:** Modern, translucent interface that is fully responsive across all device sizes.
- **Audio System:** Real-time synthesized ambient park sounds, footsteps, and interaction SFX (Mute/Unmute supported).
- **Player Stats:** Captures user registration data and provides a detailed success rate and time elapsed summary upon completion.

## 🛠️ Tech Stack
- **Engine:** [Three.js](https://threejs.org/) (3D Graphics)
- **Animation:** [GSAP](https://gsap.com/) (UI & Camera Transitions)
- **Controls:** [Nipple.js](https://yoannmoinet.github.io/nipplejs/) (Virtual Joystick)
- **Icons:** [Font Awesome 6](https://fontawesome.com/)
- **Build Tool:** Vite
- **Logic:** Vanilla JavaScript & Web Audio API
- **Styling:** Vanilla CSS (Glassmorphism & Flexbox/Grid)

---

## 🛠️ Getting Started (Local Development)
To run this project locally on your machine:
1. Ensure you have [Node.js](https://nodejs.org/) installed.
2. Clone or download this repository.
3. Open your terminal in the project folder and run:
   ```bash
   npm install
   ```
4. Start the Vite development server:
   ```bash
   npm run dev
   ```
5. Open the provided `localhost` link in your browser.

## 🌐 Deployment (Netlify)

### 📦Hosting Assets on Cloudflare S3 (R2)
To further improve load times, game assets can be migrated to a Cloudflare R2 bucket.
1. Upload heavy assets (`.gltf`, `.mp3`, images) to your Cloudflare bucket.
2. Set up CORS headers allowing `GET` requests from your domain.
3. In `main.js`, update the asset paths to your bucket URLs.
