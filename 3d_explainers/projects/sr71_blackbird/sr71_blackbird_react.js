/**
 * 3D Explainer Stage (Three.js + React HUD)
 * Expose window.render3DStage(timeSec, sceneIdx, telemetry) or window.setRenderTime(t).
 */
'use strict';
(function () {
  const e = React.createElement;
  window.Stage3DApp = function ({ timeSec }) {
    return e('div', {
      style: {
        width: 1080, height: 1920,
        background: 'radial-gradient(circle at 50% 42%, #111827 0%, #05070b 75%)',
        color: '#f3f6fb', display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
        fontFamily: '"Inter", sans-serif'
      }
    },
      e('div', { style: { fontSize: 56, fontWeight: 800, color: '#00e5ff' } }, '3D EXPLAINER SCAFFOLD'),
      e('div', { style: { fontSize: 26, color: '#9aa7bd', marginTop: 16 } }, `t = ${timeSec.toFixed(2)}s`)
    );
  };
})();
