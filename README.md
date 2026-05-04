# Dfran6 Park

**Dfran6 Park** is an interactive, browser-based 3D exploration and trivia game. Players navigate a lush 3D park environment to find hidden objects (red boxes), answer Computer Science questions, and race against the clock! 

Created by **Awulor Chukwudi Francis**.

## Features
- **3D Environment:** Fully interactive park built with Three.js.
- **Glassmorphism UI:** Modern, sleek interface with a responsive design for both desktop and mobile.
- **Trivia Challenge:** Find hidden boxes and answer technical questions correctly to score points.
- **Player Stats:** Captures user registration (Name, Department, Level) and displays a comprehensive success rate and time elapsed at the end.
- **Dynamic Controls:** Full mouse/keyboard support for desktop and optimized touch controls/joysticks for mobile.
- **Teleportation & Speed:** Built-in tools to help players explore faster or recover if they get stuck.

## Tech Stack
- **Frontend:** HTML5, Vanilla CSS, Vanilla JavaScript
- **3D Graphics:** [Three.js](https://threejs.org/)
- **Animation:** [GSAP](https://gsap.com/)
- **Build Tool:** Vite

## Getting Started (Local Development)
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

## Deployment (Netlify)
This project is optimized to be hosted on **Netlify**. 
1. Push your code to a GitHub/GitLab repository.
2. Connect the repository to Netlify.
3. Set the build settings as follows:
   - **Build Command:** `npm run build`
   - **Publish directory:** `dist`
4. Deploy!

### Future: Hosting Assets on Cloudflare S3 (R2)
3D models (`.gltf`, `.bin`, textures) and audio files can be heavy. To save bandwidth and improve load times, you can easily migrate the game assets to a Cloudflare R2 (S3-compatible) bucket in the future.

**Steps to migrate assets:**
1. Upload your heavy assets (e.g., `nacos.gltf`, `.mp3` files, images) to your Cloudflare bucket.
2. Ensure the bucket is public or set up a custom domain with proper CORS headers allowing `GET` requests from your Netlify domain.
3. In `main.js`, update the `GLTFLoader` path from a local string to your new bucket URL:
   ```javascript
   // Change this:
   loader.load("gltf/nacos.gltf", ...);

   // To this:
   loader.load("https://your-bucket-domain.com/gltf/nacos.gltf", ...);
   ```
4. Update any audio or image sources in `index.html` or `audioSystem.js` to point to the new bucket URLs.
