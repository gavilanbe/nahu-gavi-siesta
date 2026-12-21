// Atmósfera de cada nivel
import { v3 } from './math.js';
export const ENV = {
  modorra: { fogc: [.80, .88, .90], fog: [55, 230, .82], sun: v3.norm([.62, .60, .50]), sunc: [.62, .52, .34], amb: [.66, .70, .82], ambg: [.50, .44, .40], rim: [.20, .18, .12], top: [.13, .42, .86], mid: [.40, .72, .96], hor: [.93, .93, .82], low: [.70, .82, .86], cloud: [1.0, .98, .94], clouds: 1, stars: 0, night: 0, sat: 1.10, con: 1.04, tone: [1.02, 1, .97] },
};
