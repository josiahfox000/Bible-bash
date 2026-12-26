// The twelve. Shared by the TV and the phones. `color` is the name-tag / player color.
export const ROSTER = [
  { id: 'peter', name: 'PETER', title: 'THE ROCK', color: '#4f9bff' },
  { id: 'andrew', name: 'ANDREW', title: 'FISHER OF MEN', color: '#35d6c4' },
  { id: 'james', name: 'JAMES', title: 'SON OF THUNDER', color: '#ffe14a' },
  { id: 'john', name: 'JOHN', title: 'THE BELOVED', color: '#ff7ab8' },
  { id: 'philip', name: 'PHILIP', title: 'THE BREAD GUY', color: '#ffab52' },
  { id: 'bart', name: 'BARTHOLOMEW', title: 'NO DECEIT', color: '#7ee05a' },
  { id: 'matthew', name: 'MATTHEW', title: 'THE TAX MAN', color: '#c08bff' },
  { id: 'thomas', name: 'THOMAS', title: 'THE DOUBTER', color: '#c9d2e0' },
  { id: 'less', name: 'JAMES JR', title: 'THE LESS', color: '#ff8f6b' },
  { id: 'thad', name: 'THADDAEUS', title: 'BIG HEART', color: '#5ce08f' },
  { id: 'simon', name: 'SIMON', title: 'THE ZEALOT', color: '#ff4b3e' },
  { id: 'judas', name: 'JUDAS', title: 'THE BAG MAN', color: '#a9b04a' },
];
export const IDS = ROSTER.map((r) => r.id);
// the other side, in team mode
export const FOES = ['phil1', 'phil2', 'phil3'].map((id) => ({ id, name: 'PHILISTINE', title: 'OF GATH', color: '#e0483a' }));
export const byId = Object.fromEntries([...ROSTER, ...FOES].map((r) => [r.id, r]));
export const MAPS = [
  { id: 'golgotha', name: 'GOLGOTHA', color: '#c0563f' },
  { id: 'temple', name: 'THE TEMPLE', color: '#e8b64c' },
  { id: 'manger', name: 'THE MANGER', color: '#5b8be0' },
  { id: 'redsea', name: 'THE RED SEA', color: '#2fa8d8' },
  { id: 'babel', name: 'TOWER OF BABEL', color: '#d89a5a' },
  { id: 'whale', name: 'THE WHALE', color: '#d8607a' },
  { id: 'den', name: "LIONS' DEN", color: '#d8a040' },
  { id: 'furnace', name: 'FIERY FURNACE', color: '#ff6a20' },
  { id: 'tomb', name: 'THE TOMB', color: '#f0c890' },
  { id: 'eden', name: 'GARDEN OF EDEN', color: '#5cc04a' },
  { id: 'dagon', name: 'TEMPLE OF DAGON', color: '#b06ae0' },
  { id: 'leviathan', name: 'LEVIATHAN', color: '#2ab0a0' },
];
