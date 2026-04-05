/**
 * CameraManager — Acquires the webcam feed and prepares a mirrored
 * <video> element for the hand-tracking pipeline.
 *
 * On success it emits "camera:ready" with the video element.
 * On failure it emits "hud:message" with a human-readable error.
 */

import bus from '../core/EventBus.js';
import { CAMERA_WIDTH, CAMERA_HEIGHT } from '../utils/Constants.js';

class CameraManager {
  constructor() {
    /** @type {HTMLVideoElement|null} */
    this.video = null;
    /** @type {MediaStream|null} */
    this.stream = null;
  }

  /**
   * Request the webcam, create a mirrored video element, and insert it
   * into the #camera-container div.
   *
   * Emits "camera:ready" on success or "hud:message" on error.
   * @returns {Promise<HTMLVideoElement>}
   */
  async start() {
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: CAMERA_WIDTH },
          height: { ideal: CAMERA_HEIGHT },
        },
      });

      this.video = document.createElement('video');
      this.video.srcObject = this.stream;
      this.video.autoplay = true;
      this.video.playsInline = true;
      this.video.muted = true;

      // Mirror the feed so it behaves like a selfie camera
      this.video.style.transform = 'scaleX(-1)';
      this.video.style.width = '100%';
      this.video.style.height = '100%';
      this.video.style.objectFit = 'cover';

      const container = document.getElementById('camera-container');
      if (container) {
        container.appendChild(this.video);
      }

      // Wait for the video to have enough data to start processing
      await new Promise((resolve) => {
        this.video.onloadeddata = resolve;
      });

      bus.emit('camera:ready', { video: this.video });
      return this.video;
    } catch (err) {
      let message = 'Camera error: ';

      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        message += 'Camera permission denied. Please allow camera access and reload.';
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        message += 'No camera found. Please connect a webcam and reload.';
      } else if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
        message += 'Camera is in use by another application.';
      } else {
        message += err.message || 'Unknown error accessing camera.';
      }

      bus.emit('hud:message', { type: 'error', text: message });
      throw err;
    }
  }

  /**
   * Stop the camera feed and release all resources.
   */
  stop() {
    if (this.stream) {
      this.stream.getTracks().forEach(track => track.stop());
      this.stream = null;
    }
    if (this.video) {
      this.video.srcObject = null;
      this.video.remove();
      this.video = null;
    }
  }
}

export default new CameraManager();
