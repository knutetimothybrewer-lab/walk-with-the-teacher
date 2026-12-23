'use strict';
// Shared figure registry (public: no answers here). Marker ids are neutral (m1..m5); which structure each marker
// points at lives only in the private answer key. The text descriptions describe SHAPES and POSITIONS only: they must never
// name a structure that is one of the labels (the builder and tests/unit/content.test.js fail if they do). Coordinates are in the SVG's own viewBox units.
module.exports = {
  'female-repro': {
    src: 'assets/fig-female-repro.svg', w: 420, h: 380,
    alt: 'Simplified front-view diagram of the female reproductive system with five numbered markers.',
    desc: 'A simplified front view, partly cut open. In the center is a pear-shaped organ with thick muscular walls and a narrow neck at its lower end. A curved tube leaves each upper corner of that organ and ends in a fringe beside a small, almond-shaped organ on each side. Below the narrow neck, a tube with ridged walls leads downward. Marker 1 is above the pear-shaped organ. Marker 2 is beside the almond-shaped organ on the right side of the picture. Marker 3 is beside the tube that leads downward. Marker 4 is at the upper left, near one of the curved tubes. Marker 5 is beside the narrow neck.',
    markers: [
      { id: 'm1', n: 1, x: 210, y: 52 },
      { id: 'm2', n: 2, x: 375, y: 212 },
      { id: 'm3', n: 3, x: 268, y: 314 },
      { id: 'm4', n: 4, x: 44, y: 84 },
      { id: 'm5', n: 5, x: 268, y: 236 }
    ]
  },
  'male-repro': {
    src: 'assets/fig-male-repro.svg', w: 420, h: 380,
    alt: 'Simplified side-view cross-section of the male reproductive system with five numbered markers.',
    desc: 'A simplified side-view cross-section of the lower body, facing left. A rounded sac sits behind the pubic bone. Below it is a small, round gland. A narrow tube runs from the sac down through the round gland, then curves forward and along the length of the long outer organ to its tip. In the pouch below, a large oval organ has a coiled tube resting along its back. A second narrow tube rises from the coiled tube, passes over the pubic bone, loops over and behind the sac, and joins the first tube at the round gland. A small gland behind the sac is not marked. The rectum and lower spine are shown faintly at the back and are not marked. Marker 1 is at the lower left, with a line to the large oval organ. Marker 2 is at the lower right, with a line to the coiled tube. Marker 3 is at the upper right, with a line to the second narrow tube where it loops over the sac. Marker 4 is at the middle right, with a line to the small round gland. Marker 5 is at the middle left, with a line to the tube inside the long outer organ.',
    markers: [
      { id: 'm1', n: 1, x: 40, y: 310 },
      { id: 'm2', n: 2, x: 385, y: 318 },
      { id: 'm3', n: 3, x: 385, y: 54 },
      { id: 'm4', n: 4, x: 385, y: 176 },
      { id: 'm5', n: 5, x: 36, y: 176 }
    ]
  }
};
