export function canonicalPath(pathname: string): string {
  if (pathname === '/index.html' || pathname.endsWith('/index.html')) {
    return pathname.slice(0, -'index.html'.length) || '/';
  }

  return pathname;
}

export function canonicalHref(pathname: string, site: URL | string): string {
  const origin = typeof site === 'string' ? site : site.origin;
  return new URL(canonicalPath(pathname), origin).href;
}
