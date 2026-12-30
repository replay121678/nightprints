// Single Source-of-Truth Demo Telemetry Contract (demo-events.jsonl) for Tripothon contest-kit.
// Records real game state transitions and deterministic puzzle judgments so sep-shorts composites
// Layer 2 HUD overlays and Layer 3 alert cuts directly from live application truth.

const INK_KO = { clear: '맑은 물', indigo: '쪽빛', vermilion: '주홍빛', plum: '자두빛' };

export function createDemoEvent({
  tsMs = Date.now(),
  commitSha = 'working-tree',
  scene = 'workshop',
  state = {},
  judgment = {},
  alert = null,
  cameraMoving = false,
  sourceLayer = 'live_app_capture',
  alertKo = null,
}) {
  return {
    ts_ms: Math.max(0, Math.round(Number(tsMs) || 0)),
    commit_sha: String(commitSha || 'working-tree'),
    scene: String(scene || 'workshop'),
    source_kind: 'real_capture',
    app_mode: 'live',
    state,
    judgment,
    alert: alert ? String(alert) : null,
    camera_moving: Boolean(cameraMoving),
    source_layer: String(sourceLayer || 'live_app_capture'),
    alert_ko: alertKo ? String(alertKo) : null,
  };
}

export function buildJudgmentSummary(level, result, stageNumber = 1) {
  if (!result) {
    return {
      verdict: 'PENDING',
      solved: false,
      leak_count: 0,
      matched_imprints: 0,
      total_imprints: level.tiles.filter(t => t.type === 'imprint').length,
      alert: null,
      alert_ko: null,
    };
  }
  const matched = result.imprints.filter(i => i.matched).length;
  const total = result.imprints.length;
  const firstLeak = result.leaks[0] || null;
  const firstMismatch = result.imprints.find(i => !i.matched) || null;
  let verdict = 'STAMPED_OK';
  let alert = null;
  let alertKo = null;
  if (!result.solved) {
    if (firstLeak) {
      verdict = firstLeak.reason === 'wrong_elevation_or_alignment' ? 'ELEVATION_LEAK' : 'PORT_LEAK';
      alert = `${verdict} row=${firstLeak.y + 1} col=${firstLeak.x + 1} dir=${firstLeak.dir} reason=${firstLeak.reason}`;
      alertKo = verdict === 'ELEVATION_LEAK'
        ? `높이 불일치 누수 ${firstLeak.y + 1}행 ${firstLeak.x + 1}열`
        : `물길 누수 감지 ${firstLeak.y + 1}행 ${firstLeak.x + 1}열`;
    } else if (firstMismatch) {
      verdict = 'PIGMENT_MISMATCH';
      alert = `PIGMENT_MISMATCH expected=${firstMismatch.expectedColor} got=${firstMismatch.receivedColor || 'none'}`;
      const expKo = INK_KO[firstMismatch.expectedColor] || firstMismatch.expectedColor;
      const gotKo = firstMismatch.receivedColor ? (INK_KO[firstMismatch.receivedColor] || firstMismatch.receivedColor) : '미도달';
      alertKo = `안료 불일치 (${expKo} 필요, ${gotKo})`;
    } else {
      verdict = 'UNSOLVED';
    }
  } else {
    alert = `POSTCARD_STAMPED stage=${level.id}`;
    alertKo = `${stageNumber}단계 엽서 인장 완료`;
  }
  return {
    verdict,
    solved: Boolean(result.solved),
    leak_count: result.leaks.length,
    matched_imprints: matched,
    total_imprints: total,
    steps: result.steps,
    alert,
    alert_ko: alertKo,
  };
}

export class DemoEventRecorder {
  constructor(commitSha = 'working-tree', sourceLayer = 'live_app_capture') {
    this.commitSha = commitSha;
    this.sourceLayer = sourceLayer;
    this.events = [];
    this.startTs = Date.now();
  }

  record({ scene, action, appState, cameraPreset = 'workshop', cameraMoving = false, tsMs }) {
    const level = appState.level;
    const summary = buildJudgmentSummary(level, appState.result, appState.index + 1);
    const ev = createDemoEvent({
      tsMs: tsMs ?? (Date.now() - this.startTs),
      commitSha: this.commitSha,
      scene: `${level.id}:${scene || cameraPreset}`,
      state: {
        stage_id: level.id,
        stage_index: appState.index + 1,
        chapter: level.chapter || 0,
        action,
        turns: appState.turns || 0,
        total_turns: appState.totalTurns || 0,
        printed: appState.printed || 0,
        camera: cameraPreset,
      },
      judgment: {
        verdict: summary.verdict,
        solved: summary.solved,
        leak_count: summary.leak_count,
        matched_imprints: summary.matched_imprints,
        total_imprints: summary.total_imprints,
      },
      alert: action === 'press' ? summary.alert : null,
      cameraMoving,
      sourceLayer: this.sourceLayer,
      alertKo: action === 'press' ? summary.alert_ko : null,
    });
    this.events.push(ev);
    return ev;
  }

  toJsonl() {
    return `${this.events.map(e => JSON.stringify(e)).join('\n')}\n`;
  }
}
