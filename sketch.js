/**
 * 專案名稱：深空星雲導航系統 - 曲速特異點 (Full Screen Edition)
 * 創作者：DESIGNED BY 林立靖 / ４１４７３０１６７
 */

let video;
let handpose;
let predictions = [];

// 遊戲狀態控制
let gameState = 'START'; // 'START', 'LOADING', 'PLAY'
let particles = [];
const MAX_PARTICLES = 500;

let pointerX = 0;
let pointerY = 0;
let isWarping = false;
let systemStatus = "STANDBY";
let fontOrbitron;

function setup() {
  // 建立全螢幕畫布
  createCanvas(windowWidth, windowHeight);
  
  // 初始化攝影機
  video = createCapture(VIDEO);
  video.size(640, 480);
  video.hide();

  // 初始化粒子
  for (let i = 0; i < MAX_PARTICLES; i++) {
    particles.push(new NebulaParticle());
  }
}

// 監聽視窗縮放
function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}

function draw() {
  background(10, 12, 22, isWarping ? 50 : 30);

  if (gameState === 'START') {
    drawStartScreen();
  } else if (gameState === 'LOADING') {
    drawLoadingScreen();
    // 延遲初始化模型，避免一開場就卡頓
    if (!handpose) initAI();
  } else if (gameState === 'PLAY') {
    runNavigationSystem();
  }
}

// --- 介面繪製函數 ---

function drawStartScreen() {
  textAlign(CENTER, CENTER);
  noStroke();
  
  // 標題
  fill(255);
  textSize(windowWidth * 0.04);
  text("DEEP SPACE NAVIGATION", width/2, height/2 - 40);
  
  // 副標題
  fill(100, 150, 255);
  textSize(windowWidth * 0.015);
  text("曲 速 特 異 點  /  W A R P   S I N G U L A R I T Y", width/2, height/2 + 10);
  
  // 操作說明
  fill(180, 180, 180);
  textSize(16);
  let instructions = "1. 面對鏡頭張開手掌  2. 移動食指導航星雲  3. 兩指捏合發動曲速";
  text(instructions, width/2, height/2 + 80);

  // 開始按鈕提示
  if (frameCount % 60 < 30) {
    fill(255, 255, 255, 150);
    text(">> 點 擊 畫 面 開 啟 導 航 系 統 <<", width/2, height/2 + 150);
  }
  
  // 簽名
  fill(80);
  textSize(12);
  text("DESIGNED BY 林立靖 / ４１４７３０１６７", width/2, height - 50);
}

function drawLoadingScreen() {
  textAlign(CENTER, CENTER);
  fill(100, 150, 255);
  textSize(20);
  text("BOOTING AI ENGINE...", width/2, height/2);
  
  // 旋轉進度條
  noFill();
  stroke(100, 150, 255, 100);
  strokeWeight(2);
  arc(width/2, height/2, 100, 100, 0, (frameCount * 0.1) % TWO_PI);
}

function mousePressed() {
  if (gameState === 'START') {
    gameState = 'LOADING';
  }
}

function initAI() {
  handpose = ml5.handpose(video, () => {
    console.log("Model Ready");
    gameState = 'PLAY';
    systemStatus = "SYSTEM ONLINE";
  });
  handpose.on("predict", results => predictions = results);
}

// --- 核心遊戲邏輯 ---

function runNavigationSystem() {
  if (predictions.length > 0) {
    let landmarks = predictions[0].landmarks;
    
    // 平滑追蹤食指尖
    let tx = map(landmarks[8][0], 0, 640, width, 0); // 鏡像處理
    let ty = map(landmarks[8][1], 0, 480, 0, height);
    pointerX = lerp(pointerX, tx, 0.2);
    pointerY = lerp(pointerY, ty, 0.2);

    // 繪製手骨架
    drawHand(landmarks);

    // 捏合偵測 (Pinch Detection)
    let d = dist(landmarks[4][0], landmarks[4][1], landmarks[8][0], landmarks[8][1]);
    let wristDist = dist(landmarks[0][0], landmarks[0][1], landmarks[9][0], landmarks[9][1]);
    
    if (d / wristDist < 0.4) {
      isWarping = true;
      systemStatus = "WARP DRIVE ENGAGED";
    } else {
      isWarping = false;
      systemStatus = "NAVIGATING NEBULA";
    }
  } else {
    isWarping = false;
    systemStatus = "SCANNING FOR SIGNAL";
  }

  // 渲染粒子
  particles.forEach(p => {
    p.update(pointerX, pointerY, isWarping);
    p.display(isWarping);
  });

  drawHUD();
}

function drawHand(landmarks) {
  stroke(200, 220, 255, 80);
  strokeWeight(1);
  for (let i = 0; i < landmarks.length; i++) {
    let x = map(landmarks[i][0], 0, 640, width, 0);
    let y = map(landmarks[i][1], 0, 480, 0, height);
    fill(255, 150);
    noStroke();
    ellipse(x, y, 4, 4);
  }
}

function drawHUD() {
  noStroke();
  fill(100, 150, 255, 200);
  textAlign(LEFT, TOP);
  textSize(14);
  text(`SYSTEM: ${systemStatus}`, 40, 40);
  fill(150, 150, 150, 100);
  text(`DESIGNED BY 林立靖 / ４１４７３０１６７`, 40, height - 40);
}

// --- 粒子類別 ---

class NebulaParticle {
  constructor() { this.reset(); }
  reset() {
    this.pos = createVector(random(width), random(height));
    this.vel = createVector(0,0);
    this.acc = createVector(0,0);
    this.maxSpeed = random(2, 6);
    this.col = color(random(200, 255), random(200, 255), 255, random(100, 200));
  }
  update(tx, ty, warp) {
    if (!warp) {
      let target = createVector(tx, ty);
      let force = p5.Vector.sub(target, this.pos);
      let d = force.mag();
      force.normalize();
      force.mult(15 / (d + 1));
      this.acc.add(force);
      this.vel.add(this.acc);
      this.vel.limit(this.maxSpeed);
      this.pos.add(this.vel);
      this.acc.mult(0);
    } else {
      let heading = p5.Vector.sub(this.pos, createVector(tx, ty));
      heading.setMag(25);
      this.pos.add(heading);
      if (this.pos.x < 0 || this.pos.x > width || this.pos.y < 0 || this.pos.y > height) {
        this.pos = createVector(tx + random(-50,50), ty + random(-50,50));
      }
    }
  }
  display(warp) {
    stroke(this.col);
    strokeWeight(warp ? 1 : 2);
    if (warp) {
      line(this.pos.x, this.pos.y, this.pos.x + 20, this.pos.y + 20);
    } else {
      point(this.pos.x, this.pos.y);
    }
  }
}
