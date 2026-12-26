// Stage geometry, in 640x360 game pixels. Everything fits on one fixed screen.
export const W = 640,
  H = 360;
export const STAGES = {
  golgotha: {
    floor: [
      [78, 116],
      [194, 76],
      [270, 100],
      [370, 76],
      [446, 116],
    ].map(([x, w], i) => ({ x, w, y: 292, h: 80, can: i === 1 || i === 3 || i === 2 })),
    plats: [
      { x: 112, w: 92, y: 236 },
      { x: 436, w: 92, y: 236 },
      { x: 262, w: 116, y: 186 },
    ],
    props: [
      ['jar', 100],
      ['skull', 236],
      ['barrel', 320],
      ['crate', 408],
      ['jar', 530],
      ['jar', 150, 236],
      ['jar', 490, 236],
      ['skull', 300, 186],
    ],
  },
  temple: {
    floor: [{ x: 66, w: 508, y: 294, h: 80 }],
    plats: [
      { x: 84, w: 92, y: 222 },
      { x: 464, w: 92, y: 222 },
      { x: 250, w: 140, y: 178 },
    ],
    props: [
      ['table', 214],
      ['table', 320],
      ['table', 426],
      ['urn', 96],
      ['urn', 544],
      ['cage', 150],
      ['cage', 490],
      ['urn', 110, 222],
      ['urn', 530, 222],
      ['jar', 280, 178],
      ['jar', 360, 178],
    ],
  },
  manger: {
    floor: [{ x: 62, w: 516, y: 294, h: 80 }],
    plats: [
      { x: 100, w: 126, y: 236 },
      { x: 414, w: 126, y: 236 },
      { x: 246, w: 148, y: 182 },
    ],
    props: [
      ['hay', 128],
      ['bucket', 212],
      ['barrel', 410],
      ['hay', 512],
      ['jar', 150, 236],
      ['crate', 486, 236],
      ['bucket', 320, 182],
      ['jar', 280, 182],
    ],
  },
};
