// // java script File




// // app.js - Invisible Cloak (pure JS)
// // Works in browser with Live Server. No external libs required.

// const video = document.getElementById('video');
// const canvasOut = document.getElementById('output');
// const ctxOut = canvasOut.getContext('2d');

// const startBtn = document.getElementById('startBtn');
// const captureBgBtn = document.getElementById('captureBgBtn');
// const toggleEffectBtn = document.getElementById('toggleEffectBtn');
// const snapshotBtn = document.getElementById('snapshotBtn');

// const hueCenterEl = document.getElementById('hueCenter');
// const hueRangeEl = document.getElementById('hueRange');
// const satMinEl = document.getElementById('satMin');
// const valMinEl = document.getElementById('valMin');
// const blurEl = document.getElementById('blur');

// let bgImageData = null;
// let running = false;
// let effectEnabled = false;

// // Start camera
// startBtn.onclick = async () => {
//   try {
//     const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 }, audio: false });
//     video.srcObject = stream;
//     await video.play();
//     // set canvas sizes
//     canvasOut.width = video.videoWidth || 640;
//     canvasOut.height = video.videoHeight || 480;
//     captureBgBtn.disabled = false;
//     toggleEffectBtn.disabled = false;
//     snapshotBtn.disabled = false;
//     startBtn.disabled = true;
//     runLoop();
//   } catch (err) {
//     alert('Camera error: ' + err.message);
//     console.error(err);
//   }
// };

// // Capture background frame (do this BEFORE wearing cloak)
// captureBgBtn.onclick = () => {
//   if (!video.videoWidth) return alert('Start camera first');
//   const tmp = document.createElement('canvas');
//   tmp.width = video.videoWidth;
//   tmp.height = video.videoHeight;
//   const tctx = tmp.getContext('2d');
//   tctx.drawImage(video, 0, 0, tmp.width, tmp.height);
//   bgImageData = tctx.getImageData(0, 0, tmp.width, tmp.height);
//   alert('Background captured — now put the cloak on and press "Enable Cloak"');
// };

// // Toggle the cloak effect on/off
// toggleEffectBtn.onclick = () => {
//   effectEnabled = !effectEnabled;
//   toggleEffectBtn.textContent = effectEnabled ? 'Disable Cloak' : 'Enable Cloak';
// };

// // Download snapshot of current output
// snapshotBtn.onclick = () => {
//   const link = document.createElement('a');
//   link.download = 'invisible-snapshot.png';
//   link.href = canvasOut.toDataURL('image/png');
//   link.click();
// };

// // run the frame loop
// function runLoop() {
//   if (running) return;
//   running = true;

//   function step() {
//     if (!video || video.paused || video.ended) {
//       requestAnimationFrame(step);
//       return;
//     }

//     const w = canvasOut.width = video.videoWidth;
//     const h = canvasOut.height = video.videoHeight;

//     // draw current frame to temp canvas
//     const temp = document.createElement('canvas');
//     temp.width = w; temp.height = h;
//     const tctx = temp.getContext('2d');
//     tctx.drawImage(video, 0, 0, w, h);
//     const frame = tctx.getImageData(0, 0, w, h);
//     const out = ctxOut.createImageData(w, h);

//     if (effectEnabled && bgImageData) {
//       // compute mask and composite
//       const mask = computeMask(frame, {
//         hueCenter: parseInt(hueCenterEl.value, 10),
//         hueRange: parseInt(hueRangeEl.value, 10),
//         satMin: parseInt(satMinEl.value, 10) / 100,
//         valMin: parseInt(valMinEl.value, 10) / 100
//       });

//       // smooth mask
//       const blurRadius = parseInt(blurEl.value, 10);
//       if (blurRadius > 0) boxBlurMask(mask, w, h, blurRadius);

//       // composite: where mask true -> replace with bg pixel
//       for (let i = 0; i < frame.data.length; i += 4) {
//         const idx = i / 4;
//         const m = mask[idx]; // 0..1
//         // linear blend: m*bg + (1-m)*frame
//         out.data[i] = Math.round(m * bgImageData.data[i] + (1 - m) * frame.data[i]);
//         out.data[i + 1] = Math.round(m * bgImageData.data[i + 1] + (1 - m) * frame.data[i + 1]);
//         out.data[i + 2] = Math.round(m * bgImageData.data[i + 2] + (1 - m) * frame.data[i + 2]);
//         out.data[i + 3] = 255;
//       }
//     } else {
//       // just passthrough current frame
//       out.data.set(frame.data);
//     }

//     ctxOut.putImageData(out, 0, 0);
//     requestAnimationFrame(step);
//   }

//   requestAnimationFrame(step);
// }

// /* ===========================
//    Mask computation (RGB -> HSV)
//    returns Float32Array mask (0..1) length width*height
//    =========================== */
// function computeMask(frame, opts) {
//   const w = frame.width, h = frame.height;
//   const data = frame.data;
//   const mask = new Float32Array(w * h);

//   const hueCenter = (opts.hueCenter % 360 + 360) % 360; // 0..360
//   const hueRange = Math.max(0, Math.min(180, opts.hueRange));
//   const satMin = opts.satMin || 0;
//   const valMin = opts.valMin || 0;

//   // We treat hue wrap-around (red near 0/360). We'll accept hue if distance <= hueRange
//   for (let i = 0, p = 0; i < data.length; i += 4, p++) {
//     const r = data[i] / 255;
//     const g = data[i + 1] / 255;
//     const b = data[i + 2] / 255;
//     // RGB -> HSV
//     const max = Math.max(r, g, b), min = Math.min(r, g, b);
//     const v = max;
//     const delta = max - min;
//     const s = max === 0 ? 0 : delta / max;
//     let hVal = 0;
//     if (delta !== 0) {
//       if (max === r) {
//         hVal = 60 * (((g - b) / delta) % 6);
//       } else if (max === g) {
//         hVal = 60 * (((b - r) / delta) + 2);
//       } else {
//         hVal = 60 * (((r - g) / delta) + 4);
//       }
//     }
//     if (hVal < 0) hVal += 360;

//     // check thresholds
//     const satOk = s >= satMin;
//     const valOk = v >= valMin;

//     // hue distance (circular)
//     let d = Math.abs(hVal - hueCenter);
//     if (d > 180) d = 360 - d;
//     const hueOk = d <= hueRange;

//     // mask value (soft): 1 if fully inside, 0 if outside
//     mask[p] = (hueOk && satOk && valOk) ? 1 : 0;
//   }

//   return mask;
// }

// /* ===========================
//    Simple box blur on mask (in-place)
//    mask: Float32Array, w,h, radius integer
//    Applies separable box blur for speed
//    =========================== */
// function boxBlurMask(mask, w, h, radius) {
//   if (radius <= 0) return;
//   const tmp = new Float32Array(mask.length);
//   const kernelSize = radius * 2 + 1;

//   // horizontal pass
//   for (let y = 0; y < h; y++) {
//     let sum = 0;
//     let row = y * w;
//     // init sum
//     for (let x = -radius; x <= radius; x++) {
//       const xi = Math.min(w - 1, Math.max(0, x));
//       sum += mask[row + xi];
//     }
//     for (let x = 0; x < w; x++) {
//       tmp[row + x] = sum / kernelSize;
//       // slide window
//       const xOut = x - radius;
//       const xIn = x + radius + 1;
//       const outIdx = Math.max(0, Math.min(w - 1, xOut));
//       const inIdx = Math.max(0, Math.min(w - 1, xIn));
//       sum += mask[row + inIdx] - mask[row + outIdx];
//     }
//   }

//   // vertical pass
//   for (let x = 0; x < w; x++) {
//     let sum = 0;
//     // init
//     for (let y = -radius; y <= radius; y++) {
//       const yi = Math.min(h - 1, Math.max(0, y));
//       sum += tmp[yi * w + x];
//     }
//     for (let y = 0; y < h; y++) {
//       const idx = y * w + x;
//       mask[idx] = sum / kernelSize; // overwrite original
//       // slide
//       const yOut = y - radius;
//       const yIn = y + radius + 1;
//       const outIdx = Math.max(0, Math.min(h - 1, yOut)) * w + x;
//       const inIdx = Math.max(0, Math.min(h - 1, yIn)) * w + x;
//       sum += tmp[inIdx] - tmp[outIdx];
//     }
//   }

//   // clamp 0..1
//   for (let i = 0; i < mask.length; i++) {
//     if (mask[i] < 0) mask[i] = 0;
//     else if (mask[i] > 1) mask[i] = 1;
//   }
// }



// // Live Server extension (Ritwick Dey)




// if (
//     (h >= 0 && h <= 10 && s >= 120 && v >= 70) ||
//     (h >= 160 && h <= 180 && s >= 120 && v >= 70)
// ) {
//     // Apply invisibility  
// }











































// Invisible Cloak – Clean & Stable Version (Optimized)

const video = document.getElementById("video");
const canvas = document.getElementById("output");
const ctx = canvas.getContext("2d");

const startBtn = document.getElementById("startBtn");
const bgBtn = document.getElementById("captureBgBtn");
const toggleBtn = document.getElementById("toggleEffectBtn");

let bgFrame = null;
let cloakEnabled = false;

// Start Camera
startBtn.onclick = async () => {
  const stream = await navigator.mediaDevices.getUserMedia({
    video: true,
    audio: false
  });
  video.srcObject = stream;

  video.onloadedmetadata = () => {
    video.play();
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    loop();
  };

  startBtn.disabled = true;
  bgBtn.disabled = false;
  toggleBtn.disabled = false;
};

// Capture background frame
bgBtn.onclick = () => {
  const temp = document.createElement("canvas");
  temp.width = video.videoWidth;
  temp.height = video.videoHeight;

  const tctx = temp.getContext("2d");
  tctx.drawImage(video, 0, 0);

  bgFrame = tctx.getImageData(0, 0, temp.width, temp.height);
  alert("Background captured ✔ Now wear cloak and enable effect.");
};

// Enable/Disable cloak
toggleBtn.onclick = () => {
  cloakEnabled = !cloakEnabled;
  toggleBtn.textContent = cloakEnabled ? "Disable Cloak" : "Enable Cloak";
};

// Main Loop
function loop() {
  ctx.drawImage(video, 0, 0);

  if (!cloakEnabled || !bgFrame) {
    requestAnimationFrame(loop);
    return;
  }

  const frame = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = frame.data;

  for (let i = 0; i < data.length; i += 4) {
    let r = data[i];
    let g = data[i + 1];
    let b = data[i + 2];

    let hsv = rgbToHsv(r, g, b);
    let h = hsv[0], s = hsv[1], v = hsv[2];

    // Detect RED cloak perfectly
    let isRed =
      (h <= 15 || h >= 345) && // red range
      s >= 40 &&
      v >= 20;

    if (isRed) {
      data[i]     = bgFrame.data[i];
      data[i + 1] = bgFrame.data[i + 1];
      data[i + 2] = bgFrame.data[i + 2];
    }



  }

  ctx.putImageData(frame, 0, 0);
  requestAnimationFrame(loop);
}

// RGB → HSV (0-360, 0-100, 0-100)
function rgbToHsv(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  let max = Math.max(r, g, b),
      min = Math.min(r, g, b);
  let h, s, v = max;
  let d = max - min;

  s = max === 0 ? 0 : d / max;

  if (max === min) h = 0;
  else {
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      case b: h = (r - g) / d + 4; break;
    }
    h *= 60;
  }

  return [h, s * 100, v * 100];
}



