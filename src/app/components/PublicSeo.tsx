import { useEffect } from "react";
import { useLocation } from "react-router";
import { seoForPath } from "../lib/seo";

function setMeta(attribute: "name" | "property", key: string, value: string) {
  let element = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`);
  if (!element) {
    element = document.createElement("meta");
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }
  element.content = value;
}

export function PublicSeo() {
  const { pathname } = useLocation();

  useEffect(() => {
    const meta = seoForPath(pathname);
    document.title = meta.title;
    setMeta("name", "description", meta.description);
    setMeta("name", "robots", meta.noindex ? "noindex, nofollow" : "index, follow");
    setMeta("property", "og:title", meta.title);
    setMeta("property", "og:description", meta.description);
    setMeta("name", "twitter:title", meta.title);
    setMeta("name", "twitter:description", meta.description);

    const canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    const origin = import.meta.env.VITE_SITE_URL?.replace(/\/+$/, "");
    if (canonical) canonical.remove();
    const ogUrl = document.head.querySelector<HTMLMetaElement>('meta[property="og:url"]');
    if (ogUrl) ogUrl.remove();
    if (origin && !meta.noindex) {
      const link = document.createElement("link");
      link.rel = "canonical";
      link.href = `${origin}${pathname === "/" ? "/" : pathname.replace(/\/+$/, "")}`;
      document.head.appendChild(link);
      setMeta("property", "og:url", link.href);
    }

    return () => {
      document.title = "Lapcou E-Learning";
      setMeta("name", "robots", "noindex, nofollow");
      document.head.querySelector('link[rel="canonical"]')?.remove();
      document.head.querySelector('meta[property="og:url"]')?.remove();
    };
  }, [pathname]);

  return null;
}
