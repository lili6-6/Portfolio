// packages/three-world/src/json-value.ts
var JSON_TEXT_SLICE_UNITS = 1048576;
var sliceValues = 16384;
var JsonValueBudgetError = class extends Error {
  constructor(code) {
    super(code);
    this.code = code;
  }
  code;
};
var turn = () => new Promise((resolve) => setTimeout(resolve, 0));
var invalid = () => {
  throw new JsonValueBudgetError("JSON_VALUE_REQUIRED");
};
var exceeded = () => {
  throw new JsonValueBudgetError("JSON_BYTE_BUDGET_EXCEEDED");
};
async function utf8ByteLength(value, maximumBytes, check = () => {
}) {
  if (!Number.isSafeInteger(maximumBytes) || maximumBytes < 0) throw new RangeError("JSON_BYTE_BUDGET_INVALID");
  let bytes2 = 0, index = 0;
  check();
  while (index < value.length) {
    const end = Math.min(value.length, index + JSON_TEXT_SLICE_UNITS);
    while (index < end) {
      const code = value.charCodeAt(index++);
      if (code < 128) bytes2++;
      else if (code < 2048) bytes2 += 2;
      else if (code >= 55296 && code <= 56319 && index < value.length && value.charCodeAt(index) >= 56320 && value.charCodeAt(index) <= 57343) {
        index++;
        bytes2 += 4;
      } else bytes2 += 3;
    }
    if (bytes2 > maximumBytes) exceeded();
    if (index < value.length) {
      await turn();
      check();
    }
  }
  check();
  return bytes2;
}
async function inspectJson(value, maximumBytes, detach, check) {
  if (!Number.isSafeInteger(maximumBytes) || maximumBytes < 0) throw new RangeError("JSON_BYTE_BUDGET_INVALID");
  const active = /* @__PURE__ */ new Set(), stack = [];
  let bytes2 = 0, work = 0, textWork;
  const add = (count) => {
    bytes2 += count;
    if (bytes2 > maximumBytes) exceeded();
  };
  const text = (value2) => {
    add(2);
    let index = 0;
    const chunk = () => {
      const end = Math.min(value2.length, index + JSON_TEXT_SLICE_UNITS);
      let size = 0;
      while (index < end) {
        const code = value2.charCodeAt(index++);
        if (code === 34 || code === 92) size += 2;
        else if (code < 32) size += [8, 9, 10, 12, 13].includes(code) ? 2 : 6;
        else if (code < 128) size++;
        else if (code < 2048) size += 2;
        else if (code >= 55296 && code <= 56319) {
          if (index < value2.length && value2.charCodeAt(index) >= 56320 && value2.charCodeAt(index) <= 57343) {
            index++;
            size += 4;
          } else size += 6;
        } else if (code >= 56320 && code <= 57343) size += 6;
        else size += 3;
      }
      add(size);
    };
    chunk();
    if (index < value2.length) textWork = (async () => {
      while (index < value2.length) {
        await turn();
        check();
        chunk();
      }
    })();
  };
  const copy2 = (raw) => {
    if (raw === null) {
      add(4);
      return raw;
    }
    if (typeof raw === "boolean") {
      add(raw ? 4 : 5);
      return raw;
    }
    if (typeof raw === "string") {
      text(raw);
      return raw;
    }
    if (typeof raw === "number" && Number.isFinite(raw)) {
      add(String(raw).length);
      return raw === 0 ? 0 : raw;
    }
    if (!raw || typeof raw !== "object") return invalid();
    const array = Array.isArray(raw), prototype = Object.getPrototypeOf(raw);
    if (!array && prototype !== Object.prototype && prototype !== null || active.has(raw)) invalid();
    const source = raw, keys = array ? void 0 : Object.keys(raw), length = array ? raw.length : keys.length;
    const target = detach ? array ? new Array(length) : {} : source;
    add(2);
    active.add(raw);
    stack.push({ source, target, keys, length, index: 0 });
    return target;
  };
  check();
  const saved = copy2(value);
  if (textWork) {
    await textWork;
    textWork = void 0;
  }
  while (stack.length) {
    const frame = stack[stack.length - 1];
    if (frame.index === frame.length) {
      active.delete(frame.source);
      stack.pop();
      continue;
    }
    const index = frame.index++, key = frame.keys?.[index] ?? index;
    if (index) add(1);
    if (frame.keys) {
      text(String(key));
      if (textWork) {
        await textWork;
        textWork = void 0;
      }
      add(1);
    }
    const child = copy2(frame.source[key]);
    if (textWork) {
      await textWork;
      textWork = void 0;
    }
    if (detach) {
      if (key === "__proto__") Object.defineProperty(frame.target, key, { value: child, enumerable: true, writable: true, configurable: true });
      else frame.target[key] = child;
    }
    if (++work === sliceValues) {
      work = 0;
      await turn();
      check();
    }
  }
  check();
  return { value: saved, bytes: bytes2 };
}
async function jsonValueByteLength(value, maximumBytes, check = () => {
}) {
  return (await inspectJson(value, maximumBytes, false, check)).bytes;
}

// packages/multiplayer/src/client.ts
import { parseReplicationSampling } from "@worldkit/three";

// packages/multiplayer/src/capabilities.mjs
var ROOM_CAPABILITIES = Object.freeze({ maximumPlayers: 8 });

// packages/multiplayer/src/config.ts
var ROOM_LIMITS = Object.freeze({
  inputReceipts: 512,
  players: ROOM_CAPABILITIES.maximumPlayers,
  replicationConcurrency: 4,
  connections: 16,
  sessionHistory: 128,
  pendingCommands: 16,
  pendingQueries: 32,
  ingressBytes: 32 * 1024,
  stateBytes: 32 * 1024 * 1024,
  resourceBytes: 64 * 1024 * 1024,
  outgoingBytes: 72 * 1024 * 1024,
  allowedResources: 256,
  requestsToRecover: 32,
  requestHistory: 128,
  heartbeatMilliseconds: 1e3,
  connectionTimeoutMilliseconds: 5e3,
  resumeMilliseconds: 1e4,
  prepareMilliseconds: 3e4,
  ackMilliseconds: 5e3,
  retryMilliseconds: 250,
  pollMilliseconds: 50,
  progressTimeoutMilliseconds: 2e3,
  cleanupMilliseconds: 1e4,
  commandMilliseconds: 3e4,
  closeMilliseconds: 1e3
});
function roomLimits(overrides = {}) {
  const result = { ...ROOM_LIMITS, ...overrides };
  for (const [key, value] of Object.entries(result))
    if (!Number.isSafeInteger(value) || value <= 0 || key.endsWith("Milliseconds") && value > 2147483647)
      throw Error("ROOM_LIMIT_INVALID:" + key);
  if (result.inputReceipts > 512 || result.players > ROOM_CAPABILITIES.maximumPlayers || result.replicationConcurrency > ROOM_LIMITS.players || result.connections > 64 || result.pendingCommands > ROOM_LIMITS.pendingCommands || result.pendingQueries > ROOM_LIMITS.pendingQueries || result.sessionHistory > 128 || result.allowedResources > 256 || result.requestsToRecover > 128 || result.requestHistory > 128 || result.ingressBytes > ROOM_LIMITS.ingressBytes || result.stateBytes > ROOM_LIMITS.stateBytes || result.resourceBytes > ROOM_LIMITS.resourceBytes || result.outgoingBytes > ROOM_LIMITS.outgoingBytes)
    throw Error("ROOM_LIMIT_EXCEEDS_SDK_BUDGET");
  return Object.freeze(result);
}

// packages/multiplayer/src/contracts.ts
var sameIdentity = (a, b) => canonical(a) === canonical(b);
function canonical(value) {
  return JSON.stringify(
    value,
    (_key, item) => item && typeof item === "object" && !Array.isArray(item) ? Object.fromEntries(
      Object.entries(item).sort(([a], [b]) => a.localeCompare(b))
    ) : item
  );
}
function roomError(code) {
  throw Object.assign(new Error(code), { code });
}
function identifier(value) {
  return typeof value === "string" && value.length > 0 && value.length <= 256;
}
function validateIdentity(value) {
  if (!value || value.protocolVersion !== 1 || !Number.isSafeInteger(value.roomEpoch) || value.roomEpoch < 0 || ![value.roomId, value.runtimeHash, value.contentHash].every(identifier))
    roomError("PROTOCOL_MISMATCH");
}

// packages/multiplayer/src/diagnostics.ts
function replicaDiagnosticCode(cause) {
  try {
    const own = (name) => cause && typeof cause === "object" ? Object.getOwnPropertyDescriptor(cause, name)?.value : void 0;
    const value = own("code"), message = own("message"), code = typeof value === "string" ? value : typeof message === "string" ? message : "";
    return /^[A-Z][A-Z0-9_]{1,95}(?=:|$)/.exec(code)?.[0] ?? "REPLICA_PREPARATION_FAILED";
  } catch {
    return "REPLICA_PREPARATION_FAILED";
  }
}
function observeRoom(observer, event) {
  try {
    observer?.(event);
  } catch {
  }
}
var integer = (value) => typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
var identifier2 = (value) => typeof value === "string" && value.length > 0 && value.length <= 256;
function diagnosticInput(binding, inputSequence) {
  try {
    if (!integer(inputSequence) || !binding?.room) return {};
    const reference = (value) => value && integer(value.worldEpoch) && integer(value.incarnation) && identifier2(value.id) ? { worldEpoch: value.worldEpoch, id: value.id, incarnation: value.incarnation } : null;
    const room = binding.room, actor = reference(binding.actor), driver = binding.driver === null ? null : reference(binding.driver);
    const endpoint = binding.endpoint, entity = endpoint ? reference(endpoint.entity) : null;
    if (room.protocolVersion !== 1 || !integer(room.roomEpoch) || ![room.roomId, room.runtimeHash, room.contentHash, binding.playerSessionId].every(identifier2) || !actor || binding.driver !== null && !driver || ![binding.connectionEpoch, binding.controlBindingVersion, binding.executionBindingRevision, binding.effectiveTick].every(integer) || endpoint !== null && (!endpoint || !entity || !identifier2(endpoint.endpointId) || !integer(endpoint.generation))) return {};
    return { inputSequence, bindingKey: canonical({ room: { protocolVersion: 1, roomId: room.roomId, roomEpoch: room.roomEpoch, runtimeHash: room.runtimeHash, contentHash: room.contentHash }, playerSessionId: binding.playerSessionId, connectionEpoch: binding.connectionEpoch, controlBindingVersion: binding.controlBindingVersion, actor, executionBindingRevision: binding.executionBindingRevision, effectiveTick: binding.effectiveTick, driver, endpoint: endpoint && entity ? { entity, endpointId: endpoint.endpointId, generation: endpoint.generation } : null }) };
  } catch {
    return {};
  }
}

// packages/multiplayer/src/client.ts
var error = (code) => Object.assign(new Error(code), { code });
var integer2 = (value) => Number.isSafeInteger(value) && Number(value) >= 0;
var bytes = (value) => new TextEncoder().encode(JSON.stringify(value)).length;
var copy = (value) => structuredClone(value);
var RoomClient = class {
  limits;
  options;
  identity;
  socket;
  detach;
  generation = 0;
  nextRpc = 0;
  nextRequest = 0;
  disposed = false;
  welcome;
  resumeToken = null;
  phase = "suspended";
  binding;
  bindingAcknowledged = -1;
  bindingAck;
  pending = /* @__PURE__ */ new Map();
  ackWaits = /* @__PURE__ */ new Set();
  unknownRequests = /* @__PURE__ */ new Set();
  replica;
  heartbeat;
  heartbeatWork;
  incomingBulk;
  connecting;
  cancelOpening;
  startup = [];
  startupBytes = 0;
  worlds = [];
  worldBytes = 0;
  preparing = false;
  prepareGeneration = 0;
  prepareAbort;
  latestInput = 0;
  latestEdge = 0;
  resourceTail = Promise.resolve();
  resourceCount = 0;
  resourceAbort = new AbortController();
  currentWorld;
  appliedWorld;
  replicationSampling = { schemaVersion: 1 };
  constructor(options) {
    validateIdentity(options.identity);
    if (!options.credential) roomError("CREDENTIAL_REQUIRED");
    this.options = options;
    this.identity = copy(options.identity);
    this.limits = roomLimits(options.limits);
    this.replica = options.replica;
  }
  setReplica(replica) {
    this.alive();
    if (this.replica && this.replica !== replica)
      roomError("REPLICA_ALREADY_ATTACHED");
    this.replica = replica;
    this.drainWorlds();
  }
  commandMaximum(kind) {
    return kind === "heartbeat" ? this.limits.pendingCommands : Math.max(1, this.limits.pendingCommands - 1);
  }
  /** Transport sampling hint only; it neither reserves a slot nor grants SDK control. */
  get inputCapacity() {
    const pendingInputs = [...this.pending.values()].filter(
      (row) => row.kind === "input"
    ).length;
    return {
      pendingInputs,
      available: !this.disposed && this.socket?.readyState === 1 && pendingInputs === 0 && this.pending.size < this.commandMaximum("input") && (this.socket.bufferedAmount ?? 0) <= this.limits.outgoingBytes
    };
  }
  snapshot() {
    return copy({
      room: this.identity,
      connected: !!this.welcome && this.socket?.readyState === 1,
      phase: this.phase,
      binding: this.binding ?? null,
      bindingAcknowledged: this.bindingAcknowledged,
      resumeToken: this.resumeToken,
      pendingRequestIds: [...this.unknownRequests],
      pendingCommands: this.pending.size
    });
  }
  connect(options = {}) {
    this.alive();
    if (this.connecting) return this.connecting;
    if (this.socket) roomError("CLIENT_ALREADY_CONNECTED");
    const ids = [
      .../* @__PURE__ */ new Set([
        ...this.unknownRequests,
        ...options.pendingRequestIds ?? []
      ])
    ];
    if (ids.length > this.limits.requestsToRecover || ids.some((id) => !/^request-(0|[1-9]\d*)$/.test(id)))
      roomError("RECOVERY_BUDGET_EXCEEDED");
    const generation = ++this.generation, socket = (this.options.socketFactory ?? ((url) => new WebSocket(url)))(
      this.options.url
    );
    this.socket = socket;
    this.phase = "preparing";
    this.binding = void 0;
    this.bindingAcknowledged = -1;
    this.startup = [];
    this.startupBytes = 0;
    const message = (event) => {
      if (generation !== this.generation) return;
      try {
        this.receiveMessage(event.data, generation);
      } catch {
        this.disconnect("PROTOCOL_INVALID", true);
      }
    };
    const closed = () => {
      if (generation === this.generation)
        this.disconnect("CONNECTION_CLOSED", false);
    };
    const failed = () => {
      if (generation === this.generation)
        this.disconnect("CONNECTION_FAILED", true);
    };
    socket.addEventListener("message", message);
    socket.addEventListener("close", closed);
    socket.addEventListener("error", failed);
    this.detach = () => {
      socket.removeEventListener("message", message);
      socket.removeEventListener("close", closed);
      socket.removeEventListener("error", failed);
    };
    const task = (async () => {
      if (socket.readyState !== 1)
        await new Promise((resolve, reject) => {
          const timer = setTimeout(() => {
            finish();
            reject(error("CONNECTION_TIMEOUT"));
          }, this.limits.commandMilliseconds);
          const opened = () => {
            finish();
            resolve();
          }, finish = () => {
            clearTimeout(timer);
            socket.removeEventListener("open", opened);
            if (this.cancelOpening === cancel) this.cancelOpening = void 0;
          };
          const cancel = (cause) => {
            finish();
            reject(cause);
          };
          this.cancelOpening = cancel;
          socket.addEventListener("open", opened);
        });
      if (generation !== this.generation) throw error("CONNECTION_CLOSED");
      const command = options.resumeToken ? {
        kind: "resume",
        identity: this.identity,
        credential: this.options.credential,
        resumeToken: options.resumeToken,
        pendingRequestIds: ids,
        supportedReplicationSchemas: [1, 2]
      } : {
        kind: "join",
        identity: this.identity,
        credential: this.options.credential,
        supportedReplicationSchemas: [1, 2]
      };
      const welcome = await this.rpc(command);
      if (generation !== this.generation) throw error("CONNECTION_CLOSED");
      validateIdentity(welcome.room);
      if (!sameIdentity(welcome.room, this.identity) || !identifier(welcome.playerSessionId) || !identifier(welcome.resumeToken) || !integer2(welcome.connectionEpoch) || !integer2(welcome.requestSequenceThrough) || !integer2(welcome.heartbeatMilliseconds) || welcome.heartbeatMilliseconds === 0 || !Array.isArray(welcome.recovered))
        throw error("PROTOCOL_INVALID");
      this.nextRequest = Math.max(
        this.nextRequest,
        welcome.requestSequenceThrough,
        ...ids.map((id) => Number(id.slice(8)))
      );
      this.welcome = copy(welcome);
      this.replicationSampling = parseReplicationSampling(welcome.replicationSampling === void 0 ? { schemaVersion: 1 } : welcome.replicationSampling);
      this.resumeToken = welcome.resumeToken;
      for (const recovered of welcome.recovered) {
        if (recovered.result.kind === "pending")
          this.unknownRequests.add(recovered.requestId);
        else this.unknownRequests.delete(recovered.requestId);
      }
      this.startHeartbeat(welcome.heartbeatMilliseconds);
      const startup = this.startup;
      this.startup = [];
      this.startupBytes = 0;
      for (const event of startup) this.event(event);
      return copy(welcome);
    })();
    this.connecting = task;
    void task.catch(() => {
      if (generation === this.generation)
        this.disconnect("CONNECT_FAILED", true);
    }).finally(() => {
      if (this.connecting === task) this.connecting = void 0;
    });
    return task;
  }
  alive() {
    if (this.disposed) roomError("CLIENT_CLOSED");
  }
  connected() {
    this.alive();
    if (!this.welcome || this.socket?.readyState !== 1)
      roomError("CONNECTION_REQUIRED");
  }
  active() {
    this.connected();
    if (this.phase !== "active" || !this.binding || this.bindingAcknowledged !== this.binding.bindingSequence)
      roomError("PLAYER_NOT_ACTIVE");
    return this.binding;
  }
  rpc(command, signal, timeout = this.limits.commandMilliseconds) {
    this.alive();
    const socket = this.socket;
    if (socket?.readyState !== 1)
      return Promise.reject(error("CONNECTION_REQUIRED"));
    if (signal?.aborted) return Promise.reject(error("REQUEST_ABORTED"));
    const maximum = this.commandMaximum(command.kind);
    if (this.pending.size >= maximum)
      return Promise.reject(
        Object.assign(error("COMMAND_BUDGET_EXCEEDED"), {
          commandKind: command.kind,
          pendingCommands: this.pending.size
        })
      );
    const id = `rpc-${++this.nextRpc}`, envelope = { id, room: this.identity, command }, data = JSON.stringify(envelope);
    if (new TextEncoder().encode(data).length > this.limits.ingressBytes)
      return Promise.reject(error("INGRESS_BUDGET_EXCEEDED"));
    if (socket.bufferedAmount !== void 0 && socket.bufferedAmount > this.limits.outgoingBytes)
      return Promise.reject(error("CONNECTION_BACKPRESSURE"));
    return new Promise((resolve, reject) => {
      const settle = (cause, value) => {
        const row2 = this.pending.get(id);
        if (!row2) return;
        this.pending.delete(id);
        clearTimeout(row2.timer);
        row2.abort?.();
        if (cause) reject(cause);
        else resolve(value);
      };
      const timer = setTimeout(() => settle(error("COMMAND_TIMEOUT")), timeout);
      const row = {
        kind: command.kind,
        resolve: (value) => settle(void 0, value),
        reject: (cause) => settle(cause),
        timer,
        ...this.options.onDiagnostic && command.kind === "input" ? { diagnostic: diagnosticInput(command.input.binding, command.input.inputSequence) } : {}
      };
      if (signal) {
        const abort = () => settle(error("REQUEST_ABORTED"));
        signal.addEventListener("abort", abort, { once: true });
        row.abort = () => signal.removeEventListener("abort", abort);
      }
      this.pending.set(id, row);
      try {
        const startedAtMilliseconds = this.options.onDiagnostic ? performance.now() : 0;
        socket.send(data);
        if (this.options.onDiagnostic && command.kind === "input") observeRoom(this.options.onDiagnostic, { stage: "client.input.sent", atMilliseconds: performance.now(), startedAtMilliseconds, rpcId: id, ...row.diagnostic, bufferedBytes: socket.bufferedAmount ?? 0 });
      } catch {
        settle(error("CONNECTION_SEND_FAILED"));
      }
    });
  }
  receive(data) {
    const startedAtMilliseconds = this.options.onDiagnostic ? performance.now() : 0;
    let parsedAtMilliseconds, byteLength;
    let messageKind = "other";
    let diagnostic = {};
    let outcome = "fulfilled";
    let replyOk;
    try {
      if (typeof data !== "string" || (byteLength = new TextEncoder().encode(data).length) > this.limits.outgoingBytes)
        throw error("PROTOCOL_INVALID");
      const message = JSON.parse(data);
      if (this.options.onDiagnostic) parsedAtMilliseconds = performance.now();
      if (!message || typeof message !== "object")
        throw error("PROTOCOL_INVALID");
      const envelope = message;
      if (envelope.kind === "reply") {
        if (!identifier(envelope.id) || typeof envelope.ok !== "boolean")
          throw error("PROTOCOL_INVALID");
        const pending = this.pending.get(envelope.id);
        if (!pending) return;
        if (this.options.onDiagnostic) {
          replyOk = envelope.ok;
          messageKind = pending.kind === "input" ? "input.reply" : pending.kind === "resource" ? "resource.reply" : "other";
          if (pending.kind === "input") diagnostic = { ...pending.diagnostic, rpcId: envelope.id };
        }
        if (envelope.ok) {
          const limit = pending.kind === "resource" ? this.limits.resourceBytes : this.limits.stateBytes;
          if (bytes(envelope.result) > limit) {
            pending.reject(error("REPLY_BUDGET_EXCEEDED"));
            return;
          }
          pending.resolve(envelope.result);
        } else {
          if (typeof envelope.error !== "string") throw error("PROTOCOL_INVALID");
          pending.reject(error(envelope.error));
        }
        return;
      }
      if (envelope.kind !== "event" || !envelope.event)
        throw error("PROTOCOL_INVALID");
      if (this.options.onDiagnostic) {
        messageKind = envelope.event.kind === "world" ? "world" : envelope.event.kind === "input.receipt" ? "input.receipt" : "other";
        if (envelope.event.kind === "input.receipt") diagnostic = diagnosticInput(envelope.event.value.binding, envelope.event.value.inputSequence);
      }
      if (!this.welcome) {
        const size = bytes(envelope.event);
        if (this.startup.length >= this.limits.pendingCommands || this.startupBytes + size > this.limits.outgoingBytes)
          throw error("EVENT_BUDGET_EXCEEDED");
        this.startup.push(envelope.event);
        this.startupBytes += size;
        return;
      }
      this.event(envelope.event);
    } catch (cause) {
      outcome = "rejected";
      throw cause;
    } finally {
      if (this.options.onDiagnostic) observeRoom(this.options.onDiagnostic, { stage: "client.message", message: messageKind, outcome, ...replyOk === void 0 ? {} : { replyOk }, startedAtMilliseconds, ...parsedAtMilliseconds === void 0 ? {} : { parsedAtMilliseconds }, atMilliseconds: performance.now(), ...byteLength === void 0 ? {} : { byteLength }, ...diagnostic });
    }
  }
  event(event) {
    switch (event.kind) {
      case "world":
        this.enqueueWorld(event.batch);
        break;
      case "player.binding": {
        const value = event.value;
        if (!integer2(value.bindingSequence) || !sameIdentity(value.binding.room, this.identity) || value.binding.playerSessionId !== this.welcome.playerSessionId || value.binding.connectionEpoch !== this.welcome.connectionEpoch)
          throw error("BINDING_INVALID");
        if (this.binding && value.bindingSequence < this.binding.bindingSequence)
          return;
        if (this.binding?.bindingSequence === value.bindingSequence && !sameIdentity(this.binding, value))
          throw error("BINDING_CONFLICT");
        if (this.binding?.bindingSequence !== value.bindingSequence) {
          this.releaseLocal();
          const grant = (v) => {
            const {
              room,
              playerSessionId,
              connectionEpoch,
              controlBindingVersion,
              actor
            } = v.binding;
            return {
              room,
              playerSessionId,
              connectionEpoch,
              controlBindingVersion,
              actor
            };
          };
          if (!this.binding || !sameIdentity(grant(this.binding), grant(value)))
            this.latestInput = this.latestEdge = 0;
          this.bindingAcknowledged = -1;
          this.binding = copy(value);
          this.cancelObsoleteAckWaits();
        }
        this.ackBinding(value);
        break;
      }
      case "player.phase":
        if (![
          "preparing",
          "awaiting-applied",
          "active",
          "suspended",
          "cleaning",
          "left"
        ].includes(event.phase))
          throw error("PROTOCOL_INVALID");
        this.phase = event.phase;
        if (event.phase !== "active") this.releaseLocal();
        break;
      case "room.reset": {
        validateIdentity(event.room);
        if (event.room.roomId !== this.identity.roomId || event.room.runtimeHash !== this.identity.runtimeHash || event.room.contentHash !== this.identity.contentHash || event.room.roomEpoch <= this.identity.roomEpoch)
          throw error("ROOM_EPOCH_INVALID");
        if (!integer2(event.connectionEpoch) || event.connectionEpoch <= this.welcome.connectionEpoch)
          throw error("ROOM_CONNECTION_EPOCH_INVALID");
        this.welcome = {
          ...this.welcome,
          room: copy(event.room),
          connectionEpoch: event.connectionEpoch
        };
        this.resourceAbort.abort(error("ROOM_RESET"));
        this.resourceAbort = new AbortController();
        this.identity = copy(event.room);
        this.phase = "preparing";
        this.binding = void 0;
        this.bindingAcknowledged = -1;
        this.unknownRequests.clear();
        this.nextRequest = 0;
        this.latestInput = this.latestEdge = 0;
        this.releaseLocal();
        this.clearPrepares();
        this.replica?.reset();
        for (const pending of [...this.pending.values()])
          if (pending.kind !== "reset" && pending.kind !== "resource")
            pending.reject(error("ROOM_RESET"));
        break;
      }
      case "room.ended":
        if (!sameIdentity(event.room, this.identity)) return;
        this.resumeToken = null;
        this.disconnect("ROOM_ENDED", true);
        this.phase = "left";
        break;
      case "input.receipt":
        if (!sameIdentity(event.value.binding.room, this.identity) || event.value.binding.playerSessionId !== this.welcome.playerSessionId)
          throw error("PROTOCOL_INVALID");
        break;
      default:
        throw error("PROTOCOL_INVALID");
    }
    try {
      this.options.onEvent?.(copy(event));
    } catch {
    }
  }
  /** Only acknowledgements retry automatically; gameplay requests always recover by identity/query. */
  async acknowledge(command, current, signal) {
    const deadline = Date.now() + this.limits.ackMilliseconds;
    while (current() && !signal?.aborted) {
      const remaining = deadline - Date.now();
      if (remaining <= 0) throw error("ACK_TIMEOUT");
      try {
        return await this.rpc(
          command,
          signal,
          Math.min(this.limits.retryMilliseconds, remaining)
        );
      } catch (cause) {
        if (!current() || signal?.aborted) throw error("ACK_SUPERSEDED");
        const detail = cause;
        const localBackpressure = detail.code === "COMMAND_BUDGET_EXCEEDED" && detail.commandKind === command.kind;
        if (detail.code !== "COMMAND_TIMEOUT" && !localBackpressure)
          throw cause;
        if (Date.now() >= deadline) throw error("ACK_TIMEOUT");
        if (localBackpressure)
          await this.waitForAckCapacity(
            Math.min(this.limits.retryMilliseconds, deadline - Date.now()),
            current,
            signal
          );
      }
    }
    throw error("ACK_SUPERSEDED");
  }
  waitForAckCapacity(milliseconds, current, signal) {
    return new Promise((resolve) => {
      const finish = () => {
        clearTimeout(timer);
        this.ackWaits.delete(wait);
        signal?.removeEventListener("abort", finish);
        resolve();
      };
      const wait = {
        current: () => current() && !signal?.aborted,
        cancel: finish
      }, timer = setTimeout(finish, milliseconds);
      this.ackWaits.add(wait);
      signal?.addEventListener("abort", finish, { once: true });
      if (!wait.current()) finish();
    });
  }
  cancelObsoleteAckWaits() {
    for (const wait of this.ackWaits) if (!wait.current()) wait.cancel();
  }
  ackBinding(value) {
    if (this.bindingAck?.sequence === value.bindingSequence && this.bindingAck.generation === this.generation)
      return;
    const generation = this.generation, task = { sequence: value.bindingSequence, generation };
    this.bindingAck = task;
    const current = () => generation === this.generation && sameIdentity(this.binding, value);
    void this.acknowledge(
      { kind: "player.binding.applied", value: copy(value) },
      current
    ).then(
      () => {
        if (current()) this.bindingAcknowledged = value.bindingSequence;
      },
      (cause) => {
        if (current() && cause.code === "ACK_TIMEOUT")
          this.disconnect("BINDING_ACK_TIMEOUT", true);
      }
    ).finally(() => {
      if (this.bindingAck === task) this.bindingAck = void 0;
    });
  }
  enqueueWorld(batch) {
    if (!sameIdentity(batch.room, this.identity)) return;
    if (this.replicationSampling.schemaVersion === 2) {
      if (batch.replicationSchemaVersion !== 2 || batch.publicationIntervalTicks !== this.replicationSampling.publicationIntervalTicks || !integer2(batch.publicationSequence)) throw error("REPLICATION_SAMPLING_MISMATCH");
    } else if (batch.replicationSchemaVersion !== void 0 || batch.publicationSequence !== void 0 || batch.publicationIntervalTicks !== void 0) throw error("REPLICATION_SCHEMA_UNSUPPORTED");
    const size = bytes(batch);
    if (size > this.limits.stateBytes) throw error("WORLD_BUDGET_EXCEEDED");
    const body = canonical(batch);
    if (this.currentWorld === body || this.worlds.some((value) => canonical(value) === body))
      return;
    if (this.appliedWorld?.body === body) {
      const generation = this.generation, prepareGeneration = this.prepareGeneration, value = this.appliedWorld.cursor;
      const current = () => generation === this.generation && prepareGeneration === this.prepareGeneration && sameIdentity(this.appliedWorld?.cursor, value);
      void this.acknowledge(
        { kind: "world.applied", cursor: value },
        current
      ).catch((cause) => {
        if (current() && cause.code === "ACK_TIMEOUT")
          this.disconnect("WORLD_ACK_TIMEOUT", true);
      });
      return;
    }
    if (batch.kind === "baseline") {
      this.clearPrepares();
      this.phase = "preparing";
      this.releaseLocal();
    }
    if (this.worlds.length >= this.limits.pendingCommands || this.worldBytes + size > this.limits.outgoingBytes)
      throw error("WORLD_BUDGET_EXCEEDED");
    this.worlds.push(copy(batch));
    this.worldBytes += size;
    this.drainWorlds();
  }
  drainWorlds() {
    if (this.preparing || !this.replica || !this.welcome || !this.worlds.length)
      return;
    const replica = this.replica, generation = this.generation, prepareGeneration = this.prepareGeneration, batch = this.worlds.shift();
    this.worldBytes -= bytes(batch);
    this.preparing = true;
    this.currentWorld = canonical(batch);
    const controller = new AbortController();
    this.prepareAbort = controller;
    const startedAtMilliseconds = performance.now();
    observeRoom(this.options.onDiagnostic, { stage: "client.replica.prepare", atMilliseconds: startedAtMilliseconds, simulationTick: batch.simulationTick });
    const timer = setTimeout(() => {
      if (generation !== this.generation || prepareGeneration !== this.prepareGeneration)
        return;
      this.clearPrepares();
      this.phase = "preparing";
      this.releaseLocal();
      observeRoom(this.options.onDiagnostic, { stage: "client.replica.failed", startedAtMilliseconds, atMilliseconds: performance.now(), errorCode: "REPLICA_PREPARE_TIMEOUT" });
      void this.rpc({ kind: "resync" }).catch(() => {
      });
    }, this.limits.prepareMilliseconds);
    void (async () => {
      let prepared;
      try {
        prepared = await replica.prepare(batch, controller.signal);
        if (controller.signal.aborted || generation !== this.generation || prepareGeneration !== this.prepareGeneration) {
          prepared.dispose();
          prepared = void 0;
          return;
        }
        const applied = replica.apply(prepared);
        if (applied.replicationSchemaVersion !== batch.replicationSchemaVersion || applied.publicationSequence !== batch.publicationSequence) throw error("REPLICATION_APPLIED_MISMATCH");
        observeRoom(this.options.onDiagnostic, { stage: "client.replica.apply", startedAtMilliseconds, atMilliseconds: performance.now(), simulationTick: applied.simulationTick });
        prepared = void 0;
        this.appliedWorld = { body: canonical(batch), cursor: copy(applied) };
        this.cancelObsoleteAckWaits();
        await this.acknowledge(
          {
            kind: "world.applied",
            cursor: {
              room: applied.room,
              baselineId: applied.baselineId,
              sequence: applied.sequence,
              simulationTick: applied.simulationTick,
              committedTransitionThrough: applied.committedTransitionThrough,
              ...applied.replicationSchemaVersion === 2 ? { replicationSchemaVersion: 2, publicationSequence: applied.publicationSequence } : {}
            }
          },
          () => generation === this.generation && prepareGeneration === this.prepareGeneration,
          controller.signal
        );
      } catch (cause) {
        prepared?.dispose();
        if (generation === this.generation && prepareGeneration === this.prepareGeneration) {
          if (cause.code === "ACK_TIMEOUT") {
            this.disconnect("WORLD_ACK_TIMEOUT", true);
            return;
          }
          observeRoom(this.options.onDiagnostic, { stage: "client.replica.failed", startedAtMilliseconds, atMilliseconds: performance.now(), errorCode: replicaDiagnosticCode(cause) });
          this.phase = "preparing";
          this.releaseLocal();
          void this.rpc({ kind: "resync" }).catch(() => {
          });
        }
      } finally {
        clearTimeout(timer);
        if (this.prepareAbort === controller) this.prepareAbort = void 0;
        if (generation === this.generation && prepareGeneration === this.prepareGeneration) {
          this.preparing = false;
          this.currentWorld = void 0;
          this.drainWorlds();
        }
      }
    })();
  }
  clearPrepares() {
    this.prepareGeneration++;
    this.prepareAbort?.abort();
    this.prepareAbort = void 0;
    this.preparing = false;
    this.worlds = [];
    this.worldBytes = 0;
    this.currentWorld = void 0;
    this.appliedWorld = void 0;
    this.cancelObsoleteAckWaits();
  }
  releaseLocal(reason = "state-change") {
    try {
      this.options.onReleaseInput?.(reason);
    } catch {
    }
  }
  receiveMessage(data, generation) {
    const bulk = typeof data === "string" && data.length > this.limits.stateBytes && this.welcome && this.phase !== "left" && [...this.pending].find(([id2, pending2]) => pending2.kind === "resource" && data.startsWith('{"kind":"reply","id":' + JSON.stringify(id2) + ',"ok":true,"result":'));
    if (!bulk) {
      this.receive(data);
      return;
    }
    const previous = this.incomingBulk;
    if (previous && previous.generation === generation && this.pending.get(previous.id) === previous.pending || data.length > this.limits.outgoingBytes) throw error("PROTOCOL_INVALID");
    const [id, pending] = bulk, token = { id, pending, generation };
    const current = () => generation === this.generation && this.phase !== "left" && this.socket?.readyState === 1 && this.pending.get(id) === pending && this.incomingBulk === token;
    this.incomingBulk = token;
    const reset = (cause) => {
      const code = cause?.code;
      if (code !== "ROOM_RESET" && code !== "ROOM_RESETTING" && code !== "STALE_ROOM_EPOCH") throw cause;
    };
    void (async () => {
      if (this.heartbeatWork) await this.heartbeatWork.catch(reset);
      if (!current()) return;
      await this.heartbeatOnce().catch(reset);
    })().then(async () => {
      if (!current()) return;
      try {
        if (data.length <= JSON_TEXT_SLICE_UNITS) {
          this.receive(data);
          return;
        }
        const check = () => {
          if (!current()) throw error("RESOURCE_DECODE_STALE");
        };
        const renew = async () => {
          if (this.heartbeatWork) await this.heartbeatWork.catch(reset);
          check();
          await this.heartbeatOnce().catch(reset);
          check();
        };
        const startedAtMilliseconds = this.options.onDiagnostic ? performance.now() : 0;
        let byteLength, parsedAtMilliseconds, outcome = "fulfilled";
        try {
          byteLength = await utf8ByteLength(data, this.limits.outgoingBytes, check);
          await renew();
          const envelope = JSON.parse(data);
          if (this.options.onDiagnostic) parsedAtMilliseconds = performance.now();
          if (envelope?.kind !== "reply" || envelope.id !== id || envelope.ok !== true) {
            this.receive(data);
            return;
          }
          await renew();
          let size;
          try {
            size = await jsonValueByteLength(envelope.result, this.limits.resourceBytes, check);
          } catch (cause) {
            if (cause instanceof JsonValueBudgetError && cause.code === "JSON_BYTE_BUDGET_EXCEEDED") {
              pending.reject(error("REPLY_BUDGET_EXCEEDED"));
              return;
            }
            throw cause;
          }
          check();
          if (size > this.limits.resourceBytes) {
            pending.reject(error("REPLY_BUDGET_EXCEEDED"));
            return;
          }
          pending.resolve(envelope.result);
        } catch (cause) {
          outcome = "rejected";
          throw cause;
        } finally {
          if (this.options.onDiagnostic) observeRoom(this.options.onDiagnostic, { stage: "client.message", message: "resource.reply", replyOk: true, outcome, startedAtMilliseconds, ...parsedAtMilliseconds === void 0 ? {} : { parsedAtMilliseconds }, atMilliseconds: performance.now(), ...byteLength === void 0 ? {} : { byteLength } });
        }
      } catch {
        if (current()) this.disconnect("PROTOCOL_INVALID", true);
      }
    }, () => {
    }).finally(() => {
      if (this.incomingBulk === token) this.incomingBulk = void 0;
    });
  }
  heartbeatOnce() {
    if (this.heartbeatWork) return this.heartbeatWork;
    const generation = this.generation;
    const work = this.rpc({ kind: "heartbeat" }).catch((cause) => {
      const code = cause?.code;
      if (code !== "ROOM_RESET" && code !== "ROOM_RESETTING" && code !== "STALE_ROOM_EPOCH" && generation === this.generation && this.phase !== "left" && this.socket?.readyState === 1) this.disconnect("HEARTBEAT_FAILED", true);
      throw cause;
    }).finally(() => {
      if (this.heartbeatWork === work) this.heartbeatWork = void 0;
    });
    this.heartbeatWork = work;
    return work;
  }
  startHeartbeat(milliseconds) {
    if (this.heartbeat) clearInterval(this.heartbeat);
    this.heartbeat = setInterval(
      () => {
        if (!this.welcome || this.phase === "left" || this.socket?.readyState !== 1) return;
        void this.heartbeatOnce().catch(() => {
        });
      },
      Math.min(milliseconds, this.limits.heartbeatMilliseconds)
    );
  }
  disconnect(code, closeSocket) {
    const socket = this.socket;
    this.socket = void 0;
    this.connecting = void 0;
    this.generation++;
    this.detach?.();
    this.detach = void 0;
    if (this.heartbeat) clearInterval(this.heartbeat);
    this.heartbeat = void 0;
    this.heartbeatWork = void 0;
    this.incomingBulk = void 0;
    this.cancelOpening?.(error(code));
    this.cancelOpening = void 0;
    this.resourceAbort.abort(error(code));
    this.resourceAbort = new AbortController();
    for (const pending of [...this.pending.values()])
      pending.reject(error(code));
    this.clearPrepares();
    this.releaseLocal();
    try {
      this.replica?.reset();
    } catch {
    }
    this.welcome = void 0;
    this.binding = void 0;
    this.bindingAcknowledged = -1;
    this.bindingAck = void 0;
    this.phase = "suspended";
    this.startup = [];
    this.startupBytes = 0;
    this.latestInput = this.latestEdge = 0;
    if (closeSocket)
      try {
        socket?.close(1e3, code);
      } catch {
      }
  }
  submitInput(value) {
    const binding = this.active().binding;
    if (!integer2(value.inputSequence)) roomError("INPUT_SEQUENCE_INVALID");
    this.latestInput = Math.max(this.latestInput, value.inputSequence);
    for (const edge of value.edges)
      this.latestEdge = Math.max(this.latestEdge, edge.edgeSequence);
    return this.rpc({
      kind: "input",
      input: { ...copy(value), binding: copy(binding) }
    });
  }
  requestInteraction(value) {
    const binding = this.active().binding, sequence = value.requestSequence ?? this.nextRequest + 1, id = value.requestId ?? `request-${sequence}`;
    if (!integer2(sequence) || id !== `request-${sequence}` || sequence <= this.nextRequest)
      roomError("REQUEST_ID_INVALID");
    if (this.unknownRequests.size >= this.limits.requestsToRecover)
      roomError("RECOVERY_BUDGET_EXCEEDED");
    this.nextRequest = sequence;
    this.unknownRequests.add(id);
    const request = {
      ...copy(value),
      binding: copy(binding),
      requestId: id,
      requestSequence: sequence
    };
    return this.rpc({
      kind: "interaction.request",
      request
    }).then((receipt) => {
      this.unknownRequests.delete(id);
      return receipt;
    });
  }
  queryInteraction(requestId) {
    this.connected();
    return this.rpc({
      kind: "interaction.query",
      requestId
    }).then((result) => {
      if (result.kind !== "pending") this.unknownRequests.delete(requestId);
      return result;
    });
  }
  cancelInteraction(requestId) {
    this.active();
    return this.rpc({ kind: "interaction.cancel", requestId });
  }
  releaseInput(value = {
    releaseThroughInputSequence: this.latestInput,
    releaseThroughEdgeSequence: this.latestEdge
  }) {
    this.connected();
    this.releaseLocal("explicit-release");
    return this.rpc({ kind: "release", ...value });
  }
  resource(key, signal) {
    this.connected();
    if (signal?.aborted) return Promise.reject(error("REQUEST_ABORTED"));
    if (this.resourceCount >= this.limits.pendingQueries)
      return Promise.reject(error("RESOURCE_QUEUE_BUDGET_EXCEEDED"));
    const generation = this.generation, roomSignal = this.resourceAbort.signal;
    this.resourceCount++;
    const task = this.resourceTail.catch(() => {
    }).then(async () => {
      const current = () => {
        if (generation !== this.generation || roomSignal.aborted || signal?.aborted)
          throw error("REQUEST_ABORTED");
        if (this.phase === "left") throw error("CONNECTION_REQUIRED");
      };
      current();
      const value = await this.rpc({ kind: "resource", key });
      current();
      if (this.heartbeatWork) await this.heartbeatWork;
      current();
      await this.heartbeatOnce();
      current();
      return value;
    });
    this.resourceTail = task.catch(() => {
    });
    void task.finally(() => {
      this.resourceCount--;
    }).catch(() => {
    });
    return new Promise((resolve, reject) => {
      const signals = signal ? [signal, roomSignal] : [roomSignal], abort = () => reject(
        roomSignal.aborted && roomSignal.reason instanceof Error ? roomSignal.reason : error("REQUEST_ABORTED")
      );
      for (const value of signals)
        value.addEventListener("abort", abort, { once: true });
      const cleanup = () => {
        for (const value of signals) value.removeEventListener("abort", abort);
      };
      task.then(
        (value) => {
          cleanup();
          if (roomSignal.aborted || signal?.aborted) abort();
          else resolve(value);
        },
        (cause) => {
          cleanup();
          reject(cause);
        }
      );
    });
  }
  modelContext(token, operation) {
    this.connected();
    return this.rpc({ kind: "model.context", token, operation: copy(operation) });
  }
  respawn(spawn) {
    this.active();
    this.releaseLocal();
    return this.rpc({ kind: "respawn", spawn: copy(spawn) });
  }
  resetRoom() {
    this.connected();
    return this.rpc({ kind: "reset" });
  }
  async leave() {
    this.connected();
    try {
      await this.rpc({ kind: "leave" });
    } finally {
      this.close();
    }
  }
  close() {
    if (this.disposed) return;
    this.disconnect("CLIENT_CLOSED", true);
    this.disposed = true;
  }
};
function createRoomClient(options) {
  return new RoomClient(options);
}
export {
  RoomClient,
  createRoomClient
};
