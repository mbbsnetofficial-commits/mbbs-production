#!/usr/bin/env node
/**
 * Dry-run verification script for PeopleIndex CRM webhook channels.
 * Uses PeopleIndex's official `/test` endpoint so no test leads are created in production CRM.
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const envPath = path.resolve(__dirname, '../src/environments/environment.ts');
const envSource = fs.readFileSync(envPath, 'utf8');

function readEnvValue(key) {
  const match = envSource.match(new RegExp(`${key}:\\s*'([^']+)'`));
  if (!match) {
    throw new Error(`Missing ${key} in src/environments/environment.ts`);
  }
  return match[1];
}

function signPayload(secret, rawBody, timestamp) {
  return crypto.createHmac('sha256', secret).update(`${rawBody}\n${timestamp}`).digest('hex');
}

async function verifyChannel({ name, testUrl, intakeKey, signingSecret, payload }) {
  const rawBody = JSON.stringify(payload);
  const timestamp = String(Math.floor(Date.now() / 1000));
  const signature = signPayload(signingSecret, rawBody, timestamp);

  const response = await fetch(testUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Intake-Key': intakeKey,
      'X-Intake-Timestamp': timestamp,
      'X-Intake-Signature': signature,
    },
    body: rawBody,
  });

  const text = await response.text();
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    parsed = { raw: text };
  }

  console.log(`\n[${name}]`);
  console.log(`  URL:       ${testUrl}`);
  console.log(`  HTTP:      ${response.status}`);
  console.log(`  Payload:   ${rawBody}`);
  console.log(`  Response:  ${JSON.stringify(parsed)}`);

  if (!response.ok || parsed.ok !== true) {
    throw new Error(`${name} verification failed with HTTP ${response.status}`);
  }
}

async function main() {
  const websiteTestUrl = `${readEnvValue('peopleIndexWebhookUrl')}/test`;
  const websiteKey = readEnvValue('peopleIndexIntakeKey');
  const websiteSecret = readEnvValue('peopleIndexSigningSecret');

  const portalTestUrl = readEnvValue('peopleIndexPortalOnboardingTestUrl');
  const portalKey = readEnvValue('peopleIndexPortalOnboardingIntakeKey');
  const portalSecret = readEnvValue('peopleIndexPortalOnboardingSigningSecret');

  const now = Date.now();

  await verifyChannel({
    name: 'Website Enquiries Channel',
    testUrl: websiteTestUrl,
    intakeKey: websiteKey,
    signingSecret: websiteSecret,
    payload: {
      external_id: `mbbs-verify-website-${now}`,
      name: 'MBBS.net Callback Enquiry',
      phone: { country_code: '91', number: '9876543210' },
      comments: 'Form: Request Callback Modal | Source: verify-script | Details: Dry-run check | Page: /',
    },
  });

  await verifyChannel({
    name: 'Portal Onboarding Channel (Create Account)',
    testUrl: portalTestUrl,
    intakeKey: portalKey,
    signingSecret: portalSecret,
    payload: {
      external_id: `mbbs-portal-onboarding-create-account-${now}`,
      name: 'Test Onboarding Student',
      phone: { country_code: '91', number: '9876543210' },
      comments:
        'Form: Portal Onboarding - Create Account | Source: portal-onboarding-create-account | Details: Student Account Onboarding (WhatsApp OTP Verification) | Page: /auth/register',
    },
  });

  console.log('\nAll PeopleIndex webhook channels verified successfully (dry_run=true).');
}

main().catch((err) => {
  console.error('\nVerification error:', err.message);
  process.exit(1);
});
