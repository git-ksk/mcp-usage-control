import assert from 'node:assert/strict';
import { Client } from '@modelcontextprotocol/client';
import { Server } from '@modelcontextprotocol/server';
import { bindTaskReceiver } from '@modelcontextprotocol/ext-tasks/receiver';

// Run with the exact dependency combinations documented in README.
// This is a negative capability gate, never a mock server Tasks implementation.
const client = new Client({ name: 'probe', version: '1.0.0' }, { capabilities: { sampling: {} } });
const server = new Server({ name: 'probe', version: '1.0.0' }, { capabilities: { tools: {} } });
const receiver = bindTaskReceiver(client, {
  methods: { 'sampling/createMessage': true },
  sampling: async () => ({ model: 'noop', role: 'assistant', content: { type: 'text', text: 'ok' } }),
  createTaskId: () => 'fixed',
});
const methods = Array.from(client._requestHandlers.keys());
for (const method of ['tasks/get','tasks/list','tasks/result','tasks/cancel']) assert(methods.includes(method));
assert(!methods.includes('tools/call'));
assert(!methods.includes('tasks/update'));
assert.deepEqual(receiver.capabilities.requests, { sampling: { createMessage: {} } });
receiver.close();
assert.throws(() => bindTaskReceiver(server, {
  methods: { 'tools/call': true }, createTaskId: () => 'fixed',
}), /Enabled receiver method tools\/call requires a callback/);
console.log('DEFER: official extension installs client legacy Tasks methods, no modern tools/call or tasks/update server receiver demonstrated');
