// Each item is [name, [x, y, radius], ...] on the 1344 x 756 picture. Extra circles are other matches.
const GROUPS = [
  { icon: '🐾', name: 'Beach Critters & Pets', items: [
    ['Golden retriever wearing dark sunglasses', [1122, 599, 26]],
    ['Dalmatian dog', [1033, 527, 19]],
    ['Red crab', [1194, 508, 14], [946, 386, 12]],
    ['Sea turtle', [1274, 342, 24]],
    ['Starfish', [978, 573, 11], [976, 612, 11], [998, 628, 11]],
  ]},
  { icon: '🍦', name: 'Snacks & Treats', items: [
    ['Couple eating tacos together', [211, 632, 30]],
    ['Dropped triple scoop ice cream cone', [752, 668, 16]],
    ['Spilled bucket of popcorn', [418, 413, 16]],
    ['Giant slice of watermelon', [868, 486, 14]],
    ['Steaming hot dog', [204, 444, 26], [772, 519, 28]],
  ]},
  { icon: '🚲', name: 'Wheels & Water Gear', items: [
    ['Red bicycle', [560, 609, 30]],
    ['Green kayak', [1200, 424, 40]],
    ['Yellow surfboard', [1328, 541, 30], [927, 236, 18], [1180, 303, 16]],
    ['Blue inflatable flamingo float', [1283, 545, 34]],
    ['Sailboat with a striped sail', [1285, 55, 40]],
  ]},
  { icon: '🏖️', name: 'Beach & Toy Finds', items: [
    ['Tiny yellow rubber duck', [940, 601, 14]],
    ['Red heart shaped balloon', [645, 585, 16]],
    ['Blue bucket and spade', [846, 547, 16], [1065, 350, 14], [1225, 509, 14]],
    ['Pink seashell', [1182, 546, 11], [857, 312, 11]],
    ['Scuba diver wearing flippers', [1296, 268, 20]],
  ]},
  { icon: '🕶️', name: 'Lost & Found', items: [
    ['Single lost flip flop', [990, 548, 13]],
    ['Pair of oversized sunglasses', [500, 313, 17]],
    ['Retro boombox radio', [151, 82, 18]],
    ['Camera on a tripod', [398, 78, 18]],
    ['Pineapple drink with a straw', [1064, 449, 16]],
  ]},
];
