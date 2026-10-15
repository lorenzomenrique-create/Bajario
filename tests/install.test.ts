import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildProcessEnv,
  isNodeVersionSupported,
  parseNodeVersion,
  resolveLanIp,
} from '../scripts/env.mjs';

test('Node version check enforces >=22.5.0 required for node:sqlite', () => {
  assert.deepEqual(parseNodeVersion('v24.15.0'), {
    major: 24,
    minor: 15,
    patch: 0,
    raw: 'v24.15.0',
  });
  assert.equal(isNodeVersionSupported('v24.15.0'), true);
  assert.equal(isNodeVersionSupported('22.5.0'), true);
  assert.equal(isNodeVersionSupported('22.4.9'), false);
  assert.equal(isNodeVersionSupported('20.18.0'), false);
  assert.equal(isNodeVersionSupported('18.20.0'), false);
});

test('LAN IP resolver prioritizes physical Wi-Fi/Ethernet over Windows WSL, Docker and VPN adapters', () => {
  const simulatedWindowsInterfaces = {
    'vEthernet (WSL (Hyper-V firewall))': [
      { address: '172.27.96.1', family: 'IPv4', internal: false },
    ],
    'DockerNAT': [{ address: '10.0.75.1', family: 'IPv4', internal: false }],
    'Tailscale': [{ address: '100.101.102.103', family: 'IPv4', internal: false }],
    'Wi-Fi': [
      { address: 'fe80::1', family: 'IPv6', internal: false },
      { address: '192.168.1.45', family: 'IPv4', internal: false },
    ],
    'Loopback Pseudo-Interface 1': [
      { address: '127.0.0.1', family: 'IPv4', internal: true },
    ],
  };

  const result = resolveLanIp(simulatedWindowsInterfaces);
  assert.ok(result.best);
  assert.equal(result.best.ip, '192.168.1.45');
  assert.equal(result.best.name, 'Wi-Fi');
  assert.equal(result.best.isVirtual, false);
});

test('buildProcessEnv disables telemetry and preserves ipv4first DNS ordering idempotently', () => {
  const env = buildProcessEnv();
  assert.equal(env.EXPO_NO_TELEMETRY, '1');
  assert.ok(env.NODE_OPTIONS?.includes('--dns-result-order=ipv4first'));
  const occurrences = env.NODE_OPTIONS.split('--dns-result-order=ipv4first').length - 1;
  assert.equal(occurrences, 1);
});
