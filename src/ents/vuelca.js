// inclinación hacia un rumbo del mundo, vista desde un cuerpo girado yaw
const { sin, cos } = Math;
export const vuelca = (yaw, x, z, k) => { const c = cos(yaw), s = sin(yaw); return [(x * s + z * c) * k, -(x * c - z * s) * k]; };
