self.__MIDDLEWARE_MATCHERS = [
  {
    "regexp": "^\\/orbit(?:\\/(_next\\/data\\/[^/]{1,}))?(?:\\/((?!_next\\/static|_next\\/image|favicon.ico|robots.txt|sitemap.xml|icons|manifest.webmanifest|sw.js|api|.*\\.(?:svg|png|jpg|webp|woff2)$).*))(\\.json|\\.rsc|\\.segments\\/.+\\.segment\\.rsc)?[\\/#\\?]?$",
    "originalSource": "/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|icons|manifest.webmanifest|sw.js|api|.*\\.(?:svg|png|jpg|webp|woff2)$).*)"
  }
];self.__MIDDLEWARE_MATCHERS_CB && self.__MIDDLEWARE_MATCHERS_CB()