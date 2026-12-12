import dns from 'node:dns/promises';

const USER_AGENT = 'Mozilla/5.0 (compatible; TechStackDnsIntel/1.0; +https://apify.com)';

const SIGNATURES = [
  // CMS / E-Commerce
  { name: 'Shopify', cat: 'cms', html: /(?:cdn\.shopify\.com|Shopify\.theme|myshopify\.com)/i, header: ['x-shopify-stage', 'x-shopid'] },
  { name: 'WooCommerce', cat: 'cms', html: /(?:wp-content\/plugins\/woocommerce|woocommerce-layout)/i },
  { name: 'WordPress', cat: 'cms', html: /(?:wp-content\/|wp-includes\/|<meta[^>]+name=["']generator["'][^>]+WordPress)/i, header: ['x-pingback'] },
  { name: 'Webflow', cat: 'cms', html: /(?:website-files\.com|data-wf-domain|Webflow)/i },
  { name: 'Squarespace', cat: 'cms', html: /(?:static1\.squarespace\.com|Squarespace\.Constants)/i },
  { name: 'Wix', cat: 'cms', html: /(?:static\.wixstatic\.com|X-Wix-Request-Id)/i, header: ['x-wix-request-id'] },
  { name: 'Framer', cat: 'cms', html: /(?:framerusercontent\.com|__framer-badge|data-framer-hydrate-v2)/i },
  { name: 'Ghost', cat: 'cms', html: /(?:<meta[^>]+name=["']generator["'][^>]+Ghost|ghost\/portal)/i, header: ['x-ghost-cache-status'] },
  { name: 'HubSpot CMS', cat: 'cms', html: /(?:hs-scripts\.com|hsforms\.net|hubspot-messages-iframe)/i },
  { name: 'Shopware', cat: 'cms', html: /(?:shopware|sw-csrf-token|theme\/[a-f0-9]+\/css)/i },
  { name: 'TYPO3', cat: 'cms', html: /(?:typo3conf\/|typo3temp\/|<meta[^>]+generator[^>]+TYPO3)/i },
  { name: 'Magento', cat: 'cms', html: /(?:mage\/cookies|Magento_|static\/version\d+\/frontend)/i },
  { name: 'Drupal', cat: 'cms', html: /(?:Drupal\.settings|sites\/default\/files|<meta[^>]+generator[^>]+Drupal)/i, header: ['x-drupal-cache'] },
  { name: 'Contentful', cat: 'cms', html: /(?:ctfassets\.net|contentful\.com)/i },
  { name: 'Sanity', cat: 'cms', html: /cdn\.sanity\.io/i },

  // Frontend Frameworks
  { name: 'Next.js', cat: 'frontend', html: /(?:_next\/static\/|__NEXT_DATA__)/i, headerValue: { 'x-powered-by': /Next\.js/i } },
  { name: 'Nuxt', cat: 'frontend', html: /(?:_nuxt\/|window\.__NUXT__)/i },
  { name: 'Astro', cat: 'frontend', html: /(?:astro-island|astro-cid-|<meta[^>]+generator[^>]+Astro)/i },
  { name: 'React', cat: 'frontend', html: /(?:data-reactroot|__REACT_DEVTOOLS__|react-dom)/i },
  { name: 'Vue.js', cat: 'frontend', html: /(?:data-v-[a-f0-9]{6,}|__VUE__)/i },
  { name: 'Svelte', cat: 'frontend', html: /(?:svelte-[a-z0-9]+|__SVELTEKIT__)/i },
  { name: 'Angular', cat: 'frontend', html: /(?:ng-version=|app-root)/i },
  { name: 'Tailwind CSS', cat: 'frontend', html: /(?:tailwindcss|--tw-ring-offset-shadow)/i },

  // Analytics & Tagging
  { name: 'Google Analytics 4', cat: 'analytics', html: /(?:googletagmanager\.com\/gtag\/js\?id=G-|gtag\(['"]config['"],\s*['"]G-)/i },
  { name: 'Google Tag Manager', cat: 'analytics', html: /googletagmanager\.com\/gtm\.js\?id=GTM-/i },
  { name: 'Plausible', cat: 'analytics', html: /plausible\.io\/js\//i },
  { name: 'PostHog', cat: 'analytics', html: /(?:posthog\.com|us\.i\.posthog\.com|eu\.i\.posthog\.com)/i },
  { name: 'Mixpanel', cat: 'analytics', html: /(?:cdn\.mxpnl\.com|mixpanel\.init)/i },
  { name: 'Segment', cat: 'analytics', html: /cdn\.segment\.com\/analytics\.js/i },
  { name: 'Hotjar', cat: 'analytics', html: /static\.hotjar\.com\/c\/hotjar-/i },
  { name: 'Microsoft Clarity', cat: 'analytics', html: /clarity\.ms\/tag\//i },
  { name: 'Matomo', cat: 'analytics', html: /(?:matomo\.js|piwik\.js)/i },

  // CRM, Chat & Marketing
  { name: 'HubSpot', cat: 'crmAndMarketing', html: /(?:js\.hs-scripts\.com|js\.hsforms\.net)/i },
  { name: 'Intercom', cat: 'crmAndMarketing', html: /(?:widget\.intercom\.io|intercomSettings)/i },
  { name: 'Zendesk', cat: 'crmAndMarketing', html: /(?:static\.zdassets\.com|zE\()/i },
  { name: 'Crisp', cat: 'crmAndMarketing', html: /client\.crisp\.chat\/l\.js/i },
  { name: 'Klaviyo', cat: 'crmAndMarketing', html: /static\.klaviyo\.com/i },
  { name: 'Mailchimp', cat: 'crmAndMarketing', html: /(?:chimpstatic\.com|list-manage\.com)/i },
  { name: 'Meta Pixel', cat: 'crmAndMarketing', html: /(?:connect\.facebook\.net\/[^"']*fbevents\.js|fbq\(['"]init['"])/i },
  { name: 'LinkedIn Insight Tag', cat: 'crmAndMarketing', html: /snap\.licdn\.com\/li\.lms-analytics\/insight\.min\.js/i },

  // Payments
  { name: 'Stripe', cat: 'payments', html: /(?:js\.stripe\.com|checkout\.stripe\.com)/i },
  { name: 'PayPal', cat: 'payments', html: /(?:paypal\.com\/sdk\/js|paypalobjects\.com)/i },
  { name: 'Paddle', cat: 'payments', html: /cdn\.paddle\.com/i },
  { name: 'Polar.sh', cat: 'payments', html: /(?:polar\.sh|buy\.polar\.sh)/i },
  { name: 'Klarna', cat: 'payments', html: /(?:x\.klarnacdn\.net|klarna-payments)/i },
  { name: 'Adyen', cat: 'payments', html: /checkoutshopper-[a-z]+\.adyen\.com/i },
  { name: 'Mollie', cat: 'payments', html: /js\.mollie\.com/i },

  // Hosting & CDN
  { name: 'Cloudflare', cat: 'hostingAndCdn', header: ['cf-ray'], headerValue: { server: /cloudflare/i } },
  { name: 'Vercel', cat: 'hostingAndCdn', header: ['x-vercel-id'], headerValue: { server: /vercel/i } },
  { name: 'Netlify', cat: 'hostingAndCdn', header: ['x-nf-request-id'], headerValue: { server: /netlify/i } },
  { name: 'AWS CloudFront', cat: 'hostingAndCdn', header: ['x-amz-cf-id'], headerValue: { via: /CloudFront/i } },
  { name: 'Fastly', cat: 'hostingAndCdn', header: ['x-fastly-request-id'], headerValue: { 'x-served-by': /cache-/i } },
  { name: 'Nginx', cat: 'hostingAndCdn', headerValue: { server: /nginx/i } },
  { name: 'Apache', cat: 'hostingAndCdn', headerValue: { server: /apache/i } },
];

export function normalizeUrl(raw) {
  const s = String(raw || '').trim();
  if (!s) return null;
  const withProto = /^https?:\/\//i.test(s) ? s : `https://${s}`;
  try {
    const u = new URL(withProto);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
    return {
      url: u.href,
      domain: u.hostname.replace(/^www\./i, '').toLowerCase(),
    };
  } catch {
    return null;
  }
}

export function fingerprintWebsite(html = '', headersObj = {}) {
  const lowerHeaders = {};
  for (const [k, v] of Object.entries(headersObj || {})) {
    lowerHeaders[k.toLowerCase()] = String(v || '');
  }

  const byCat = {
    cms: [],
    frontend: [],
    analytics: [],
    crmAndMarketing: [],
    payments: [],
    hostingAndCdn: [],
  };
  const all = [];

  for (const sig of SIGNATURES) {
    let matched = false;
    if (sig.html && sig.html.test(html)) matched = true;
    if (!matched && sig.header && sig.header.some((h) => Boolean(lowerHeaders[h.toLowerCase()]))) {
      matched = true;
    }
    if (!matched && sig.headerValue) {
      for (const [hk, regex] of Object.entries(sig.headerValue)) {
        if (lowerHeaders[hk.toLowerCase()] && regex.test(lowerHeaders[hk.toLowerCase()])) {
          matched = true;
          break;
        }
      }
    }
    if (matched) {
      all.push(sig.name);
      byCat[sig.cat].push(sig.name);
    }
  }

  return {
    technologies: all,
    ...byCat,
    hasHsts: Boolean(lowerHeaders['strict-transport-security']),
  };
}

export function classifyEmailProvider(mxRecords = []) {
  const hosts = mxRecords.map((r) => String(r.exchange || '').toLowerCase());
  if (hosts.length === 0) return null;
  if (hosts.some((h) => h.includes('google.com') || h.includes('googlemail.com') || h.includes('aspmx.l.google'))) {
    return 'Google Workspace';
  }
  if (hosts.some((h) => h.includes('protection.outlook.com') || h.includes('mail.protection.outlook'))) {
    return 'Microsoft 365';
  }
  if (hosts.some((h) => h.includes('protonmail.ch') || h.includes('proton.ch'))) return 'Proton Mail';
  if (hosts.some((h) => h.includes('zoho.com') || h.includes('zoho.eu'))) return 'Zoho Mail';
  if (hosts.some((h) => h.includes('mimecast.com'))) return 'Mimecast';
  if (hosts.some((h) => h.includes('pphosted.com'))) return 'Proofpoint';
  if (hosts.some((h) => h.includes('fastmail.com') || h.includes('messagingengine.com'))) return 'Fastmail';
  return hosts[0];
}

async function auditDns(domain) {
  let mxRecords = [];
  let hasSpf = false;
  let hasDmarc = false;

  await Promise.all([
    dns.resolveMx(domain).then((recs) => { mxRecords = recs || []; }).catch(() => {}),
    dns.resolveTxt(domain)
      .then((recs) => {
        hasSpf = recs.map((r) => r.join('')).some((t) => /v=spf1/i.test(t));
      })
      .catch(() => {}),
    dns.resolveTxt(`_dmarc.${domain}`)
      .then((recs) => {
        hasDmarc = recs.map((r) => r.join('')).some((t) => /v=DMARC1/i.test(t));
      })
      .catch(() => {}),
  ]);

  return {
    emailProvider: classifyEmailProvider(mxRecords),
    hasMx: mxRecords.length > 0,
    hasSpf,
    hasDmarc,
  };
}

export async function analyzeDomainTechStack(rawUrl, { includeDnsAudit = true, timeoutMs = 15000 } = {}) {
  const norm = normalizeUrl(rawUrl);
  if (!norm) {
    return { inputUrl: rawUrl, domain: null, status: 'invalid_url' };
  }

  try {
    const dnsPromise = includeDnsAudit ? auditDns(norm.domain) : Promise.resolve({});
    const res = await fetch(norm.url, {
      headers: { 'User-Agent': USER_AGENT },
      redirect: 'follow',
      signal: AbortSignal.timeout(timeoutMs),
    });

    if (!res.ok) {
      return {
        inputUrl: norm.url,
        domain: norm.domain,
        status: 'fetch_error',
        httpStatus: res.status,
      };
    }

    const html = await res.text();
    const headersObj = Object.fromEntries(res.headers.entries());
    const stack = fingerprintWebsite(html, headersObj);
    const dnsInfo = await dnsPromise;

    return {
      inputUrl: norm.url,
      finalUrl: res.url,
      domain: norm.domain,
      status: 'ok',
      ...stack,
      ...dnsInfo,
      detectedAt: new Date().toISOString(),
    };
  } catch (err) {
    return {
      inputUrl: norm.url,
      domain: norm.domain,
      status: 'fetch_error',
      error: err?.message || 'Request failed',
    };
  }
}
