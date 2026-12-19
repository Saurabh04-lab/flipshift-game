# FLIPSHIFT

### Gravity Glitch Runner

A fast-paced HTML5 arcade runner set in a futuristic, glitching city. Switch gravity between the floor and ceiling, dodge incoming hazards, collect data shards, and see how long you can survive.

<p align="center">
  <a href="https://saurabh04-lab.github.io/flipshift-game/">▶ Play FLIPSHIFT</a>
</p>

## About the Game

You control a small robot that runs forward automatically. Your job is to flip gravity at the right moment to move between the floor and ceiling and avoid approaching obstacles.

Collect glowing data shards to increase your score. Pick up temporary shields to absorb a hit, and react quickly as the game gets faster over time.

## How to Play

| Action | Controls |
| --- | --- |
| Start a run | Click **Start Run**, or press **Enter** / **Space** on the title screen |
| Flip gravity | **Space**, **↑**, or **W** |
| Touch control | Tap the game area |
| Pause or resume | **P** |
| Restart after a run | Click **Try Again**, or press **Enter** |
| Toggle sound | Use the in-game sound button |

## Features

- One-button-style gravity switching between the floor and ceiling.
- Three lives per run.
- Hazards such as saws, gates, and spikes.
- Visual warning cues before hazards approach.
- Collectible data shards and score tracking.
- Temporary shield pickups.
- Difficulty and game speed increase over time.
- Personal-best score display.
- Synthesized sound effects with an in-game sound toggle.
- Responsive controls for keyboard, mouse, and touch devices.
- Automatic pause when the browser tab is hidden.

## Play in Your Browser

Open the game using the link below:

**[Play FLIPSHIFT](https://saurabh04-lab.github.io/flipshift-game/)**

If the page is not available yet, enable GitHub Pages for this repository:

1. Open the repository's **Settings → Pages**.
2. Under **Build and deployment**, choose **Deploy from a branch**.
3. Select the **`main`** branch and the **`/(root)`** folder.
4. Click **Save** and wait for the deployment to finish.

## Run Locally

The project does not require a build step, package manager, or external library.

1. Download or clone this repository.
2. Keep `index.html` and `game.js` in the same folder.
3. Open `index.html` in a modern web browser.

### Project Structure

```text
flipshift-game/
├── index.html   # Game page, interface, and styles
├── game.js      # Game logic, controls, physics, and rendering
└── README.md    # Project documentation
```

## Built With

- HTML5
- CSS
- Vanilla JavaScript
- HTML Canvas API
- Web Audio API

No external game engine or third-party runtime library is required.

## Notes

- Your personal-best score is stored locally in the browser. It is not an online leaderboard and does not sync between devices.
- Your browser may require a user interaction before it allows sound to play.
- For the best experience, use an up-to-date desktop or mobile browser.

## Credits

Created by **Saurabh Mehta**.

---

Thanks for playing. Watch the warning cues, time your flips, and beat your best run!
