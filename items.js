// Each item is [name, [x, y, radius], ...] on the 1344 x 756 picture. Extra circles are other matches.
const GROUPS = [
  { icon: '🐾', name: 'Beach Critters & Pets', items: [
    ['Brown dog', [1122, 599, 21]],
    ['Dalmatian dog', [1033, 527, 15]],
    ['Red crab', [1194, 508, 11], [946, 386, 10]],
    ['Sea turtle', [1274, 342, 19]],
    ['Starfish', [978, 573, 9], [976, 612, 9], [998, 628, 9]],
  ]},
  { icon: '🍦', name: 'Snacks & Treats', items: [
    ['Couple eating under the big umbrella', [212, 638, 24]],
    ['Hot dog', [204, 444, 21], [772, 519, 22]],
    ['Yellow food truck', [86, 370, 26]],
    ['Candy stand with a red striped awning', [434, 342, 27]],
    ['Snack cart with a red striped awning', [952, 672, 24]],
  ]},
  { icon: '🚲', name: 'Wheels & Water Gear', items: [
    ['Red bicycle', [560, 609, 24]],
    ['Green kayak', [1200, 424, 32]],
    ['Yellow surfboard', [1328, 541, 24], [927, 236, 14], [1180, 303, 13]],
    ['Blue inflatable flamingo float', [1283, 545, 27]],
    ['Sailboat with a striped sail', [1285, 55, 32]],
  ]},
  { icon: '🏖️', name: 'Beach & Toy Finds', items: [
    ['Tiny yellow rubber duck', [940, 601, 11]],
    ['Red heart shaped balloon', [645, 585, 13]],
    ['Blue bucket', [846, 547, 13], [1065, 350, 11]],
    ['Pink seashell', [1182, 546, 9], [857, 312, 9]],
    ['Sandcastle', [1210, 465, 24]],
  ]},
  { icon: '🕶️', name: 'Lost & Found', items: [
    ['Dog bone', [1080, 606, 11]],
    ['Beach ball', [432, 86, 10]],
    ['Empty blue lounge chair', [1049, 575, 19]],
    ['Blue trash can', [638, 679, 13], [1160, 739, 13]],
    ['Green and white umbrella', [808, 296, 19]],
  ]},
];
