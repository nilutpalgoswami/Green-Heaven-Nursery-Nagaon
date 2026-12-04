import { useEffect, useState } from 'react';

/** Tiny hash router: back/forward buttons and shareable links work, no dependency. */
export interface Route {
  path: string[]; // e.g. ['product','prod-1']
  query: URLSearchParams;
}

const parse = (): Route => {
  const raw = window.location.hash.replace(/^#/, '') || '/';
  const [p, q = ''] = raw.split('?');
  return { path: p.split('/').filter(Boolean), query: new URLSearchParams(q) };
};

export const navigate = (to: string) => {
  window.location.hash = to.startsWith('#') ? to : '#' + to;
  window.scrollTo({ top: 0 });
};

export const useRoute = (): Route => {
  const [route, setRoute] = useState<Route>(parse);
  useEffect(() => {
    const on = () => setRoute(parse());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return route;
};

export const Link = ({
  to,
  children,
  className,
  onClick,
  ...rest
}: { to: string; children: React.ReactNode; className?: string; onClick?: () => void } & Omit<
  React.AnchorHTMLAttributes<HTMLAnchorElement>,
  'href'
>) => (
  <a
    href={'#' + to}
    className={className}
    onClick={() => {
      onClick?.();
      window.scrollTo({ top: 0 });
    }}
    {...rest}
  >
    {children}
  </a>
);
