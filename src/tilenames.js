// Orden de las capas de textura. Las capas a partir de EYES se pintan en marcha (ojos de cada personaje).
export const NAMES = ['white','grass','grass2','dirt','rock','rock2','sand','soil','wheat','bark','planks','thatch','tiles','cobble','bricks','plaster',
  'wicker','leaves','leafcut','fringe','tuft','flowers','wheatcut','water','foam','fall','plaid','dots','stripes','knit','pillow','spots',
  'bars','feathers','wool','shell','fur','enamel','rust','brass','glass','puff','blob','smoke','drop','feather','leaf','zeta',
  'hit','wave','sign','hay','rings','seeds','petal','cabbage','aguayo','sheet','rope','clock','coffee','moons','stitch','hedge',
  'vine','lavender','poppy','cloud','reed','net','tilefloor','carpet','sucker','mossrock','palmleaf','towel','radio','shellsand','lightray','sock','mask','tie',
  'vichy','costura','maiz','girasol','burbuja','alga','papel','poros','estrella','engrane','libros','nota',
  'ruido','polvo','algodon','garra','huella','onda','chispa','impacto','cascara','retal','raya','pelusa','impacto2','boton','hilo','espiral','descosido','ala','tajo','chorro','halo',
  'boatine','barbas','pechera','petalo','fieltro','cromo','paja','loza','melena','trenza','colcha'];
// detrás van las caras que se pintan en marcha y, después, la letra. Los códigos 250 y 251 son «los ojos y la boca de quien se dibuja»
export const EYE_LAYERS = 84, FONT0 = NAMES.length + EYE_LAYERS;
