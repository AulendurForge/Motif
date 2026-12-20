// Format checking is local. A well-formed reference makes no claim about
// what the source says. Nobody is contacted when a figure opens or exports.
export function citation(value) {
  if (typeof value !== 'string') return null;
  const text = value.trim();
  if (!text || text.length > 600 || /[\x00-\x1f\x7f]/.test(text)) return null;
  const pmid = text.match(/^(?:PMID\s*:?\s*)?([1-9]\d{0,8})$/i);
  if (pmid) return { kind: 'PMID', value: pmid[1], url: 'https://pubmed.ncbi.nlm.nih.gov/' + pmid[1] + '/' };
  const doi = text.replace(/^(?:doi\s*:\s*|https?:\/\/(?:dx\.)?doi\.org\/)/i, '');
  if (/^10\.\d{4,9}\/[^\s<>"\\]+$/i.test(doi))
    return { kind: 'DOI', value: doi, url: 'https://doi.org/' + doi.replaceAll('#', '%23').replaceAll('?', '%3F') };
  if (!/^https?:\/\/[^\s<>"\\]+$/i.test(text)) return null;
  try {
    const url = new URL(text);
    if (url.username || url.password || !url.hostname || /^(dx\.)?doi\.org$/i.test(url.hostname)) return null;
    return { kind: 'URL', value: text, url: url.href };
  } catch { return null; }
}

export const sourceKey = (panel, edge, source) => [panel + 1, edge + 1, source + 1].join('.');
