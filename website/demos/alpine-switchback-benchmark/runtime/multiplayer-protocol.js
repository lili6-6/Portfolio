// packages/multiplayer/src/model-context.ts
var ROOM_MODEL_CONTEXT_FACTORY = "__WORLDKIT_ROOM_MODEL_CONTEXT_FACTORY__";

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
function actorRecord(value, allowed, required = allowed) {
  if (!value || typeof value !== "object" || ![Object.prototype, null].includes(Object.getPrototypeOf(value)))
    roomError("ACTOR_LIFECYCLE_INVALID");
  const descriptors = Object.getOwnPropertyDescriptors(value);
  const keys = Reflect.ownKeys(descriptors);
  if (keys.length > allowed.length || keys.some((key) => typeof key !== "string" || !allowed.includes(key)) || required.some((key) => !Object.hasOwn(descriptors, key)) || keys.some((key) => !("value" in descriptors[key]))) roomError("ACTOR_LIFECYCLE_INVALID");
  return value;
}
function actorInteger(value) {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}
function actorRef(value) {
  const v = actorRecord(value, ["id", "worldEpoch", "incarnation"]);
  if (!identifier(v.id) || !actorInteger(v.worldEpoch) || !actorInteger(v.incarnation)) roomError("ACTOR_LIFECYCLE_INVALID");
  return { id: v.id, worldEpoch: v.worldEpoch, incarnation: v.incarnation };
}
function actorRoom(value) {
  actorRecord(value, ["protocolVersion", "roomId", "roomEpoch", "runtimeHash", "contentHash"]);
  validateIdentity(value);
  return structuredClone(value);
}
function parseActorAdmission(value) {
  const v = actorRecord(value, ["room", "playerSessionId", "admissionId", "actorId"]);
  if (![v.playerSessionId, v.admissionId, v.actorId].every(identifier)) roomError("ACTOR_LIFECYCLE_INVALID");
  return { room: actorRoom(v.room), playerSessionId: v.playerSessionId, admissionId: v.admissionId, actorId: v.actorId };
}
function parsePreparedMemberActor(value) {
  const v = actorRecord(value, ["admissionId", "actor"]);
  if (!identifier(v.admissionId)) roomError("ACTOR_LIFECYCLE_INVALID");
  return { admissionId: v.admissionId, actor: actorRef(v.actor) };
}
function parseDiscardMemberActor(value) {
  const outer = actorRecord(value, ["admission", "actor", "kind", "expectedGrant", "cleanupId"], ["admission", "kind"]);
  const admission = parseActorAdmission(outer.admission), actor = outer.actor === void 0 ? void 0 : actorRef(outer.actor);
  if (actor && actor.id !== admission.actorId) roomError("ACTOR_LIFECYCLE_INVALID");
  if (outer.kind === "ungranted") {
    if (Object.hasOwn(outer, "expectedGrant") || Object.hasOwn(outer, "cleanupId")) roomError("ACTOR_LIFECYCLE_INVALID");
    return { admission, ...actor ? { actor } : {}, kind: "ungranted" };
  }
  if (outer.kind !== "retired" || !actor || !identifier(outer.cleanupId)) roomError("ACTOR_LIFECYCLE_INVALID");
  const v = actorRecord(outer.expectedGrant, ["room", "playerSessionId", "connectionEpoch", "controlBindingVersion", "actor"]);
  if (!identifier(v.playerSessionId) || !actorInteger(v.connectionEpoch) || !actorInteger(v.controlBindingVersion)) roomError("ACTOR_LIFECYCLE_INVALID");
  const expectedGrant = { room: actorRoom(v.room), playerSessionId: v.playerSessionId, connectionEpoch: v.connectionEpoch, controlBindingVersion: v.controlBindingVersion, actor: actorRef(v.actor) };
  if (!sameIdentity(expectedGrant.room, admission.room) || expectedGrant.playerSessionId !== admission.playerSessionId || !sameIdentity(expectedGrant.actor, actor)) roomError("ACTOR_LIFECYCLE_INVALID");
  return { admission, actor, kind: "retired", expectedGrant, cleanupId: outer.cleanupId };
}
function parseMemberActorDiscardReport(value) {
  const v = actorRecord(value, ["admissionId", "actor", "phase", "simulationTick"]);
  if (!identifier(v.admissionId) || !["pending", "blocked", "completed"].includes(v.phase) || !actorInteger(v.simulationTick)) roomError("ACTOR_LIFECYCLE_INVALID");
  return { admissionId: v.admissionId, actor: v.actor === null ? null : actorRef(v.actor), phase: v.phase, simulationTick: v.simulationTick };
}
export {
  ROOM_LIMITS,
  ROOM_MODEL_CONTEXT_FACTORY,
  canonical,
  identifier,
  parseActorAdmission,
  parseDiscardMemberActor,
  parseMemberActorDiscardReport,
  parsePreparedMemberActor,
  roomError,
  roomLimits,
  sameIdentity,
  validateIdentity
};
