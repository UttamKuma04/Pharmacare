import { useEffect } from 'react';

const SUFFIX = 'PharmaCare';

/** Keep the document title in step with the route. */
export default function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | ${SUFFIX}` : SUFFIX;
  }, [title]);
}
