let video;
let detailStep;
let thresholdVal = 175;
let isMobileDevice;
let facingMode = 'user'; 
let videoPlaying = true;
let screenshotImage;

function isMobile() {
  return /Android|iPhone|iPad|iPod|Opera Mini|IEMobile|WPDesktop/i.test(navigator.userAgent) || window.innerWidth <= 540;
}

function startVideo(cameraFacing) {
  if (video) video.remove();

  if (isMobileDevice) {
    // Nastavíme video fixně (výška), šířku dopočteme podle displeje – nikdy nedeformovat!
    const displayRatio = window.innerWidth / window.innerHeight;
    const vidHeight = 480;
    const vidWidth = Math.round(vidHeight * displayRatio);
    video = createCapture({
      video: {
        facingMode: cameraFacing,
        width: vidWidth,
        height: vidHeight
      },
      audio: false
    }, () => {
      videoPlaying = true;
      screenshotImage = null;
    });
    video.size(vidWidth, vidHeight);
  } else {
    // PC varianta
    video = createCapture({
      video: {
        facingMode: cameraFacing,
        width: windowWidth,
        height: windowHeight
      },
      audio: false
    }, () => {
      videoPlaying = true;
      screenshotImage = null;
    });
    video.size(windowWidth, windowHeight);
  }
  video.hide();
}

function setup() {
  isMobileDevice = isMobile();
  // Výkon - na mobilu vždy pixelDensity 1!
  pixelDensity(isMobileDevice ? 1 : 2); 
  smooth();
  frameRate(60);

  createCanvas(windowWidth, windowHeight);
  detailStep = isMobileDevice ? 2 : 1; // kompromis - můžeme ještě zvýšit (3), když bude potřeba pro výkon

  startVideo(facingMode);
}

function draw() {
  background('#9361ff');
  if (screenshotImage) {
    image(screenshotImage, 0, 0, width, height);
    return;
  }

  video.loadPixels();

  const w = video.width;
  const h = video.height;
  let scale, offsetX = 0, offsetY = 0;

  // COVER škálování: obraz má výšku = výšce canvasu, šířka může přetékat, oříznuto - vždy bez deformace!
  const scaleY = height / h;
  scale = scaleY;
  // Po stranách ořez - vypočteme offsetX
  offsetX = (width - w * scale) / 2;

  // Vždy detailStep=1 na PC, na mobilu 2 (dle výkonu, možné zvýšit pro staré mobily)
  noStroke();
  fill('#ff5642');
  for (let y = 1; y < h - 1; y += detailStep) {
    for (let x = 1; x < w - 1; x += detailStep) {
      let idx = (y * w + x) * 4;
      let r = video.pixels[idx], g = video.pixels[idx + 1], b = video.pixels[idx + 2];
      let bright = r * 0.4 + g * 0.4 + b * 0.2;
      if (bright > thresholdVal) {
        rect(offsetX + x * scale, y * scale, detailStep * scale, detailStep * scale);
      }
    }
  }

  stroke('#ffff00');
  strokeWeight(0.7);
  noFill();
  for (let y = 1; y < h - 1; y += detailStep) {
    for (let x = 1; x < w - 1; x += detailStep) {
      let idx = (y * w + x) * 4;
      let r = video.pixels[idx], g = video.pixels[idx + 1], b = video.pixels[idx + 2];
      let bright = r * 0.4 + g * 0.4 + b * 0.2;
      if (bright > thresholdVal) {
        let edge = false;
        const neighbors = [[x-1,y],[x+1,y],[x,y-1],[x,y+1]];
        for (let i=0; i<neighbors.length; i++) {
          let nx = neighbors[i][0], ny = neighbors[i][1];
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          let nidx = (ny * w + nx) * 4;
          let nr = video.pixels[nidx], ng = video.pixels[nidx + 1], nb = video.pixels[nidx + 2];
          let nbright = nr * 0.4 + ng * 0.4 + nb * 0.2;
          if (nbright <= thresholdVal) {
            edge = true;
            break;
          }
        }
        if (edge) {
          rect(offsetX + x * scale, y * scale, detailStep * scale, detailStep * scale);
        }
      }
    }
  }
  if (isMobileDevice) drawButtons();
}

function drawButtons() {
  const btnSize = 70;
  const spacing = 20;
  const xPos = width - btnSize - 20;
  let yPos = height - btnSize - 20;
  fill(255);
  rect(xPos, yPos - btnSize - spacing, btnSize, btnSize, 20);
  fill(0);
  rect(xPos, yPos, btnSize, btnSize, 20);
}

function mousePressed() {
  if (!isMobileDevice) return;
  const btnSize = 70, spacing = 20;
  const xPos = width - btnSize - 20;
  let yPos1 = height - btnSize - 20;
  let yPos2 = yPos1 - btnSize - spacing;
  if (
    mouseX >= xPos &&
    mouseX <= xPos + btnSize &&
    mouseY >= yPos2 &&
    mouseY <= yPos2 + btnSize
  ) {
    facingMode = facingMode === 'user' ? 'environment' : 'user';
    startVideo(facingMode);
  } else if (
    mouseX >= xPos &&
    mouseX <= xPos + btnSize &&
    mouseY >= yPos1 &&
    mouseY <= yPos1 + btnSize
  ) {
    if (videoPlaying) {
      screenshotImage = get();
      videoPlaying = false;
      screenshotImage.loadPixels();
      screenshotImage.save('snapshot', 'png');
    }
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  if (isMobileDevice) {
    detailStep = 2;
    const displayRatio = window.innerWidth / window.innerHeight;
    const vidHeight = 480;
    const vidWidth = Math.round(vidHeight * displayRatio);
    if (video) video.size(vidWidth, vidHeight);
  } else {
    detailStep = 1;
    if (video) video.size(windowWidth, windowHeight);
  }
}
