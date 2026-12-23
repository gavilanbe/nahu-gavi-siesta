const e = G.lvl.ents.filter(e => e.m === 'moka').map(e => e.p.map(v => +v.toFixed(1))); console.log('mokas', JSON.stringify(e));
