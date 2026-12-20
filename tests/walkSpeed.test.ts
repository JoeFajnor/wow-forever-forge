import { afterAll, beforeAll, expect, test } from 'bun:test';
import * as THREE from 'three';
import { SPEED_STEPS, WalkControls, type WalkWorld } from '../src/viewer/walkControls';

const listeners = new Map<string, ((e: unknown) => void)[]>();
const target = {
	addEventListener: (type: string, f: (e: unknown) => void) => void listeners.set(type, [...(listeners.get(type) ?? []), f]),
};

// The controls only listen here, and ask whether a key went to a text box.
const none = class {};
const page: Record<string, unknown> = { window: target, document: target, HTMLInputElement: none, HTMLSelectElement: none, HTMLTextAreaElement: none, HTMLElement: none };
const globals = globalThis as Record<string, unknown>;
const before = new Map(Object.keys(page).map((name) => [name, globals[name]]));

beforeAll(() => void Object.assign(globals, page));
afterAll(() => {
	for (const [name, value] of before) {
		if (value === undefined) delete globals[name];
		else globals[name] = value;
	}
});

const press = (code: string) => {
	for (const f of listeners.get('keydown') ?? []) f({ code, preventDefault: () => {} });
};

/** A player standing on terrain of the given height, facing north (-z). */
function player(height: (x: number, z: number) => number): WalkControls {
	listeners.clear();
	const walker = new WalkControls(new THREE.PerspectiveCamera(), target as unknown as HTMLElement);
	walker.world = {
		terrain: height,
		surface: height,
		ready: () => true,
		nearBuilding: () => false,
		cast: () => null,
		sweep: (_from, move) => move,
		pushOut: () => new THREE.Vector3(),
		liquid: () => null,
	} satisfies WalkWorld;
	walker.place(new THREE.Vector3(0, height(0, 0), 0), 0);
	walker.start();
	walker.update(0.05);
	return walker;
}

/** Holds the keys for a second and returns how far it went. */
function second(walker: WalkControls, ...keys: string[]): THREE.Vector3 {
	const from = walker.position.clone();
	for (const key of keys) press(key);
	for (let i = 0; i < 20; i++) walker.update(0.05);
	return walker.position.clone().sub(from);
}

test('steps up and down through the speeds and stops at both ends', () => {
	const walker = player(() => 0);
	expect(walker.speedScale).toBe(1);
	expect(walker.stepSpeed(1)).toBe(1.25);
	expect(walker.stepSpeed(-1)).toBe(1);
	for (let i = 0; i < 20; i++) walker.stepSpeed(1);
	expect(walker.speedScale).toBe(SPEED_STEPS.at(-1)!);
	for (let i = 0; i < 20; i++) walker.stepSpeed(-1);
	expect(walker.speedScale).toBe(SPEED_STEPS[0]!);
});

test('scales running, and flying across and up', () => {
	for (const scale of [0.5, 1, 4]) {
		const running = player(() => 0);
		running.speedScale = scale;
		expect(second(running, 'KeyW').z).toBeCloseTo(-7 * scale);

		const flying = player(() => 0);
		flying.speedScale = scale;
		flying.setFlying(true);
		const went = second(flying, 'KeyW', 'Space');
		expect(went.z).toBeCloseTo(-14 * scale);
		expect(went.y).toBeCloseTo(10 * scale);
	}
});

test('at the fastest, still runs up and down the slopes it climbs at the usual speed', () => {
	for (const slope of [0.9, -0.9]) {
		const walker = player((_x, z) => -z * slope);
		walker.speedScale = 4;
		expect(second(walker, 'KeyW').z).toBeCloseTo(-28);
		expect(walker.state).toBe('ground');
	}
});
