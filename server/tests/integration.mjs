import assert from "node:assert/strict";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const serverRoot = path.resolve(__dirname, "..");
process.chdir(serverRoot);

const require = createRequire(import.meta.url);
const { io: ioClient } = require(path.resolve(
  serverRoot,
  "../client/node_modules/socket.io-client"
));

const { createServerWithSockets } = require(path.join(serverRoot, "dist/server.js"));
const { connectDatabase, disconnectDatabase } = require(path.join(
  serverRoot,
  "dist/config/database.js"
));
const { User } = require(path.join(serverRoot, "dist/models/User.js"));
const { Workspace } = require(path.join(serverRoot, "dist/models/Workspace.js"));
const { WorkspaceState } = require(path.join(
  serverRoot,
  "dist/models/WorkspaceState.js"
));
const { StateHistory } = require(path.join(
  serverRoot,
  "dist/models/StateHistory.js"
));
const { SyncOperation } = require(path.join(
  serverRoot,
  "dist/models/SyncOperation.js"
));
const { ConflictRecord } = require(path.join(
  serverRoot,
  "dist/models/ConflictRecord.js"
));
const { Device } = require(path.join(serverRoot, "dist/models/Device.js"));

async function runTests() {
  const connected = await connectDatabase();
  assert.equal(connected, true, "MongoDB Atlas must connect");

  const { server, io } = createServerWithSockets();
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  const suffix = Date.now();
  const emailA = `int_a_${suffix}@statesync.test`;
  const emailB = `int_b_${suffix}@statesync.test`;
  const password = "TestPassword123";
  let userAId = null;
  let userBId = null;

  try {
    // 1. Health check
    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const health = await healthRes.json();
    assert.equal(health.database.connected, true);

    // 2. Register User A and User B
    const regA = await fetch(`${baseUrl}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "User Alpha", email: emailA, password }),
    });
    assert.equal(regA.status, 201);
    const cookieA = regA.headers.get("set-cookie").split(";")[0];
    const regAJson = await regA.json();
    userAId = regAJson.user.id;
    const tokenA = regAJson.token;
    assert.ok(tokenA, "register should return token for Bearer fallback");

    const regB = await fetch(`${baseUrl}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "User Beta", email: emailB, password }),
    });
    assert.equal(regB.status, 201);
    const cookieB = regB.headers.get("set-cookie").split(";")[0];
    userBId = (await regB.json()).user.id;

    // 3. Create workspace as User A
    const wsRes = await fetch(`${baseUrl}/api/workspaces`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookieA },
      body: JSON.stringify({
        name: "Integration Workspace",
        template: "analytics",
      }),
    });
    assert.equal(wsRes.status, 201);
    const wsData = await wsRes.json();
    const workspaceId = wsData.workspace.id;
    assert.ok(wsData.state.widgets.length >= 2);

    // 4. Ownership security: User B cannot read or delete User A's workspace
    const unauthRead = await fetch(`${baseUrl}/api/workspaces/${workspaceId}`, {
      headers: { Cookie: cookieB },
    });
    assert.equal(unauthRead.status, 404);

    // 4b. Bearer-token auth (no cookie, simulating iPad/Safari ITP) lists workspaces & devices
    const bearerWsRes = await fetch(`${baseUrl}/api/workspaces`, {
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    assert.equal(bearerWsRes.status, 200);
    assert.equal((await bearerWsRes.json()).workspaces.length, 1);

    // 5. Credential sanitization check in recoverable state
    const saveStateRes = await fetch(
      `${baseUrl}/api/workspaces/${workspaceId}/state`,
      {
        method: "PUT",
        headers: { "Content-Type": "application/json", Cookie: cookieA },
        body: JSON.stringify({
          widgets: wsData.state.widgets,
          uiState: {
            ...wsData.state.uiState,
            unsavedInputs: {
              scratchpad: "safe note",
              secretApiKey: "should-be-stripped",
              passwordDraft: "should-be-stripped",
            },
          },
          deviceId: "dev-a",
          deviceName: "Device A",
        }),
      }
    );
    assert.equal(saveStateRes.status, 200);
    const savedState = (await saveStateRes.json()).state;
    assert.equal(savedState.revision, 2);
    assert.equal(savedState.uiState.unsavedInputs.scratchpad, "safe note");
    assert.equal(savedState.uiState.unsavedInputs.secretApiKey, undefined);
    assert.equal(savedState.uiState.unsavedInputs.passwordDraft, undefined);

    // 6. Unauthenticated Socket.IO connection rejected
    await new Promise((resolve, reject) => {
      const badSock = ioClient(baseUrl, {
        transports: ["websocket"],
        reconnection: false,
      });
      badSock.on("connect_error", () => {
        badSock.close();
        resolve();
      });
      badSock.on("connect", () => {
        badSock.close();
        reject(new Error("Unauthenticated socket should have been rejected"));
      });
    });

    // 7. Multi-device real-time Socket.IO sync
    const sockA = ioClient(baseUrl, {
      transports: ["websocket"],
      extraHeaders: { Cookie: cookieA },
    });
    const sockB = ioClient(baseUrl, {
      transports: ["websocket"],
      auth: { token: tokenA },
    });

    await Promise.all([
      new Promise((resolve) => sockA.on("connect", resolve)),
      new Promise((resolve) => sockB.on("connect", resolve)),
    ]);

    await Promise.all([
      new Promise((resolve) =>
        sockA.emit(
          "device:register",
          { deviceKey: "dev-a", name: "Device A", activeWorkspaceId: workspaceId },
          resolve
        )
      ),
      new Promise((resolve) =>
        sockB.emit(
          "device:register",
          { deviceKey: "dev-b", name: "Device B", activeWorkspaceId: workspaceId },
          resolve
        )
      ),
    ]);

    await Promise.all([
      new Promise((resolve) =>
        sockA.emit("workspace:join", { workspaceId }, resolve)
      ),
      new Promise((resolve) =>
        sockB.emit("workspace:join", { workspaceId }, resolve)
      ),
    ]);

    const updatedWidgets = savedState.widgets.map((w, idx) =>
      idx === 0 ? { ...w, title: "Updated via Socket A" } : w
    );
    const firstWidgetId = savedState.widgets[0].id;

    const remoteReceived = new Promise((resolve) => {
      sockB.once("workspace:state_updated", (payload) => resolve(payload));
    });

    const pushAck = await new Promise((resolve) => {
      sockA.emit(
        "sync:push",
        {
          operationId: `op-sock-${suffix}`,
          workspaceId,
          deviceId: "dev-a",
          deviceName: "Device A",
          sourceTabId: "tab-a",
          liveSeq: 4,
          baseRevision: 2,
          clientState: { widgets: updatedWidgets, uiState: savedState.uiState },
          changedKeys: [`widget:${firstWidgetId}`],
        },
        resolve
      );
    });
    assert.equal(pushAck.ok, true);
    assert.equal(pushAck.state.revision, 3);

    const broadcastPayload = await remoteReceived;
    assert.equal(broadcastPayload.state.revision, 3);
    assert.equal(broadcastPayload.state.widgets[0].title, "Updated via Socket A");
    assert.equal(broadcastPayload.operationId, `op-sock-${suffix}`);
    assert.equal(broadcastPayload.sourceTabId, "tab-a");
    assert.equal(broadcastPayload.liveSeq, 4);

    // 7b. Instant live_patch relay between devices without waiting for DB persistence
    const livePatchReceived = new Promise((resolve) => {
      sockB.once("workspace:live_patch", (payload) => resolve(payload));
    });
    const livePatchedWidgets = updatedWidgets.map((w, idx) =>
      idx === 0 ? { ...w, title: "Live Patch Instant" } : w
    );
    sockA.emit("workspace:live_patch", {
      workspaceId,
      widgets: livePatchedWidgets,
      uiState: savedState.uiState,
      changedKeys: [`widget:${firstWidgetId}`],
      sourceDeviceId: "dev-a",
      sourceTabId: "tab-a",
      liveSeq: 5,
    });
    const livePatchPayload = await livePatchReceived;
    assert.equal(livePatchPayload.widgets[0].title, "Live Patch Instant");
    assert.equal(livePatchPayload.sourceTabId, "tab-a");
    assert.equal(livePatchPayload.liveSeq, 5);

    sockA.close();
    sockB.close();

    // 8. Idempotent duplicate operation check
    const dupOpRes = await fetch(`${baseUrl}/api/sync/operations`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookieA },
      body: JSON.stringify({
        operationId: `op-sock-${suffix}`,
        workspaceId,
        deviceId: "dev-a",
        deviceName: "Device A",
        baseRevision: 2,
        clientState: { widgets: updatedWidgets, uiState: savedState.uiState },
        changedKeys: [`widget:${firstWidgetId}`],
      }),
    });
    assert.equal(dupOpRes.status, 200);
    assert.equal((await dupOpRes.json()).outcome, "duplicate");

    // 9. Auto-merge non-overlapping concurrent edit (Device B edits second widget based on rev 2)
    const secondWidgetId = savedState.widgets[1].id;
    const widgetsForAutoMerge = savedState.widgets.map((w) =>
      w.id === secondWidgetId ? { ...w, title: "Auto-Merged Widget 2" } : w
    );
    const autoMergeRes = await fetch(`${baseUrl}/api/sync/operations`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookieA },
      body: JSON.stringify({
        operationId: `op-automerge-${suffix}`,
        workspaceId,
        deviceId: "dev-b",
        deviceName: "Device B",
        baseRevision: 2,
        clientState: { widgets: widgetsForAutoMerge, uiState: savedState.uiState },
        changedKeys: [`widget:${secondWidgetId}`],
      }),
    });
    assert.equal(autoMergeRes.status, 200);
    const autoMergeJson = await autoMergeRes.json();
    assert.equal(autoMergeJson.outcome, "auto_merged");
    assert.equal(autoMergeJson.state.revision, 4);
    assert.equal(autoMergeJson.state.widgets[0].title, "Updated via Socket A");
    assert.equal(autoMergeJson.state.widgets[1].title, "Auto-Merged Widget 2");

    // 10. Direct conflict-free LWW application (Device B edits first widget from stale rev 2 without 409)
    const directWidgets = savedState.widgets.map((w) =>
      w.id === firstWidgetId ? { ...w, title: "Updated Directly B" } : w
    );
    const directRes = await fetch(`${baseUrl}/api/sync/operations`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookieA },
      body: JSON.stringify({
        operationId: `op-direct-${suffix}`,
        workspaceId,
        deviceId: "dev-b",
        deviceName: "Device B",
        baseRevision: 2,
        clientState: { widgets: directWidgets, uiState: savedState.uiState },
        changedKeys: [`widget:${firstWidgetId}`],
      }),
    });
    assert.equal(directRes.status, 200);
    const directJson = await directRes.json();
    assert.equal(directJson.outcome, "auto_merged");
    assert.equal(directJson.state.revision, 5);
    assert.equal(directJson.state.widgets[0].title, "Updated Directly B");
    assert.equal(directJson.state.widgets[1].title, "Auto-Merged Widget 2");

    // 10b. Fast-forward ui.scrollY-only update must NOT overwrite widgets
    const scrollOnlyRes = await fetch(`${baseUrl}/api/sync/operations`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookieA },
      body: JSON.stringify({
        operationId: `op-scroll-${suffix}`,
        workspaceId,
        deviceId: "dev-a",
        deviceName: "Device A",
        baseRevision: 5,
        clientState: {
          widgets: savedState.widgets, // stale widget titles
          uiState: { ...savedState.uiState, scrollY: 320 },
        },
        changedKeys: ["ui.scrollY"],
      }),
    });
    assert.equal(scrollOnlyRes.status, 200);
    const scrollOnlyJson = await scrollOnlyRes.json();
    assert.equal(scrollOnlyJson.state.revision, 6);
    assert.equal(scrollOnlyJson.state.uiState.scrollY, 320);
    assert.equal(scrollOnlyJson.state.widgets[0].title, "Updated Directly B");
    assert.equal(scrollOnlyJson.state.widgets[1].title, "Auto-Merged Widget 2");

    // 11. Manual snapshot & restore
    const snapRes = await fetch(
      `${baseUrl}/api/workspaces/${workspaceId}/snapshots`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: cookieA },
        body: JSON.stringify({ label: "Pre-restore checkpoint" }),
      }
    );
    assert.equal(snapRes.status, 201);
    const snapId = (await snapRes.json()).snapshot.id;

    const restoreRes = await fetch(
      `${baseUrl}/api/workspaces/${workspaceId}/restore/${snapId}`,
      {
        method: "POST",
        headers: { Cookie: cookieA },
      }
    );
    assert.equal(restoreRes.status, 200);
    assert.equal((await restoreRes.json()).state.revision, 7);

    console.log("ALL_INTEGRATION_TESTS_PASSED (11/11)");
  } finally {
    const ownerIds = [userAId, userBId].filter(Boolean);
    if (ownerIds.length > 0) {
      await Promise.all([
        Workspace.deleteMany({ ownerId: { $in: ownerIds } }),
        WorkspaceState.deleteMany({ ownerId: { $in: ownerIds } }),
        StateHistory.deleteMany({ ownerId: { $in: ownerIds } }),
        SyncOperation.deleteMany({ ownerId: { $in: ownerIds } }),
        ConflictRecord.deleteMany({ ownerId: { $in: ownerIds } }),
        Device.deleteMany({ userId: { $in: ownerIds } }),
        User.deleteMany({ _id: { $in: ownerIds } }),
      ]);
    }
    io.close();
    server.close();
    await disconnectDatabase();
  }
}

runTests().catch((err) => {
  console.error("INTEGRATION_TEST_FAILED:", err);
  process.exit(1);
});
