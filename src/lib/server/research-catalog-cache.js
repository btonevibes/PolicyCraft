/** Keep only the current immutable research catalog in each warm server instance.
 * @template T
 * @param {(version: string) => Promise<T>} fetchCatalog
 */
export function createCatalogCache(fetchCatalog) {
	/** @type {{version: string, promise: Promise<T>} | undefined} */
	let cached;
	return async (/** @type {string} */ version) => {
		if (cached?.version === version) return cached.promise;
		const promise = fetchCatalog(version);
		cached = { version, promise };
		try {
			return await promise;
		} catch (error) {
			if (cached?.promise === promise) cached = undefined;
			throw error;
		}
	};
}
