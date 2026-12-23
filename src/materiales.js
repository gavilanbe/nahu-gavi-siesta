// Cómo responde cada textura a la luz: [pulido, relieve, variación a gran escala, pelusa (o, en negativo, hoja a contraluz; .02: roca de monte, con barrigas y vetas grandes)]
export const MAT = {
  white: [0, 0, 0, 0], grass: [0, .50, .40, 0], grass2: [0, .50, .40, 0], dirt: [.05, 1.0, .5, 0], rock: [.06, .92, .42, .02], rock2: [.12, .95, .40, .02], mossrock: [.08, 1.0, .34, .02], sand: [.10, .8, .45, 0], shellsand: [.12, .8, .4, 0], soil: [.05, 1.1, .4, 0], wheat: [.05, 1.0, .4, 0],
  bark: [.03, 1.4, .3, 0], planks: [.14, 1.0, .25, 0], sign: [.10, .9, 0, 0], thatch: [.04, 1.2, .3, 0], tiles: [.22, 1.2, .3, 0], cobble: [.16, 1.2, .4, 0], bricks: [.12, 1.2, .3, 0], plaster: [.03, .7, .45, 0], wicker: [.12, 1.2, 0, 0],
  leaves: [.10, 1.0, .3, -.6], hedge: [.10, 1.0, .3, -.5], leafcut: [.08, .9, 0, -.7], fringe: [.05, .6, 0, -.6], tuft: [.05, .5, 0, -.8], flowers: [0, .5, 0, -.6], poppy: [0, .5, 0, -.8], lavender: [0, .6, 0, -.5], wheatcut: [.05, .6, 0, -.7], reed: [.08, .5, 0, -.6], vine: [.08, .8, 0, -.5], palmleaf: [.14, .8, 0, -.7], maiz: [.08, .8, 0, -.6], girasol: [0, .6, 0, -.5], alga: [.15, .6, 0, -.6], cabbage: [.20, .9, 0, -.4], petal: [.06, .4, 0, -.5],
  water: [0, 1, 0, 0], foam: [0, 0, 0, 0], fall: [0, .5, 0, 0], coffee: [.5, .7, 0, 0],
  plaid: [0, .6, .15, .45], aguayo: [0, .9, 0, .45], dots: [0, .4, 0, .4], stripes: [0, .6, .1, .4], moons: [0, .5, 0, .45], knit: [0, 1.4, 0, .8], shell: [0, 1.3, 0, .7], pillow: [.02, .7, .2, .5], sheet: [.03, .9, .3, .45], towel: [0, .9, 0, .8], carpet: [0, .8, 0, .6], sock: [0, 1.0, 0, .6], vichy: [0, .7, .15, .4], costura: [0, 1.0, 0, .4], stitch: [0, .8, 0, .3], tie: [.10, .3, 0, .4], mask: [.16, .3, 0, .4],
  boatine: [.30, 1.5, 0, .5], barbas: [.04, .7, 0, .7], pechera: [.03, .6, 0, .7], fieltro: [0, .8, .1, .8], petalo: [0, .3, 0, -.5],
  spots: [.03, .35, 0, .75], bars: [.02, .5, 0, .6], feathers: [.14, 1.0, 0, .5], wool: [0, 1.4, 0, 1.0], fur: [.03, .7, 0, .85],
  enamel: [.75, .5, .15, 0], rust: [.35, 1.1, .3, 0], brass: [.95, .4, 0, 0], glass: [.95, 0, 0, 0], clock: [.45, .4, 0, 0], radio: [.30, .9, 0, 0], tilefloor: [.60, .8, .15, 0], rope: [.05, 1.3, 0, .2], rings: [.10, .9, 0, 0], seeds: [.18, 1.2, 0, 0], hay: [.04, 1.2, .3, 0], sucker: [.45, 1.0, 0, 0], net: [.05, .9, 0, 0], papel: [.05, .5, .15, 0], poros: [.10, 1.3, 0, 0], engrane: [.8, .8, 0, 0], libros: [.15, .7, 0, 0],
};
// lo que se quita de en medio cuando le tapa el dúo a la cámara
export const TAPA = ['bark', 'leaves', 'hedge', 'hay', 'thatch', 'wicker', 'cabbage', 'petal', 'seeds'];
