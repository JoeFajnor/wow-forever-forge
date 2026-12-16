import { expect, test } from 'bun:test';
import * as THREE from 'three';
import { pointAhead, type PlaceWorld } from '../src/editor/placeAhead';

const NORTH = new THREE.Vector3(0, 0, -1);
const at = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Terrain of the given height, and a building with an optional floor and a wall facing south. */
function world(terrain: (x: number, z: number) => number | null, building: { floor?: number; wallZ?: number } = {}): PlaceWorld {
	return {
		terrain,
		cast: (from, d, far) => {
			const hits: number[] = [];
			if (building.wallZ !== undefined && d.z < 0) hits.push((building.wallZ - from.z) / d.z);
			if (building.floor !== undefined && d.y < 0) hits.push((building.floor - from.y) / d.y);
			const near = hits.filter((t) => t >= 0 && t <= far);
			return near.length ? Math.min(...near) : null;
		},
		floor: (x, z, top) => {
			const floors = [terrain(x, z), building.floor ?? null].filter((y): y is number => y !== null && y <= top);
			return floors.length ? Math.max(...floors) : null;
		},
	};
}

function near(p: THREE.Vector3, x: number, y: number, z: number): void {
	expect(p.x).toBeCloseTo(x, 5);
	expect(p.y).toBeCloseTo(y, 5);
	expect(p.z).toBeCloseTo(z, 5);
}

test('lands five yards ahead, set down on the terrain', () => {
	near(pointAhead(at(10, 30, 10), NORTH, world(() => 2)), 10, 2, 5);
});

test('in a cave it lands on the cave floor, not on the terrain overhead', () => {
	near(pointAhead(at(10, -17, 10), NORTH, world(() => 0, { floor: -20 })), 10, -20, 5);
});

test('stops short of a wall', () => {
	near(pointAhead(at(10, -17, 10), NORTH, world(() => 0, { floor: -20, wallZ: 7 })), 10, -20, 7.5);
	// Pressed against the wall it stays at the camera instead of going behind it.
	near(pointAhead(at(10, -17, 7.2), NORTH, world(() => 0, { floor: -20, wallZ: 7 })), 10, -20, 7.2);
});

test('looking down lands where the view meets the floor', () => {
	near(pointAhead(at(10, -17, 10), at(0, -1, 0), world(() => 0, { floor: -20 })), 10, -20, 10);
});

test('looking down at the terrain never goes under it into a cave below', () => {
	const p = pointAhead(at(10, 2, 10), at(0, -1, -1), world(() => 0, { floor: -20 }));
	expect(p.y).toBeCloseTo(0, 5);
	// A hillside rising ahead: on the slope, in front of where the view meets it.
	const slope = (_x: number, z: number) => (10 - z) * 2;
	const s = pointAhead(at(10, 2, 10), NORTH, world(slope));
	expect(s.z).toBeGreaterThan(9);
	expect(s.y).toBeCloseTo(slope(s.x, s.z), 5);
});

test('level with the camera where there is no floor', () => {
	near(pointAhead(at(10, 30, 10), NORTH, world(() => null)), 10, 30, 5);
});

test('grid snap rounds the spot and follows the ground there', () => {
	const slope = (x: number) => x * 3;
	near(pointAhead(at(11.5, 34.6, 10.4), NORTH, world(slope), 5), 10, 30, 5);
	// Snapped uphill, above the spot's own height.
	near(pointAhead(at(12.6, 37.9, 10), NORTH, world(slope), 5), 15, 45, 5);
});
