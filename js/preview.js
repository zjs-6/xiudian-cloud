/* ====================================================
   绣典云端 · 3D 预览页 Three.js 核心逻辑
   依赖：three@0.149.0 UMD 全局形式 + OrbitControls
   ==================================================== */

(function () {
  'use strict';

  // ====== 基础变量 ======
  const canvas = document.getElementById('three-canvas');
  const loader = document.getElementById('loader');

  let scene, camera, renderer, controls;
  let hoopGroup;       // 绣绷 (Torus + Plane)
  let embPlane;        // 绣品平面
  let embMaterial;     // 绣品材质
  let ambientLight, mainLight, secondaryLight;

  // 当前状态
  const state = {
    work: 'butter',        // peony | butter | fish | plum | crane | dragon
    material: 'silk',       // silk | gold | silver | matte | gloss | thread
    view: 'front',          // front | angle | top | macro
    light: 'day',           // day | warm | cool | spot
    brightness: 1.2,
  };

  // 6 件作品数据（标题 / 主色 / 副色 / 形态 / 题材 / 价格 / 描述）
  const WORKS = {
    peony:  { name: '牡丹图',   author: '潍坊匠人 · 王秀英',     theme: '花卉富贵', craft: '盘金绣 / 衣线绣', mat: '真丝 / 金线',   price: '¥ 32,000', primary: 0xFF6B9D, secondary: 0xFFB6C1, bg: 0x2D2419, shape: 'peony',  desc: '牡丹国色，雍容华贵。以盘金绣勾勒花瓣边缘，衣线绣层层晕染花心，光影流转间尽显齐鲁审美的浑厚气韵。' },
    butter: { name: '百蝶图',   author: '济南鲁绣研究所 · 李慧',  theme: '花鸟生灵', craft: '衣线绣 / 打籽绣', mat: '真丝 / 桑蚕丝线', price: '¥ 28,000', primary: 0xFFD700, secondary: 0xFFA500, bg: 0x1A0E2E, shape: 'butter', desc: '百蝶纷飞，工笔写意。衣线绣表现蝶翼薄如蝉翼，打籽绣点出花蕊立体感，被誉为「齐鲁双绝」之一。' },
    fish:   { name: '九鲤图',   author: '青州工坊 · 陈青松',     theme: '吉祥水族', craft: '雕平绣 / 锁绣',   mat: '真丝 / 朱红线',   price: '¥ 36,000', primary: 0xFF6347, secondary: 0xC8392B, bg: 0x0E1E3A, shape: 'fish',   desc: '九鲤跃龙门，红鳞金尾。雕平绣造出水波质感，锁绣勾勒鱼鳞，朱红配色寄寓「鲤跃成龙」的吉祥寓意。' },
    plum:   { name: '寒梅图',   author: '烟台手造 · 周梅',       theme: '四君子',   craft: '发丝绣 / 网绣',   mat: '真丝 / 细发丝',   price: '¥ 24,000', primary: 0xFFB6C1, secondary: 0xFFFFFF, bg: 0x2D2419, shape: 'plum',   desc: '寒梅独立雪中开，发丝绣勾出花蕊的细若游丝，网绣表现雪意朦胧，方寸之间见君子风骨。' },
    crane:  { name: '松鹤图',   author: '济南匠人 · 张鹤鸣',     theme: '长寿祥瑞', craft: '衣线绣 / 盘金绣', mat: '真丝 / 银线',     price: '¥ 42,000', primary: 0xFFFFFF, secondary: 0xDCDCDC, bg: 0x0A1838, shape: 'crane',  desc: '松鹤延年，气质清雅。鹤羽以银线盘金，松枝以衣线层层堆叠，整幅作品立体感强、寓意吉祥。' },
    dragon: { name: '龙凤呈祥', author: '齐鲁大师 · 孙国华',     theme: '婚庆典藏', craft: '盘金绣 / 打籽绣', mat: '真丝 / 金线 / 朱红', price: '¥ 88,000', primary: 0xFFD700, secondary: 0xC8392B, bg: 0x1A0E2E, shape: 'dragon', desc: '龙凤双绣，金线盘旋成鳞，朱红打籽缀凤羽。婚庆典藏珍品，繁复工艺需 800+ 工时方能完成。' },
  };

  // 材质参数表
  const MATERIALS = {
    silk:   { color: 0xfff3d8, roughness: 0.55, metalness: 0.05, label: '桑蚕丝' },
    gold:   { color: 0xFFD700, roughness: 0.25, metalness: 0.85, label: '金线' },
    silver: { color: 0xE8E8E8, roughness: 0.30, metalness: 0.80, label: '银线' },
    matte:  { color: 0xC8B89E, roughness: 0.95, metalness: 0.00, label: '亚光丝' },
    gloss:  { color: 0xFFFFFF, roughness: 0.10, metalness: 0.20, label: '高光丝' },
    thread: { color: 0xC8392B, roughness: 0.60, metalness: 0.10, label: '朱红丝线' },
  };

  // ====== 初始化场景 ======
  function init() {
    const w = canvas.clientWidth || canvas.parentElement.clientWidth;
    const h = canvas.clientHeight || canvas.parentElement.clientHeight;

    scene = new THREE.Scene();
    scene.background = null; // 透明，让 CSS 渐变透出

    camera = new THREE.PerspectiveCamera(50, w / h, 0.1, 1000);
    camera.position.set(0, 0, 6);

    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
    renderer.setSize(w, h, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;

    // OrbitControls
    controls = new THREE.OrbitControls(camera, canvas);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 2;
    controls.maxDistance = 14;
    controls.target.set(0, 0, 0);

    // 添加绣绷
    buildHoop();

    // 加载初始作品
    rebuildEmbroidery();

    // 光照
    setupLights();
    applyLight('day');

    // 背景星光（提升科技氛围）
    addStarfield();

    // 监听
    window.addEventListener('resize', onResize);

    // 隐藏 loader
    setTimeout(() => { loader && loader.classList.add('hide'); }, 1200);
  }

  // ====== 绣绷（木质 Torus + 内圈细环）======
  function buildHoop() {
    hoopGroup = new THREE.Group();

    // 木质外环
    const torusGeo = new THREE.TorusGeometry(2.15, 0.12, 24, 96);
    const woodMat = new THREE.MeshStandardMaterial({
      color: 0x6F4F2B,
      roughness: 0.7,
      metalness: 0.15,
    });
    const torus = new THREE.Mesh(torusGeo, woodMat);
    torus.position.z = 0.02;
    hoopGroup.add(torus);

    // 内圈金属箍（点缀）
    const innerTorusGeo = new THREE.TorusGeometry(2.02, 0.04, 16, 96);
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xC9A24B,
      roughness: 0.35,
      metalness: 0.85,
    });
    const innerTorus = new THREE.Mesh(innerTorusGeo, brassMat);
    innerTorus.position.z = 0.06;
    hoopGroup.add(innerTorus);

    scene.add(hoopGroup);
  }

  // ====== 重建绣品平面 ======
  function rebuildEmbroidery() {
    if (embPlane) {
      hoopGroup.remove(embPlane);
      embPlane.geometry.dispose();
      if (embPlane.material.map) embPlane.material.map.dispose();
      if (embPlane.material.normalMap) embPlane.material.normalMap.dispose();
      embPlane.material.dispose();
    }

    const work = WORKS[state.work];
    const colorMap = makeEmbroideryTexture(work);
    const normalMap = makeNormalTexture(work);

    const planeGeo = new THREE.CircleGeometry(2.0, 96);
    const matCfg = MATERIALS[state.material];

    embMaterial = new THREE.MeshStandardMaterial({
      map: colorMap,
      normalMap: normalMap,
      normalScale: new THREE.Vector2(0.6, 0.6),
      roughness: matCfg.roughness,
      metalness: matCfg.metalness,
      color: matCfg.color,
      side: THREE.DoubleSide,
    });

    embPlane = new THREE.Mesh(planeGeo, embMaterial);
    embPlane.position.z = 0.04;
    hoopGroup.add(embPlane);

    // 更新 HUD 信息
    document.getElementById('work-name').textContent = work.name;
    document.getElementById('work-author').textContent = work.author;
    document.getElementById('info-theme').textContent = work.theme;
    document.getElementById('info-craft').textContent = work.craft;
    document.getElementById('info-mat').textContent = work.mat;
    document.getElementById('info-price').textContent = work.price;
    document.getElementById('work-desc').textContent = work.desc;
    document.getElementById('hud-craft').textContent = work.craft.split(' / ')[0] + ' · ' + matCfg.label;

    // 顶点数估算
    const verts = planeGeo.attributes.position.count + torusVertCount();
    document.getElementById('stat-verts').textContent = verts.toLocaleString();
  }

  function torusVertCount() {
    // 24*96 + 16*96
    return 24 * 96 + 16 * 96;
  }

  // ====== Canvas 绣品贴图 ======
  function makeEmbroideryTexture(work) {
    const SIZE = 512;
    const cvs = document.createElement('canvas');
    cvs.width = cvs.height = SIZE;
    const ctx = cvs.getContext('2d');

    // 底色 — 绢帛黄
    const bgGrad = ctx.createRadialGradient(SIZE/2, SIZE/2, 80, SIZE/2, SIZE/2, SIZE/2);
    bgGrad.addColorStop(0, '#FBF6E9');
    bgGrad.addColorStop(0.7, '#EFE6D2');
    bgGrad.addColorStop(1, '#D4C29A');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, SIZE, SIZE);

    // 添加丝纹（细横纹）
    ctx.globalAlpha = 0.08;
    ctx.strokeStyle = '#8B7656';
    for (let y = 0; y < SIZE; y += 2) {
      ctx.beginPath();
      ctx.moveTo(0, y); ctx.lineTo(SIZE, y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1.0;

    // 绘制图案
    const cx = SIZE / 2, cy = SIZE / 2;
    switch (work.shape) {
      case 'peony':  drawPeony(ctx, cx, cy, work);  break;
      case 'butter': drawButterflies(ctx, cx, cy, work); break;
      case 'fish':   drawFish(ctx, cx, cy, work);   break;
      case 'plum':   drawPlum(ctx, cx, cy, work);   break;
      case 'crane':  drawCrane(ctx, cx, cy, work);  break;
      case 'dragon': drawDragon(ctx, cx, cy, work); break;
    }

    // 添加绣印章（红方印）
    drawSeal(ctx, SIZE - 80, SIZE - 80);

    const tex = new THREE.CanvasTexture(cvs);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 8;
    tex.needsUpdate = true;
    return tex;
  }

  // ====== Canvas Normal Map（模拟绣线凹凸）======
  function makeNormalTexture(work) {
    const SIZE = 512;
    const cvs = document.createElement('canvas');
    cvs.width = cvs.height = SIZE;
    const ctx = cvs.getContext('2d');

    // Normal Map 底色：中性 (0.5, 0.5, 1) = #8080FF
    ctx.fillStyle = '#8080FF';
    ctx.fillRect(0, 0, SIZE, SIZE);

    // 横向走丝（每隔 4px 一条凸起线）
    for (let y = 0; y < SIZE; y += 4) {
      ctx.fillStyle = 'rgba(140, 140, 255, 0.4)';
      ctx.fillRect(0, y, SIZE, 1);
      ctx.fillStyle = 'rgba(110, 110, 255, 0.3)';
      ctx.fillRect(0, y + 2, SIZE, 1);
    }

    // 中心图案区噪点
    ctx.globalAlpha = 0.25;
    for (let i = 0; i < 1200; i++) {
      const x = Math.random() * SIZE, y = Math.random() * SIZE;
      const r = Math.random() * 2 + 0.5;
      ctx.fillStyle = Math.random() > 0.5 ? '#a0a0FF' : '#5060FF';
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    const tex = new THREE.CanvasTexture(cvs);
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  }

  // ---------- 图案绘制函数 ----------
  function hex(v) { return '#' + v.toString(16).padStart(6, '0'); }
  function rgba(v, a) {
    const r = (v >> 16) & 0xff, g = (v >> 8) & 0xff, b = v & 0xff;
    return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')';
  }

  function drawPeony(ctx, cx, cy, work) {
    // 牡丹：多层花瓣
    const p = work.primary, s = work.secondary;
    // 外层花瓣
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const px = cx + Math.cos(ang) * 70;
      const py = cy + Math.sin(ang) * 70;
      const grad = ctx.createRadialGradient(px, py, 5, px, py, 50);
      grad.addColorStop(0, rgba(s, 1));
      grad.addColorStop(0.6, rgba(p, 0.85));
      grad.addColorStop(1, rgba(p, 0));
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(px, py, 50, 0, Math.PI * 2); ctx.fill();
    }
    // 中层
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2 + 0.2;
      const px = cx + Math.cos(ang) * 35;
      const py = cy + Math.sin(ang) * 35;
      const grad = ctx.createRadialGradient(px, py, 3, px, py, 36);
      grad.addColorStop(0, '#fff');
      grad.addColorStop(0.5, rgba(s, 0.9));
      grad.addColorStop(1, rgba(p, 0));
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(px, py, 36, 0, Math.PI * 2); ctx.fill();
    }
    // 花心
    const grad = ctx.createRadialGradient(cx, cy, 3, cx, cy, 30);
    grad.addColorStop(0, '#FFEB3B');
    grad.addColorStop(0.5, '#D4A436');
    grad.addColorStop(1, rgba(p, 0));
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(cx, cy, 30, 0, Math.PI * 2); ctx.fill();
    // 花蕊点（打籽）
    ctx.fillStyle = '#D4A436';
    for (let i = 0; i < 14; i++) {
      const ang = (i / 14) * Math.PI * 2;
      const r = 12 + Math.random() * 8;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r, 2, 0, Math.PI * 2);
      ctx.fill();
    }
    // 叶子
    ctx.fillStyle = rgba(0x3A6B2E, 0.7);
    drawLeaf(ctx, cx - 120, cy + 80, -0.4, 80);
    drawLeaf(ctx, cx + 120, cy - 80, 2.7, 80);
  }

  function drawLeaf(ctx, x, y, angle, length) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(length / 2, -length / 3, length, 0);
    ctx.quadraticCurveTo(length / 2, length / 3, 0, 0);
    ctx.fill();
    // 叶脉
    ctx.strokeStyle = 'rgba(45, 36, 25, 0.4)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(length, 0); ctx.stroke();
    ctx.restore();
  }

  function drawButterflies(ctx, cx, cy, work) {
    const positions = [
      [cx, cy, 60, 1.0],
      [cx - 110, cy - 80, 35, 0.85],
      [cx + 110, cy + 90, 35, 0.85],
      [cx - 90, cy + 100, 28, 0.7],
      [cx + 100, cy - 100, 28, 0.7],
      [cx, cy - 150, 22, 0.6],
      [cx, cy + 150, 22, 0.6],
    ];
    positions.forEach(([x, y, size, alpha]) => drawButterfly(ctx, x, y, size, alpha, work));
  }

  function drawButterfly(ctx, x, y, size, alpha, work) {
    ctx.save(); ctx.translate(x, y); ctx.globalAlpha = alpha;
    // 左翅
    const gradL = ctx.createRadialGradient(-size*0.4, -size*0.2, 2, -size*0.4, -size*0.2, size);
    gradL.addColorStop(0, rgba(work.secondary, 1));
    gradL.addColorStop(0.6, rgba(work.primary, 0.85));
    gradL.addColorStop(1, rgba(work.primary, 0));
    ctx.fillStyle = gradL;
    ctx.beginPath(); ctx.ellipse(-size*0.5, -size*0.3, size*0.6, size*0.55, -0.4, 0, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(-size*0.45, size*0.35, size*0.45, size*0.4, 0.3, 0, Math.PI*2); ctx.fill();
    // 右翅
    const gradR = ctx.createRadialGradient(size*0.4, -size*0.2, 2, size*0.4, -size*0.2, size);
    gradR.addColorStop(0, rgba(work.secondary, 1));
    gradR.addColorStop(0.6, rgba(work.primary, 0.85));
    gradR.addColorStop(1, rgba(work.primary, 0));
    ctx.fillStyle = gradR;
    ctx.beginPath(); ctx.ellipse(size*0.5, -size*0.3, size*0.6, size*0.55, 0.4, 0, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(size*0.45, size*0.35, size*0.45, size*0.4, -0.3, 0, Math.PI*2); ctx.fill();
    // 翅膀斑点
    ctx.fillStyle = '#2D2419';
    ctx.beginPath(); ctx.arc(-size*0.5, -size*0.3, size*0.1, 0, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc( size*0.5, -size*0.3, size*0.1, 0, Math.PI*2); ctx.fill();
    // 身体
    ctx.fillStyle = '#2D2419';
    ctx.fillRect(-1.5, -size*0.5, 3, size);
    // 触须
    ctx.strokeStyle = '#2D2419'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, -size*0.5); ctx.lineTo(-size*0.2, -size*0.9); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -size*0.5); ctx.lineTo( size*0.2, -size*0.9); ctx.stroke();
    ctx.restore();
  }

  function drawFish(ctx, cx, cy, work) {
    // 水波
    ctx.strokeStyle = 'rgba(80, 140, 200, 0.35)'; ctx.lineWidth = 1.5;
    for (let i = 0; i < 8; i++) {
      ctx.beginPath();
      const r = 40 + i * 20;
      ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    }
    // 中央大鱼
    drawSingleFish(ctx, cx, cy, 80, 0, work);
    // 周围 4 小鱼
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
      drawSingleFish(ctx, cx + Math.cos(ang) * 130, cy + Math.sin(ang) * 130, 42, ang + Math.PI/2, work);
    }
  }

  function drawSingleFish(ctx, x, y, size, rot, work) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    // 身体
    const grad = ctx.createLinearGradient(-size, 0, size, 0);
    grad.addColorStop(0, rgba(work.secondary, 0.95));
    grad.addColorStop(0.6, rgba(work.primary, 0.9));
    grad.addColorStop(1, rgba(work.primary, 0.4));
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(0, 0, size, size * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
    // 尾鳍
    ctx.fillStyle = rgba(work.primary, 0.8);
    ctx.beginPath();
    ctx.moveTo(size * 0.7, 0);
    ctx.lineTo(size * 1.3, -size * 0.4);
    ctx.lineTo(size * 1.3,  size * 0.4);
    ctx.closePath(); ctx.fill();
    // 鱼鳞
    ctx.strokeStyle = 'rgba(45, 36, 25, 0.35)'; ctx.lineWidth = 1;
    for (let i = -3; i < 3; i++) {
      for (let j = -1; j <= 1; j++) {
        ctx.beginPath();
        ctx.arc(i * size * 0.2, j * size * 0.18, size * 0.12, -Math.PI*0.7, -Math.PI*0.3);
        ctx.stroke();
      }
    }
    // 眼睛
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-size*0.7, -size*0.1, size*0.1, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(-size*0.7, -size*0.1, size*0.05, 0, Math.PI*2); ctx.fill();
    ctx.restore();
  }

  function drawPlum(ctx, cx, cy, work) {
    // 主枝（褐色）
    ctx.strokeStyle = '#5A3A22'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 160, cy + 160);
    ctx.bezierCurveTo(cx - 100, cy + 40, cx + 50, cy - 60, cx + 150, cy - 150);
    ctx.stroke();
    // 副枝
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx, cy - 20); ctx.lineTo(cx - 70, cy - 80); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 50, cy - 70); ctx.lineTo(cx + 110, cy - 30); ctx.stroke();
    // 梅花
    const flowerPos = [
      [cx - 140, cy + 140, 16], [cx - 80, cy + 60, 22], [cx, cy - 20, 26],
      [cx + 60, cy - 60, 22], [cx + 130, cy - 130, 18], [cx - 70, cy - 80, 16],
      [cx + 105, cy - 30, 14], [cx - 30, cy + 20, 18], [cx + 80, cy - 110, 14],
    ];
    flowerPos.forEach(([x, y, r]) => drawPlumFlower(ctx, x, y, r, work));
  }

  function drawPlumFlower(ctx, x, y, r, work) {
    // 5 瓣
    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2 - Math.PI / 2;
      const px = x + Math.cos(ang) * r * 0.5;
      const py = y + Math.sin(ang) * r * 0.5;
      const grad = ctx.createRadialGradient(px, py, 1, px, py, r * 0.6);
      grad.addColorStop(0, '#fff');
      grad.addColorStop(0.6, rgba(work.primary, 0.9));
      grad.addColorStop(1, rgba(work.primary, 0));
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(px, py, r * 0.55, 0, Math.PI * 2); ctx.fill();
    }
    // 花蕊
    ctx.fillStyle = '#D4A436';
    ctx.beginPath(); ctx.arc(x, y, r * 0.15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#9C2A20';
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      ctx.beginPath(); ctx.arc(x + Math.cos(ang) * r * 0.25, y + Math.sin(ang) * r * 0.25, 1.5, 0, Math.PI*2); ctx.fill();
    }
  }

  function drawCrane(ctx, cx, cy, work) {
    // 松针背景
    ctx.strokeStyle = 'rgba(58, 107, 46, 0.6)'; ctx.lineWidth = 2;
    for (let i = 0; i < 18; i++) {
      const ang = Math.random() * Math.PI * 2;
      const r1 = 100 + Math.random() * 60;
      const r2 = r1 + 30;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
      ctx.lineTo(cx + Math.cos(ang) * r2, cy + Math.sin(ang) * r2);
      ctx.stroke();
    }
    // 鹤身体
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.ellipse(cx, cy + 20, 70, 45, 0, 0, Math.PI * 2); ctx.fill();
    // 颈
    ctx.lineWidth = 14; ctx.strokeStyle = '#fff'; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx + 40, cy - 10);
    ctx.quadraticCurveTo(cx + 100, cy - 60, cx + 80, cy - 120);
    ctx.stroke();
    // 头
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(cx + 80, cy - 120, 16, 0, Math.PI * 2); ctx.fill();
    // 头顶红斑（丹顶）
    ctx.fillStyle = '#C8392B';
    ctx.beginPath(); ctx.arc(cx + 80, cy - 130, 8, 0, Math.PI * 2); ctx.fill();
    // 喙
    ctx.fillStyle = '#D4A436';
    ctx.beginPath();
    ctx.moveTo(cx + 96, cy - 120); ctx.lineTo(cx + 120, cy - 118); ctx.lineTo(cx + 96, cy - 112);
    ctx.closePath(); ctx.fill();
    // 翅膀（黑色羽尖）
    ctx.fillStyle = '#1A1A1A';
    ctx.beginPath();
    ctx.moveTo(cx - 60, cy + 20);
    ctx.quadraticCurveTo(cx - 90, cy + 50, cx - 30, cy + 60);
    ctx.quadraticCurveTo(cx - 20, cy + 30, cx - 60, cy + 20);
    ctx.fill();
    // 腿
    ctx.strokeStyle = '#5A3A22'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx - 10, cy + 60); ctx.lineTo(cx - 20, cy + 130); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 20, cy + 60); ctx.lineTo(cx + 25, cy + 130); ctx.stroke();
  }

  function drawDragon(ctx, cx, cy, work) {
    // 龙身（盘旋金线）
    ctx.strokeStyle = rgba(work.primary, 0.95); ctx.lineWidth = 18; ctx.lineCap = 'round';
    ctx.beginPath();
    let prevX = cx - 150, prevY = cy + 80;
    ctx.moveTo(prevX, prevY);
    for (let t = 0; t < 1; t += 0.02) {
      const ang = t * Math.PI * 4;
      const r = 30 + t * 90;
      const x = cx + Math.cos(ang) * r;
      const y = cy + Math.sin(ang) * r - t * 30;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
    // 龙鳞描边
    ctx.strokeStyle = '#9C2A20'; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let t = 0; t < 1; t += 0.04) {
      const ang = t * Math.PI * 4;
      const r = 30 + t * 90;
      const x = cx + Math.cos(ang) * r;
      const y = cy + Math.sin(ang) * r - t * 30;
      ctx.moveTo(x, y); ctx.arc(x, y, 6, 0, Math.PI * 2);
    }
    ctx.stroke();
    // 凤（朱红羽毛）
    ctx.fillStyle = rgba(work.secondary, 0.85);
    ctx.beginPath();
    ctx.ellipse(cx + 80, cy - 60, 50, 28, -0.3, 0, Math.PI * 2);
    ctx.fill();
    // 凤尾
    for (let i = 0; i < 5; i++) {
      ctx.strokeStyle = rgba(work.secondary, 0.7 - i*0.1); ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(cx + 110, cy - 60);
      ctx.quadraticCurveTo(cx + 160 + i*15, cy - 80, cx + 200 + i*20, cy - 40 + i*15);
      ctx.stroke();
    }
    // 云纹
    ctx.strokeStyle = 'rgba(255, 215, 0, 0.4)'; ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const x = cx + Math.cos(a) * 180, y = cy + Math.sin(a) * 180;
      ctx.beginPath(); ctx.arc(x, y, 14, 0, Math.PI * 1.5); ctx.stroke();
    }
  }

  function drawSeal(ctx, x, y) {
    ctx.fillStyle = '#C8392B';
    ctx.fillRect(x - 24, y - 24, 48, 48);
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5;
    ctx.strokeRect(x - 22, y - 22, 44, 44);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 18px serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('绣', x, y - 8);
    ctx.fillText('典', x, y + 12);
  }

  // ====== 添加星空背景（科技氛围）======
  function addStarfield() {
    const geo = new THREE.BufferGeometry();
    const count = 300;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3 + 0] = (Math.random() - 0.5) * 60;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 60;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 60 - 10;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0x00E5FF,
      size: 0.08,
      transparent: true,
      opacity: 0.6,
    });
    const stars = new THREE.Points(geo, mat);
    scene.add(stars);
  }

  // ====== 光照系统 ======
  function setupLights() {
    ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    mainLight = new THREE.DirectionalLight(0xfff5e6, 1.2);
    mainLight.position.set(3, 5, 5);
    scene.add(mainLight);

    secondaryLight = new THREE.PointLight(0xffffff, 0.5, 20);
    secondaryLight.position.set(-3, 3, 4);
    scene.add(secondaryLight);
  }

  function applyLight(mode) {
    state.light = mode;
    const b = state.brightness;
    switch (mode) {
      case 'day':
        ambientLight.color.setHex(0xffffff); ambientLight.intensity = 0.6 * b;
        mainLight.color.setHex(0xfff5e6); mainLight.intensity = 1.2 * b;
        secondaryLight.color.setHex(0xffffff); secondaryLight.intensity = 0.5 * b;
        mainLight.position.set(3, 5, 5);
        document.getElementById('hud-mode').textContent = '日光模式';
        break;
      case 'warm':
        ambientLight.color.setHex(0xffd0a0); ambientLight.intensity = 0.4 * b;
        mainLight.color.setHex(0xffaa55); mainLight.intensity = 1.5 * b;
        secondaryLight.color.setHex(0xff8855); secondaryLight.intensity = 1.0 * b;
        mainLight.position.set(2, 2, 4);
        document.getElementById('hud-mode').textContent = '暖灯模式';
        break;
      case 'cool':
        ambientLight.color.setHex(0xa0c0ff); ambientLight.intensity = 0.5 * b;
        mainLight.color.setHex(0x80a0ff); mainLight.intensity = 1.0 * b;
        secondaryLight.color.setHex(0x60c0ff); secondaryLight.intensity = 0.7 * b;
        mainLight.position.set(-3, 4, 5);
        document.getElementById('hud-mode').textContent = '冷光模式';
        break;
      case 'spot':
        ambientLight.color.setHex(0xffffff); ambientLight.intensity = 0.15 * b;
        mainLight.color.setHex(0xffffff); mainLight.intensity = 0.3 * b;
        secondaryLight.color.setHex(0xffffff); secondaryLight.intensity = 2.5 * b;
        secondaryLight.position.set(0, 0, 4);
        document.getElementById('hud-mode').textContent = '微距聚光';
        break;
    }
  }

  // ====== 视角预设 ======
  function applyView(view) {
    state.view = view;
    switch (view) {
      case 'front':
        animateCamera({ x: 0, y: 0, z: 6 }, { x: 0, y: 0, z: 0 });
        document.getElementById('stat-view').textContent = '前视图';
        break;
      case 'angle':
        animateCamera({ x: 3.5, y: 2.5, z: 4.5 }, { x: 0, y: 0, z: 0 });
        document.getElementById('stat-view').textContent = '45° 透视';
        break;
      case 'top':
        animateCamera({ x: 0, y: 6, z: 0.5 }, { x: 0, y: 0, z: 0 });
        document.getElementById('stat-view').textContent = '俯视图';
        break;
      case 'macro':
        animateCamera({ x: 0.5, y: 0.5, z: 3 }, { x: 0, y: 0, z: 0 });
        document.getElementById('stat-view').textContent = '微距';
        break;
    }
  }

  let camAnim = null;
  function animateCamera(targetPos, targetLook) {
    const startPos = camera.position.clone();
    const startTime = performance.now();
    const dur = 800;
    camAnim = () => {
      const t = Math.min((performance.now() - startTime) / dur, 1);
      const e = 1 - Math.pow(1 - t, 3); // ease-out cubic
      camera.position.x = startPos.x + (targetPos.x - startPos.x) * e;
      camera.position.y = startPos.y + (targetPos.y - startPos.y) * e;
      camera.position.z = startPos.z + (targetPos.z - startPos.z) * e;
      controls.target.set(targetLook.x, targetLook.y, targetLook.z);
      controls.update();
      if (t >= 1) camAnim = null;
    };
  }

  // ====== 材质切换 ======
  function applyMaterial(matKey) {
    state.material = matKey;
    const cfg = MATERIALS[matKey];
    if (embMaterial) {
      embMaterial.color.setHex(cfg.color);
      embMaterial.roughness = cfg.roughness;
      embMaterial.metalness = cfg.metalness;
      embMaterial.needsUpdate = true;
    }
    document.getElementById('swatch-name').textContent = cfg.label;
    document.getElementById('stat-mat').textContent = matKey;
    const work = WORKS[state.work];
    document.getElementById('hud-craft').textContent = work.craft.split(' / ')[0] + ' · ' + cfg.label;
  }

  // ====== resize ======
  function onResize() {
    const stageEl = canvas.parentElement;
    const w = stageEl.clientWidth, h = stageEl.clientHeight;
    if (w === 0 || h === 0) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }

  // ====== FPS 计数 ======
  let fpsFrames = 0, fpsLast = performance.now();
  function updateFPS() {
    fpsFrames++;
    const now = performance.now();
    if (now - fpsLast >= 500) {
      const fps = Math.round((fpsFrames * 1000) / (now - fpsLast));
      document.getElementById('stat-fps').textContent = fps;
      fpsFrames = 0; fpsLast = now;
    }
  }

  // ====== 渲染循环 ======
  function animate() {
    requestAnimationFrame(animate);
    if (camAnim) camAnim();
    if (hoopGroup) hoopGroup.rotation.z += 0.0005; // 轻微自旋
    controls.update();
    renderer.render(scene, camera);
    updateFPS();
  }

  // ====== 绑定 UI 事件 ======
  function bindUI() {
    // 视角按钮
    document.querySelectorAll('[data-view]').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('[data-view]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        applyView(btn.dataset.view);
      });
    });
    // 光照按钮
    document.querySelectorAll('[data-light]').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('[data-light]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        applyLight(btn.dataset.light);
      });
    });
    // 材质 swatch
    document.querySelectorAll('.swatch').forEach(s => {
      s.addEventListener('click', () => {
        document.querySelectorAll('.swatch').forEach(b => b.classList.remove('active'));
        s.classList.add('active');
        applyMaterial(s.dataset.mat);
      });
    });
    // 缩略图
    document.querySelectorAll('.thumb-card').forEach(c => {
      c.addEventListener('click', () => {
        document.querySelectorAll('.thumb-card').forEach(b => b.classList.remove('active'));
        c.classList.add('active');
        state.work = c.dataset.work;
        // loader 一下
        loader && loader.classList.remove('hide');
        setTimeout(() => {
          rebuildEmbroidery();
          loader && loader.classList.add('hide');
        }, 500);
      });
    });
    // 滑块
    const zoomSlider = document.getElementById('slider-zoom');
    const rotSlider = document.getElementById('slider-rot');
    const lightSlider = document.getElementById('slider-light');
    zoomSlider.addEventListener('input', () => {
      const v = parseFloat(zoomSlider.value);
      const dir = camera.position.clone().normalize();
      camera.position.copy(dir.multiplyScalar(v));
      document.getElementById('val-zoom').textContent = v.toFixed(1);
    });
    rotSlider.addEventListener('input', () => {
      const v = parseFloat(rotSlider.value);
      if (hoopGroup) hoopGroup.rotation.z = v * Math.PI / 180;
      document.getElementById('val-rot').textContent = v + '°';
    });
    lightSlider.addEventListener('input', () => {
      state.brightness = parseFloat(lightSlider.value);
      applyLight(state.light);
      document.getElementById('val-light').textContent = state.brightness.toFixed(1);
    });
  }

  // ====== 启动 ======
  function start() {
    if (!window.THREE) {
      console.error('Three.js failed to load. Please check the network.');
      if (loader) {
        loader.querySelector('.loader-text').textContent = 'Three.js 加载失败，请检查网络';
      }
      return;
    }
    init();
    bindUI();
    state.work = 'butter';
    document.querySelectorAll('.thumb-card').forEach(b => b.classList.remove('active'));
    const t = document.querySelector('.thumb-card[data-work="butter"]');
    if (t) t.classList.add('active');
    rebuildEmbroidery();
    animate();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }

})();
