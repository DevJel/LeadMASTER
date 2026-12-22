import React from 'react';

type Purifier = { sanitize: (input:string, options:object) => string };

/**
 * Render untrusted email HTML in an opaque-origin sandbox.
 * Remote images are allowed only over HTTPS; scripts, links, forms,
 * frames, active content, and non-image network resources remain blocked.
 */
export function SafeEmailHtml({html}:{html:string}) {
  const purifier:Purifier|undefined = typeof window === 'undefined' ? undefined : (window as any).DOMPurify;
  if (!purifier || typeof purifier.sanitize !== 'function') {
    return <p role="alert">HTML preview is unavailable. Use the text view instead.</p>;
  }
  const clean = purifier.sanitize(html, {
    USE_PROFILES:{html:true},
    FORBID_TAGS:['script','iframe','object','embed','form','input','button','textarea','select','base','meta','link'],
    FORBID_ATTR:['srcdoc','href','srcset','action','formaction'],
    // Permit HTTPS-hosted images and safe embedded raster images only.
    ALLOWED_URI_REGEXP:/^(?:(?:https:)|(?:data:image\/(?:png|gif|jpeg|webp);base64,))/i,
    ALLOW_DATA_ATTR:false,
    SANITIZE_NAMED_PROPS:true
  });
  const policy = "default-src 'none'; img-src https: data:; style-src 'unsafe-inline'; font-src data:; base-uri 'none'; form-action 'none'; connect-src 'none'; frame-src 'none'; object-src 'none'";
  const source = `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${policy}"><meta name="referrer" content="no-referrer"><style>body{margin:16px;overflow-wrap:anywhere;color:#202124;font:14px/1.5 Arial,sans-serif} img{max-width:100%;height:auto} table{max-width:100%;border-collapse:collapse} pre{white-space:pre-wrap;overflow-wrap:anywhere}</style></head><body>${clean}</body></html>`;
  return <iframe title="HTML email preview" sandbox="" referrerPolicy="no-referrer" srcDoc={source} style={{minHeight:320}} className="mt-4 w-full border border-[var(--border)] rounded-xl bg-white" />;
}
