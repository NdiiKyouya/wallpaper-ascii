const canvas = document.querySelector("#wallpaper");
const ctx = canvas.getContext("2d");
const sampleCanvas = document.createElement("canvas");
const sampleCtx = sampleCanvas.getContext("2d", { willReadFrequently: true });
const maskCanvas = document.createElement("canvas");
const maskCtx = maskCanvas.getContext("2d");
const fileInput = document.querySelector("#fileInput");
const uploadButton = document.querySelector("#uploadButton");
const exportButton = document.querySelector("#exportButton");
const recordButton = document.querySelector("#recordButton");
const pauseButton = document.querySelector("#pauseButton");
const densityButton = document.querySelector("#densityButton");
const statusText = document.querySelector("#statusText");
const eyebrow = document.querySelector("#eyebrow");
const resolutionSelect = document.querySelector("#resolutionSelect");
const customSize = document.querySelector("#customSize");
const customWidth = document.querySelector("#customWidth");
const customHeight = document.querySelector("#customHeight");
const applySizeButton = document.querySelector("#applySizeButton");
const fitSelect = document.querySelector("#fitSelect");
const resolutionInfo = document.querySelector("#resolutionInfo");
const cropButton = document.querySelector("#cropButton");
const previewButton = document.querySelector("#previewButton");
const exitPreviewButton = document.querySelector("#exitPreviewButton");
const characterSize = document.querySelector("#characterSize");
const characterSizeValue = document.querySelector("#characterSizeValue");
const cropDialog = document.querySelector("#cropDialog");
const cropStage = document.querySelector("#cropStage");
const cropSelection = document.querySelector("#cropSelection");
const cropSurface = document.querySelector("#cropSurface");
const resetCropButton = document.querySelector("#resetCropButton");
const cancelCropButton = document.querySelector("#cancelCropButton");
const applyCropButton = document.querySelector("#applyCropButton");

const chars = "01<>/\\[]{}+=-_*#.:";
const brightnessChars = " .,:;irsXA253hMHGS#9B&@";
const maxAsciiCells = 120_000;
let width = 0;
let height = 0;
let viewWidth = 0;
let viewHeight = 0;
let previewScale = 1;
let outputWidth = 0;
let outputHeight = 0;
let fontSize = 15;
let columns = 0;
let streams = [];
let paused = false;
let dense = true;
let fitMode = "contain";
let crop = { x: 0, y: 0, width: 1, height: 1 };
let cropDraft = { ...crop };
let cropDragStart = null;
let cropBeforeDrag = null;
let source = null;
let animationFrame = 0;
let recording = false;
let previewMode = false;
let loadRequest = 0;

function randomChar() {
  return chars[(Math.random() * chars.length) | 0];
}

function createStream(column) {
  return {
    x: column * fontSize,
    y: Math.random() * -height,
    length: 8 + Math.floor(Math.random() * 26),
    speed: 0.18 + Math.random() * 0.72,
    phase: Math.random() * Math.PI * 2,
  };
}

function resize() {
  viewWidth = window.innerWidth;
  viewHeight = window.innerHeight;
  if (resolutionSelect.value === "window") {
    outputWidth = viewWidth;
    outputHeight = viewHeight;
  } else if (!outputWidth || !outputHeight) {
    const [presetWidth, presetHeight] = resolutionSelect.value.split("x").map(Number);
    outputWidth = presetWidth || viewWidth;
    outputHeight = presetHeight || viewHeight;
  }
  width = outputWidth;
  height = outputHeight;
  canvas.width = width;
  canvas.height = height;
  maskCanvas.width = width;
  maskCanvas.height = height;
  canvas.style.width = `${viewWidth}px`;
  canvas.style.height = `${viewHeight}px`;
  ctx.setTransform(1, 0, 0, 1, 0, 0);

  previewScale = Math.min(viewWidth / width, viewHeight / height);
  fontSize = Math.max(1, Math.round((viewWidth < 600 ? 12 : 15) / previewScale));
  columns = Math.ceil(width / fontSize);
  const density = dense ? 0.78 : 0.42;
  const streamCount = Math.ceil(columns * density);
  streams = Array.from({ length: streamCount }, (_, i) =>
    createStream(Math.floor((i / streamCount) * columns))
  );
  resolutionInfo.textContent = `${width} × ${height} px`;
}

function drawGrid(time) {
  ctx.save();
  ctx.strokeStyle = "rgba(102, 217, 239, 0.032)";
  ctx.lineWidth = 1;

  const grid = 64;
  const offsetX = (time * 0.006) % grid;
  const offsetY = (time * 0.003) % grid;

  for (let x = -grid + offsetX; x < width + grid; x += grid) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }

  for (let y = -grid + offsetY; y < height + grid; y += grid) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawStreams(time) {
  ctx.font = `${fontSize}px "Courier New", monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  streams.forEach((stream) => {
    const drift = Math.sin(time * 0.00025 + stream.phase) * fontSize * 0.45;

    for (let i = 0; i < stream.length; i++) {
      const y = (stream.y - i * fontSize + height * 2) % (height * 2) - height * 0.1;
      if (y < -fontSize || y > height + fontSize) continue;

      const fade = 1 - i / stream.length;
      const flicker = Math.random() > 0.94 ? 1 : 0.45;
      const alpha = fade * flicker * 0.74;
      ctx.fillStyle = i === 0
        ? `rgba(207, 252, 255, ${Math.min(alpha + 0.25, 1)})`
        : `rgba(102, 217, 239, ${alpha})`;
      ctx.fillText(randomChar(), stream.x + drift, y);
    }

    stream.y += stream.speed * fontSize * 0.75;
    if (stream.y - stream.length * fontSize > height) {
      stream.y = Math.random() * -height;
    }
  });
}

function drawGlyph(time) {
  const cx = width * 0.72;
  const cy = height * 0.52;
  const radius = Math.min(width, height) * (viewWidth < 600 ? 0.18 : 0.24);
  const charsPerRing = viewWidth < 600 ? 54 : 88;

  ctx.save();
  ctx.font = `${Math.max(1, Math.round((viewWidth < 600 ? 9 : 11) / previewScale))}px "Courier New", monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  for (let i = 0; i < charsPerRing; i++) {
    const angle = (i / charsPerRing) * Math.PI * 2;
    const pulse = Math.sin(time * 0.0012 + i * 0.36) * 7 / previewScale;
    const ring = radius + pulse;
    const x = cx + Math.cos(angle) * ring;
    const y = cy + Math.sin(angle) * ring;
    ctx.fillStyle = `rgba(102, 217, 239, ${0.28 + Math.abs(Math.sin(angle + time * 0.0008)) * 0.42})`;
    ctx.fillText(i % 3 === 0 ? "+" : i % 2 === 0 ? "1" : "0", x, y);
  }

  ctx.restore();
}

function drawAscii(time) {
  const sourceWidth = source.type === "image" ? source.element.naturalWidth : source.element.videoWidth;
  const sourceHeight = source.type === "image" ? source.element.naturalHeight : source.element.videoHeight;
  if (!sourceWidth || !sourceHeight || (source.type === "video" && source.element.readyState < 2)) {
    return;
  }

  const cropX = crop.x * sourceWidth;
  const cropY = crop.y * sourceHeight;
  const croppedWidth = crop.width * sourceWidth;
  const croppedHeight = crop.height * sourceHeight;
  const requestedFontSize = characterSize.valueAsNumber / previewScale * (dense ? 1 : 1.5);
  const minimumFontSize = Math.sqrt((width * height) / (0.6 * maxAsciiCells));
  const asciiFontSize = Math.max(requestedFontSize, minimumFontSize);
  ctx.font = `${asciiFontSize}px "Courier New", monospace`;
  const cellWidth = ctx.measureText("M").width;
  const cellHeight = asciiFontSize;
  const cols = Math.max(1, Math.floor(width / cellWidth));
  const rows = Math.ceil(height / cellHeight);
  if (sampleCanvas.width !== cols || sampleCanvas.height !== rows) {
    sampleCanvas.width = cols;
    sampleCanvas.height = rows;
  }
  sampleCtx.fillStyle = "#000000";
  sampleCtx.fillRect(0, 0, cols, rows);

  const fitScale = fitMode === "contain"
    ? Math.min(cols / croppedWidth, rows / croppedHeight)
    : Math.max(cols / croppedWidth, rows / croppedHeight);
  const zoom = source.type === "image" && fitMode === "cover"
    ? 1.035 + Math.sin(time * 0.0004) * 0.008
    : 1;
  const drawWidth = fitMode === "stretch" ? cols : croppedWidth * fitScale * zoom;
  const drawHeight = fitMode === "stretch" ? rows : croppedHeight * fitScale * zoom;
  const driftX = source.type === "image" && fitMode === "cover"
    ? Math.sin(time * 0.00023) * cols * 0.008
    : 0;
  const driftY = source.type === "image" && fitMode === "cover"
    ? Math.cos(time * 0.00019) * rows * 0.008
    : 0;
  sampleCtx.drawImage(
    source.element,
    cropX,
    cropY,
    croppedWidth,
    croppedHeight,
    (cols - drawWidth) / 2 + driftX,
    (rows - drawHeight) / 2 + driftY,
    drawWidth,
    drawHeight
  );

  const pixels = sampleCtx.getImageData(0, 0, cols, rows).data;
  maskCtx.clearRect(0, 0, width, height);
  maskCtx.font = `${asciiFontSize}px "Courier New", monospace`;
  maskCtx.textAlign = "left";
  maskCtx.textBaseline = "middle";
  maskCtx.fillStyle = "#ffffff";

  for (let y = 0; y < rows; y++) {
    const rowChars = [];

    for (let x = 0; x < cols; x++) {
      const pixel = (y * cols + x) * 4;
      const r = pixels[pixel];
      const g = pixels[pixel + 1];
      const b = pixels[pixel + 2];
      const luminance = (r * 0.2126 + g * 0.7152 + b * 0.0722) / 255;
      const contrast = Math.max(0, Math.min(1, (luminance - 0.5) * 1.15 + 0.5));
      const charIndex = Math.round(contrast * (brightnessChars.length - 1));
      rowChars.push(brightnessChars[charIndex]);
    }

    maskCtx.fillText(
      rowChars.join(""),
      (width - cols * cellWidth) / 2,
      y * cellHeight + cellHeight / 2
    );
  }

  const scaleX = width / cols;
  const scaleY = height / rows;
  const drawX = (cols - drawWidth) / 2 + driftX;
  const drawY = (rows - drawHeight) / 2 + driftY;
  ctx.globalCompositeOperation = "source-over";
  ctx.clearRect(0, 0, width, height);
  ctx.drawImage(
    source.element,
    cropX,
    cropY,
    croppedWidth,
    croppedHeight,
    drawX * scaleX,
    drawY * scaleY,
    drawWidth * scaleX,
    drawHeight * scaleY
  );
  const colorGrade = ctx.createLinearGradient(0, 0, width, height);
  colorGrade.addColorStop(0, "rgba(0, 210, 255, 0.18)");
  colorGrade.addColorStop(0.52, "rgba(112, 82, 255, 0.12)");
  colorGrade.addColorStop(1, "rgba(255, 76, 158, 0.18)");
  ctx.globalCompositeOperation = "screen";
  ctx.fillStyle = colorGrade;
  ctx.fillRect(0, 0, width, height);
  ctx.globalCompositeOperation = "destination-in";
  ctx.drawImage(maskCanvas, 0, 0, width, height);
  ctx.globalCompositeOperation = "destination-over";
  ctx.fillStyle = "#080b12";
  ctx.fillRect(0, 0, width, height);
  ctx.globalCompositeOperation = "source-over";
}

function draw(time) {
  animationFrame = requestAnimationFrame(draw);
  if (paused) return;

  if (source) {
    drawAscii(time);
    return;
  }

  ctx.fillStyle = "rgba(8, 11, 18, 0.18)";
  ctx.fillRect(0, 0, width, height);
  drawGrid(time);
  drawStreams(time);
  drawGlyph(time);
}

function releaseSource() {
  if (!source) return;
  if (source.type === "video") {
    source.element.pause();
    source.element.removeAttribute("src");
    source.element.load();
  }
  URL.revokeObjectURL(source.url);
  source = null;
}

function getWallpaperName(extension) {
  const baseName = source?.file.name.replace(/\.[^.]+$/, "") || "ascii-wallpaper";
  const safeName = baseName.replace(/[^\p{L}\p{N}._-]+/gu, "-").replace(/^-+|-+$/g, "");
  return `${safeName || "ascii-wallpaper"}-ascii.${extension}`;
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function setStatus(message) {
  statusText.textContent = message;
}

function setPreviewMode(active) {
  if (active && (!source || !cropDialog.hidden)) return;
  previewMode = active;
  document.body.classList.toggle("preview-mode", previewMode);
  exitPreviewButton.hidden = !previewMode;
  if (previewMode) exitPreviewButton.focus();
  else previewButton.focus();
}

function updatePauseButton() {
  pauseButton.querySelector("span").textContent = paused ? "▶" : "Ⅱ";
  pauseButton.querySelector("b").textContent = paused ? "PLAY" : "PAUSE";
  pauseButton.setAttribute("aria-label", paused ? "Lanjutkan animasi" : "Jeda animasi");
}

function seekVideoToStart(video) {
  video.pause();
  if (video.currentTime === 0) return Promise.resolve();

  return new Promise((resolve, reject) => {
    let timeoutId;
    const cleanup = () => {
      window.clearTimeout(timeoutId);
      video.removeEventListener("seeked", onSeeked);
      video.removeEventListener("error", onError);
    };
    const onSeeked = () => {
      cleanup();
      resolve();
    };
    const onError = () => {
      cleanup();
      reject(new Error("Video gagal kembali ke awal."));
    };

    video.addEventListener("seeked", onSeeked, { once: true });
    video.addEventListener("error", onError, { once: true });
    timeoutId = window.setTimeout(() => {
      cleanup();
      reject(new Error("Waktu seek video habis."));
    }, 5000);
    try {
      video.currentTime = 0;
    } catch (error) {
      cleanup();
      reject(error);
    }
  });
}

function restorePlaybackState(wasPaused, video) {
  paused = wasPaused;
  if (video) {
    if (paused) video.pause();
    else video.play().catch(() => setStatus("VIDEO SIAP · TEKAN PLAY"));
  }
  updatePauseButton();
}

function setRecordingControls(active) {
  uploadButton.disabled = active;
  pauseButton.disabled = active;
  densityButton.disabled = active;
  characterSize.disabled = active;
  recordButton.disabled = active;
  cropButton.disabled = active || !source;
  previewButton.disabled = active || !source;
  resolutionSelect.disabled = active;
  customWidth.disabled = active;
  customHeight.disabled = active;
  applySizeButton.disabled = active;
  fitSelect.disabled = active;
}

function changeResolution() {
  const selected = resolutionSelect.value;
  customSize.hidden = selected !== "custom";
  if (selected === "custom") {
    customWidth.value = String(outputWidth || window.innerWidth);
    customHeight.value = String(outputHeight || window.innerHeight);
    return;
  }

  if (selected === "window") {
    outputWidth = window.innerWidth;
    outputHeight = window.innerHeight;
  } else {
    [outputWidth, outputHeight] = selected.split("x").map(Number);
  }
  resize();
  setStatus(`UKURAN OUTPUT ${width} × ${height}`);
}

function applyCustomResolution() {
  const nextWidth = customWidth.valueAsNumber;
  const nextHeight = customHeight.valueAsNumber;
  const validDimensions = Number.isInteger(nextWidth)
    && Number.isInteger(nextHeight)
    && nextWidth >= 320
    && nextWidth <= 7680
    && nextHeight >= 200
    && nextHeight <= 4320;

  if (!validDimensions || nextWidth * nextHeight > 16_777_216) {
    setStatus("UKURAN TIDAK VALID · BATAS 16,7 MP");
    return;
  }

  outputWidth = nextWidth;
  outputHeight = nextHeight;
  resize();
  setStatus(`UKURAN OUTPUT ${width} × ${height}`);
}

function loadImage(file, url) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve({ type: "image", element: image, file, url });
    image.onerror = () => reject(new Error("Foto tidak dapat dibuka."));
    image.src = url;
  });
}

function loadVideo(file, url) {
  return new Promise((resolve, reject) => {
    const video = document.createElement("video");
    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    video.preload = "auto";
    video.onloadeddata = () => resolve({ type: "video", element: video, file, url });
    video.onerror = () => reject(new Error("Video tidak dapat dibuka di browser ini."));
    video.src = url;
    video.load();
  });
}

function getCropMediaBounds() {
  const stageRect = cropStage.getBoundingClientRect();
  const sourceWidth = source.type === "image" ? source.element.naturalWidth : source.element.videoWidth;
  const sourceHeight = source.type === "image" ? source.element.naturalHeight : source.element.videoHeight;
  const scale = Math.min(stageRect.width / sourceWidth, stageRect.height / sourceHeight);
  const mediaWidth = sourceWidth * scale;
  const mediaHeight = sourceHeight * scale;
  return {
    left: (stageRect.width - mediaWidth) / 2,
    top: (stageRect.height - mediaHeight) / 2,
    width: mediaWidth,
    height: mediaHeight,
  };
}

function renderCropSelection() {
  if (!source) return;
  const bounds = getCropMediaBounds();
  cropSelection.style.left = `${bounds.left + cropDraft.x * bounds.width}px`;
  cropSelection.style.top = `${bounds.top + cropDraft.y * bounds.height}px`;
  cropSelection.style.width = `${cropDraft.width * bounds.width}px`;
  cropSelection.style.height = `${cropDraft.height * bounds.height}px`;
}

function getCropPoint(event) {
  const stageRect = cropStage.getBoundingClientRect();
  const bounds = getCropMediaBounds();
  const x = Math.max(bounds.left, Math.min(event.clientX - stageRect.left, bounds.left + bounds.width));
  const y = Math.max(bounds.top, Math.min(event.clientY - stageRect.top, bounds.top + bounds.height));
  return {
    x: (x - bounds.left) / bounds.width,
    y: (y - bounds.top) / bounds.height,
  };
}

function updateCropDraft(point) {
  cropDraft = {
    x: Math.min(cropDragStart.x, point.x),
    y: Math.min(cropDragStart.y, point.y),
    width: Math.abs(point.x - cropDragStart.x),
    height: Math.abs(point.y - cropDragStart.y),
  };
  renderCropSelection();
}

function openCropEditor() {
  if (!source) return;
  cropDraft = { ...crop };
  source.element.classList.add("crop-source");
  cropStage.insertBefore(source.element, cropSelection);
  cropDialog.hidden = false;
  renderCropSelection();
  window.requestAnimationFrame(renderCropSelection);
  cancelCropButton.focus();
}

function closeCropEditor(apply) {
  if (apply && cropDraft.width > 0.01 && cropDraft.height > 0.01) {
    crop = { ...cropDraft };
    setStatus("CROP DITERAPKAN");
  } else if (apply) {
    setStatus("PILIH AREA CROP TERLEBIH DAHULU");
    return;
  }

  cropDialog.hidden = true;
  source?.element.classList.remove("crop-source");
  if (source?.element.parentElement === cropStage) {
    cropStage.removeChild(source.element);
  }
  cropButton.focus();
}

function resetCropDraft() {
  cropDraft = { x: 0, y: 0, width: 1, height: 1 };
  renderCropSelection();
}

cropSurface.addEventListener("pointerdown", (event) => {
  if (!source || event.button !== 0) return;
  event.preventDefault();
  cropDragStart = getCropPoint(event);
  cropBeforeDrag = { ...cropDraft };
  cropDraft = { x: cropDragStart.x, y: cropDragStart.y, width: 0, height: 0 };
  cropSurface.setPointerCapture(event.pointerId);
  renderCropSelection();
});

cropSurface.addEventListener("pointermove", (event) => {
  if (cropDragStart) updateCropDraft(getCropPoint(event));
});

cropSurface.addEventListener("pointerup", (event) => {
  if (!cropDragStart) return;
  updateCropDraft(getCropPoint(event));
  if (cropDraft.width <= 0.01 || cropDraft.height <= 0.01) {
    cropDraft = cropBeforeDrag;
    renderCropSelection();
    setStatus("AREA CROP TERLALU KECIL");
  }
  cropDragStart = null;
  cropBeforeDrag = null;
});

cropSurface.addEventListener("pointercancel", () => {
  if (!cropDragStart) return;
  cropDraft = cropBeforeDrag;
  cropDragStart = null;
  cropBeforeDrag = null;
  renderCropSelection();
});

async function handleFile(file) {
  if (!file) return;
  const requestId = ++loadRequest;
  const type = file.type.startsWith("image/") ? "image" : file.type.startsWith("video/") ? "video" : null;
  if (!type) {
    setStatus("FORMAT FILE TIDAK DIDUKUNG");
    return;
  }

  const url = URL.createObjectURL(file);
  setStatus("MEMUAT FILE...");
  let loadedSource;
  try {
    loadedSource = type === "image"
      ? await loadImage(file, url)
      : await loadVideo(file, url);
  } catch (error) {
    URL.revokeObjectURL(url);
    if (requestId === loadRequest) {
      setStatus(error instanceof Error ? error.message : "FILE GAGAL DIMUAT");
    }
    return;
  }

  if (requestId !== loadRequest) {
    URL.revokeObjectURL(url);
    return;
  }

  releaseSource();
  source = loadedSource;
  crop = { x: 0, y: 0, width: 1, height: 1 };
  cropDraft = { ...crop };
  cropButton.disabled = false;
  previewButton.disabled = false;
  let videoPlaying = true;
  if (type === "video") {
    try {
      await source.element.play();
    } catch {
      videoPlaying = false;
    }
  }
  eyebrow.textContent = `SOURCE / ${file.name}`;
  exportButton.disabled = false;
  recordButton.disabled = false;
  setStatus(type === "video" && !videoPlaying ? "VIDEO SIAP · TEKAN PLAY" : `${type.toUpperCase()} ASCII SIAP`);
}

function exportPng() {
  if (!source) return;
  canvas.toBlob((blob) => {
    if (!blob) {
      setStatus("GAGAL MEMBUAT PNG");
      return;
    }
    downloadBlob(blob, getWallpaperName("png"));
    setStatus("PNG BERHASIL DIUNDUH");
  }, "image/png");
}

async function recordWebm() {
  if (!source || recording) return;
  if (!canvas.captureStream || typeof MediaRecorder === "undefined") {
    setStatus("REKAMAN WEBM TIDAK DIDUKUNG BROWSER");
    return;
  }

  const mimeType = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"]
    .find((type) => MediaRecorder.isTypeSupported(type));
  if (!mimeType) {
    setStatus("FORMAT WEBM TIDAK DIDUKUNG BROWSER");
    return;
  }

  const wasPaused = paused;
  const video = source.type === "video" ? source.element : null;
  recording = true;
  setRecordingControls(true);
  paused = false;
  updatePauseButton();
  if (video) {
    setStatus("MENGEMBALIKAN VIDEO KE AWAL...");
    try {
      await seekVideoToStart(video);
    } catch (error) {
      recording = false;
      setRecordingControls(false);
      restorePlaybackState(wasPaused, video);
      setStatus(error instanceof Error ? error.message : "VIDEO GAGAL KEMBALI KE AWAL");
      return;
    }
  }

  drawAscii(performance.now());
  let stream;
  try {
    stream = canvas.captureStream(30);
  } catch {
    recording = false;
    setRecordingControls(false);
    restorePlaybackState(wasPaused, video);
    setStatus("TIDAK DAPAT MEMULAI REKAMAN WEBM");
    return;
  }
  const videoBitsPerSecond = Math.min(40_000_000, Math.max(10_000_000, Math.round(width * height * 6)));
  let recorder;
  try {
    recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond });
  } catch {
    recording = false;
    setRecordingControls(false);
    stream.getTracks().forEach((track) => track.stop());
    restorePlaybackState(wasPaused, video);
    setStatus("TIDAK DAPAT MEMULAI REKAMAN WEBM");
    return;
  }
  const chunks = [];
  const filename = getWallpaperName("webm");
  let failed = false;
  let failureMessage = "GAGAL MEREKAM WEBM";
  if (!video) setStatus("MEREKAM WEBM · 10 DETIK");
  recorder.ondataavailable = (event) => {
    if (event.data.size) chunks.push(event.data);
  };
  recorder.onerror = () => {
    failed = true;
    if (recorder.state === "recording") recorder.stop();
  };
  recorder.onstop = () => {
    stream.getTracks().forEach((track) => track.stop());
    recording = false;
    setRecordingControls(false);
    restorePlaybackState(wasPaused, video);
    if (failed) {
      setStatus(failureMessage);
      return;
    }
    const blob = new Blob(chunks, { type: mimeType });
    downloadBlob(blob, filename);
    setStatus("WEBM BERHASIL DIUNDUH");
  };
  try {
    recorder.start();
  } catch {
    recording = false;
    setRecordingControls(false);
    stream.getTracks().forEach((track) => track.stop());
    restorePlaybackState(wasPaused, video);
    setStatus("TIDAK DAPAT MEMULAI REKAMAN WEBM");
    return;
  }
  if (video) {
    setStatus("MEREKAM WEBM · 10 DETIK");
    video.play().catch(() => {
      failed = true;
      failureMessage = "VIDEO TIDAK DAPAT DIPUTAR UNTUK REKAMAN";
      if (recorder.state === "recording") recorder.stop();
    });
  }
  window.setTimeout(() => {
    if (recorder.state === "recording") recorder.stop();
  }, 10_000);
}

uploadButton.addEventListener("click", () => fileInput.click());
cropButton.addEventListener("click", openCropEditor);
previewButton.addEventListener("click", () => setPreviewMode(true));
exitPreviewButton.addEventListener("click", () => setPreviewMode(false));
resetCropButton.addEventListener("click", resetCropDraft);
cancelCropButton.addEventListener("click", () => closeCropEditor(false));
applyCropButton.addEventListener("click", () => closeCropEditor(true));
cropDialog.addEventListener("click", (event) => {
  if (event.target === cropDialog) closeCropEditor(false);
});
document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  if (!cropDialog.hidden) closeCropEditor(false);
  else if (previewMode) setPreviewMode(false);
});
fileInput.addEventListener("change", () => {
  handleFile(fileInput.files[0]);
  fileInput.value = "";
});
exportButton.addEventListener("click", exportPng);
recordButton.addEventListener("click", recordWebm);

pauseButton.addEventListener("click", () => {
  paused = !paused;
  if (source?.type === "video") {
    if (paused) source.element.pause();
    else source.element.play().catch(() => setStatus("VIDEO SIAP · TEKAN PLAY"));
  }
  pauseButton.querySelector("span").textContent = paused ? "▶" : "Ⅱ";
  pauseButton.querySelector("b").textContent = paused ? "PLAY" : "PAUSE";
  pauseButton.setAttribute("aria-label", paused ? "Lanjutkan animasi" : "Jeda animasi");
});

densityButton.addEventListener("click", () => {
  dense = !dense;
  densityButton.querySelector("b").textContent = dense ? "DENSE" : "SPARSE";
  resize();
});

characterSize.addEventListener("input", () => {
  characterSizeValue.textContent = `${characterSize.value} px`;
});

resolutionSelect.addEventListener("change", changeResolution);
applySizeButton.addEventListener("click", applyCustomResolution);
fitSelect.addEventListener("change", () => {
  fitMode = fitSelect.value;
});

window.addEventListener("resize", () => {
  resize();
  if (!cropDialog.hidden) renderCropSelection();
});
window.addEventListener("beforeunload", () => {
  cancelAnimationFrame(animationFrame);
  releaseSource();
});
resize();
ctx.fillStyle = "#080b12";
ctx.fillRect(0, 0, width, height);
draw(0);
