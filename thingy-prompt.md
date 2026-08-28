# Thingy Prompt: Boilermaker Kart — Campus Rush

This file tells my AI assistant what to build. It is the running
record of what my Thingy is supposed to be.

## What I Am Building

I am building Boilermaker Kart: Campus Rush, a small browser-based
arcade driving game set on a stylized version of Purdue University's
West Lafayette campus.

The game should use a third-person chase-camera perspective rather
than a top-down view. The player should feel like they are driving
through a miniature Purdue campus with recognizable landmarks and a
lightweight "Need for Speed"-style arcade feel.

The game should be visually appealing, easy to demo, and publicly
playable through GitHub Pages.

## Guidelines

These are standing rules for this project. They apply to everything
you produce.

### Writing style

Write all text meant for humans — explanations, messages to me,
comments, documentation — in plain English:

* Use plain words and short sentences.
* Write complete sentences with subjects and verbs. One idea per
  sentence.
* Lead with the conclusion. When reporting a problem, first say what
  to do about it in one sentence; explain afterward.
* Do not use metaphors or idioms in technical statements. State the
  literal fact.
* Do not use invented or undefined jargon. Standard technical terms
  are fine; define any project-specific term where it first appears.
* Keep code comments short and to the point.

### Working style

* Build the simplest version that works first.
* Add features only after the current version is playable.
* Keep the game playable after every major change.
* Do not rewrite working systems unless there is a clear reason.
* Before making a major design decision, tell me the options and let
  me choose.
* Report results plainly.
* If something fails, show me the actual error message.
* Do not guess that something worked without testing it.
* Prefer simple code over unnecessary frameworks.
* Prioritize a reliable and fun classroom demo over ambitious
  features.
* If a nice-to-have feature risks breaking the game, leave it out.
* Keep all assets original or generated from simple shapes.
* Do not use copyrighted game assets.
* Keep the deployed game compatible with GitHub Pages.
* Do not create a server-side dependency for the deployed version.

## Features

### Must have

### 1. Core driving

The game must be a playable third-person arcade driving game.

The player controls one car using:
- WASD
- Arrow keys

The car should support:
- acceleration
- braking
- steering
- reverse
- collisions
- smooth movement

The camera should:
- stay behind the car
- follow smoothly
- rotate with the car
- show the road ahead

The first goal is to make driving feel good.


The race should have:

* one lap
* a visible start line
* a visible finish line
* a start countdown
* a race timer
* lap tracking
* finish detection
* restart capability

The countdown should display:

3

2

1

**BOILER UP!**

The player must be able to restart the race without refreshing the
browser.

### 2. Purdue campus world

The game should feel like a miniature playful Purdue campus rather
than a generic racetrack.

Create one compact looping race course.

The exact Purdue geography does not need to be perfect. The map can
compress distances and move buildings slightly if needed for better
gameplay.

The environment should still feel recognizable as Purdue University.

Include simple visual representations of:

* Purdue Memorial Union (PMU)
* France A. Córdova Recreational Sports Center (CoRec)
* Electrical Engineering Building (EE)
* MSEE Building
* Wilmeth Active Learning Center (WALC)
* Purdue Bell Tower
* Engineering Fountain
* Neil Armstrong Hall of Engineering
* Elliott Hall of Music
* Stewart Center
* Memorial Mall
* Purdue Mall
* Mackey Arena
* Ross-Ade Stadium
* University Hall
* John Purdue statue/grave area
* Slayter Hill

Not every building needs to sit directly beside the road.

Some buildings can be scenery visible around the campus.

The most prominent race landmarks should be:

* PMU
* WALC
* Bell Tower
* Engineering Fountain
* EE
* Armstrong Hall
* Mackey Arena
* Ross-Ade Stadium
* CoRec

Use short building labels where useful.

Someone familiar with Purdue should quickly recognize the campus.

### 3. Landmark appearance

Do not use photographs.

Build the campus using:

* simple low-poly 3D shapes in Three.js
* flat, untextured or lightly textured materials
* small textures drawn in code on a canvas, never image files
* text labels on signs and buildings
* original icons
* simple procedural decoration

The landmarks should be simplified but visually distinct.

Examples:

#### Bell Tower

Draw a tall tower with:

* clock
* pointed roof
* campus paths around it

#### Engineering Fountain

Draw:

* a recognizable fountain structure
* blue water
* simple animated water if easy

#### PMU

Draw:

* a large brick building
* windows
* entrance
* PMU label

#### WALC

Draw:

* a modern building
* glass and brick appearance
* WALC label

#### Electrical Engineering Building

Draw:

* a brick engineering building
* EE label
* nearby engineering-themed decoration

#### MSEE

Draw:

* another distinct engineering building
* MSEE label

#### Armstrong Hall

Draw:

* a large engineering building
* space-themed or moon-themed decoration
* Armstrong label

#### Mackey Arena

Draw:

* a rounded arena
* basketball-related details

#### Ross-Ade Stadium

Draw:

* an oval or stadium structure
* football field
* BOILER UP markings if appropriate

#### CoRec

Draw:

* a large modern recreation building
* CoRec label
* sports-related details

#### Memorial Mall and Purdue Mall

Add:

* trees
* grass
* paths
* benches
* campus-style landscaping

The buildings do not need architectural accuracy.

They need to be visually distinct and recognizable.

### 4. Track

The racetrack should be a curving loop through the Purdue campus.

Do not make it a simple oval.

The route should feel like the player is driving through different
parts of campus.

The course should pass near several major landmarks.

Suggested route:

* Start near PMU
* Memorial Mall
* WALC
* Bell Tower
* Engineering Fountain
* EE / MSEE area
* Armstrong Hall
* Mackey Arena
* Ross-Ade Stadium
* CoRec
* return toward central campus
* finish near PMU

This route does not need to match exact real-world streets.

Prioritize gameplay and recognizability.

The track should include:

* roads
* curves
* intersections
* sidewalks
* grass
* crosswalks
* campus paths
* construction areas

The player should clearly understand where to drive.

### 5. Race HUD

Display a clean arcade-style HUD.

Show:

* Lap 1/1
* Race time
* Current speed
* Current position if AI racers exist
* Current item if item boxes exist
* Small minimap

The minimap should show:

* racecourse shape
* player's approximate location
* AI racers if implemented
* major landmark markers if practical

The HUD should not cover too much of the game.

### 6. Purdue humor

Add short Purdue-related messages during the race.

Examples:

* BOILER UP!
* CONSTRUCTION AHEAD
* ECE ZONE
* +100 ENGINEERING XP
* FOUNTAIN RUN!
* MOON BOOST
* PURDUE PARKING HAS ENTERED THE CHAT
* Assignment successfully avoided.
* Your advisor wants one more experiment.
* LEGEND SAYS YOU WON'T GRADUATE
* Another construction project appeared.
* Deadline detected.
* Coffee acquired.

Use these sparingly.

Do not constantly cover the screen with messages.

### 7. Purdue-specific landmark events

Include a few simple interactions.

#### Bell Tower

When the player passes close to the Bell Tower, optionally display:

**LEGEND SAYS YOU WON'T GRADUATE**

#### Engineering Fountain

Driving through or close to the fountain area may trigger:

**FOUNTAIN RUN!**

Optionally give a small temporary speed boost.

#### EE Building

When the player enters the EE area, display:

**ECE ZONE**

Optionally add a short electric visual effect.

#### Armstrong Hall

Trigger:

**MOON BOOST**

Optionally provide a strong short acceleration boost.

#### Mackey Arena

A basketball may occasionally roll or bounce across the road.

If the player hits it, display:

**TECHNICAL FOUL**

#### Ross-Ade Stadium

Create a wider, faster portion of the course.

Display:

**BOILER UP!**

#### CoRec

A pickup near CoRec may provide a short energy boost.

Display:

**PROTEIN BOOST**

### 8. Finish screen

When the player finishes the race, show a large results screen.

Title:

# YOU SURVIVED PURDUE

Display:

* final race time
* finishing position if AI racers are implemented
* coffee collected
* construction zones survived
* assignments avoided
* humorous GPA Remaining value

Example:

Time: 01:07.42

Place: 1st

Coffee consumed: 4

Construction zones survived: 6

Assignments avoided: 12

GPA Remaining: 3.41

Include a clear:

**RACE AGAIN**

button.

## Nice to have

Only add these after the must-have game works reliably.

### 1. AI racers

Add two or three computer-controlled opponent karts.

They can follow predefined track waypoints.

They do not need advanced AI.

Implement basic:

* waypoint following
* steering
* acceleration
* position tracking

Show:

* 1st
* 2nd
* 3rd
* 4th

depending on race position.

### 2. Item boxes

Place several item boxes around the track.

Driving through one gives the player a random item.

Use the Space bar to activate the held item.

Possible items:

#### Coffee Boost

Temporarily increases speed.

#### Homework Attack

Slows the nearest opponent.

#### Construction Cone

Drops a cone behind the player.

A kart hitting it slows down.

#### Moon Boost

Provides a strong short speed boost.

#### ECE Overclock

Temporarily improves acceleration and top speed.

#### PMU Pizza

Quickly restores speed after a collision.

#### Mackey Basketball

Launches or rolls forward and can slow an opponent.

### 3. Purdue squirrel

Add an occasional squirrel crossing the road.

The squirrel should be funny and clearly visible.

Do not make it graphic or violent.

If the player nearly hits it, it can quickly run away.

Possible message:

**SQUIRREL DODGED**

### 4. Campus bus

Add a simple Purdue-style campus bus that periodically crosses one
intersection.

The player can:

* slow down
* stop
* drive around it

The bus should not make the race unfair.

### 5. Construction zones

Add orange cones and road barriers.

At least one section should visually look like campus construction.

Possible message:

**PURDUE CONSTRUCTION**

or:

**ROUTE CHANGED AGAIN**

If practical, slightly change cone locations when restarting a race.

### 6. Students near WALC

Add simple pedestrian-style figures near WALC.

They can cross a sidewalk or crosswalk.

They should not require advanced animation.

### 7. Sound

If easy to implement, use the Web Audio API to generate original
simple arcade sounds for:

* countdown
* race start
* collision
* item pickup
* boost
* finish

Do not use copyrighted music or sound effects.

The game must still work if audio is unavailable.

### 8. Visual effects

If time allows, add:

* boost particles
* tire marks
* collision particles
* kart shadows
* animated item boxes
* moving fountain water
* simple crowd details
* trees
* landscaping
* road markings
* campus signs
* animated flags
* subtle camera shake during strong boosts

Do not let visual effects reduce game performance.


## Look and Feel

The game should no longer be a top-down racing map.

The game should use a third-person chase-camera perspective, with the
camera following behind and slightly above the car.

The visual feeling should be similar to a lightweight arcade driving
game. It should feel energetic and immersive, like a small stylized
Need-for-Speed-inspired campus racer.

The Purdue campus should feel like a miniature 3D world rather than a
flat diagram.

The environment should include:

- roads with curves
- lane markings
- sidewalks
- curbs
- trees
- grass variation
- plazas
- campus paths
- signs
- fountains
- stadium structures
- building masses
- shadows
- decorative campus details

Landmarks should be simplified but recognizable.
The environment should feel full and visually interesting.

Use a stylized low-poly 3D look.
Do not aim for photorealism.
Aim for a polished game-like appearance.

## Start Screen

The game should begin with a polished title screen.

Display:

# BOILERMAKER KART

## Campus Rush

Tagline:

**Survive Purdue. Win the semester.**

Show:

**PRESS SPACE TO RACE**

Also show controls:

* WASD or Arrow Keys — Drive
* Space — Use item

If items are not implemented yet, hide the item control.

The start screen should make the project feel like a real small game.

## Platform

Build this as a static browser-based game using:

- HTML
- CSS
- JavaScript
- Three.js for lightweight 3D rendering

Python may be used only for local development hosting.

The deployed game must work entirely in the browser and be compatible
with GitHub Pages.

Do not require a backend, database, or server-side rendering.

Use simple original 3D geometry and lightweight materials.
Avoid heavyweight dependencies unless clearly necessary.

### Local development

The game should run locally on Windows, Mac, and Linux.

Include a small Python local server if useful.

A preferred command is:

```bash
python server.py
```

or:

```bash
python -m http.server 8000
```

The user should then be able to open the local URL in Chrome,
Firefox, or Edge.

### GitHub Pages deployment

The final game must be directly compatible with GitHub Pages.

The repository should have:

```text
index.html
```

at the publishing root.

Use relative file paths.

Good example:

```html
<script src="./game.js"></script>
```

Avoid paths that assume the site is hosted at the root of a domain.

For example, avoid unnecessary paths like:

```html
<script src="/game.js"></script>
```

because the game may be hosted at:

```text
https://USERNAME.github.io/boilermaker-kart/
```

All game assets must work from this kind of project URL.

The public version must not depend on Python.

Python is only for local development.

The deployed version should work as:

```text
GitHub Pages
    ↓
index.html
    ↓
CSS + JavaScript modules + Three.js + WebGL
    ↓
Playable game
```

Keep the entire deployed game static.

If appropriate, add an empty:

```text
.nojekyll
```

file.

## Suggested Repository Structure

Use a simple project structure such as:

```text
boilermaker-kart/
│
├── CLAUDE.md
├── thingy-prompt.md
├── index.html
├── style.css
├── game.js          main loop, input, chase camera, HUD
├── track.js         road loop and road meshes
├── world.js         terrain, sky, lights, campus scenery
├── car.js           car shape and driving physics
├── server.py
├── .nojekyll
│
└── vendor/          Three.js, kept in the repository
```

Do not create unnecessary folders or files.

If the project remains simpler with fewer files, that is acceptable.

Keep Three.js in the repository rather than loading it from a CDN.
The game must work with no outside network requests.

## Claude Code Instructions

This project will be developed using Claude Code.

The repository root should contain a `CLAUDE.md` file.

The `CLAUDE.md` file should instruct Claude Code to read:

```text
@thingy-prompt.md
```

before making implementation decisions.

The prompt file is the source of truth for the game design.

When the design changes, update `thingy-prompt.md` so that it reflects
the current final version of the project.

Do not treat the initial implementation as permanent if I later change
the specification.

## Build Order

Build the project incrementally.

Do not attempt every feature at once.

An earlier top-down 2D version was built and then replaced. The
versions below are the current plan.

### Version A — 3D driving prototype (done)

First implement only:

1. HTML page and a WebGL canvas
2. Third-person chase camera with smoothing
3. One drivable car
4. WASD and arrow controls
5. Acceleration, braking, reverse, steering
6. Grip limit, so corners need braking
7. Handbrake slide
8. One closed road loop with curves
9. Terrain with gentle hills
10. Sky and fog
11. Sidewalks, curbs, lane markings, crosswalks
12. Trees, bushes, lamp posts, generic campus buildings
13. Boundary collision at the edge of the map
14. Speed readout
15. Reset to the start

The first goal is simple:

**I must be able to drive a car through a stylized world in a
third-person view and have it feel good.**

After Version A works, stop and let me test it.

Do not start Version B until Version A works reliably.

### Version B — Purdue campus

After Version A works, add:

1. PMU
2. WALC
3. Bell Tower
4. Engineering Fountain
5. EE
6. MSEE
7. Armstrong Hall
8. Mackey Arena
9. Ross-Ade Stadium
10. CoRec
11. Elliott Hall
12. Stewart Center
13. University Hall
14. Memorial Mall
15. Purdue Mall
16. John Purdue area
17. Slayter Hill
18. Building labels and campus signs
19. Better roadsides and landscaping
20. Plazas, parking lots, campus paths

Place landmarks so the driver actually sees them. A landmark right
beside the road passes by too fast. Landmarks set back from the road,
or on the outside of a bend, stay in view while approaching.

The game must remain fully playable.

After Version B works, stop and let me test it.

### Version C — Race and polish

After Version B works, add:

1. Start countdown
2. Lap detection and finish line
3. Race timer
4. Finish screen
5. Restart
6. Full HUD and minimap
7. Purdue signage and humour messages
8. Optional AI racers and race position
9. Optional item boxes
10. Sound effects
11. Boost particles, tyre marks, fountain animation

Do not sacrifice stability for Version C features.

## Testing

After each major version:

* Run the game.
* Check the browser console for JavaScript errors.
* Verify keyboard controls.
* Verify the player can complete a lap.
* Verify restart works.
* Verify the game still works after refreshing.
* Verify asset paths work through a local web server.
* Verify no feature depends on an absolute localhost path.

Before considering the project ready for deployment:

* Check that `index.html` loads correctly.
* Check that all CSS and JavaScript paths are relative.
* Check that all images and sounds use relative paths.
* Check that no backend is required.
* Check that the game can work from a GitHub Pages project URL.

Do not say the project is working unless these checks succeed.

## GitHub Pages Goal

The final repository will be pushed to GitHub.

The intended public URL will have a form similar to:

```text
https://alfaj10408.github.io/boilermaker-kart/
```

The game should open immediately from that URL.

A visitor should not need:

* a GitHub account
* Python
* installation
* terminal commands

They should simply open the link and play.

## Scope Control

This is a small Lab 1 project.

Do not overengineer it.

The most important priorities are:

1. Game launches reliably.
2. Driving feels good.
3. Player can complete the race.
4. Purdue campus is recognizable.
5. Game is fun to show in class.
6. GitHub Pages version works.
7. AI racers work.
8. Items work.
9. Extra polish.

If time becomes limited, keep the earlier priorities and drop lower
priority features.

A polished small game is better than a large broken game.

## What Done Looks Like

The Thingy is finished when I can open a public GitHub Pages link,
press Space, drive a kart around a recognizable miniature Purdue
campus, pass major Purdue landmarks, complete one race, see my result,
and immediately race again.

The game should be reliable enough for a short live classroom demo.

Someone familiar with Purdue should recognize several campus
locations without needing me to explain what they are.

The project should also remain easy to run locally using a simple
Python local server.

## Reflection

Leave this section empty while I build.

I will fill it in after the classroom demo and before submitting this
Markdown file on Brightspace.

### A) Was this fun? Why or why not?

Yes, it was fun. I was able to turn a simple idea into a working game using AI.

### B) What did I learn?

I learnt making stuff with prompt. I also learned that building with AI is an iterative process, where I need to test the result, explain what I want changed, refine the prompt.

### C) What would I do differently?

I would start with a clearer visual and technical plan before asking the AI to build the first version. This would help avoid major design changes later and make the development process faster.


Link to use: https://alfaj10408.github.io/boilermaker-kart/gr