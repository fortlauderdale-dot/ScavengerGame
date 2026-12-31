// Each item is [name, [x, y, radius], ...] on a 1344 x 756 grid over the picture. Extra circles are other matches.
const GROUPS = [
  { icon: '🐾', name: 'Beach Critters & Pets', items: [
    ['Red crab pinching a beach towel', [785, 637, 13]],
    ['Sea turtle near the shoreline', [1166, 262, 20]],
  ]},
  { icon: '🍦', name: 'Boardwalk Snacks & Treats', items: [
    ['Couple eating tacos together', [241, 677, 22], [71, 467, 18], [300, 645, 18]],
    ['Dropped triple-scoop ice cream cone on the ground', [328, 710, 11]],
  ]},
  { icon: '🚲', name: 'Wheels & Water Gear', items: [
    ['Red bicycle parked near a stand', [601, 447, 18], [484, 688, 16]],
    ['Yellow surfboard', [984, 33, 18], [1311, 694, 16]],
    ['Sailboat with a striped sail', [1298, 27, 30], [1310, 147, 30]],
  ]},
  { icon: '🏖️', name: 'Beach & Toy Finds', items: [
    ['Tiny yellow rubber duck on the ground', [696, 655, 10]],
    ['Red heart-shaped balloon', [637, 170, 12], [456, 422, 12]],
  ]},
  { icon: '🕶️', name: 'Lost & Found Personal Items', items: [
    ['Single lost flip-flop', [812, 232, 9]],
  ]},
  { icon: '❤️', name: 'Family', items: [
    ['Falafel (Tabby Cat)', [357, 734, 20], [178, 650, 18]],
    ['You, Your Wife & Ella', [605, 372, 30]],
    ['Nala', [937, 535, 22]],
    ['Eevee', [176, 247, 14]],
  ]},
];
