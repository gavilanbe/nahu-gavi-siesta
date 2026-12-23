// Las cifras, dichas. En este juego nadie habla con números: ni los relojes
const U = ' uno dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciséis diecisiete dieciocho diecinueve veinte veintiuno veintidós veintitrés veinticuatro veinticinco veintiséis veintisiete veintiocho veintinueve'.split(' '), D = ' diez veinte treinta cuarenta cincuenta sesenta setenta ochenta noventa'.split(' ');
export const letras = (k, fem) => { if (k >= 200) return 'un montón'; if (k >= 100) return k === 100 ? 'cien' : 'ciento ' + letras(k - 100, fem); const t = k < 30 ? U[k] || 'cero' : D[Math.floor(k / 10)] + (k % 10 ? ' y ' + U[k % 10] : ''); return fem ? t.replace(/uno$/, 'una') : t; };
export const mayus = t => t[0].toUpperCase() + t.slice(1);
