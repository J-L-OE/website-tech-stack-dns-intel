import assert from 'node:assert/strict';
import {
  analyzeDomainTechStack,
  classifyEmailProvider,
  fingerprintWebsite,
} from '../src/detector.js';

function runUnitTests() {
  console.log('--- Running Bet 7 Unit Tests ---');

  const html = `
    <html>
      <head>
        <script src="/_next/static/chunks/main.js"></script>
        <script src="https://www.googletagmanager.com/gtag/js?id=G-ABC12345"></script>
        <script src="https://js.stripe.com/v3/"></script>
        <script src="https://js.hs-scripts.com/12345.js"></script>
      </head>
      <body class="--tw-ring-offset-shadow"></body>
    </html>
  `;
  const headers = {
    server: 'cloudflare',
    'cf-ray': '12345-FRA',
    'strict-transport-security': 'max-age=31536000',
  };
  const fp = fingerprintWebsite(html, headers);
  assert.ok(fp.technologies.includes('Next.js'));
  assert.ok(fp.technologies.includes('Google Analytics 4'));
  assert.ok(fp.technologies.includes('Stripe'));
  assert.ok(fp.technologies.includes('HubSpot'));
  assert.ok(fp.technologies.includes('Cloudflare'));
  assert.equal(fp.hasHsts, true);

  assert.equal(classifyEmailProvider([{ exchange: 'aspmx.l.google.com' }]), 'Google Workspace');
  assert.equal(classifyEmailProvider([{ exchange: 'acme-com.mail.protection.outlook.com' }]), 'Microsoft 365');

  console.log('Bet 7 unit tests passed!');
}

async function runLiveTests() {
  console.log('\n--- Running Bet 7 Live Website & DNS Tests ---');
  const [linear, shopify, hetzner] = await Promise.all([
    analyzeDomainTechStack('https://linear.app'),
    analyzeDomainTechStack('https://www.shopify.com'),
    analyzeDomainTechStack('https://www.hetzner.com'),
  ]);

  assert.equal(linear.status, 'ok');
  assert.ok(linear.technologies.length > 0);
  assert.equal(linear.hasMx, true);

  assert.equal(shopify.status, 'ok');
  assert.ok(shopify.technologies.length > 0);
  assert.equal(shopify.hasSpf, true);

  assert.equal(hetzner.status, 'ok');
  assert.equal(hetzner.hasHsts, true);
  assert.equal(hetzner.hasSpf, true);

  console.log('Linear stack:', JSON.stringify({ domain: linear.domain, tech: linear.technologies, email: linear.emailProvider, dmarc: linear.hasDmarc }, null, 2));
  console.log('Shopify stack:', JSON.stringify({ domain: shopify.domain, tech: shopify.technologies, email: shopify.emailProvider, dmarc: shopify.hasDmarc }, null, 2));
  console.log('Live integration tests passed!');
}

runUnitTests();
await runLiveTests();
