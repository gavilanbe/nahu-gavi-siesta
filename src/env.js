// Atmósfera de cada nivel
import { v3 } from './math.js';
export const ENV = {
  modorra: { fogc: [.80, .88, .90], fog: [55, 230, .82], sun: v3.norm([.62, .60, .50]), sunc: [.62, .52, .34], amb: [.66, .70, .82], ambg: [.50, .44, .40], rim: [.20, .18, .12], top: [.13, .42, .86], mid: [.40, .72, .96], hor: [.93, .93, .82], low: [.70, .82, .86], cloud: [1.0, .98, .94], clouds: 1, stars: 0, night: 0, sat: 1.10, con: 1.04, tone: [1.02, 1, .97] },
  huerta: { fogc: [.98, .90, .80], fog: [70, 330, .80], sun: v3.norm([.60, .50, .55]), sunc: [.66, .50, .28], amb: [.68, .68, .78], ambg: [.56, .46, .36], rim: [.24, .19, .10], top: [.16, .46, .86], mid: [.50, .78, .95], hor: [1.0, .92, .74], low: [.92, .84, .88], cloud: [1.0, .97, .90], clouds: 1, stars: 0, night: 0, sat: 1.12, con: 1.04, tone: [1.04, 1, .94], sky: { hills: [['#fff6ec', '#f3d9d6', 46, 7, 1], ['#ffffff', '#ffe9cf', 30, 11, 1]], clouds: 18, seed: 9 } },
};
