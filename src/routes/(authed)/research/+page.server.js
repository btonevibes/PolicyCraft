import { db } from '$lib/firebase';
import { activeResearch, collectionsForVersion } from '$lib/server/research-store.js';
import { createCatalogCache } from '$lib/server/research-catalog-cache.js';
import { collection, getDocs } from 'firebase/firestore';

const loadCatalog = createCatalogCache(async (version) => {
	const current = collectionsForVersion(version);
	const [snapshot, extra] = await Promise.all([
		getDocs(collection(db, current.catalog)),
		getDocs(collection(db, current.extraCatalog))
	]);
	return {
		metrics: snapshot.docs.flatMap((doc) => doc.data().items || []),
		extra: extra.docs.flatMap((doc) => doc.data().items || [])
	};
});

export async function load() {
	try {
		const current = await activeResearch(db);
		const catalog = await loadCatalog(current.version);
		return {
			...catalog,
			version: current.version,
			updatedAt: current.updatedAt,
			available: true
		};
	} catch {
		return { metrics: [], extra: [], version: 'baseline', updatedAt: '', available: false };
	}
}
