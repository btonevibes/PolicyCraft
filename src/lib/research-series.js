/**
 * Keep every numeric observation. A line stops at years with no value or with
 * more than one value, where it would otherwise imply a single estimate.
 * @template {{state: string, year: number, value: number | null}} Point
 * @param {Point[]} rows
 * @param {string[]} states
 * @param {number | null} selectedYear
 */
export function buildResearchSeries(rows, states, selectedYear = null) {
	return states.map((state) => {
		/** @type {Map<number, (Point & {value: number})[]>} */
		const byYear = new Map();
		for (const row of rows) {
			if (
				row.state !== state ||
				row.value === null ||
				!Number.isFinite(row.value) ||
				(selectedYear !== null && row.year !== selectedYear)
			)
				continue;
			const observations = byYear.get(row.year) ?? [];
			observations.push(/** @type {Point & {value: number}} */ (row));
			byYear.set(row.year, observations);
		}
		const years = [...byYear].sort(([left], [right]) => left - right);
		return {
			state,
			years,
			points: years.flatMap(([, observations]) => observations),
			linePoints: years.flatMap(([year, observations], index) => {
				const separated = index > 0 && year > years[index - 1][0] + 1;
				const point = observations.length === 1 ? observations[0] : null;
				return separated && point ? [null, point] : [point];
			}),
			hasMultiple: years.some(([, observations]) => observations.length > 1)
		};
	});
}
