import { Actor, log } from 'apify';
import { analyzeDomainTechStack } from './detector.js';

async function safeCharge(eventName, count = 1) {
  try {
    const res = await Actor.charge({ eventName, count });
    return Boolean(res?.eventChargeLimitReached);
  } catch (err) {
    log.debug(`Charge skipped (${eventName}): ${err.message}`);
    return false;
  }
}

await Actor.init();

const input = (await Actor.getInput()) ?? {};
const urls = Array.isArray(input.urls) ? input.urls.filter(Boolean) : [];
const includeDnsAudit = input.includeDnsAudit !== false;
const maxConcurrency = Math.max(1, Math.min(20, Number(input.maxConcurrency) || 8));
const timeoutMs = Math.max(5000, Math.min(45000, (Number(input.requestTimeoutSecs) || 15) * 1000));

if (urls.length === 0) {
  log.warning('No URLs provided.');
  await Actor.exit();
}

let index = 0;
let stopRequested = false;

async function worker() {
  while (!stopRequested && index < urls.length) {
    const rawUrl = urls[index++];
    const result = await analyzeDomainTechStack(rawUrl, { includeDnsAudit, timeoutMs });
    await Actor.pushData(result);
    if (result.status === 'ok') {
      if (await safeCharge('domain-detected', 1)) {
        stopRequested = true;
      }
    }
  }
}

await Promise.all(Array.from({ length: Math.min(maxConcurrency, urls.length) }, () => worker()));
log.info('Tech stack & DNS detection completed.');
await Actor.exit();
