import test from 'node:test';
import assert from 'node:assert/strict';
import { createCatalogCache } from '../src/lib/server/research-catalog-cache.js';

test('reuses one catalog load per version and reloads when the active version changes', async () => {
	const calls = [];
	const load = createCatalogCache(async (version) => {
		calls.push(version);
		return { version };
	});
	assert.deepEqual(await Promise.all([load('first'), load('first')]), [
		{ version: 'first' },
		{ version: 'first' }
	]);
	assert.deepEqual(calls, ['first']);
	assert.deepEqual(await load('second'), { version: 'second' });
	assert.deepEqual(calls, ['first', 'second']);
});

test('a failed load can be retried', async () => {
	let calls = 0;
	const load = createCatalogCache(async () => {
		if (++calls === 1) throw new Error('temporary');
		return 'ok';
	});
	await assert.rejects(load('first'), /temporary/);
	assert.equal(await load('first'), 'ok');
});
