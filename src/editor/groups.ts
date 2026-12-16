/**
 * The groups copies go in: one of their own per group copied ("Camp 2" for "Camp"), so clicking
 * a copy later doesn't select the originals with it; none where only one member was copied.
 * Takes each copied thing's group in order and the names in use, and gives the copies' groups.
 */
export function copiedGroups(groups: (string | undefined)[], taken: Iterable<string>): (string | undefined)[] {
	const used = new Set(taken);
	const names = new Map<string, string>();
	return groups.map((group) => {
		if (!group || groups.filter((g) => g === group).length < 2) return undefined;
		let name = names.get(group);
		if (!name) {
			const base = group.replace(/ \d+$/, '');
			let n = 2;
			while (used.has(`${base} ${n}`)) n++;
			name = `${base} ${n}`;
			used.add(name);
			names.set(group, name);
		}
		return name;
	});
}
