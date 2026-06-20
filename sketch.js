let points = [];
let fingerX = 0, fingerY = 0;
let handDetected = false;
let currentTargetIndex = 0; 
let themeColor = { r: 34, g: 211, b: 238 }; // Warna Neon Cyan

function setup() {
    let container = document.getElementById('canvas-container');
    let canvas = createCanvas(container.clientWidth, container.clientHeight);
    canvas.parent('canvas-container');

    let centerX = width / 2;
    let centerY = height / 2;

    // Formasi koordinat angka 8 proporsional tepat di tengah layar lebar
    points = [
        {x: centerX,       y: centerY - 180}, 
        {x: centerX + 100, y: centerY - 140}, 
        {x: centerX + 140, y: centerY - 80}, 
        {x: centerX + 90,  y: centerY - 20}, 
        {x: centerX,       y: centerY}, 
        {x: centerX - 90,  y: centerY + 20}, 
        {x: centerX - 140, y: centerY + 80}, 
        {x: centerX - 100, y: centerY + 140}, 
        {x: centerX,       y: centerY + 180}, 
        {x: centerX + 100, y: centerY + 140}, 
        {x: centerX + 140, y: centerY + 80}, 
        {x: centerX + 90,  y: centerY + 20}, 
        {x: centerX,       y: centerY}, 
        {x: centerX - 90,  y: centerY - 20}, 
        {x: centerX - 140, y: centerY - 80}, 
        {x: centerX - 100, y: centerY - 140}
    ];
    
    document.getElementById('data-source-status').innerText = "Responsive Array";
    initMediaPipe();
}

function draw() {
    background(10, 15, 26);

    // Pemetaan webcam mirror full screen
    push();
    translate(width, 0);
    scale(-1, 1);
    let videoEl = document.getElementById('webcam-video');
    if (videoEl && videoEl.readyState === videoEl.HAVE_ENOUGH_DATA) {
        image(videoEl, 0, 0, width, height);
        document.getElementById('cam-status').innerText = "● LIVE / ACTIVE";
        document.getElementById('cam-status').style.color = "#34d399";
    } else {
        fill(20, 30, 45);
        rect(0, 0, width, height);
        document.getElementById('cam-status').innerText = "Menunggu Kamera...";
        document.getElementById('cam-status').style.color = "#fbbf24";
    }
    pop();

    // LOGIKA KETAT: Hanya berjalan jika JARI TELUNJUK terdeteksi oleh AI Kamera
    if (handDetected) {
        document.getElementById('hand-status').innerText = "● AI FINGER TRACKED";
        document.getElementById('hand-status').style.color = "#34d399";

        // Gambar kursor pelacak hanya di ujung jari telunjuk
        drawFingerCursor();

        // Deteksi tabrakan antara ujung jari telunjuk dengan titik target angka 8
        let target = points[currentTargetIndex];
        let distance = dist(fingerX, fingerY, target.x, target.y);
        if (distance < 45) { // Radius tabrakan jari telunjuk 45px
            currentTargetIndex = (currentTargetIndex + 1) % points.length;
        }
    } else {
        // Jika tangan diturunkan, kursor hilang dan mouse tidak akan bisa menggerakkan apa pun
        document.getElementById('hand-status').innerText = "● ANGKAT TANGAN / JARI";
        document.getElementById('hand-status').style.color = "#f43f5e";
    }

    // Gambar Jalur Garis Angka 8 dan Titik Targetnya
    drawConnectedLines();
    drawTargetNodes();

    document.getElementById('target-node').innerText = `NODE ${currentTargetIndex + 1} / ${points.length}`;
}

function drawConnectedLines() {
    stroke(themeColor.r, themeColor.g, themeColor.b, 220);
    strokeWeight(5);
    noFill();
    drawingContext.shadowBlur = 18;
    drawingContext.shadowColor = color(themeColor.r, themeColor.g, themeColor.b);
    beginShape();
    for (let i = 0; i <= currentTargetIndex; i++) {
        vertex(points[i].x, points[i].y);
    }
    endShape();
    drawingContext.shadowBlur = 0; 
}

function drawTargetNodes() {
    for (let i = 0; i < points.length; i++) {
        let isTarget = (i === currentTargetIndex);
        let pulse = isTarget ? sin(frameCount * 0.2) * 6 : 0;

        if (isTarget) {
            fill(251, 191, 36, 200);
            ellipse(points[i].x, points[i].y, 28 + pulse, 28 + pulse);
            fill(255, 255, 255);
            ellipse(points[i].x, points[i].y, 12, 12);
        } else if (i < currentTargetIndex) {
            fill(52, 211, 153);
            noStroke();
            ellipse(points[i].x, points[i].y, 14, 14);
        } else {
            fill(255, 255, 255, 75);
            noStroke();
            ellipse(points[i].x, points[i].y, 10, 10);
        }
    }
}

function drawFingerCursor() {
    drawingContext.shadowBlur = 20;
    drawingContext.shadowColor = color(255, 255, 255);
    noFill();
    stroke(255, 255, 255, 230);
    strokeWeight(2);
    ellipse(fingerX, fingerY, 32, 32);
    fill(themeColor.r, themeColor.g, themeColor.b);
    noStroke();
    ellipse(fingerX, fingerY, 10, 10);
    drawingContext.shadowBlur = 0;
}

function initMediaPipe() {
    const videoElement = document.getElementById('webcam-video');
    const hands = new Hands({
        locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
    });

    hands.setOptions({
        maxNumHands: 1,
        modelComplexity: 1,
        minDetectionConfidence: 0.6, // Diperketat agar deteksi jari lebih stabil
        minTrackingConfidence: 0.6
    });

    hands.onResults((results) => {
        if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
            handDetected = true;
            // Landmark [8] adalah INDEX_FINGER_TIP (Ujung Jari Telunjuk)
            let indexFingerTip = results.multiHandLandmarks[0][8];
            fingerX = (1.0 - indexFingerTip.x) * width;
            fingerY = indexFingerTip.y * height;
        } else {
            handDetected = false;
        }
    });

    const camera = new Camera(videoElement, {
        onFrame: async () => {
            await hands.send({ image: videoElement });
        },
        width: 1280,
        height: 720
    });
    camera.start().catch(err => console.log("Akses kamera ditangguhkan browser lokal."));
}

function windowResized() {
    let container = document.getElementById('canvas-container');
    resizeCanvas(container.clientWidth, container.clientHeight);
    setup();
}