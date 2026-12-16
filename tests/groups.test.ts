import { expect, test } from 'bun:test';
import { copiedGroups } from '../src/editor/groups';

test('copies of a group get one of their own', () => {
	expect(copiedGroups(['Camp', undefined, 'Camp'], ['Camp'])).toEqual(['Camp 2', undefined, 'Camp 2']);
	// Copying the copy counts on, past the names in use.
	expect(copiedGroups(['Camp 2', 'Camp 2'], ['Camp', 'Camp 2'])).toEqual(['Camp 3', 'Camp 3']);
});

test('separate groups stay separate', () => {
	expect(copiedGroups(['Camp', 'Camp', 'Camp 2', 'Camp 2'], ['Camp', 'Camp 2'])).toEqual(['Camp 3', 'Camp 3', 'Camp 4', 'Camp 4']);
});

test('one member copied alone is in no group', () => {
	expect(copiedGroups(['Camp', 'Inn'], ['Camp', 'Inn'])).toEqual([undefined, undefined]);
});
