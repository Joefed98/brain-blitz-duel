const rz = (a, [x, y, z]) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), z], add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k);

const DEG = Math.PI / 180, GA = [-17 * DEG, 0, 7 * DEG], GP = [0.02, 1.62, 7.2], GS = 0.9;
export const gunAt = ([x, y, z]) => { x *= GS; y *= GS; z *= GS; const c = Math.cos(GA[0]), s = Math.sin(GA[0]), Y = y * c - z * s, Z = y * s + z * c; return add(GP, rz(GA[2], [x, Y, Z])); };
