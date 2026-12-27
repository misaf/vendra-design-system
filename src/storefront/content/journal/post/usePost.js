// Page behavior. Edit here, then run npm run build.
import React from 'react';
import {vfCopy} from './copy.js';
import {sampleArticle, sampleArticleHead} from '../sample-journal.js';
import {publicArticle} from '../journal-model.ts';
import {contentComposition} from '../../content-composition.ts';
import {vfShellNavigation} from '../../../shell/navigation.js';
import {vfPageRoute, vfRouteUrl} from '../../../shell/routing.js';
import {useStorefrontPage} from '../../../shell/page-lifecycle.js';

// The static export doesn't know which origin will serve it. Hydrate the relative share link first.
const subscribeToOrigin = () => () => {};
const getBrowserOrigin = () => location.origin;
const getPrerenderOrigin = () => '';

function usePostClipboard() {
  const [status, setStatus] = React.useState('copy');
  const request = React.useRef(null);
  const resetTimer = React.useRef(null);
  React.useEffect(
    () => () => {
      request.current?.abort();
      clearTimeout(resetTimer.current);
      resetTimer.current = null;
    },
    []
  );

  async function copy() {
    request.current?.abort();
    const attempt = new AbortController();
    request.current = attempt;
    let result;
    try {
      await navigator.clipboard.writeText(location.href);
      result = 'copied';
    } catch {
      result = 'copyFailed';
    }
    if (attempt.signal.aborted) return;
    setStatus(result);
    clearTimeout(resetTimer.current);
    resetTimer.current = setTimeout(() => setStatus('copy'), 1600);
  }

  return {status, copy};
}

/** @param {import('../../content-contract.ts').JournalArticle} [article] */
export function usePost(props, article) {
  const S = vfShellNavigation(
    article
      ? {
          ...props,
          setLang(lang) {
            const post = article.slugs[lang];
            props.go?.(
              post ? {view: 'post', lang, post, live: true} : {view: 'journal', lang},
              true
            );
          }
        }
      : props,
    'post'
  );
  const L = S.lang;
  const C = vfCopy(S);
  const route = vfPageRoute(props);
  const id = article?.slug ?? (route.post || 'morning-at-the-studio');
  const result = contentComposition(
    article ? {kind: 'found', value: publicArticle(article, L, S.localeSettings)} : undefined,
    props.live,
    () => sampleArticle(id, L, S.localeSettings, S)
  );
  const model = result.kind === 'found' ? result.value : undefined;
  const missing = !model;
  const loading = route.demo === 'loading';
  const vfAnnouncement = useStorefrontPage(
    props,
    'post',
    model && !model.slugs ? sampleArticleHead(id, L, S.localeSettings) : undefined
  );

  const origin = React.useSyncExternalStore(
    subscribeToOrigin,
    getBrowserOrigin,
    getPrerenderOrigin
  );
  const articlePath = model?.story.href ?? vfRouteUrl({lang: L, view: 'journal'});
  const shareUrl = origin ? new URL(articlePath, origin).href : articlePath;
  const {status, copy} = usePostClipboard();
  return {
    migration: C.migration,
    missing,
    loading,
    hasPost: !missing && !loading,
    ...S,
    vfAnnouncement,
    t: {
      ...S.t,
      ...C,
      title: model?.story.title,
      lede: model?.intro,
      meta: model?.story.meta,
      quote: model?.classic?.quote,
      h2: model?.classic?.heading,
      shopIt: model?.shopLabel || C.shopIt
    },
    hasBlocks: !!model?.blocks.length,
    cover: model?.cover,
    hasClassic: !!model?.classic,
    image: model?.classic?.image,
    blocks:
      model?.blocks.map(block => ({
        ...block,
        paragraph: 'paragraph' in block,
        heading: 'heading' in block,
        quote: 'quote' in block,
        tips: 'tips' in block,
        image: 'image' in block
      })) ?? [],
    storyProducts: model?.products || [],
    shareWa: 'https://wa.me/?text=' + encodeURIComponent(shareUrl),
    paras1: model?.classic?.before || [],
    paras2: model?.classic?.after || [],
    copyLabel: C[status],
    copy,
    related: model?.related || []
  };
}
