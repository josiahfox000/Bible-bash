// Pure touch math for the controller, kept apart from the page so it can be tested.
// Where the stick centers itself for a thumb landing at x,y: far enough from the left edge that left is reachable, and from the bottom without reading as down.
export const stickOrigin = (x, y, zone) => ({ x: Math.max(x, zone.left + 40), y: Math.min(y, zone.bottom - 30) });
// Which round button a thumb means. `slack` is how many radii out still counts.
export const nearest = (x, y, buttons, slack) => {
  let hit = null,
    best = slack;
  for (const b of buttons) {
    const d = Math.hypot(x - b.x, y - b.y) / b.r;
    if (d <= best) {
      best = d;
      hit = b.k;
    }
  }
  return hit;
};
// Full means nobody new can get in: the TV only gives away seats of people who left.
export const roomFull = (players, max) => players.length >= max && players.every((p) => p.on);
