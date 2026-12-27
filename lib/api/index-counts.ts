import api from './api';

// Each index by its page's name in the address (/indexes/…), and where the CMS keeps its entries
const INDEXES = {
  'names-places': 'name-and-places',
  terms: 'index-terms',
  'quran-hadith': 'quran-hadiths',
  'religious-concepts': 'religious-and-ethical-concepts',
  glossary: 'glossary-of-names',
};

export type IndexName = keyof typeof INDEXES;
export type IndexCounts = Partial<Record<IndexName, number>>;

/** How many entries each index has now. An index that can't be counted is left out. */
export async function getIndexCounts(): Promise<IndexCounts> {
  const names = Object.keys(INDEXES) as IndexName[];
  const totals = await Promise.allSettled(names.map(async (name) => {
    const response = await api.get(`/api/${INDEXES[name]}`, {
      params: { 'pagination[pageSize]': 1, 'fields[0]': 'documentId' },
    });
    return response.data?.meta?.pagination?.total;
  }));
  const counts: IndexCounts = {};
  totals.forEach((total, i) => {
    if (total.status === 'fulfilled' && typeof total.value === 'number') counts[names[i]] = total.value;
  });
  return counts;
}
