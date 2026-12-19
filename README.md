FLIPSHIFT — Gravity Glitch Runner
A fast-paced HTML5 arcade runner where gravity is optional. Switch between the floor and ceiling, dodge hazards, collect data shards, and try to beat your personal best.
> **Game status:** Browser game prototype. The public GitHub Pages link becomes playable after Pages is enabled and its first deployment succeeds.
Play
Browser build: https://saurabh04-lab.github.io/flipshift-game/
If the link is not live yet, enable GitHub Pages in the repository settings:
Open Settings → Pages.
Set Source to Deploy from a branch.
Select branch `main` and folder `/(root)`.
Save and wait for the deployment to complete.
About the game
You control a small robot running through a futuristic, glitching city. The robot moves forward automatically. Your job is to flip gravity at the right moment, moving between the floor and ceiling to avoid incoming hazards.
Collect glowing data shards to increase your score. Look out for shield pickups, which provide temporary protection. The run gets faster over time, so timing and quick reactions become increasingly important.
How to play
Action	Control
Start a run	Click START RUN, press Enter, or press Space / ↑ from the title screen
Flip gravity	Space, ↑, or W
Flip gravity on touch devices	Tap the game canvas
Pause / resume	P
Resume from the pause screen	Click RESUME, or press P / Enter
Restart after a run	Click TRY AGAIN, or press Enter
Toggle sound	Click SOUND: ON/OFF
Features
Gravity switching between the floor and ceiling.
Three lives per run.
Multiple hazards, including saws, gates, and spikes.
Warning pulses before hazards approach.
Collectible data shards that add bonus points.
Shield pickups that absorb a hit while active.
Increasing game speed as the run continues.
Score, shard, lives, and personal-best displays.
Synthesized sound effects with an on-screen sound toggle.
Responsive layout with keyboard, mouse, and touch input.
Automatic pause when the browser tab is hidden.
Run locally
No build step, package manager, or external library is required.
Download or clone this repository.
Keep `index.html` and `game.js` in the same directory.
Open `index.html` in a modern web browser.
Repository structure:
```text
flipshift-game/
├── index.html   # Page structure, interface, and styles
├── game.js      # Game loop, input, physics, scoring, and rendering
└── README.md    # Project documentation
```
You can also serve the directory with any static HTTP server. The game is designed to run as a static browser project.
Built with
HTML5
CSS
JavaScript (Vanilla JS)
HTML Canvas API
Web Audio API for synthesized sound effects
No external game engine or third-party runtime library is used.
Notes
The personal-best score is saved in the browser using `localStorage`. It is local to that browser and device; it is not an online leaderboard.
Sound playback may depend on browser interaction and audio policies.
For the best experience, use an up-to-date desktop or mobile browser.
Credits
Created by Saurabh Mehta.
---
Have fun, watch the warning glow, and keep flipping!
