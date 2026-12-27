// The throwaway test database must fail with a clear message when it does not start.
// A start that never answers once left the whole check waiting with no error.
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { test } from 'node:test';
import * as helper from './helpers/database.mjs';

// A stand-in for the database program. It never touches a real database.
function standIn({ start, log = '' }) {
  const made = { discarded: 0 };
  made.server = { initialise: async () => {}, start, process: undefined };
  made.log = () => log;
  made.discard = async () => { made.discarded += 1; };
  return made;
}
const never = () => new Promise(() => {});

test('a database that never answers fails within the time limit, and says what to look at', async () => {
  const all = [];
  const make = async () => { const made = standIn({ start: never, log: 'FATAL: could not bind to the port' }); all.push(made); return made; };
  const began = Date.now();
  await assert.rejects(helper.startWithLimit(make, { limitMs: 150, tries: 2 }), (error) => {
    assert.match(error.message, /test database did not start/);
    assert.match(error.message, /2 tries/);
    assert.match(error.message, /could not bind to the port/, 'the database program\'s own last words are shown');
    assert.match(error.message, /postgres/, 'it names what to look for');
    return true;
  });
  assert.ok(Date.now() - began < 5000, 'it does not wait long past the limit');
  assert.equal(all.length, 2, 'it tried twice');
  assert.deepEqual(all.map((made) => made.discarded), [1, 1], 'each failed try is cleared away');
});

test('a database that fails once and then starts is used, after one more try', async () => {
  const all = [];
  const make = async () => {
    const made = standIn({ start: all.length === 0 ? () => Promise.reject(new Error('ended early')) : async () => {} });
    all.push(made);
    return made;
  };
  const used = await helper.startWithLimit(make, { limitMs: 150, tries: 2 });
  assert.equal(all.length, 2);
  assert.equal(used, all[1], 'the second one is the one returned');
  assert.deepEqual(all.map((made) => made.discarded), [1, 0], 'only the failed one is cleared away');
});

test('a database program that ends before it is ready fails at once, not at the time limit', async () => {
  const make = async () => {
    const made = standIn({ start: never });
    const listeners = [];
    made.server.process = { exitCode: null, once: (name, heard) => { if (name === 'exit') listeners.push(heard); } };
    setTimeout(() => listeners.forEach((heard) => heard(1)), 200);
    return made;
  };
  const began = Date.now();
  await assert.rejects(helper.startWithLimit(make, { limitMs: 60000, tries: 1 }), /ended before it was ready/);
  assert.ok(Date.now() - began < 5000);
});

test('a database that starts the first time is not tried twice', async () => {
  let count = 0;
  const used = await helper.startWithLimit(async () => { count += 1; return standIn({ start: async () => {} }); }, { limitMs: 150, tries: 2 });
  assert.equal(count, 1);
  assert.equal(used.discarded, 0);
});

// Stopping. A worker the database program leaves behind keeps the program's output open.
// The test process then cannot end, and the whole check waits with every test already passed.
test('stopping lets go of the database program, so a worker left behind cannot keep the tests from ending', () => {
  const calls = [];
  const stream = (name) => ({ destroy: () => calls.push(name) });
  const program = { stdin: stream('in'), stdout: stream('out'), stderr: stream('err'), unref: () => calls.push('unref') };
  helper.letGo(program);
  assert.deepEqual(calls.sort(), ['err', 'in', 'out', 'unref']);
  assert.doesNotThrow(() => helper.letGo(undefined), 'a database that never started has nothing to let go of');
});

test('a stop that never answers is given up on after its limit', async () => {
  const began = Date.now();
  await helper.stopWithLimit({ stop: never }, 150);
  assert.ok(Date.now() - began < 5000);
  await helper.stopWithLimit({ stop: () => Promise.reject(new Error('already stopped')) }, 150);
});

// Connections. On GitHub a test file sometimes ended on an error after all of its tests had passed, with nothing printed.
test('a connection error while the tests run is printed and still fails the file', () => {
  const pool = new EventEmitter();
  const printed = [];
  helper.watchPool(pool, 'app', () => false, (...words) => printed.push(words));
  const dropped = new Error('the connection was dropped');
  assert.throws(() => pool.emit('error', dropped), (error) => error === dropped, 'the error goes on, so the file fails');
  assert.equal(printed.length, 1);
  assert.match(printed[0][0], /^The app test connection raised an error:$/);
  assert.equal(printed[0][1], dropped, 'the error itself is printed');
});

test('a connection error once the database is stopping is printed and goes no further', () => {
  const pool = new EventEmitter();
  const printed = [];
  let stopping = false;
  helper.watchPool(pool, 'owner', () => stopping, (...words) => printed.push(words));
  stopping = true;
  const dropped = new Error('the connection was dropped');
  assert.doesNotThrow(() => pool.emit('error', dropped));
  assert.equal(printed.length, 1);
  assert.match(printed[0][0], /owner test connection raised an error while the database was stopping/);
  assert.equal(printed[0][1], dropped);
});
