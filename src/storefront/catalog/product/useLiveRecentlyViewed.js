import {useEffect, useState} from 'react';
import {recentProductTokens, recentProductCards} from './live-history.js';

const basePath = process.env.NEXT_PUBLIC_VF_BASE_PATH || '';
const historyKey = 'vendra-live-recently-viewed:' + basePath;

function readHistory() {
  try {
    return recentProductTokens(JSON.parse(localStorage.getItem(historyKey) || '[]'));
  } catch {
    return [];
  }
}

export function useLiveRecentlyViewed(id, lang) {
  const [result, setResult] = useState(null);

  useEffect(() => {
    const tokens = readHistory().filter(token => token !== id);
    try {
      localStorage.setItem(historyKey, JSON.stringify(recentProductTokens([id, ...tokens])));
    } catch {
      // Storage can be disabled. Browsing the product still works.
    }

    if (tokens.length === 0) return;

    const controller = new AbortController();
    const query = new URLSearchParams();
    for (const token of tokens) query.append('token', token);
    fetch(basePath + '/api/recent-products/?' + query, {
      headers: {'Accept-Language': lang},
      signal: controller.signal
    })
      .then(response => (response.ok ? response.json() : []))
      .then(products => {
        if (!controller.signal.aborted)
          setResult({id, lang, products: recentProductCards(products, tokens)});
      })
      .catch(() => {});

    return () => controller.abort();
  }, [id, lang]);

  return result?.id === id && result.lang === lang ? result.products : [];
}
