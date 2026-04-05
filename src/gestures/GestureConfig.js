/**
 * GestureConfig — All tuning constants for gesture detection in one place.
 * Thresholds are in MediaPipe normalized units (0-1 range) unless noted.
 */
export const GestureConfig = {
  // Pinch detection (thumb tip to index tip)
  PINCH_THRESHOLD: 0.05,
  PINCH_RELEASE: 0.07,
  PINCH_HOLD_TIME: 300,

  // Grab detection (full fist)
  GRAB_CURL_THRESHOLD: 0.6,
  GRAB_MIN_FINGERS: 4,

  // Scroll detection (open palm z-axis push/pull)
  SCROLL_PALM_ANGLE_MIN: 60,
  SCROLL_SPEED_FACTOR: 2.0,
  SCROLL_DEADZONE: 0.02,

  // Swipe detection (fast palm movement)
  SWIPE_MIN_VELOCITY: 0.15,
  SWIPE_MIN_DISTANCE: 0.1,

  // Peace / V-sign detection
  PEACE_EXTENSION_THRESHOLD: 0.08,
  PEACE_CURL_THRESHOLD: 0.04,

  // Point detection (index extended, others curled)
  POINT_INDEX_EXTENSION: 0.08,
  POINT_OTHER_CURL: 0.05,

  // Cursor behaviour
  CURSOR_SMOOTHING: 0.3,
  CLICK_COOLDOWN: 200,
  DOUBLE_CLICK_WINDOW: 400,
};
