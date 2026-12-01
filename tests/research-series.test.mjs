import test from 'node:test';
import assert from 'node:assert/strict';
import { buildResearchSeries } from '../src/lib/research-series.js';

test('keeps every estimate and breaks the line at missing and ambiguous years', () => {
	const rows = [
		{ year: 2017, state: 'CA', value: 0.8 },
		{ year: 2018, state: 'CA', value: null },
		{ year: 2019, state: 'CA', value: 0.85 },
		{ year: 2020, state: 'CA', value: 0.893 },
		{ year: 2020, state: 'CA', value: 0.851 },
		{ year: 2021, state: 'CA', value: 0.9 },
		{ year: 2020, state: 'TX', value: 0.804 },
		{ year: 2020, state: 'TX', value: 0.799 }
	];
	const [california, texas] = buildResearchSeries(rows, ['CA', 'TX']);
	assert.deepEqual(
		california.points.map(({ value }) => value),
		[0.8, 0.85, 0.893, 0.851, 0.9]
	);
	assert.deepEqual(
		california.linePoints.map((point) => point?.year ?? null),
		[2017, null, 2019, null, 2021]
	);
	assert.equal(texas.hasMultiple, true);
	const oneYear = buildResearchSeries(rows, ['CA', 'TX'], 2020);
	assert.deepEqual(
		oneYear.map(({ points }) => points.map(({ value }) => value)),
		[
			[0.893, 0.851],
			[0.804, 0.799]
		]
	);
});
