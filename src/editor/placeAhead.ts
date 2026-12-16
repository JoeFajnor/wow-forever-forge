import * as THREE from 'three';

/** How far in front of the camera Cmd+V puts things (yards). */
const AHEAD = 5;
/** Kept between the spot and a wall, floor or hillside in the way (yards). */
const CLEARANCE = 0.5;
/** Step for finding where the view meets the terrain (yards). */
const STEP = 0.25;
/** How much higher the floor may be once grid snap has moved the spot (yards). */
const SNAP_RISE = 1.5;

/** What's around the camera, as placing in front of it needs to know it. */
export interface PlaceWorld {
	/** Terrain height; null over holes and off the scene. */
	terrain(x: number, z: number): number | null;
	/** Distance to the nearest building or solid doodad along a ray, within far; null for none. */
	cast(from: THREE.Vector3, direction: THREE.Vector3, far: number): number | null;
	/** The highest floor over a point no higher than top; null for none. */
	floor(x: number, z: number, top: number): number | null;
}

/**
 * Where Cmd+V puts things: a few yards along the view, nearer if something is in the way, set
 * down on the floor there (the terrain, or a cave's or building's floor), or level with the
 * camera where there is no floor. gridSnap (yards, 0 off) rounds the spot as clicks do.
 */
export function pointAhead(camera: THREE.Vector3, direction: THREE.Vector3, world: PlaceWorld, gridSnap = 0): THREE.Vector3 {
	const forward = direction.clone().normalize();
	const wall = world.cast(camera, forward, AHEAD + CLEARANCE);
	let distance = wall === null ? AHEAD : Math.max(0, wall - CLEARANCE);

	// The terrain only stops the view from above: a camera in a cave is under it.
	const ground = world.terrain(camera.x, camera.z);
	const above = ground !== null && camera.y >= ground;
	const at = new THREE.Vector3();
	if (above) {
		for (let t = STEP; t <= distance + CLEARANCE; t += STEP) {
			at.copy(camera).addScaledVector(forward, t);
			const height = world.terrain(at.x, at.z);
			if (height === null) break;
			if (at.y >= height) continue;
			distance = Math.min(distance, Math.max(0, t - CLEARANCE));
			break;
		}
	}

	const point = camera.clone().addScaledVector(forward, distance);
	let top = point.y;
	if (gridSnap > 0) {
		point.x = Math.round(point.x / gridSnap) * gridSnap;
		point.z = Math.round(point.z / gridSnap) * gridSnap;
		top += SNAP_RISE;
	}
	if (above) top = Math.max(top, world.terrain(point.x, point.z) ?? -Infinity);
	point.y = world.floor(point.x, point.z, top) ?? camera.y;
	return point;
}
