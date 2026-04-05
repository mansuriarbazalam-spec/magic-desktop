/**
 * Constants — App-wide configuration values shared across modules.
 */

/** MediaPipe hand landmark bone connections grouped by finger / palm. */
export const HAND_CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4],           // thumb
  [0, 5], [5, 6], [6, 7], [7, 8],           // index
  [0, 9], [9, 10], [10, 11], [11, 12],      // middle
  [0, 13], [13, 14], [14, 15], [15, 16],    // ring
  [0, 17], [17, 18], [18, 19], [19, 20],    // pinky
  [5, 9], [9, 13], [13, 17],                // palm
];

/** Color coding for each finger's skeleton rendering. */
export const FINGER_COLORS = {
  thumb: '#ff4444',
  index: '#44ff44',
  middle: '#4444ff',
  ring: '#ffff44',
  pinky: '#ff44ff',
};

/** Radius (px) of each landmark dot in the debug overlay. */
export const LANDMARK_RADIUS = 4;

/** Line width (px) of bone connections in the debug overlay. */
export const CONNECTION_WIDTH = 2;

/** Ideal camera capture width. */
export const CAMERA_WIDTH = 1280;

/** Ideal camera capture height. */
export const CAMERA_HEIGHT = 720;
