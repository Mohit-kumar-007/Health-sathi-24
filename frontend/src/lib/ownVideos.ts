// Lessons whose YouTube video has been replaced by our own file, public/videos/<video ID>.mp4.
// The file keeps the ID already stored on the lesson, so each lesson finds its own video whatever its order or title.
// Any other ID (a lesson an admin adds later) still plays from YouTube.
const OWN_VIDEO_IDS = new Set([
  // blood-pressure-prevention
  'x9obmYhQG3c',
  'l2jvkljthf0',
  '9Pa1fQw5QPw',
  'MvZANNRBQWc',
  'z1hbFqAXOgo',
  'P6_RzQsx8Tk',
  'EchRogYq_0w',
  // break-free-from-smoking
  'c890T1s5iGA',
  'BWBYH07MyDw',
  'rSoI6t5L3q0',
  'FxFhG3uIS14',
  '5IINBh5pG5I',
  // diabetes-prevention
  'lB7I8624Gz0',
  'Rx_7V6cojhE',
  'K-sE-BFHROY',
  // dont-let-anxiety-decide
  'C-yRrHoK0-w',
  'QMnYkpzN-vo',
  'Nn2NUJgj6b8',
  'hF3GsMNP7Vg',
  'eE6FxcopRhk',
  // everyday-back-care
  'Wrqa6JIOL80',
  // health-checkup-essentials
  'RaZIxyzwOM4',
  'Ay0vCN35HAQ',
  'VZYakyKFze4',
  '0tqsyyiPWHo',
  // healthy-eating
  'dJ-PhV_EAU8',
  'xW5qOTcKJFU',
  '-qug_58y4D8',
  'u4YgT7HbMnk',
  // healthy-feet
  'pBhJJiZv1gg',
  // healthy-hair
  '2jrZj189axc',
  'jBACn1awTao',
  '3xiTpwmCfZs',
  'MxqOAiImlwo',
  // healthy-hydration
  'uBMlL42RbbI',
  '5RKElCHKvVs',
  'y1d6Ym6QXrg',
  'CPt3tNiFE7E',
  'uFvtkZruFlg',
  'uVKWmJ4lwis',
  // healthy-liver-habits
  'iOAuv_bLcs8',
  // healthy-teeth
  'd26DzLQW3n0',
  'A503Wb2SILI',
  'O2FC3RL5gQY',
  'sz9buHyhzO4',
  'LDJtnpbT4v4',
  'B1yMq_wy6UI',
  'm2bfv5ywfgw',
  'FGloq7-_sIU',
  // how-other-peoples-expectations-shape-your-decisions
  'ZzK7Ti70gw8',
  'VIiTarBZN6Y',
  'gUN89Cit_-k',
  'UmZUNvQc8P0',
  // make-allergy-season-easier
  'YbjRWVW3d9Q',
  'x_WsLCctJuA',
  // sleep-balance
  '1yzLeV3ij0Q',
  '8Lhqq8yVM54',
  'CoSBoYh5qTw',
  'm0fE96ZWaPs',
  'PiMOCN8XcqY',
  // strong-immunity
  'xaK5BsxZlqg',
  'lFs7o-Py5Vc',
  'FxnnYIDlbUg',
  '8zRfx4iAwB8',
  'MfbJCsJq-PE',
  'o2ExrVXD0s0',
  '8WtoLqiaqS0',
  'P6U0Ykp27dQ',
  // understand-your-cycle
  'gwlcY9-ZhLA',
  // understanding-skin-aging
  'WHgmgIkVqTU',
  'VUXmGMcbLsM',
  'v9Xs3pIt6Y4',
  '7_Yo4a1qG4I',
  // understanding-your-emotions
  'wSoXZtlfsZ0',
])

export function ownVideoUrl(videoId: string): string | null {
  return OWN_VIDEO_IDS.has(videoId) ? `/videos/${videoId}.mp4` : null
}
