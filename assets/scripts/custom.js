// 黄斯亮个人简历网站（Raycast 风格）— 无边框斜角旋转 3D 银色 H + 实时 3D 旋转轨迹光效

(function () {
  if (window.__RESUME_RAYCAST_INIT__) return;
  window.__RESUME_RAYCAST_INIT__ = true;

  // 0. Page 1 — KODE Immersive 风格个人符号页（38 块 3D 晶體碎片 H：悬停斥力碎裂 + 按住拖拽 360° 旋转 + 点击爆裂重组）
  function initKodeSymbolPage() {
    const canvas = document.getElementById('symbol-shatter-canvas');
    const wrapper = document.getElementById('kode-symbol-wrap');
    const reticle = document.getElementById('kode-drag-reticle');
    if (!canvas || !wrapper) return;

    const start = () => {
      if (!window.Scene || !window.GLTFLoader || !window.WebGLRenderer || !window.Vector3) {
        setTimeout(start, 60);
        return;
      }

      const scene = new window.Scene();
      let w = wrapper.clientWidth || window.innerWidth;
      let h = wrapper.clientHeight || window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      const camera = new window.PerspectiveCamera(52, w / h, 0.1, 100);
      camera.position.set(0, 0, w >= 1024 ? 4.2 : 5.0);

      const renderer = new window.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance'
      });
      renderer.setClearColor(0x000000, 0);
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);

      // 统一 Raycast 曜石暗黑棚拍光影：纯白主光 + 冷靛蓝轮廓光 + 微绯红边光
      const ambient = new window.AmbientLight(0xf1f5f9, 1.55);
      const keyLight = new window.DirectionalLight(0xffffff, 2.8);
      keyLight.position.set(10, 14, 18);
      const coolRim = new window.DirectionalLight(0xc7d2fe, 2.2);
      coolRim.position.set(-14, 8, -12);
      const warmRim = new window.DirectionalLight(0xff8a8a, 1.35);
      warmRim.position.set(12, -10, -10);
      const fillLight = new window.DirectionalLight(0xe2e8f0, 1.15);
      fillLight.position.set(-6, -16, 14);
      scene.add(ambient, keyLight, coolRim, warmRim, fillLight);

      const pivotGroup = new window.Group();
      const modelGroup = new window.Group();
      pivotGroup.add(modelGroup);
      scene.add(pivotGroup);

      const shards = [];
      const loader = new window.GLTFLoader();
      loader.load(
        './wp-content/themes/atoll/assets/webgl/mobile/LetterH_Shattered.glb',
        (gltf) => {
          const root = gltf.scene;
          const children = root.children.slice();
          children.forEach((node, idx) => {
            const basePos = node.position.clone();
            // 计算每个碎片向外爆散的目标向量与翻滚角度
            const dir = basePos.clone();
            if (dir.length() < 0.05) dir.set(0, 0, 1);
            dir.normalize();
            const burstPos = new window.Vector3(
              dir.x * (0.65 + (idx % 5) * 0.18) + Math.sin(idx * 2.1) * 0.35,
              dir.y * (0.55 + (idx % 4) * 0.16) + Math.cos(idx * 1.7) * 0.32,
              ((idx % 2 === 0 ? 1 : -1) * (0.45 + (idx % 3) * 0.22))
            );
            const burstRot = new window.Vector3(
              Math.sin(idx * 1.3) * 1.4,
              Math.cos(idx * 1.9) * 1.6,
              Math.sin(idx * 2.7) * 1.2
            );
            shards.push({
              node,
              basePos,
              burstPos,
              burstRot,
              phase: idx * 0.43,
              energy: 0
            });
            modelGroup.add(node);
          });
        },
        undefined,
        (err) => console.error('Shattered H load error:', err)
      );

      let isDragging = false;
      let isHovered = false;
      let dragStartX = 0;
      let dragStartY = 0;
      let rotY = -0.35;
      let rotX = 0.16;
      let velY = 0;
      let velX = 0;
      let globalDisplace = 0;
      let targetDisplace = 0;
      let burstPulse = 0;
      const mouseNDC = { x: 0, y: 0 };
      const reticlePos = { x: w * 0.5, y: h * 0.5, tx: w * 0.5, ty: h * 0.5 };

      wrapper.addEventListener('pointerenter', () => {
        isHovered = true;
        targetDisplace = 0.72;
      });

      wrapper.addEventListener('pointerleave', () => {
        isHovered = false;
        if (!isDragging) targetDisplace = 0;
        reticlePos.tx = w * 0.5;
        reticlePos.ty = h * 0.5;
      });

      wrapper.addEventListener('pointermove', (e) => {
        const rect = wrapper.getBoundingClientRect();
        const lx = e.clientX - rect.left;
        const ly = e.clientY - rect.top;
        mouseNDC.x = (lx / Math.max(rect.width, 1)) * 2 - 1;
        mouseNDC.y = -(ly / Math.max(rect.height, 1)) * 2 + 1;
        reticlePos.tx = lx;
        reticlePos.ty = ly;

        if (isDragging) {
          const dx = e.clientX - dragStartX;
          const dy = e.clientY - dragStartY;
          dragStartX = e.clientX;
          dragStartY = e.clientY;
          velY = dx * 0.008;
          velX = dy * 0.006;
          rotY += velY;
          rotX = Math.max(-0.9, Math.min(0.9, rotX + velX));
        }
      });

      wrapper.addEventListener('pointerdown', (e) => {
        isDragging = true;
        dragStartX = e.clientX;
        dragStartY = e.clientY;
        targetDisplace = 1.0;
        burstPulse = 0.55;
        reticle?.classList.add('is-dragging');
        wrapper.setPointerCapture(e.pointerId);
      });

      const endDrag = () => {
        isDragging = false;
        reticle?.classList.remove('is-dragging');
        if (!isHovered) targetDisplace = 0;
      };
      wrapper.addEventListener('pointerup', endDrag);
      wrapper.addEventListener('pointercancel', endDrag);

      window.addEventListener('resize', () => {
        w = wrapper.clientWidth || window.innerWidth;
        h = wrapper.clientHeight || window.innerHeight;
        camera.aspect = w / h;
        camera.position.z = w >= 1024 ? 4.2 : 5.0;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      });

      const t0 = performance.now();
      function animate() {
        const t = (performance.now() - t0) * 0.001;

        if (!isDragging) {
          velY *= 0.94;
          velX *= 0.92;
          rotY += velY + 0.0055;
          rotX += velX;
          rotX += (0.16 - rotX) * 0.025;
        }
        burstPulse *= 0.92;
        globalDisplace += (Math.min(1.25, targetDisplace + burstPulse) - globalDisplace) * 0.075;

        pivotGroup.rotation.y = rotY;
        pivotGroup.rotation.x = rotX + Math.sin(t * 0.7) * 0.05;
        pivotGroup.rotation.z = -0.18 + Math.cos(t * 0.55) * 0.03;
        pivotGroup.position.y = Math.sin(t * 1.2) * 0.06;

        // 逐块更新 38 块碎片的位置与翻滚姿态（靠近鼠标的区域碎裂幅度更大）
        for (const s of shards) {
          const dx = s.basePos.x - mouseNDC.x * 1.4;
          const dy = s.basePos.y - mouseNDC.y * 1.2;
          const dist = Math.hypot(dx, dy);
          const proximity = Math.max(0.22, Math.min(1, 1.35 - dist * 0.6));
          const targetEnergy = globalDisplace * proximity;
          s.energy += (targetEnergy - s.energy) * 0.1;

          const e = s.energy;
          const floatY = Math.sin(t * 1.8 + s.phase) * 0.06 * e;
          s.node.position.set(
            s.basePos.x + s.burstPos.x * e,
            s.basePos.y + s.burstPos.y * e + floatY,
            s.basePos.z + s.burstPos.z * e
          );
          s.node.rotation.set(
            s.burstRot.x * e,
            s.burstRot.y * e,
            s.burstRot.z * e
          );
        }

        // 平滑跟随的圆形 HOLD AND DRAG 准星
        if (reticle) {
          reticlePos.x += (reticlePos.tx - reticlePos.x) * 0.14;
          reticlePos.y += (reticlePos.ty - reticlePos.y) * 0.14;
          reticle.style.left = `${reticlePos.x.toFixed(1)}px`;
          reticle.style.top = `${reticlePos.y.toFixed(1)}px`;
        }

        renderer.render(scene, camera);
        requestAnimationFrame(animate);
      }
      animate();
    };

    start();
  }

  // 1. 实时 3D 圆润通体银色 H 鼠标指针（斜角自转 + 悬停放大 + 移动加速）
  function initSmoothSilverLetterHCursor() {
    if (window.matchMedia('(pointer: coarse)').matches) return;
    const cursorEl = document.getElementById('h-cursor-3d');
    const canvas = document.getElementById('letter-h-cursor-canvas');
    if (!cursorEl || !canvas) return;

    const startRender = () => {
      if (!window.Scene || !window.GLTFLoader || !window.WebGLRenderer) {
        setTimeout(startRender, 60);
        return;
      }

      const size = 58;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const scene = new window.Scene();
      const camera = new window.PerspectiveCamera(42, 1, 0.1, 100);
      camera.position.set(0, 0, 3.6);

      const renderer = new window.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance'
      });
      renderer.setClearColor(0x000000, 0);
      renderer.setPixelRatio(dpr);
      renderer.setSize(size, size, false);

      // 亮银棚拍柔光
      const ambient = new window.AmbientLight(0xf8fafc, 1.65);
      const keyLight = new window.DirectionalLight(0xffffff, 2.7);
      keyLight.position.set(12, 16, 24);
      const rimCool = new window.DirectionalLight(0xc7d2fe, 2.0);
      rimCool.position.set(-18, 10, -14);
      const rimWarm = new window.DirectionalLight(0xffb4b4, 1.2);
      rimWarm.position.set(16, -10, -14);
      scene.add(ambient, keyLight, rimCool, rimWarm);

      const tiltGroup = new window.Group();
      const spinGroup = new window.Group();
      tiltGroup.rotation.set(0.28, 0, -0.36);
      tiltGroup.add(spinGroup);
      scene.add(tiltGroup);

      const loader = new window.GLTFLoader();
      loader.load(
        './wp-content/themes/atoll/assets/webgl/mobile/LetterH.glb',
        (gltf) => {
          const model = gltf.scene;
          model.scale.set(0.98, 0.98, 0.98);
          spinGroup.add(model);
          document.body.classList.add('has-h-cursor');
        },
        undefined,
        (err) => console.error('3D H cursor load error:', err)
      );

      let tx = -100, ty = -100, cx = -100, cy = -100;
      let moveBoost = 0;
      let visible = false;

      window.addEventListener('pointermove', (e) => {
        const dx = e.clientX - tx;
        const dy = e.clientY - ty;
        tx = e.clientX;
        ty = e.clientY;
        if (!visible) {
          cx = tx;
          cy = ty;
          visible = true;
          cursorEl.classList.add('is-visible');
        }
        moveBoost = Math.min(0.18, moveBoost + Math.hypot(dx, dy) * 0.0012);

        const interactive = e.target && e.target.closest && e.target.closest('a, button, .rc-pano-box, .kode-symbol-canvas-wrap');
        cursorEl.classList.toggle('is-hover', Boolean(interactive));
      }, { passive: true });

      window.addEventListener('pointerdown', () => cursorEl.classList.add('is-down'));
      window.addEventListener('pointerup', () => cursorEl.classList.remove('is-down'));
      document.addEventListener('mouseleave', () => {
        visible = false;
        cursorEl.classList.remove('is-visible');
      });

      let angle = 0;
      function animate() {
        cx += (tx - cx) * 0.42;
        cy += (ty - cy) * 0.42;
        cursorEl.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0)`;

        moveBoost *= 0.92;
        angle += 0.028 + moveBoost;
        spinGroup.rotation.y = angle;

        renderer.render(scene, camera);
        requestAnimationFrame(animate);
      }
      animate();
    };

    startRender();
  }

  // 2. 360° 等距圆柱实景全景漫游渲染器（支持自动慢速环视 + 鼠标/触控拖拽环视）
  function initPanoramaViewers() {
    const boxes = document.querySelectorAll('.rc-pano-box[data-pano-src]');
    boxes.forEach((box) => {
      const canvas = box.querySelector('.rc-pano-canvas');
      const src = box.getAttribute('data-pano-src');
      if (!canvas || !src) return;

      const gl = canvas.getContext('webgl', { antialias: true, alpha: false });
      if (!gl) return;

      const vsSrc = `
        attribute vec2 aPos;
        varying vec2 vUv;
        void main() {
          vUv = aPos * 0.5 + 0.5;
          gl_Position = vec4(aPos, 0.0, 1.0);
        }
      `;
      const fsSrc = `
        precision mediump float;
        uniform sampler2D uTex;
        uniform float uYaw;
        uniform float uPitch;
        uniform float uAspect;
        varying vec2 vUv;
        const float PI = 3.14159265359;
        void main() {
          vec2 ndc = vUv * 2.0 - 1.0;
          float fov = 1.25;
          vec3 dir = normalize(vec3(ndc.x * uAspect * fov, ndc.y * fov, 1.0));
          float cp = cos(uPitch), sp = sin(uPitch);
          dir = vec3(dir.x, dir.y * cp - dir.z * sp, dir.y * sp + dir.z * cp);
          float cy = cos(uYaw), sy = sin(uYaw);
          dir = vec3(dir.x * cy + dir.z * sy, dir.y, -dir.x * sy + dir.z * cy);
          float lon = atan(dir.x, dir.z);
          float lat = asin(clamp(dir.y, -1.0, 1.0));
          vec2 uv = vec2(lon / (2.0 * PI) + 0.5, 0.5 - lat / PI);
          gl_FragColor = texture2D(uTex, uv);
        }
      `;

      function compile(type, source) {
        const s = gl.createShader(type);
        gl.shaderSource(s, source);
        gl.compileShader(s);
        return s;
      }

      const prog = gl.createProgram();
      gl.attachShader(prog, compile(gl.VERTEX_SHADER, vsSrc));
      gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fsSrc));
      gl.linkProgram(prog);
      gl.useProgram(prog);

      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const aPos = gl.getAttribLocation(prog, 'aPos');
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

      const uYaw = gl.getUniformLocation(prog, 'uYaw');
      const uPitch = gl.getUniformLocation(prog, 'uPitch');
      const uAspect = gl.getUniformLocation(prog, 'uAspect');

      const tex = gl.createTexture();
      let ready = false;
      const img = new Image();
      img.onload = () => {
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        ready = true;
        box.classList.add('is-webgl');
      };
      img.src = src;

      let yaw = 0.0;
      let pitch = 0.04;
      let dragging = false;
      let lastX = 0;
      let lastY = 0;
      let velYaw = 0;

      function resizePano() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = Math.max(box.clientWidth || 400, 100);
        const h = Math.max(box.clientHeight || 250, 100);
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
        gl.viewport(0, 0, canvas.width, canvas.height);
      }
      resizePano();
      window.addEventListener('resize', resizePano);

      box.addEventListener('pointerdown', (e) => {
        dragging = true;
        lastX = e.clientX;
        lastY = e.clientY;
        velYaw = 0;
        box.setPointerCapture(e.pointerId);
      });

      box.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        lastX = e.clientX;
        lastY = e.clientY;
        velYaw = -dx * 0.0055;
        yaw += velYaw;
        pitch = Math.max(-0.85, Math.min(0.85, pitch + dy * 0.0045));
      });

      const stopDrag = () => { dragging = false; };
      box.addEventListener('pointerup', stopDrag);
      box.addEventListener('pointercancel', stopDrag);

      function renderPano() {
        if (ready) {
          if (!dragging) {
            velYaw *= 0.92;
            yaw += velYaw + 0.0022;
          }
          gl.uniform1f(uYaw, yaw);
          gl.uniform1f(uPitch, pitch);
          gl.uniform1f(uAspect, canvas.width / Math.max(canvas.height, 1));
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        }
        requestAnimationFrame(renderPano);
      }
      renderPano();
    });
  }

  // 3. 平滑锚点滚动
  function initAnchorScroll() {
    document.addEventListener('click', (e) => {
      const link = e.target.closest('a[data-scroll-anchor]');
      if (!link) return;
      const href = link.getAttribute('href');
      if (!href || !href.startsWith('#')) return;
      const target = document.querySelector(href);
      if (!target) return;
      e.preventDefault();
      const top = target.getBoundingClientRect().top + window.scrollY - 86;
      window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
    });
  }

  // 4. KODE Immersive 风格：400ms 丝滑指针光轨
  function initKodeMouseTrail() {
    const canvas = document.getElementById('kode-mouse-trail');
    if (!canvas || window.matchMedia('(pointer: coarse)').matches) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let dpr = 1;
    const points = [];
    const lifetime = 400;

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
    }
    resize();
    window.addEventListener('resize', resize);

    window.addEventListener('pointermove', (e) => {
      points.push({ x: e.clientX * dpr, y: e.clientY * dpr, time: performance.now() });
    }, { passive: true });

    function render(now) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      while (points.length && now - points[0].time > lifetime) points.shift();

      if (points.length >= 2) {
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (let i = 1; i < points.length; i++) {
          const p0 = points[i - 1];
          const p1 = points[i];
          const age = Math.max(0, 1 - (now - p1.time) / lifetime);
          ctx.beginPath();
          ctx.strokeStyle = `rgba(226, 232, 240, ${(age * 0.22).toFixed(3)})`;
          ctx.lineWidth = Math.max(0.6, 1.5 * dpr * age);
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();
        }
      }
      requestAnimationFrame(render);
    }
    requestAnimationFrame(render);
  }

  // 5. 整页翻页机制（滚轮整页切换 + 超长章节边界自然滚动 + 键盘 ↑/↓/PageUp/PageDown + 侧边翻页器）
  function initChapterPaging() {
    const progressFill = document.getElementById('kode-progress-fill');
    const counterEl = document.getElementById('kode-counter-num');
    const dots = Array.from(document.querySelectorAll('.kode-dot'));
    const navLinks = Array.from(document.querySelectorAll('[data-nav-sec]'));
    const prevBtn = document.getElementById('kode-page-prev');
    const nextBtn = document.getElementById('kode-page-next');
    const chapters = Array.from(document.querySelectorAll('[data-chapter]'));
    if (!chapters.length) return;

    let activeIdx = 0;
    let isPaging = false;
    let wheelUnlockTimer = null;

    function updateIndicators(idx) {
      activeIdx = Math.max(0, Math.min(chapters.length - 1, idx));
      dots.forEach((d, i) => d.classList.toggle('active', i === activeIdx));
      const activeName = chapters[activeIdx]?.getAttribute('data-chapter');
      navLinks.forEach((a) => a.classList.toggle('is-active', a.getAttribute('data-nav-sec') === activeName));
      if (counterEl) {
        const cur = String(activeIdx + 1).padStart(2, '0');
        const tot = String(chapters.length).padStart(2, '0');
        counterEl.textContent = `${cur} / ${tot}`;
      }
      if (progressFill) {
        const pct = ((activeIdx + 1) / chapters.length) * 100;
        progressFill.style.width = `${pct.toFixed(2)}%`;
      }
    }

    function scrollToChapter(idx) {
      const clamped = Math.max(0, Math.min(chapters.length - 1, idx));
      const el = chapters[clamped];
      if (!el) return;
      isPaging = true;
      updateIndicators(clamped);
      const top = clamped === 0 ? 0 : el.getBoundingClientRect().top + window.scrollY - 68;
      window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
      clearTimeout(wheelUnlockTimer);
      wheelUnlockTimer = setTimeout(() => {
        isPaging = false;
      }, 680);
    }

    function onScroll() {
      if (isPaging) return;
      const probeY = window.innerHeight * 0.38;
      let found = 0;
      chapters.forEach((sec, i) => {
        const rect = sec.getBoundingClientRect();
        if (rect.top <= probeY) found = i;
      });
      updateIndicators(found);
    }

    // 桌面端智能整页滚轮翻页：若当前章节内容超出单屏高度，先自然滚动到该章底/顶部边缘，再整页翻至上/下一章
    window.addEventListener('wheel', (e) => {
      if (window.innerWidth < 961) return;
      if (Math.abs(e.deltaY) < 18) return;
      // 若鼠标在 360° 全景框内拖拽时不触发整页翻页
      if (e.target && e.target.closest && e.target.closest('.rc-pano-box')) return;

      const sec = chapters[activeIdx];
      if (!sec) return;
      const rect = sec.getBoundingClientRect();
      const vh = window.innerHeight;
      const goingDown = e.deltaY > 0;
      const tolerance = 32;

      // 超长章节内部允许正常滚动
      if (goingDown && rect.bottom > vh + tolerance) return;
      if (!goingDown && rect.top < -tolerance) return;

      e.preventDefault();
      if (isPaging) return;
      if (goingDown && activeIdx < chapters.length - 1) {
        scrollToChapter(activeIdx + 1);
      } else if (!goingDown && activeIdx > 0) {
        scrollToChapter(activeIdx - 1);
      }
    }, { passive: false });

    dots.forEach((dot, i) => dot.addEventListener('click', () => scrollToChapter(i)));
    prevBtn?.addEventListener('click', () => scrollToChapter(activeIdx - 1));
    nextBtn?.addEventListener('click', () => scrollToChapter(activeIdx + 1));

    // 键盘整页翻页（↑ / ↓ / PageUp / PageDown）
    window.addEventListener('keydown', (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
      if (e.key === 'PageDown' || e.key === 'ArrowDown') {
        const sec = chapters[activeIdx];
        if (sec && sec.getBoundingClientRect().bottom > window.innerHeight + 32) return;
        e.preventDefault();
        scrollToChapter(activeIdx + 1);
      } else if (e.key === 'PageUp' || e.key === 'ArrowUp') {
        const sec = chapters[activeIdx];
        if (sec && sec.getBoundingClientRect().top < -32) return;
        e.preventDefault();
        scrollToChapter(activeIdx - 1);
      }
    });

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    onScroll();
  }

  // 7. 滚动渐入交错动效 + KODE 字符解码揭示 + 标题微漂移 + 卡片聚光灯
  function initSectionMotionEffects() {
    // 7a. 滚动交错渐入
    const revealEls = Array.from(document.querySelectorAll('[data-reveal]'));
    const revealObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          const siblings = Array.from(el.parentElement?.children || []).filter((c) => c.hasAttribute('data-reveal'));
          const idx = siblings.indexOf(el);
          el.style.transitionDelay = `${Math.min(idx * 65, 260)}ms`;
          el.classList.add('is-revealed');
          revealObs.unobserve(el);
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -30px 0px' }
    );
    revealEls.forEach((el) => revealObs.observe(el));

    // 7b. KODE 风格等宽眉标打字机解码特效
    const scrambleEls = Array.from(document.querySelectorAll('[data-scramble]'));
    const glyphPool = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/#*+';
    const scrambleObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const el = entry.target;
          if (!entry.isIntersecting || el.dataset.scrambled === '1') return;
          el.dataset.scrambled = '1';
          const original = el.textContent || '';
          let step = 0;
          const total = 14;
          const timer = setInterval(() => {
            step++;
            if (step >= total) {
              el.textContent = original;
              clearInterval(timer);
              return;
            }
            const progress = step / total;
            el.textContent = original
              .split('')
              .map((ch, i) => (ch === ' ' || i / original.length < progress ? ch : glyphPool[Math.floor(Math.random() * glyphPool.length)]))
              .join('');
          }, 34);
        });
      },
      { threshold: 0.25 }
    );
    scrambleEls.forEach((el) => scrambleObs.observe(el));

    // 7c. 标题轻柔鼠标视差漂移（参考 KODE JustifiedText）
    const driftLines = Array.from(document.querySelectorAll('[data-drift-line]'));
    if (driftLines.length && !window.matchMedia('(pointer: coarse)').matches) {
      driftLines.forEach((el, idx) => {
        el.style.transition = 'transform 0.65s cubic-bezier(0.22, 1, 0.36, 1)';
        el.dataset.dir = idx % 2 === 0 ? '1' : '-1';
      });
      window.addEventListener('pointermove', (e) => {
        const nx = (e.clientX / window.innerWidth) * 2 - 1;
        const vh = window.innerHeight || 1;
        driftLines.forEach((el) => {
          const rect = el.getBoundingClientRect();
          if (rect.bottom < 0 || rect.top > vh) return;
          const dir = Number(el.dataset.dir || 1);
          el.style.transform = `translateX(${(nx * 7 * dir).toFixed(2)}px)`;
        });
      }, { passive: true });
    }

    // 7d. 卡片表面鼠标聚光灯跟随
    document.querySelectorAll('[data-spotlight]').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${(e.clientX - rect.left).toFixed(1)}px`);
        card.style.setProperty('--my', `${(e.clientY - rect.top).toFixed(1)}px`);
      }, { passive: true });
    });
  }

  // 8. 一键复制联系方式
  function initCopyButtons() {
    document.addEventListener('click', async (e) => {
      const btn = e.target.closest('.rc-copy-btn');
      if (!btn) return;
      const text = btn.getAttribute('data-copy');
      if (!text) return;
      try {
        await navigator.clipboard.writeText(text);
      } catch {
        const input = document.createElement('input');
        input.value = text;
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        document.body.removeChild(input);
      }
      const prev = btn.textContent;
      btn.textContent = '已复制';
      btn.classList.add('copied');
      setTimeout(() => {
        btn.textContent = prev;
        btn.classList.remove('copied');
      }, 1500);
    });
  }

  // 4. 打印 / 保存 PDF
  function initPrintButtons() {
    document.addEventListener('click', (e) => {
      if (e.target.closest('#btn_print_resume, #btn_print_resume_top')) {
        window.print();
      }
    });
  }

  function boot() {
    initKodeSymbolPage();
    initSmoothSilverLetterHCursor();
    initPanoramaViewers();
    initKodeMouseTrail();
    initChapterPaging();
    initSectionMotionEffects();
    initAnchorScroll();
    initCopyButtons();
    initPrintButtons();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
