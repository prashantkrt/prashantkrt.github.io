window.KodiFoodie = [
    "Hungry? Prashant says a well-fed dev writes cleaner code! 🍽️",
    "Do you want to eat something? Prashant is cooking up ideas! 👨‍🍳",
    "My developer is a total foodie! Ask him for a recipe 😋",
    "Prashant is a really good cook: tasty code, tastier curry! 🍛",
    "Marshmallows are dessert, Prashant cooks the main course! 🍢",
    "Fun fact: Prashant plates his code as neatly as his dinner! 🍽️",
    "Good code, good chai, good food: Prashant's recipe for joy! ☕",
    "Prashant stirs a pot like he tunes Kafka: patiently! 🥘",
    "Hungry? Let's talk food first, Spring Boot second! 🍕",
    "Debug on an empty stomach? Never! Prashant cooks first! 🍳",
    "A good cook and a good engineer: Prashant seasons both well! 🧂",
    "Want to eat? Prashant's kitchen is as organised as his code! 🍲"
  ];
window.ThemeColors = { green: '#a1f4c2', blue: '#8eb5ff', purple: '#c0a5ff', greenRgb: '161, 244, 194', blueRgb: '142, 181, 255' };
/**
 * Prashant Kumar Tiwary - Engineering Portfolio
 * Fully Dynamic Interactive Engine:
 * - Dynamic Background Mesh Canvas
 * - Top Scroll Progress Bar & Glassmorphic Scrolled Header
 * - Active Scroll Spy Navigation
 * - Typewriter Text Rotator in Hero
 * - Live IST Clock & Status
 * - Magnetic Button Physics & Internal Radial Spotlight
 * - Button Ripple Wave Effects
 * - Interactive IDE & Terminal Window with Command System & Build Simulation
 * - Real-time Skills Search & Category Filter with Tag Clicks
 * - Animated Stats Counters (IntersectionObserver)
 * - 3D Card Tilt Effects
 * - Floating Back to Top Button with SVG Circular Progress
 * - Toast Notification System
 * - Copy Email Actions & Contact Modal
 */

(function () {
  'use strict';

  // --- 1. TOAST NOTIFICATION SYSTEM ---
  function showToast(message, icon = '✓') {
    let container = document.getElementById('toastContainer');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toastContainer';
      container.className = 'toast-container';
      container.setAttribute('aria-live', 'polite');
      document.body.appendChild(container);
    }
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `<span class="toast-icon">${icon}</span><span>${message}</span>`;
    container.appendChild(toast);

    setTimeout(() => {
      toast.classList.add('toast-exit');
      toast.addEventListener('animationend', () => toast.remove());
    }, 3200);
  }
  window.showToast = showToast;

  // --- 2. INTERACTIVE BACKGROUND MESH CANVAS ---
  function initNetworkCanvas() {
    const canvas = document.getElementById('bgCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let dpr = window.devicePixelRatio || 1;
    let nodes = [];
    const nodeCount = window.innerWidth < 768 ? 24 : 45;
    const maxDistance = 140;
    let mouse = { x: -9999, y: -9999, radius: 150 };
    let animationFrameId = null;

    function resize() {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.scale(dpr, dpr);
    }
    resize();
    window.addEventListener('resize', () => {
      resize();
      initNodes();
    }, { passive: true });

    class Node {
      constructor() {
        this.reset();
      }
      reset() {
        this.x = Math.random() * width;
        this.y = Math.random() * height;
        this.vx = (Math.random() - 0.5) * 0.45;
        this.vy = (Math.random() - 0.5) * 0.45;
        this.radius = Math.random() * 1.8 + 1.2;
        this.useGreen = Math.random() > 0.4;
        this.pulse = Math.random() * Math.PI;
      }
      update() {
        this.x += this.vx;
        this.y += this.vy;
        this.pulse += 0.03;

        if (this.x < 0 || this.x > width) this.vx *= -1;
        if (this.y < 0 || this.y > height) this.vy *= -1;

        // Mouse interaction
        const dx = mouse.x - this.x;
        const dy = mouse.y - this.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < mouse.radius) {
          const force = (1 - dist / mouse.radius) * 0.5;
          this.x -= (dx / dist) * force * 5;
          this.y -= (dy / dist) * force * 5;
        }
      }
      draw() {
        const glow = 0.5 + Math.sin(this.pulse) * 0.3;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(' + (this.useGreen ? ThemeColors.greenRgb : ThemeColors.blueRgb) + ', ' + glow + ')';
        ctx.shadowColor = ThemeColors.green;
        ctx.shadowBlur = 6;
        ctx.fill();
        ctx.shadowBlur = 0;
      }
    }

    function initNodes() {
      nodes = [];
      for (let i = 0; i < nodeCount; i++) {
        nodes.push(new Node());
      }
    }
    initNodes();

    window.addEventListener('mousemove', (e) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    }, { passive: true });

    window.addEventListener('mouseleave', () => {
      mouse.x = -9999;
      mouse.y = -9999;
    }, { passive: true });

    // Packets traveling along lines
    let packets = [];
    setInterval(() => {
      if (document.hidden || nodes.length < 2) return;
      const a = nodes[Math.floor(Math.random() * nodes.length)];
      for (let b of nodes) {
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d > 30 && d < maxDistance) {
          packets.push({ from: a, to: b, progress: 0, speed: 0.025 + Math.random() * 0.02 });
          if (packets.length > 8) packets.shift();
          break;
        }
      }
    }, 1200);

    function animate() {
      if (!document.hidden) {
        ctx.clearRect(0, 0, width, height);

        // Draw connections
        for (let i = 0; i < nodes.length; i++) {
          nodes[i].update();
          nodes[i].draw();

          for (let j = i + 1; j < nodes.length; j++) {
            const dx = nodes[i].x - nodes[j].x;
            const dy = nodes[i].y - nodes[j].y;
            const dist = Math.sqrt(dx * dx + dy * dy);

            if (dist < maxDistance) {
              const alpha = (1 - dist / maxDistance) * 0.16;
              ctx.beginPath();
              ctx.moveTo(nodes[i].x, nodes[i].y);
              ctx.lineTo(nodes[j].x, nodes[j].y);
              ctx.strokeStyle = `rgba(${ThemeColors.greenRgb}, ${alpha})`;
              ctx.lineWidth = 0.8;
              ctx.stroke();
            }
          }

          // Connect to mouse if near
          const mdx = mouse.x - nodes[i].x;
          const mdy = mouse.y - nodes[i].y;
          const mdist = Math.sqrt(mdx * mdx + mdy * mdy);
          if (mdist < mouse.radius) {
            const alpha = (1 - mdist / mouse.radius) * 0.35;
            ctx.beginPath();
            ctx.moveTo(nodes[i].x, nodes[i].y);
            ctx.lineTo(mouse.x, mouse.y);
            ctx.strokeStyle = `rgba(${ThemeColors.greenRgb}, ${alpha})`;
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }

        // Draw packets
        for (let i = packets.length - 1; i >= 0; i--) {
          const p = packets[i];
          p.progress += p.speed;
          if (p.progress >= 1) {
            packets.splice(i, 1);
            continue;
          }
          const px = p.from.x + (p.to.x - p.from.x) * p.progress;
          const py = p.from.y + (p.to.y - p.from.y) * p.progress;
          ctx.beginPath();
          ctx.arc(px, py, 2.2, 0, Math.PI * 2);
          ctx.fillStyle = ThemeColors.green;
          ctx.shadowColor = ThemeColors.green;
          ctx.shadowBlur = 8;
          ctx.fill();
          ctx.shadowBlur = 0;
        }
      }
      animationFrameId = requestAnimationFrame(animate);
    }
    animate();

    document.addEventListener('visibilitychange', () => {
      if (document.hidden && animationFrameId) {
        cancelAnimationFrame(animationFrameId);
      } else {
        animate();
      }
    });
  }

  // --- 3. SCROLL PROGRESS BAR, SCROLLED HEADER & SCROLL SPY ---
  function initScrollSystem() {
    const progressBar = document.getElementById('scrollProgressBar');
    const header = document.querySelector('.header');
    const sections = document.querySelectorAll('section[id]');
    const navLinks = document.querySelectorAll('.nav a[href^="#"]');

    function onScroll() {
      const scrollY = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const progress = docHeight > 0 ? (scrollY / docHeight) * 100 : 0;

      if (progressBar) {
        progressBar.style.width = progress + '%';
      }

      if (header) {
        if (scrollY > 40) {
          header.classList.add('header-scrolled');
        } else {
          header.classList.remove('header-scrolled');
        }
      }

      // Scroll Spy
      let currentSectionId = '';
      const offset = 180;
      sections.forEach((sec) => {
        const top = sec.offsetTop - offset;
        const height = sec.offsetHeight;
        if (scrollY >= top && scrollY < top + height) {
          currentSectionId = sec.getAttribute('id');
        }
      });

      if (currentSectionId) {
        navLinks.forEach((link) => {
          const href = link.getAttribute('href');
          if (href === `#${currentSectionId}` || (currentSectionId === 'home' && href === 'index.html')) {
            link.classList.add('active');
          } else {
            link.classList.remove('active');
          }
        });
      }
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // --- 4. HERO TYPEWRITER EFFECT ---
  function initTypewriter() {
    const el = document.getElementById('typewriterText');
    if (!el) return;

    const words = [
      'Kumar Tiwary.',
      'Backend Engineer.',
      'Spring Boot Specialist.',
      'Distributed Systems Builder.',
      'Kafka & Cloud Enthusiast.'
    ];

    let wordIndex = 0;
    let charIndex = words[0].length;
    let isDeleting = true;
    let speed = 70;

    function tick() {
      const currentWord = words[wordIndex];

      if (isDeleting) {
        el.textContent = currentWord.substring(0, charIndex - 1);
        charIndex--;
        speed = 35;
      } else {
        el.textContent = currentWord.substring(0, charIndex + 1);
        charIndex++;
        speed = 70;
      }

      if (!isDeleting && charIndex === currentWord.length) {
        isDeleting = true;
        speed = 2200; // Pause at end of word
      } else if (isDeleting && charIndex === 0) {
        isDeleting = false;
        wordIndex = (wordIndex + 1) % words.length;
        speed = 400; // Pause before new word
      }

      setTimeout(tick, speed);
    }

    // Start after 2.5s
    setTimeout(tick, 2500);
  }

  // --- 5. LIVE CLOCK IN HERO ---
  function initLiveClock() {
    const clockEl = document.getElementById('liveTime');
    if (!clockEl) return;

    function updateTime() {
      try {
        const now = new Date();
        const timeStr = now.toLocaleTimeString('en-US', {
          timeZone: 'Asia/Kolkata',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false
        });
        clockEl.textContent = `${timeStr} IST`;
      } catch (e) {
        // fallback
      }
    }
    updateTime();
    setInterval(updateTime, 1000);
  }

  // --- 6. MAGNETIC BUTTON PHYSICS & RADIAL SPOTLIGHT ---
  function initMagneticButtons() {
    const interactives = document.querySelectorAll(
      '.button, .skill-tab-btn, .filter-button, .nav-cta, .term-chip, .header-social-pill, .quick-badge'
    );

    interactives.forEach((btn) => {
      // Spotlight coordinate tracking
      btn.addEventListener('mousemove', (e) => {
        const rect = btn.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        btn.style.setProperty('--mouse-x', `${x}px`);
        btn.style.setProperty('--mouse-y', `${y}px`);

        // Subtle magnetic pull for interactive buttons and pills
        if (
          btn.classList.contains('button') ||
          btn.classList.contains('nav-cta') ||
          btn.classList.contains('header-social-pill') ||
          btn.classList.contains('quick-badge')
        ) {
          const centerX = rect.width / 2;
          const centerY = rect.height / 2;
          const deltaX = (x - centerX) * 0.16;
          const deltaY = (y - centerY) * 0.16;
          btn.style.transform = `translate(${deltaX}px, ${deltaY}px)`;
        }
      });

      btn.addEventListener('mouseleave', () => {
        if (
          btn.classList.contains('button') ||
          btn.classList.contains('nav-cta') ||
          btn.classList.contains('header-social-pill') ||
          btn.classList.contains('quick-badge')
        ) {
          btn.style.transform = '';
        }
      });

      // Ripple effect
      btn.addEventListener('click', (e) => {
        const rect = btn.getBoundingClientRect();
        const circle = document.createElement('span');
        const diameter = Math.max(rect.width, rect.height);
        const radius = diameter / 2;

        circle.style.width = circle.style.height = `${diameter}px`;
        circle.style.left = `${e.clientX - rect.left - radius}px`;
        circle.style.top = `${e.clientY - rect.top - radius}px`;
        circle.classList.add('btn-ripple');

        const existing = btn.querySelector('.btn-ripple');
        if (existing) existing.remove();

        btn.appendChild(circle);
        circle.addEventListener('animationend', () => circle.remove());
      });
    });
  }

  // --- 7. BACK TO TOP FLOATING BUTTON WITH SVG CIRCULAR PROGRESS ---
  function initBackToTop() {
    const btn = document.getElementById('backToTop');
    if (!btn) return;

    const circle = btn.querySelector('.progress-circle');
    const circumference = 2 * Math.PI * 24; // r = 24 => ~150.8

    if (circle) {
      circle.style.strokeDasharray = `${circumference}`;
      circle.style.strokeDashoffset = `${circumference}`;
    }

    window.addEventListener('scroll', () => {
      const scrollY = window.scrollY;
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      const progress = maxScroll > 0 ? scrollY / maxScroll : 0;

      if (scrollY > 280) {
        btn.classList.add('visible');
      } else {
        btn.classList.remove('visible');
      }

      if (circle) {
        const offset = circumference - progress * circumference;
        circle.style.strokeDashoffset = `${offset}`;
      }
    }, { passive: true });

    btn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  // --- 8. INTERACTIVE DEVELOPER STUDIO / IDE & TERMINAL ---
  function initCodeStudio() {
    const windowEl = document.querySelector('.code-window');
    if (!windowEl) return;

    const tabs = windowEl.querySelectorAll('.window-tab');
    const panes = windowEl.querySelectorAll('.tab-content');
    const copyBtn = document.getElementById('copyCodeBtn');
    const runBtn = document.getElementById('runCodeBtn');
    const termHistory = document.getElementById('terminalHistory');
    const termInput = document.getElementById('terminalInput');
    const chips = windowEl.querySelectorAll('.term-chip');

    // Tab switching
    tabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        tabs.forEach((t) => t.classList.remove('active'));
        panes.forEach((p) => p.classList.remove('active'));

        tab.classList.add('active');
        const targetId = tab.dataset.tab;
        const targetPane = document.getElementById(targetId);
        if (targetPane) targetPane.classList.add('active');

        if (targetId === 'tabTerminal' && termInput) {
          termInput.focus();
        }
      });
    });

    // Copy active tab content
    if (copyBtn) {
      copyBtn.addEventListener('click', () => {
        const activePane = windowEl.querySelector('.tab-content.active');
        if (!activePane) return;
        const textToCopy = activePane.innerText;
        navigator.clipboard.writeText(textToCopy).then(() => {
          showToast('Code copied to clipboard! 📋', '✓');
          copyBtn.innerHTML = '<span>✓</span> Copied';
          setTimeout(() => {
            copyBtn.innerHTML = '<span>📋</span> Copy';
          }, 2000);
        });
      });
    }

    // Run code simulation
    if (runBtn) {
      runBtn.addEventListener('click', () => {
        // Switch to terminal tab
        const termTab = windowEl.querySelector('[data-tab="tabTerminal"]');
        if (termTab) termTab.click();

        appendTerminalLine('<span class="log-blue">$</span> ./gradlew bootRun --info', 'log-blue');
        appendTerminalLine('<span class="log-muted">[0.02s]</span> Initializing JVM 21 (GraalVM CE)...', 'log-muted');

        setTimeout(() => {
          appendTerminalLine('<span class="log-muted">[0.12s]</span> Connected to Apache Kafka Cluster (3 brokers ready)', 'log-muted');
        }, 300);

        setTimeout(() => {
          appendTerminalLine('<span class="log-muted">[0.25s]</span> Spring WebFlux reactive endpoints mapped on port :8080', 'log-muted');
        }, 600);

        setTimeout(() => {
          appendTerminalLine('<span class="log-green">✔ BUILD SUCCESSFUL</span> in 320ms — 0 errors, 100% test coverage.', 'log-green');
          showToast('Service compiled & verified! 🚀', '⚡');
        }, 900);
      });
    }

    // Terminal command execution
    function appendTerminalLine(html, className = '') {
      if (!termHistory) return;
      const line = document.createElement('div');
      line.className = `log-line ${className}`;
      line.innerHTML = html;
      termHistory.appendChild(line);
      termHistory.scrollTop = termHistory.scrollHeight;
    }

    function executeCommand(cmd) {
      const cleanCmd = cmd.trim().toLowerCase();
      if (!cleanCmd) return;

      appendTerminalLine(`<span class="log-green">prashant@portfolio:~$</span> ${cmd}`);

      switch (cleanCmd) {
        case 'help':
          appendTerminalLine('Available commands:', 'log-yellow');
          appendTerminalLine('  <b class="log-green">skills</b>     - Display core backend stack');
          appendTerminalLine('  <b class="log-green">experience</b> - Show current and previous roles');
          appendTerminalLine('  <b class="log-green">repos</b>      - List featured GitHub repositories');
          appendTerminalLine('  <b class="log-green">certs</b>      - List cloud & Java credentials');
          appendTerminalLine('  <b class="log-green">contact</b>    - Get direct email and LinkedIn info');
          appendTerminalLine('  <b class="log-green">dog</b>        - Pet Byte the Java watchdog mascot 🐶');
          appendTerminalLine('  <b class="log-green">status</b>     - Check system uptime and current role');
          appendTerminalLine('  <b class="log-green">compiler</b>   - Open Live Python / JS / Java Compiler ⚡');
          appendTerminalLine('  <b class="log-green">clear</b>      - Clear terminal window');
          break;

        case 'compiler':
        case 'ide':
        case 'run':
          appendTerminalLine('<span class="log-green">⚡ Launching Live Compiler Studio...</span>', 'log-green');
          if (window.openLiveCompiler) window.openLiveCompiler('java');
          break;

        case 'bear':
        case 'kodi':
        case 'marshmallow':
        case 'campfire':
        case 'dog':
        case 'bark':
        case 'pet':
        case 'fetch':
          if (window.petByteMascot) {
            window.petByteMascot();
          }
          appendTerminalLine('[CAMPFIRE-BEAR]: 🐻 Roasting marshmallows by the Java fire!', 'log-green');
          appendTerminalLine('   ʕ •ᴥ• ʔ', 'log-yellow');
          appendTerminalLine('   (  u u)~🍢  "0 NullPointerExceptions detected!"', 'log-blue');
          appendTerminalLine('● 100% tests passing · Kafka consumer lag: 0ms', 'log-green');
          break;

        case 'skills':
          appendTerminalLine('Core Stack: Java 21, Spring Boot, Kafka, Reactive (WebFlux), Kubernetes, PostgreSQL, AWS, Docker, GitOps', 'log-blue');
          break;

        case 'experience':
          appendTerminalLine('• Publicis Sapient (Mar 2025 – Present): Senior Associate Platform L1', 'log-purple');
          appendTerminalLine('• EPAM Systems (Sep 2024 – Feb 2025): Software Engineer', 'log-muted');
          appendTerminalLine('• Infosys (Jun 2022 – Sep 2024): Senior Associate Consultant', 'log-muted');
          appendTerminalLine('• Wipro (Jul 2019 – Jun 2022): Associate Consultant', 'log-muted');
          break;

        case 'repos':
          appendTerminalLine('1. OrderFlow - Event-driven microservices with Kafka & Helm', 'log-blue');
          appendTerminalLine('2. AWS End-to-End CI/CD Portfolio Platform', 'log-blue');
          appendTerminalLine('3. Java-Reactive-Programming & Spring-Webflux', 'log-blue');
          appendTerminalLine('4. K8sFromScratch & DevOps learning tracks', 'log-blue');
          appendTerminalLine('Run `open projects.html` to inspect all repositories.', 'log-yellow');
          break;

        case 'certs':
          appendTerminalLine('• AWS Certified Cloud Practitioner', 'log-green');
          appendTerminalLine('• Google Cloud Associate Cloud Engineer & Cloud Digital Leader', 'log-green');
          appendTerminalLine('• Microsoft Azure Fundamentals (AZ-900)', 'log-green');
          appendTerminalLine('• Oracle Certified Professional: Java SE 8 Programmer', 'log-green');
          break;

        case 'contact':
          appendTerminalLine('Email: hello@mylearningdesk.in', 'log-green');
          appendTerminalLine('LinkedIn: linkedin.com/in/prashant-kumar-tiwary-a7a741161/', 'log-blue');
          appendTerminalLine('GitHub: github.com/prashantkrt', 'log-purple');
          break;

        case 'status':
          appendTerminalLine('Status: ● ONLINE | Role: Senior Associate Platform L1 @ Publicis Sapient', 'log-green');
          break;

        case 'clear':
          termHistory.innerHTML = '';
          break;

        default:
          appendTerminalLine(`command not found: "${cleanCmd}". Type <span class="log-yellow">help</span> for commands.`, 'log-muted');
          break;
      }
    }

    if (termInput) {
      termInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          const val = termInput.value;
          termInput.value = '';
          executeCommand(val);
        }
      });
    }

    chips.forEach((chip) => {
      chip.addEventListener('click', () => {
        const cmd = chip.dataset.cmd;
        if (cmd) executeCommand(cmd);
      });
    });
  }

  // --- 9. DYNAMIC SKILLS FILTER & REAL-TIME SEARCH ---
  function initSkillsFilter() {
    const searchInput = document.getElementById('skillSearch');
    const clearBtn = document.getElementById('clearSkillSearch');
    const tabBtns = document.querySelectorAll('.skill-tab-btn');
    const skillCards = document.querySelectorAll('.skill-card');
    const countStatus = document.getElementById('skillsCountStatus');
    const emptyState = document.getElementById('skillsEmptyState');

    let currentCategory = 'all';
    let searchQuery = '';

    function filterSkills() {
      let visibleCount = 0;
      const q = searchQuery.toLowerCase().trim();

      skillCards.forEach((card) => {
        const category = card.dataset.category || '';
        const title = (card.querySelector('h3')?.textContent || '').toLowerCase();
        const desc = (card.querySelector('p')?.textContent || '').toLowerCase();
        const tags = Array.from(card.querySelectorAll('.tags span'))
          .map((t) => t.textContent.toLowerCase())
          .join(' ');

        const matchesCat = currentCategory === 'all' || category.includes(currentCategory);
        const matchesQuery = !q || title.includes(q) || desc.includes(q) || tags.includes(q);

        if (matchesCat && matchesQuery) {
          card.classList.remove('skill-hidden');
          visibleCount++;
        } else {
          card.classList.add('skill-hidden');
        }
      });

      if (countStatus) {
        countStatus.textContent = `Showing ${visibleCount} of ${skillCards.length} technologies`;
      }

      if (emptyState) {
        if (visibleCount === 0) {
          emptyState.style.display = 'block';
          const querySpan = emptyState.querySelector('.empty-query');
          if (querySpan) querySpan.textContent = q ? `"${q}"` : 'selected filter';
        } else {
          emptyState.style.display = 'none';
        }
      }

      if (clearBtn) {
        clearBtn.style.display = q ? 'block' : 'none';
      }
    }

    // Category button clicks
    tabBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        tabBtns.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        currentCategory = btn.dataset.skillCat || 'all';
        filterSkills();
      });
    });

    // Search input with instant filtering
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value;
        filterSkills();
      });
    }

    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        if (searchInput) searchInput.value = '';
        searchQuery = '';
        filterSkills();
        if (searchInput) searchInput.focus();
      });
    }

    // Reset button in empty state
    const resetBtn = document.getElementById('resetSkillsFilter');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        if (searchInput) searchInput.value = '';
        searchQuery = '';
        currentCategory = 'all';
        tabBtns.forEach((b) => b.classList.remove('active'));
        const allTab = document.querySelector('.skill-tab-btn[data-skill-cat="all"]');
        if (allTab) allTab.classList.add('active');
        filterSkills();
      });
    }

    // Clicking any tag pill in cards sets search query!
    document.addEventListener('click', (e) => {
      const tag = e.target.closest('.tags span');
      if (tag && tag.closest('#skills')) {
        const text = tag.textContent.trim();
        if (searchInput) {
          searchInput.value = text;
          searchQuery = text;
          currentCategory = 'all';
          tabBtns.forEach((b) => b.classList.remove('active'));
          const allTab = document.querySelector('.skill-tab-btn[data-skill-cat="all"]');
          if (allTab) allTab.classList.add('active');
          filterSkills();
          searchInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
          showToast(`Filtered by tag: "${text}"`, '🔍');
        }
      }
    });
  }

  // --- 10. ANIMATED STATS COUNTERS ---
  function initStatsCounters() {
    const statCards = document.querySelectorAll('.stat-card');
    if (!statCards.length) return;

    let hasAnimated = false;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !hasAnimated) {
            hasAnimated = true;
            statCards.forEach((card) => {
              const target = parseInt(card.dataset.count, 10);
              const counterEl = card.querySelector('.counter');
              if (!counterEl || isNaN(target)) return;

              const duration = 1600;
              const startTime = performance.now();

              function updateCount(currentTime) {
                const elapsed = currentTime - startTime;
                const progress = Math.min(elapsed / duration, 1);
                // easeOutExpo
                const ease = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
                const currentVal = Math.floor(ease * target);
                counterEl.textContent = currentVal;

                if (progress < 1) {
                  requestAnimationFrame(updateCount);
                } else {
                  counterEl.textContent = target;
                }
              }
              requestAnimationFrame(updateCount);
            });
            observer.disconnect();
          }
        });
      },
      { threshold: 0.25 }
    );

    const bar = document.querySelector('.stats-bar');
    if (bar) observer.observe(bar);
  }

  // --- 11. 3D CARD TILT EFFECTS ---
  function initTiltEffects() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || window.innerWidth < 768) {
      return;
    }

    const tiltableCards = document.querySelectorAll(
      '.skill-card, .cert-card, .stat-card, .principles article, .journey-callout'
    );

    tiltableCards.forEach((card) => {
      card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const centerX = rect.width / 2;
        const centerY = rect.height / 2;
        const rotateX = -((y - centerY) / centerY) * 5;
        const rotateY = ((x - centerX) / centerX) * 5;

        card.style.transform = `perspective(900px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateY(-3px)`;
      });

      card.addEventListener('mouseleave', () => {
        card.style.transform = '';
      });
    });
  }

  // --- 12. SCROLL REVEAL OBSERVER (fade-up for text blocks, pop-scale + stagger for cards) ---
  function initScrollReveal() {
    const fadeElements = document.querySelectorAll(
      '.section-title, .about-layout, .timeline-item, .skills-filter-container, .quick-links, .stats-bar, .journey-callout'
    );
    const popElements = document.querySelectorAll(
      '.stat-card, .skill-card, .cert-card, .principles article, .project-card, .directory-card'
    );

    fadeElements.forEach((el) => el.classList.add('reveal'));
    popElements.forEach((el, i) => {
      el.classList.add('reveal-pop');
      el.style.transitionDelay = `${(i % 6) * 0.06}s`;
    });

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('reveal-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );

    fadeElements.forEach((el) => observer.observe(el));
    popElements.forEach((el) => observer.observe(el));
  }

  // --- SKILL PROFICIENCY METERS ---
  function initSkillMeters() {
    const cards = document.querySelectorAll('.skill-card[data-level]');
    if (!cards.length) return;

    cards.forEach((card) => {
      const level = clamp(parseInt(card.dataset.level, 10) || 0, 0, 100);
      const tags = card.querySelector('.tags');
      if (!tags) return;

      const meter = document.createElement('div');
      meter.className = 'skill-meter';
      meter.setAttribute('role', 'img');
      meter.setAttribute('aria-label', `Hands-on depth: ${level}%`);
      meter.innerHTML =
        '<div class="skill-meter-track"><span class="skill-meter-fill"></span></div>' +
        `<span class="skill-meter-pct">${level}%</span>`;
      tags.insertAdjacentElement('afterend', meter);
    });

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const card = entry.target;
          const level = clamp(parseInt(card.dataset.level, 10) || 0, 0, 100);
          const fill = card.querySelector('.skill-meter-fill');
          if (fill) requestAnimationFrame(() => { fill.style.width = level + '%'; });
          observer.unobserve(card);
        });
      },
      { threshold: 0.2 }
    );

    cards.forEach((card) => observer.observe(card));
  }

  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }

  // --- TIMELINE SCROLL PROGRESS LINE ---
  function initTimelineProgress() {
    const bar = document.getElementById('timelineProgress');
    const track = document.querySelector('.timeline');
    if (!bar || !track) return;

    let ticking = false;
    function update() {
      ticking = false;
      const rect = track.getBoundingClientRect();
      const vh = window.innerHeight;
      const start = vh * 0.8;
      const progress = clamp((start - rect.top) / Math.max(rect.height, 1), 0, 1);
      bar.style.height = (progress * 100) + '%';
    }
    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(update);
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    update();
  }

  // --- HERO ART MOUSE PARALLAX ---
  function initHeroParallax() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || window.innerWidth < 1024) return;

    const art = document.querySelector('.hero-art');
    const codeWindow = document.querySelector('.code-window');
    const orbit1 = document.querySelector('.orbit-1');
    const orbit2 = document.querySelector('.orbit-2');
    if (!art || !codeWindow) return;

    art.addEventListener('mousemove', (e) => {
      const rect = art.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;

      codeWindow.style.transform =
        `perspective(1200px) rotateX(${(-y * 4).toFixed(2)}deg) rotateY(${(x * 5).toFixed(2)}deg)`;
      if (orbit1) orbit1.style.transform = `rotate(-27deg) translate(${(x * 14).toFixed(1)}px, ${(y * 14).toFixed(1)}px)`;
      if (orbit2) orbit2.style.transform = `rotate(39deg) translate(${(-x * 18).toFixed(1)}px, ${(-y * 18).toFixed(1)}px)`;
    }, { passive: true });

    art.addEventListener('mouseleave', () => {
      codeWindow.style.transform = '';
      if (orbit1) orbit1.style.transform = 'rotate(-27deg)';
      if (orbit2) orbit2.style.transform = 'rotate(39deg)';
    });
  }

  // --- AMBIENT CURSOR GLOW ---
  function initCursorGlow() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (window.matchMedia('(pointer: coarse)').matches) return;

    const glow = document.getElementById('cursorGlow');
    if (!glow) return;

    let targetX = window.innerWidth / 2;
    let targetY = window.innerHeight / 2;
    let curX = targetX;
    let curY = targetY;
    let active = false;

    window.addEventListener('mousemove', (e) => {
      targetX = e.clientX;
      targetY = e.clientY;
      if (!active) {
        active = true;
        glow.classList.add('active');
      }
    }, { passive: true });

    document.addEventListener('mouseleave', () => {
      active = false;
      glow.classList.remove('active');
    });

    function tick() {
      curX += (targetX - curX) * 0.14;
      curY += (targetY - curY) * 0.14;
      glow.style.transform = `translate(${curX.toFixed(1)}px, ${curY.toFixed(1)}px) translate(-50%, -50%)`;
      requestAnimationFrame(tick);
    }
    tick();
  }

  // --- 13. COPY EMAIL BUTTONS ---
  function initCopyButtons() {
    const copyBtns = document.querySelectorAll('[data-copy-email]');
    copyBtns.forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const email = btn.dataset.copyEmail || 'hello@mylearningdesk.in';
        navigator.clipboard.writeText(email).then(() => {
          showToast(`Copied ${email} to clipboard! 📋`, '✓');
          const originalHTML = btn.innerHTML;
          btn.classList.add('copied');
          btn.innerHTML = '<span>✓</span> Copied!';
          setTimeout(() => {
            btn.classList.remove('copied');
            btn.innerHTML = originalHTML;
          }, 2400);
        });
      });
    });
  }

  // --- 14. MOBILE MENU & CONTACT MODAL ---
  function initMenuAndModal() {
    const menuButton = document.querySelector('.menu-toggle');
    const nav = document.querySelector('.nav');
    if (menuButton && nav) {
      menuButton.addEventListener('click', (e) => {
        e.stopPropagation();
        const open = nav.classList.toggle('open');
        menuButton.setAttribute('aria-expanded', String(open));
        document.body.classList.toggle('menu-open', open);
      });
      // Close menu when clicking any nav link, button, or mobile social link
      nav.querySelectorAll('a, button').forEach((el) =>
        el.addEventListener('click', () => {
          nav.classList.remove('open');
          document.body.classList.remove('menu-open');
          menuButton.setAttribute('aria-expanded', 'false');
        })
      );
      // Close menu when clicking outside
      document.addEventListener('click', (e) => {
        if (nav.classList.contains('open') && !nav.contains(e.target) && !menuButton.contains(e.target)) {
          nav.classList.remove('open');
          document.body.classList.remove('menu-open');
          menuButton.setAttribute('aria-expanded', 'false');
        }
      });
    }

    const year = document.getElementById('year');
    if (year) year.textContent = new Date().getFullYear();

    const contactModal = document.getElementById('contactModal');
    const openContactButtons = document.querySelectorAll('.contact-open');
    const closeContactButtons = document.querySelectorAll('[data-modal-close]');

    const closeContactModal = () => {
      if (!contactModal) return;
      contactModal.classList.remove('open');
      contactModal.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('modal-open');
    };

    openContactButtons.forEach((button) =>
      button.addEventListener('click', () => {
        if (!contactModal) return;
        contactModal.classList.add('open');
        contactModal.setAttribute('aria-hidden', 'false');
        document.body.classList.add('modal-open');
        const first = contactModal.querySelector('input[name="name"]');
        if (first) first.focus();
      })
    );

    closeContactButtons.forEach((button) =>
      button.addEventListener('click', closeContactModal)
    );

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') closeContactModal();
    });

    const contactForm = document.getElementById('contactForm');
    if (contactForm) {
      contactForm.addEventListener('submit', (event) => {
        if (!contactForm.reportValidity()) {
          event.preventDefault();
          return;
        }
        const feedback = document.getElementById('formFeedback');
        const button = contactForm.querySelector('button[type="submit"]');
        if (feedback) feedback.textContent = 'Sending your message…';
        if (button) {
          button.disabled = true;
          button.innerHTML = 'Sending…';
        }
      });
    }
  }

  // --- 14b. CENTRAL HIGH-FIDELITY SOUND EFFECTS ENGINE ---
  const SoundFX = {
    _ctx: null,
    getCtx() {
      if (!this._ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          this._ctx = new AudioCtx();
        }
      }
      if (this._ctx && this._ctx.state === 'suspended') {
        this._ctx.resume().catch(() => {});
      }
      return this._ctx;
    },

    // 1. Kodi cartoon "PONG PONG / BOING" high jump sound
    kodiJump() {
      try {
        const ac = this.getCtx();
        if (!ac) return;
        const t = ac.currentTime;

        // Primary spring wobble: bouncy cartoon frequency sweep
        const osc1 = ac.createOscillator();
        const gain1 = ac.createGain();
        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(200, t);
        osc1.frequency.exponentialRampToValueAtTime(720, t + 0.12);
        osc1.frequency.exponentialRampToValueAtTime(320, t + 0.28);
        osc1.frequency.exponentialRampToValueAtTime(580, t + 0.44);
        osc1.frequency.exponentialRampToValueAtTime(240, t + 0.62);

        gain1.gain.setValueAtTime(0.3, t);
        gain1.gain.linearRampToValueAtTime(0.35, t + 0.08);
        gain1.gain.exponentialRampToValueAtTime(0.001, t + 0.65);

        osc1.connect(gain1);
        gain1.connect(ac.destination);
        osc1.start(t);
        osc1.stop(t + 0.66);

        // Secondary "pong" pop overtone
        const osc2 = ac.createOscillator();
        const gain2 = ac.createGain();
        osc2.type = 'triangle';
        osc2.frequency.setValueAtTime(380, t);
        osc2.frequency.exponentialRampToValueAtTime(880, t + 0.14);
        gain2.gain.setValueAtTime(0.24, t);
        gain2.gain.exponentialRampToValueAtTime(0.001, t + 0.28);

        osc2.connect(gain2);
        gain2.connect(ac.destination);
        osc2.start(t);
        osc2.stop(t + 0.3);
      } catch (e) {}
    },

    // 1b. Kodi cartoon Jump, Fall & 360° Somersault Roll sound
    kodiJumpRoll() {
      try {
        const ac = this.getCtx();
        if (!ac) return;
        const t = ac.currentTime;

        // Stage 1: Spring launch boing (0.0s - 0.35s)
        const osc1 = ac.createOscillator();
        const gain1 = ac.createGain();
        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(220, t);
        osc1.frequency.exponentialRampToValueAtTime(780, t + 0.16);
        osc1.frequency.exponentialRampToValueAtTime(540, t + 0.35);
        gain1.gain.setValueAtTime(0.32, t);
        gain1.gain.exponentialRampToValueAtTime(0.16, t + 0.35);
        gain1.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
        osc1.connect(gain1);
        gain1.connect(ac.destination);
        osc1.start(t);
        osc1.stop(t + 0.43);

        // Stage 2: Mid-air tumble & whoosh (0.32s - 0.60s)
        const osc2 = ac.createOscillator();
        const gain2 = ac.createGain();
        osc2.type = 'triangle';
        osc2.frequency.setValueAtTime(640, t + 0.32);
        osc2.frequency.exponentialRampToValueAtTime(180, t + 0.58);
        gain2.gain.setValueAtTime(0.001, t + 0.32);
        gain2.gain.linearRampToValueAtTime(0.24, t + 0.42);
        gain2.gain.exponentialRampToValueAtTime(0.001, t + 0.62);
        osc2.connect(gain2);
        gain2.connect(ac.destination);
        osc2.start(t + 0.32);
        osc2.stop(t + 0.63);

        // Stage 3: Ground impact & roll (0.58s - 0.74s)
        const osc3 = ac.createOscillator();
        const gain3 = ac.createGain();
        osc3.type = 'sine';
        osc3.frequency.setValueAtTime(170, t + 0.58);
        osc3.frequency.exponentialRampToValueAtTime(75, t + 0.68);
        gain3.gain.setValueAtTime(0.36, t + 0.58);
        gain3.gain.exponentialRampToValueAtTime(0.001, t + 0.73);
        osc3.connect(gain3);
        gain3.connect(ac.destination);
        osc3.start(t + 0.58);
        osc3.stop(t + 0.74);

        // Stage 4: Spring recovery double-bounce (0.78s - 1.05s)
        [0.78, 0.88].forEach((delay, idx) => {
          const osc = ac.createOscillator();
          const g = ac.createGain();
          osc.type = 'sine';
          const f0 = idx === 0 ? 340 : 500;
          osc.frequency.setValueAtTime(f0, t + delay);
          osc.frequency.exponentialRampToValueAtTime(f0 * 1.6, t + delay + 0.08);
          g.gain.setValueAtTime(0.24, t + delay);
          g.gain.exponentialRampToValueAtTime(0.001, t + delay + 0.12);
          osc.connect(g);
          g.connect(ac.destination);
          osc.start(t + delay);
          osc.stop(t + delay + 0.13);
        });
      } catch (e) {}
    },

    // 2. Nodi cartoon "PONG PONG / DEER LEAP" spring sound
    nodiJump() {
      try {
        const ac = this.getCtx();
        if (!ac) return;
        const t = ac.currentTime;

        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(340, t);
        osc.frequency.exponentialRampToValueAtTime(1020, t + 0.14);
        osc.frequency.exponentialRampToValueAtTime(460, t + 0.28);
        osc.frequency.exponentialRampToValueAtTime(860, t + 0.44);

        gain.gain.setValueAtTime(0.28, t);
        gain.gain.linearRampToValueAtTime(0.32, t + 0.06);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.54);

        osc.connect(gain);
        gain.connect(ac.destination);
        osc.start(t);
        osc.stop(t + 0.56);

        // Nimble harmonic chime
        const chime = ac.createOscillator();
        const chimeGain = ac.createGain();
        chime.type = 'triangle';
        chime.frequency.setValueAtTime(700, t);
        chime.frequency.exponentialRampToValueAtTime(1400, t + 0.16);
        chimeGain.gain.setValueAtTime(0.2, t);
        chimeGain.gain.exponentialRampToValueAtTime(0.001, t + 0.32);

        chime.connect(chimeGain);
        chimeGain.connect(ac.destination);
        chime.start(t);
        chime.stop(t + 0.34);
      } catch (e) {}
    },

    // 3. Top Kodi Marshmallow Munch & Chime sound
    kodiMunch() {
      try {
        const ac = this.getCtx();
        if (!ac) return;
        const t = ac.currentTime;

        // Cute crunchy munch: rapid chewing sound
        [0, 0.1, 0.22].forEach((delay, idx) => {
          const osc = ac.createOscillator();
          const gain = ac.createGain();
          osc.type = 'triangle';
          const baseFreq = 440 + idx * 70;
          osc.frequency.setValueAtTime(baseFreq, t + delay);
          osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.5, t + delay + 0.04);
          osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.75, t + delay + 0.08);

          gain.gain.setValueAtTime(0.25, t + delay);
          gain.gain.exponentialRampToValueAtTime(0.001, t + delay + 0.08);

          osc.connect(gain);
          gain.connect(ac.destination);
          osc.start(t + delay);
          osc.stop(t + delay + 0.09);
        });

        // Happy celebratory bell chime
        const bell = ac.createOscillator();
        const bellGain = ac.createGain();
        bell.type = 'sine';
        bell.frequency.setValueAtTime(880, t + 0.3);
        bell.frequency.exponentialRampToValueAtTime(1174, t + 0.44);
        bellGain.gain.setValueAtTime(0.24, t + 0.3);
        bellGain.gain.exponentialRampToValueAtTime(0.001, t + 0.6);

        bell.connect(bellGain);
        bellGain.connect(ac.destination);
        bell.start(t + 0.3);
        bell.stop(t + 0.62);
      } catch (e) {}
    },

    // 6. Mechanical pull-cord snap / click switch sound
    ropeSnap() {
      try {
        const ac = this.getCtx();
        if (!ac) return;
        const t = ac.currentTime;

        // Mechanical switch click
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(1400, t);
        osc.frequency.exponentialRampToValueAtTime(320, t + 0.05);
        gain.gain.setValueAtTime(0.35, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
        osc.connect(gain);
        gain.connect(ac.destination);
        osc.start(t);
        osc.stop(t + 0.07);

        // Cord spring recoil twang
        const osc2 = ac.createOscillator();
        const gain2 = ac.createGain();
        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(620, t + 0.01);
        osc2.frequency.exponentialRampToValueAtTime(240, t + 0.2);
        gain2.gain.setValueAtTime(0.2, t + 0.01);
        gain2.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
        osc2.connect(gain2);
        gain2.connect(ac.destination);
        osc2.start(t + 0.01);
        osc2.stop(t + 0.24);
      } catch (e) {}
    },

    // 7. Soft rope catch thud + cord twang when Nodi grabs the hanging cord
    ropeGrab() {
      try {
        const ac = this.getCtx();
        if (!ac) return;
        const t = ac.currentTime;

        const thud = ac.createOscillator();
        const thudG = ac.createGain();
        thud.type = 'sine';
        thud.frequency.setValueAtTime(195, t);
        thud.frequency.exponentialRampToValueAtTime(82, t + 0.11);
        thudG.gain.setValueAtTime(0.32, t);
        thudG.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
        thud.connect(thudG);
        thudG.connect(ac.destination);
        thud.start(t);
        thud.stop(t + 0.15);

        const twang = ac.createOscillator();
        const twangG = ac.createGain();
        twang.type = 'triangle';
        twang.frequency.setValueAtTime(340, t + 0.02);
        twang.frequency.exponentialRampToValueAtTime(520, t + 0.12);
        twang.frequency.exponentialRampToValueAtTime(280, t + 0.26);
        twangG.gain.setValueAtTime(0.14, t + 0.02);
        twangG.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
        twang.connect(twangG);
        twangG.connect(ac.destination);
        twang.start(t + 0.02);
        twang.stop(t + 0.29);
      } catch (e) {}
    },

    // 8. Playful deer chirp when Nodi is touched while climbing
    nodiAct() {
      try {
        const ac = this.getCtx();
        if (!ac) return;
        const t = ac.currentTime;

        [0, 0.085].forEach((delay, idx) => {
          const osc = ac.createOscillator();
          const gain = ac.createGain();
          osc.type = 'sine';
          const startF = idx === 0 ? 580 : 820;
          osc.frequency.setValueAtTime(startF, t + delay);
          osc.frequency.exponentialRampToValueAtTime(startF * 1.45, t + delay + 0.075);
          gain.gain.setValueAtTime(0.24, t + delay);
          gain.gain.exponentialRampToValueAtTime(0.001, t + delay + 0.11);
          osc.connect(gain);
          gain.connect(ac.destination);
          osc.start(t + delay);
          osc.stop(t + delay + 0.12);
        });
      } catch (e) {}
    }
  };
  window.SoundFX = SoundFX;

  // Unmute / unlock AudioContext on first user interaction
  if (typeof window !== 'undefined') {
    const unlockAudio = () => {
      SoundFX.getCtx();
      window.removeEventListener('pointerdown', unlockAudio);
      window.removeEventListener('keydown', unlockAudio);
    };
    window.addEventListener('pointerdown', unlockAudio, { once: true });
    window.addEventListener('keydown', unlockAudio, { once: true });
  }

  // --- 15. BYTE THE JAVA WATCHDOG ANIMATED MASCOT ---
  function initByteTheDog() {
    const wrapper = document.getElementById('byteDogWrapper');
    const bubble = document.getElementById('dogSpeechBubble');
    const mascot = document.getElementById('dogMascot');
    const petBtn = document.getElementById('dogPetBtn');
    if (!wrapper || !bubble) return;

    const dogMessages = [
      "Nom nom nom! 🍢 Marshmallow devoured! Back to coding! 💻",
      "Mmm delicious! That's 100% bug-free sugar! 🍡",
      "Roasting marshmallows over clean Java code! 🏕️",
      "Crunch crunch! 🐻 Bear power recharged for microservices! ⚡",
      "Campfire check: 0 vulnerabilities, 100% tests passing! 🔥",
      "Sweet marshmallows & zero memory leaks! ✨",
      "K8s pods 3/3 Running! Kodi writes code, Nodi deploys! 🦌"
    ].concat(window.KodiFoodie);

    let bubbleTimer = null;
    let eatTimer = null;

    function petByte(e) {
      if (e && e.stopPropagation) e.stopPropagation();

      // Clear any pending timers
      clearTimeout(bubbleTimer);
      clearTimeout(eatTimer);

      // Force restart all eating animations so EVERY click reliably eats the marshmallow!
      wrapper.classList.remove('excited', 'barking');
      const animatedEls = wrapper.querySelectorAll(
        '.dog-arm-and-stick, .dog-marshmallow-tip, .dog-head-group, .dog-tongue, .dog-eyes, .byte-dog-svg, #dogArmAndStick'
      );
      animatedEls.forEach(el => {
        el.style.animation = 'none';
      });
      void wrapper.offsetWidth;
      animatedEls.forEach(el => {
        el.style.animation = '';
      });

      // Re-add excited to trigger the eating animation sequence from frame 0
      wrapper.classList.add('excited', 'barking');

      const msg = dogMessages[Math.floor(Math.random() * dogMessages.length)];
      bubble.textContent = msg;
      bubble.classList.add('bubble-visible');

      // Crunch munch sound strictly on click
      SoundFX.kodiMunch();


      // Conclude eating sequence cleanly after 1.65s
      eatTimer = setTimeout(() => {
        wrapper.classList.remove('excited');
      }, 1650);

      // Speech bubble remains visible for 3.5s
      bubbleTimer = setTimeout(() => {
        bubble.classList.remove('bubble-visible');
        wrapper.classList.remove('barking');
      }, 3500);
    }

    window.petByteMascot = petByte;

    if (mascot) {
      mascot.addEventListener('click', petByte);
      mascot.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          petByte(e);
        }
      });
    }

    if (petBtn) {
      petBtn.addEventListener('click', petByte);
    }
  }

  // --- CORNER POPPING MOON BEAR MASCOT SYSTEM ---
  function initCornerBear() {
    const container = document.getElementById('cornerBear');
    const bearBtn = document.getElementById('cornerBearBtn');
    const bubble = document.getElementById('cornerBearBubble');
    if (!container || !bearBtn || !bubble) return;

    const cornerQuotes = [
      "Roasting marshmallows & shipping clean Java code! 🍢",
      "Kafka lag is 0ms today! Everything running smooth! ⚡",
      "Need a backend engineer? Prashant is your guy! 🚀",
      "Event-driven architecture + Kubernetes = pure joy! ⚙️",
      "99.99% uptime vibes right here! 🛡️",
      "Spring Boot 3, Virtual Threads, and campfire warmth! ☕",
      "Checking out the code? Tap Engineer.java above! 💻",
      "Keep exploring! Lots of cool distributed systems below! 🎯",
      "Kodi writes the code, Nodi deploys the pods! 🦌"
    ];

    let bubbleTimer = null;
    let peekTimer = null;

    function popCornerBear(customQuote) {
      if (document.body.classList.contains('mascots-off')) return;
      bearBtn.classList.remove('popping');
      void bearBtn.offsetWidth;
      bearBtn.classList.add('popping');
      container.classList.add('peek-active');

      const quote = typeof customQuote === 'string'
        ? customQuote
        : cornerQuotes[Math.floor(Math.random() * cornerQuotes.length)];
      bubble.textContent = quote;
      bubble.classList.add('bubble-visible');

      // Play Kodi cartoon jump sound
      SoundFX.kodiJump();


      clearTimeout(bubbleTimer);
      bubbleTimer = setTimeout(() => {
        bubble.classList.remove('bubble-visible');
        if (!document.body.classList.contains('kodi-busy')) container.classList.remove('peek-active');
      }, 4000);
    }

    bearBtn.addEventListener('click', () => {
      if (window.kodiCycleTheme) popCornerBear(window.kodiCycleTheme());
      else popCornerBear();
    });
    window.kodiSay = popCornerBear;

    // Periodic gentle peek animation every 18 seconds to delight the visitor
    function schedulePeek() {
      peekTimer = setTimeout(() => {
        if (!container.classList.contains('peek-active')) {
          container.classList.add('peek-active');
          setTimeout(() => {
            if (!bubble.classList.contains('bubble-visible') && !document.body.classList.contains('kodi-busy')) {
              container.classList.remove('peek-active');
            }
          }, 2400);
        }
        schedulePeek();
      }, 18000);
    }
    schedulePeek();
  }

  function initDeerCornerPeek() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    // Corner SVGs: Solid, cohesive mascot art for natural cartoon window peeking
    // 1. Bottom-Right: Upward peek over the bottom window sill (solid chest, arms & paws resting on sill, looking up)
    // 2. Top-Right: Side peek around the vertical right window frame (solid body curving in, looking left)
    // 3. Top-Left: Side peek around the vertical left window frame (solid body curving in, looking right)
    function getNodiSvg(corner) {
      // High-quality deer SVG art — 400px wide viewBox.
      // For RIGHT peek: head in left portion (x=0-220), body/neck extends right (clipped by screen edge).
      // For LEFT peek: same SVG mirrored — head on right (x=180-400), body on left (off-screen left edge).
      const deerSvgContent = `
  <g transform="rotate(-9 62 112)">
  <!-- Antler nubs -->
  <g stroke="#D9B27C" stroke-linecap="round" fill="none">
    <path d="M30 22 C27 14 23 10 19 8 M28 16 C24 15 22 13 21 11" stroke-width="2.6"/>
    <path d="M52 22 C54 14 58 10 62 8 M54 16 C58 15 60 13 61 11" stroke-width="2.4"/>
  </g>
  <!-- Ears -->
  <g class="dp-ear-l"><ellipse cx="14" cy="32" rx="8" ry="13" transform="rotate(-42 14 32)" fill="#B06E34"/><ellipse cx="14.5" cy="32.5" rx="4.4" ry="8.5" transform="rotate(-42 14.5 32.5)" fill="#F0A58E"/></g>
  <g class="dp-ear-r"><ellipse cx="62" cy="28" rx="6.5" ry="11" transform="rotate(30 62 28)" fill="#A56030"/><ellipse cx="61.5" cy="28.5" rx="3.4" ry="7" transform="rotate(30 61.5 28.5)" fill="#E8977F"/></g>
  <!-- Half body only: torso fades out toward the bottom so just face, upper body and hand show -->
  <defs>
    <linearGradient id="nFade" gradientUnits="userSpaceOnUse" x1="0" y1="101" x2="0" y2="113"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient>
    <mask id="nBodyMask" maskUnits="userSpaceOnUse" x="-20" y="-10" width="160" height="140"><rect x="-20" y="-10" width="160" height="123" fill="url(#nFade)"/><rect x="-20" y="-10" width="160" height="111" fill="#fff"/></mask>
  </defs>
  <g class="dp-body-part" mask="url(#nBodyMask)" stroke="#4E2F15" stroke-width="0.9" stroke-linejoin="round" stroke-linecap="round">
    <ellipse cx="54" cy="96" rx="27" ry="20" fill="#BE7B3C"/>
    <ellipse cx="45" cy="102" rx="15" ry="12" fill="#F2D6AA" stroke="none"/>
    <g fill="#FFF2DE" stroke="none" opacity="0.9"><circle cx="62" cy="86.5" r="1.8"/><circle cx="69" cy="92" r="1.6"/><circle cx="64" cy="97" r="1.5"/></g>
  </g>
  <g class="dp-head">
    <ellipse cx="42" cy="48" rx="31" ry="27" fill="#C98644"/>
    <ellipse cx="40" cy="38" rx="22" ry="14" fill="#D9A062" opacity="0.55"/>
    <circle cx="32" cy="26" r="1.8" fill="#FFF2DE" opacity="0.9"/>
    <circle cx="41" cy="22.5" r="2" fill="#FFF2DE" opacity="0.9"/>
    <circle cx="50" cy="26" r="1.7" fill="#FFF2DE" opacity="0.9"/>
    <!-- Muzzle pushed to the front (left) for a side look -->
    <ellipse cx="25" cy="58" rx="14" ry="10.5" fill="#F2D6AA"/>
    <g class="dp-nose">
      <ellipse cx="14.5" cy="54.5" rx="4.6" ry="3.6" fill="#2A1A10"/>
      <ellipse cx="13.2" cy="53.3" rx="1.5" ry="0.9" fill="#fff" opacity="0.8"/>
    </g>
    <path d="M17 62 Q25 66 33 61" stroke="#2A1A10" stroke-width="1.4" stroke-linecap="round" fill="none"/>
    <ellipse cx="26" cy="65" rx="2.4" ry="1.3" fill="#FF6B81"/>
    <!-- Eyes glancing toward the page -->
    <g class="dp-eyes">
      <ellipse cx="29" cy="43" rx="4.8" ry="5.6" fill="#1B1410"/>
      <circle cx="27.4" cy="41" r="1.9" fill="#fff"/><circle cx="30.4" cy="45.2" r="0.8" fill="#fff"/>
      <ellipse cx="50" cy="43" rx="3.8" ry="5.2" fill="#1B1410"/>
      <circle cx="48.8" cy="41" r="1.5" fill="#fff"/>
    </g>
    <ellipse cx="38" cy="55" rx="4" ry="2.4" fill="#F28B82" opacity="0.5"/>
  </g>
  <!-- Handshake foreleg: starts right at the edge of the body, level with it, reaching toward the screen; shakes on hover -->
  <g class="dp-arm" stroke-linecap="round" stroke-linejoin="round">
    <g transform="translate(-12 3)">
      <circle cx="36" cy="94" r="5.4" fill="#B87A3C" stroke="none"/>
      <path d="M36 89.2 L24 91 L24 97 L36 98.8 Z" fill="#B87A3C" stroke="#4E2F15" stroke-width="0.9"/>
      <circle cx="36" cy="94" r="4.2" fill="#B87A3C" stroke="none"/>
      <path d="M33.6 91.6 L25.4 92.6" stroke="#D79A5C" stroke-width="1.4" fill="none" opacity="0.7"/>
      <g class="dp-hand">
        <ellipse cx="23.6" cy="94" rx="2.1" ry="4" fill="#F2D6AA" stroke="#4E2F15" stroke-width="0.8"/>
        <path d="M23.8 90.4 C19.2 89.8 15.2 91.6 14.8 94 C15.2 96.4 19.2 98.2 23.8 97.6 Z" fill="#3A2616" stroke="#1D120A" stroke-width="0.8"/>
        <path d="M15.6 94 H20.4" stroke="#1D120A" stroke-width="0.9" fill="none"/>
        <ellipse cx="19.4" cy="91.9" rx="2.4" ry="0.8" fill="#8B6A4C" stroke="none" opacity="0.8"/>
      </g>
    </g>
  </g>
  </g>
`;

      if (corner === 'top-right') {
        // Deer faces LEFT — head on left side of SVG (visible), body extends right (screen clips it)
        return `<svg viewBox="-20 0 120 122" fill="none" xmlns="http://www.w3.org/2000/svg" style="overflow:visible">${deerSvgContent}</svg>`;
      }
      // top-left: Mirror the same SVG — head on right side, body on left (screen clips it)
      return `<svg viewBox="0 0 120 122" fill="none" xmlns="http://www.w3.org/2000/svg" style="overflow:visible"><g transform="scale(-1,1) translate(-100,0)">${deerSvgContent}</g></svg>`;
    }

    const deer = document.createElement('div');
    deer.className = 'deer-corner-peek';
    deer.setAttribute('aria-hidden', 'true');
    deer.innerHTML = `
      <div class="dp-body"></div>
      <span class="dp-tag">Nodi · Deploy 🦌</span>
      <div class="dp-bubble"></div>`;
    const body = deer.querySelector('.dp-body');
    const tag = deer.querySelector('.dp-tag');
    const bubble = deer.querySelector('.dp-bubble');

    // Nodi peeks from the LEFT edge (opposite side from the right-hand pull rope)
    // so he never overlaps the rope and leaps across the window when clicked
    const corners = ['top-left'];
    const quotes = [
      "Hi! I'm Nodi, I keep the pods running! 🦌",
      "Kodi writes the code, I deploy it! 🚀",
      "I'm the Node, Kodi is the Code! 💻",
      "Pods: 3/3 Running. You're welcome! ✅",
      "Zero-downtime rollout, courtesy of Nodi! 🔄",
      "Kafka lag 0ms and the cluster is healthy! ⚡",
      "Ask Kodi about code, ask me about deployments! 🧭",
      "Kubernetes, Docker, CI/CD: that's my forest! 🌲",
      "Hotpatch deployed in 120ms! ⚡",
      "Canary release 100% green! 🌿"
    ];
    let cornerIndex = 0;
    let peekTimer = null;
    let holdTimer = null;
    let isPeeking = false;
    document.body.appendChild(deer);

    function peek() {
      // Keep corner mascot tucked away while chase is running across screen
      if (document.visibilityState !== 'visible' || document.body.classList.contains('chase-active') || document.body.classList.contains('nodi-climbing') ||
          document.body.classList.contains('mascots-off') || document.body.classList.contains('no-nodi')) {
        peekTimer = setTimeout(peek, 2500);
        return;
      }
      isPeeking = true;
      bubble.classList.remove('visible');
      const corner = corners[cornerIndex];
      // Render corner-specific perspective SVG: side view on bezel walls, top/upward view on bottom sill
      body.innerHTML = getNodiSvg(corner);
      deer.className = `deer-corner-peek deer-corner-peek-${corner}`;
      void deer.offsetWidth;
      deer.classList.add('is-peeking');

      // Pop down cleanly after 4.5s unless held by user tap
      clearTimeout(holdTimer);
      holdTimer = setTimeout(hidePeek, 4500);
    }

    let leaveTimer = null;

    // Graceful exit: play the leave animation first, then reset and schedule the next peek
    function hidePeek() {
      if (!isPeeking || deer.classList.contains('is-leaving')) return;
      clearTimeout(holdTimer);
      deer.classList.remove('is-popping');
      bubble.classList.remove('visible');
      deer.classList.add('is-leaving');
      clearTimeout(leaveTimer);
      leaveTimer = setTimeout(finishHide, 650);
    }

    function finishHide() {
      deer.classList.remove('is-peeking', 'is-leaving', 'is-jumping', 'is-gone');
      isPeeking = false;
      cornerIndex = (cornerIndex + 1) % corners.length;
      // Schedule next peek in 7-12s so Nodi alternates between the two edges
      const nextDelay = 7000 + Math.random() * 5000;
      clearTimeout(peekTimer);
      peekTimer = setTimeout(peek, nextDelay);
    }

    // Settings: leave gracefully when hidden, make an entrance soon after being switched back on
    let wasHidden = false;
    document.addEventListener('mascots:change', () => {
      const cl = document.body.classList;
      const hidden = cl.contains('no-nodi') || cl.contains('mascots-off');
      if (hidden === wasHidden) return;
      wasHidden = hidden;
      if (hidden) {
        if (isPeeking) hidePeek();
      } else if (!isPeeking) {
        clearTimeout(peekTimer);
        peekTimer = setTimeout(peek, 700);
      }
    });

    // Tapping Nodi: he crouches on the edge, leaps cleanly onto the hanging cord, holds & climbs away
    function startClimb() {
      if (document.body.classList.contains('mascots-off')) return;
      document.body.classList.add('nodi-climbing');
      clearTimeout(holdTimer);
      clearTimeout(peekTimer);
      bubble.classList.remove('visible');
      deer.classList.remove('is-popping');
      const rect = body.getBoundingClientRect();
      deer.classList.add('is-jumping');
      SoundFX.nodiJump();
      const hideFallback = setTimeout(() => deer.classList.add('is-gone'), 135);
      window.nodiClimbRope({
        delay: 110,
        from: rect,
        onTakeoff: () => {
          clearTimeout(hideFallback);
          deer.classList.add('is-gone');
        },
        onDone: () => {
          document.body.classList.remove('nodi-climbing');
          finishHide();
        }
      });
    }

    function react() {
      if (!isPeeking || deer.classList.contains('is-leaving') || document.body.classList.contains('nodi-climbing')) return;
      if (window.nodiClimbRope) { startClimb(); return; }
      clearTimeout(holdTimer);
      bubble.textContent = quotes[Math.floor(Math.random() * quotes.length)];
      bubble.classList.add('visible');
      deer.classList.remove('is-popping');
      void deer.offsetWidth;
      deer.classList.add('is-popping');
      SoundFX.nodiJump();
      holdTimer = setTimeout(hidePeek, 3500);
    }

    // Strictly click/tap events — zero hover audio
    body.addEventListener('click', react);
    tag.addEventListener('click', react);

    // Initial peek 1.8s after page load
    setTimeout(peek, 1800);
  }

  // --- INITIALIZE ALL DYNAMIC SYSTEMS ---
  document.addEventListener('DOMContentLoaded', () => {
    initNetworkCanvas();
    initScrollSystem();
    initTypewriter();
    initLiveClock();
    initMagneticButtons();
    initBackToTop();
    initCodeStudio();
    initSkillsFilter();
    initStatsCounters();
    initTiltEffects();
    initScrollReveal();
    initSkillMeters();
    initTimelineProgress();
    initHeroParallax();
    initCursorGlow();
    initCopyButtons();
    initMenuAndModal();
    initByteTheDog();
    initCornerBear();
    initDeerCornerPeek();
    initPatrolBear();
    initSparkleParticles();
  });
})();

// ============================================================
// KODI CHASE SCENE ENGINE — Kodi chases Deer across screen
// ============================================================
(function () {
  'use strict';

  window.initPatrolBear = function () {
    const scene = document.getElementById('patrolScene');
    if (!scene) return;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      scene.style.display = 'none';
      return;
    }

    const kodi   = document.getElementById('patrolKodi');
    const deer   = document.getElementById('patrolDeer');
    const speech = document.getElementById('pbSpeech');
    const speechDeer = document.getElementById('pbSpeechDeer');

    // Kodi writes the code, Nodi deploys it: action-packed dev emergency dialogues during runs
    const dialogues = [
      { kodi: 'Pods crashing in prod! 🚨 Nodi, rescue the cluster!',
        deer: 'Rolling back deployment to v2.4.1 right now! 🔄' },
      { kodi: 'Kafka consumer lag is spiking to 50k! 📈',
        deer: 'Scaling consumer pods 3 → 12! Hold on tight! ⚡' },
      { kodi: 'NullPointerException in payment gateway! 💥',
        deer: 'Hotpatch container built and deploying live! 🛡️' },
      { kodi: 'Memory leak detected in reactive pipeline! 🐛',
        deer: 'Container restarted, GC clean, 0 memory leaks! ✅' },
      { kodi: 'Who pushed untested code straight to main?! 😱',
        deer: 'Reverted! Branch protection re-enabled, Kodi! 🔒' },
      { kodi: 'CPU is at 99%! Database connections maxed! 🔥',
        deer: 'Traffic rerouted through replica pool! Stabilized! 🧘' },
      { kodi: 'Nodi, 502 Bad Gateway on the user endpoint! ⚠️',
        deer: 'Ingress service healthy again, 0 dropped packets! 🚀' },
      { kodi: 'Marshmallow on fire! And so is production! 🍢🔥',
        deer: 'Ship the bugfix fast, then we eat marshmallows! 🏃💨' },
    ];

    // What they say when clicked directly by the user (distinct direct responses!)
    const tapQuips = {
      kodi: [
        'Whoa-WHOA! 🐻💨 360° Stunt Roll into production!',
        'Tumbled and rolled! Still holding the marshmallow! 🍢✨',
        'Jump, fall, ROOOLL! Rolling restart in full effect! 🔄',
        'Whoops! Tactical somersault! Zero downtime! 🐾',
        'Acrobatic stunt! Nodi, check out this 360° roll! 🤸‍♂️',
        'Parkour bear! Pushed bugfix while upside down! 🚀',
        'Pong boing roll! 🐻 Falling with style!',
      ],
      deer: [
        'Pong pong! 🦌 High leap over the Kubernetes cluster!',
        'Boing!! Agile sprint jump! Can\'t catch me! 💨',
        'Whoaaa! Leaping over the firewall! 🛡️',
        'Pong! Pod rescheduled mid-air! ☁️',
        'Boiiing! Zero-downtime high jump! 🚀',
        'Can\'t catch me or my containers! 🦌✨',
        'Hop! Rolling release jumping over bugs! 🎯',
      ],
    };
    const bubbles = { kodi: speech, deer: speechDeer };
    const bubbleW = { kodi: 0, deer: 0 };
    const speechTimers = { kodi: null, deer: null };

    const GAP_START = 200;  // centre-to-centre distance at the start of a run
    const GAP_MIN   = 112;  // deer never closer than this, so the sprites don't overlap
    const REST_MIN  = 6000;
    const REST_MAX  = 16000;

    let kodiX       = 0;    // Kodi's centre, px from the left of the viewport
    let deerX       = 0;    // Nodi's centre, tracked for the click-to-hop dust puff
    let gap         = GAP_START;
    let dir         = 1;    // 1 = left→right, -1 = right→left
    let deerV       = 0;    // deer speed, px/s
    let kodiV       = 0;    // Kodi speed, px/s
    let spriteW     = 110;  // Kodi's width, used for entry/exit and dust
    let deerW       = 96;
    let running     = false;
    let rafId       = null;
    let lastT       = null;
    let talkTimer   = 0;
    let talkStage   = 0;    // 0 = Kodi's turn, 1 = Nodi's reply, 2 = pause
    let talkPair    = null;
    let lastPair    = -1;
    let restTimer   = null;

    // ── Run cycle ──────────────────────────────────────────────────────────
    // Eight key poses per stride (heel strike → midstance → push-off → heel kick
    // → knee drive → reach), blended with a periodic Catmull-Rom spline.
    // Angles are in degrees for a character facing right; positive swings a limb
    // backwards, so negative thigh = leg forward and positive knee = heel kicked up.
    const THIGH = [-38, -22, -2, 22, 34, 20, -8, -32];
    const KNEE  = [6, 20, 14, 12, 45, 92, 100, 55];
    const ARM_STRIDE = 26;  // how far the arms swing at full speed

    function spline(table, p) {
      const n = table.length;
      const x = (((p % 1) + 1) % 1) * n;
      const i = Math.floor(x);
      const f = x - i;
      const p0 = table[(i + n - 1) % n];
      const p1 = table[i % n];
      const p2 = table[(i + 1) % n];
      const p3 = table[(i + 2) % n];
      return 0.5 * (2 * p1 + (p2 - p0) * f +
        (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f +
        (3 * p1 - p0 - 3 * p2 + p3) * f * f * f);
    }

    function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }

    // Collects every [data-j] joint of a sprite so each can be rotated about its pivot
    function makeRig(el) {
      const joints = {};
      el.querySelectorAll('[data-j]').forEach((g) => {
        joints[g.dataset.j] = {
          g,
          x: parseFloat(g.dataset.px) || 0,
          y: parseFloat(g.dataset.py) || 0,
          v: null,
        };
      });
      return { joints, phase: Math.random(), lastStep: 0 };
    }

    function rotateJoint(rig, name, deg) {
      const j = rig.joints[name];
      if (!j) return;
      const a = Math.round(deg * 10) / 10;
      if (a === j.v) return;
      j.v = a;
      j.g.setAttribute('transform', 'rotate(' + a + ' ' + j.x + ' ' + j.y + ')');
    }

    function moveBody(rig, dy, pitch) {
      const j = rig.joints.body;
      if (!j) return;
      j.g.setAttribute('transform',
        'translate(0 ' + dy.toFixed(2) + ') rotate(' + pitch.toFixed(2) + ' ' + j.x + ' ' + j.y + ')');
    }

    // Advances a sprite's stride from its speed and poses every joint.
    // Returns true when a foot has just landed (used for dust puffs).
    function runCycle(rig, speed, dt, opts) {
      const freq = clamp(speed / opts.stride, 1.1, 3.0);   // strides per second
      rig.phase = (rig.phase + freq * dt) % 1;
      const p = rig.phase;
      const power = clamp(0.62 + speed / 330, 0.8, 1.2);   // harder running = bigger swings
      const arms = ARM_STRIDE * power;

      // opts.swing / opts.knee let a character move its legs less (Kodi's stout bear legs)
      const swing = power * (opts.swing || 1);
      const bend = power * (opts.knee || 1);
      rotateJoint(rig, 'thighN', spline(THIGH, p) * swing);
      rotateJoint(rig, 'shinN',  spline(KNEE,  p) * bend);
      rotateJoint(rig, 'thighF', spline(THIGH, p + 0.5) * swing);
      rotateJoint(rig, 'shinF',  spline(KNEE,  p + 0.5) * bend);

      // Arms oppose the leg on the same side
      const aN = Math.cos((p + 0.5) * 2 * Math.PI);
      const aF = Math.cos(p * 2 * Math.PI);
      if (opts.armsFree) {
        rotateJoint(rig, 'armN',  -5 - arms * aN);
        rotateJoint(rig, 'foreN', -(30 + 20 * aN));
      } else {
        // Kodi holds marshmallow stick: dynamic running pump and roasting sway!
        const armPump = Math.sin((p + 0.5) * 2 * Math.PI);
        rotateJoint(rig, 'armN', -8 - 14 * armPump);
      }
      rotateJoint(rig, 'armF',  -5 - arms * aF);
      rotateJoint(rig, 'foreF', -(30 + 20 * aF));

      // Two bounces per stride, lowest at midstance; lean grows with speed
      const bounce = (1 - Math.cos(4 * Math.PI * (p - 0.25))) / 2;
      const amp = clamp(1.8 + speed / 110, 2.2, 4.2);
      const pitch = clamp(speed / 55, 1.5, 5) + 1.4 * Math.sin(4 * Math.PI * p);
      moveBody(rig, -amp * bounce, pitch);

      const sway = Math.sin(4 * Math.PI * p + 0.6);
      rotateJoint(rig, 'head', -pitch * 0.6 + 2.4 * sway);
      rotateJoint(rig, 'earN', 4 + 9 * Math.sin(4 * Math.PI * p - 1));
      rotateJoint(rig, 'earB', 2 + 7 * Math.sin(4 * Math.PI * p - 1.4));
      rotateJoint(rig, 'tail', 12 * Math.sin(4 * Math.PI * p + 1));

      const step = Math.floor(p * 2);
      const landed = step !== rig.lastStep;
      rig.lastStep = step;
      return landed;
    }

    const deerRig = deer ? makeRig(deer) : null;
    const kodiRig = kodi ? makeRig(kodi) : null;

    function vw() { return window.innerWidth; }

    // Sprites are positioned by translate so the element's centre is the given x
    function place(el, cx, w) {
      el.style.transform = 'translate3d(' + (cx - w / 2) + 'px,0,0)';
    }

    function hideBubbles() {
      Object.values(bubbles).forEach((b) => b && b.classList.remove('visible'));
    }

    // Only one of the two speaks at a time, so the bubbles never overlap
    function showLine(who, text, ms) {
      const bubble = bubbles[who];
      if (!bubble) return;
      hideBubbles();
      bubble.textContent = text;
      bubble.classList.add('visible');
      bubbleW[who] = bubble.offsetWidth;
      clearTimeout(speechTimers[who]);
      if (ms) speechTimers[who] = setTimeout(() => bubble.classList.remove('visible'), ms);
    }

    // Slides a bubble sideways so it stays on screen while its pointer follows the speaker
    function keepBubblesOnScreen(deerX) {
      [['kodi', kodiX], ['deer', deerX]].forEach(([who, cx]) => {
        const b = bubbles[who];
        if (!b || !b.classList.contains('visible')) return;
        const half = bubbleW[who] / 2;
        const shift = clamp(cx, half + 8, vw() - half - 8) - cx;
        b.style.setProperty('--shift', shift.toFixed(1) + 'px');
      });
    }

    function say(who) {
      const lines = tapQuips[who];
      showLine(who, lines[Math.floor(Math.random() * lines.length)], 2800);
    }

    // A speaker only talks while it is on screen, so its pointer is always visible
    function onScreen(x) {
      return x > 40 && x < vw() - 40;
    }

    function updateTalk(dt, deerX) {
      talkTimer -= dt;
      if (talkTimer > 0) return;

      if (talkStage === 0) {
        if (!onScreen(kodiX)) return;
        let i;
        do { i = Math.floor(Math.random() * dialogues.length); } while (i === lastPair && dialogues.length > 1);
        lastPair = i;
        talkPair = dialogues[i];
        showLine('kodi', talkPair.kodi);
        talkStage = 1;
        talkTimer = 2.2;
      } else if (talkStage === 1) {
        if (onScreen(deerX)) {
          showLine('deer', talkPair.deer);
          talkStage = 2;
          talkTimer = 2.4;
        } else {
          hideBubbles();
          talkStage = 0;
          talkTimer = 0.5;
        }
      } else {
        hideBubbles();
        talkStage = 0;
        talkTimer = 0.6;
      }
    }

    function spawnDust(x) {
      const puff = document.createElement('div');
      puff.className = 'dust-puff';
      puff.style.left = (x - dir * spriteW * 0.35) + 'px';
      document.body.appendChild(puff);
      setTimeout(() => puff.remove(), 750);
    }

    // Each run: the deer sprints ahead, Kodi chases and closes the gap.
    // Both sprites start and end fully off-screen, so the scene has no visible cut-in.
    function startRun() {
      if (!kodi || !deer) return;
      const cl = document.body.classList;
      if (cl.contains('mascots-off') || cl.contains('no-run') || cl.contains('kodi-busy') || (cl.contains('no-kodi') && cl.contains('no-nodi'))) {
        restTimer = setTimeout(startRun, 2000);
        return;
      }
      spriteW  = kodi.offsetWidth || 142;
      deerW    = deer.offsetWidth || 124;
      kodiX    = dir === 1 ? -spriteW - GAP_START : vw() + spriteW + GAP_START;
      gap      = GAP_START;
      deerV    = 0;
      kodiV    = 0;
      talkStage = 0;
      talkTimer = 0.5;
      lastT    = null;
      running  = true;
      document.body.classList.add('chase-active');
      scene.classList.toggle('face-left', dir === -1);
      rafId = requestAnimationFrame(frame);
    }

    function frame(t) {
      if (!running) return;
      if (document.body.classList.contains('mascots-off') || document.body.classList.contains('no-run')) { endRun(); return; }
      if (lastT === null) lastT = t;
      // Clamp so a background tab doesn't cause a teleport when it resumes
      const speedMul = window.MascotSettings ? window.MascotSettings.speed : 1;
      const dt = Math.min(0.05, (t - lastT) / 1000) * speedMul;
      lastT = t;

      // A relaxed pace so you can actually watch them: Nodi jogs ahead, Kodi follows
      const deerTarget = gap < 120 ? 105 : gap > 250 ? 70 : 85;
      deerV += (deerTarget - deerV) * Math.min(1, 2 * dt);

      const kodiTarget = Math.min(135, Math.max(45, deerV + (gap - 140) * 0.8));
      kodiV += (kodiTarget - kodiV) * Math.min(1, 2.5 * dt);

      kodiX += dir * kodiV * dt;
      gap = Math.max(GAP_MIN, gap + (deerV - kodiV) * dt);
      deerX = kodiX + dir * gap;

      place(kodi, kodiX, spriteW);
      place(deer, deerX, deerW);
      runCycle(deerRig, deerV, dt, { stride: 62, armsFree: true });
      if (runCycle(kodiRig, kodiV, dt, { stride: 56, armsFree: false, swing: 0.8, knee: 0.55 })) {
        spawnDust(kodiX);
      }

      updateTalk(dt, deerX);
      keepBubblesOnScreen(deerX);

      const offEnd = dir === 1
        ? kodiX - spriteW / 2 > vw() + 20
        : kodiX + spriteW / 2 < -20;
      if (offEnd) {
        endRun();
        return;
      }

      rafId = requestAnimationFrame(frame);
    }

    function endRun() {
      running = false;
      cancelAnimationFrame(rafId);
      hideBubbles();
      document.body.classList.remove('chase-active');
      dir = -dir;
      const wait = REST_MIN + Math.random() * (REST_MAX - REST_MIN);
      restTimer = setTimeout(startRun, wait);
    }

    // Click Kodi: jump, fall and 360° somersault roll stunt!
    // Click Nodi: nimble high leap over containers!
    [['kodi', kodi], ['deer', deer]].forEach(([who, el]) => {
      if (!el) return;
      el.addEventListener('click', () => {
        if (document.body.classList.contains('mascots-off')) return;
        if (who === 'kodi') {
          SoundFX.kodiJumpRoll();
          spawnDust(kodiX);
          // Kodi gains forward momentum during the stunt roll, surging closer to Nodi!
          kodiV = Math.min(180, kodiV + 45);
          // Ground impact and somersault roll dust puffs
          setTimeout(() => { if (running) spawnDust(kodiX); }, 580);
          setTimeout(() => { if (running) spawnDust(kodiX + dir * 20); }, 750);
        } else {
          SoundFX.nodiJump();
          spawnDust(deerX);
        }
        say(who);
        el.classList.remove('hop');
        void el.offsetWidth;
        el.classList.add('hop');

        // Safety fallback timer to guarantee hop state is cleared
        setTimeout(() => {
          el.classList.remove('hop');
        }, who === 'kodi' ? 1100 : 900);
      });
      el.addEventListener('animationend', (e) => {
        if (!e.animationName.includes('hop') && !e.animationName.includes('roll') && !e.animationName.includes('leap')) return;
        el.classList.remove('hop');
        spawnDust(who === 'kodi' ? kodiX : deerX);
      });
    });

    document.addEventListener('mascots:change', () => {
      const cl = document.body.classList;
      if (!cl.contains('mascots-off') && !cl.contains('no-run') && !running) {
        clearTimeout(restTimer);
        restTimer = setTimeout(startRun, 400);
      }
    });

    const initialDelay = 2500 + Math.random() * 3500;
    restTimer = setTimeout(startRun, initialDelay);
  };

  // ============================================================
  // SPARKLE PARTICLES — float up from random spots
  // ============================================================
  window.initSparkleParticles = function () {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;


    function spawnSparkle() {
      const el    = document.createElement('div');
      el.className = 'sparkle-particle';
      const size  = 3 + Math.random() * 5;
      const palette = [ThemeColors.green, ThemeColors.blue, ThemeColors.purple, '#ffd57b', '#ff9cc5'];
      const color = palette[Math.floor(Math.random() * palette.length)];
      const x     = 5 + Math.random() * 90;
      const dur   = 2.5 + Math.random() * 3.5;

      el.style.cssText = `
        width:${size}px;height:${size}px;
        background:${color};
        left:${x}vw;
        bottom:${10 + Math.random() * 35}vh;
        opacity:0;
        animation-duration:${dur}s;
        animation-delay:0s;
        box-shadow:0 0 ${size * 2.5}px ${color};
      `;
      document.body.appendChild(el);
      setTimeout(() => el.remove(), (dur + 0.3) * 1000);
    }

    setInterval(spawnSparkle, 1600);
    for (let i = 0; i < 5; i++) setTimeout(spawnSparkle, i * 350);
  };

})();


// ============================================================
// MASCOT SETTINGS — speed, animation on/off, show/hide Kodi & Nodi
// ============================================================
(function () {
  'use strict';

  const KEY = 'mascotSettings.v2';
  const DEFAULTS = { speed: 1, jump: 1, animations: false, run: true, kodi: true, nodi: true };

  let state = Object.assign({}, DEFAULTS);
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (saved && typeof saved === 'object') {
      if (typeof saved.speed === 'number') state.speed = Math.min(2, Math.max(0.4, saved.speed));
      if (typeof saved.jump === 'number') state.jump = Math.min(2.5, Math.max(0.5, saved.jump));
      ['animations', 'run', 'kodi', 'nodi'].forEach((k) => { if (typeof saved[k] === 'boolean') state[k] = saved[k]; });
    }
  } catch (e) { /* storage unavailable: keep defaults */ }

  window.MascotSettings = {
    get speed() { return state.speed; },
    get animations() { return state.animations; },
    toggleAnimations() {
      const next = !state.animations;
      state.animations = next;
      save();
      applyBodyClasses();
      return next;
    }
  };

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
  }

  function applyBodyClasses() {
    document.documentElement.classList.remove('mascots-off-init');
    const cl = document.body.classList;
    cl.toggle('mascots-off', !state.animations);
    cl.toggle('no-run', !state.run);
    cl.toggle('no-kodi', !state.kodi);
    cl.toggle('no-nodi', !state.nodi);
    document.documentElement.style.setProperty('--jump', String(state.jump));
    document.dispatchEvent(new Event('mascots:change'));
  }

  function speedLabel(v) {
    return (Math.round(v * 10) / 10).toFixed(1) + '×';
  }

  function init() {
    applyBodyClasses();
    const btn = document.getElementById('mascotSettingsBtn');
    const panel = document.getElementById('mascotSettingsPanel');
    const togglePill = document.getElementById('msTogglePill');
    const pillStatus = document.getElementById('msPillStatus');
    const modeBtn = document.getElementById('msModeBtn');

    function syncPill() {
      if (!togglePill || !pillStatus) return;
      togglePill.classList.toggle('active', state.animations);
      togglePill.setAttribute('aria-pressed', String(state.animations));
      pillStatus.textContent = state.animations ? 'On' : 'Off';
      togglePill.title = state.animations ? 'Click to disable mascot animations' : 'Click to enable mascot animations';
    }

    if (togglePill) {
      togglePill.addEventListener('click', (e) => {
        e.stopPropagation();
        const next = !state.animations;
        update({ animations: next });
        if (window.showToast) {
          window.showToast(next ? '✨ Mascot animations enabled! Say hi to Kodi & Nodi 🍢' : '💤 Mascot animations disabled.', next ? '🐻' : '💤');
        }
      });
    }

    if (modeBtn) {
      modeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (window.SiteMode) {
          window.SiteMode.toggle();
        }
      });
    }

    // --- SECRET EASTER EGG UNLOCK ---
    function unlockEasterEgg(sourceMsg) {
      if (!state.animations) {
        update({ animations: true });
        if (window.showToast) {
          window.showToast(sourceMsg || '🎉 Secret found! Kodi, Nodi & mascot settings unlocked! 🍢', '🐻');
        }
        if (window.SoundFX && window.SoundFX.kodiJump) {
          window.SoundFX.kodiJump();
        }
      } else {
        if (window.showToast) {
          window.showToast('Kodi & Nodi are roasting marshmallows! 🍢', '🐻');
        }
      }
    }
    window.unlockMascotEasterEgg = unlockEasterEgg;

    // Secret 1: Click the brand avatar in the header
    const avatars = document.querySelectorAll('.brand-icon, #secretMascotAvatar');
    avatars.forEach((av) => {
      av.classList.add('secret-trigger');
      av.setAttribute('title', 'Secret: tap to discover Kodi! 🐾');
      av.addEventListener('click', (e) => {
        if (!state.animations) {
          e.preventDefault();
          e.stopPropagation();
          unlockEasterEgg('🎉 You found Kodi! Mascot animations & settings unlocked! 🍢');
        }
      });
    });

    // Secret 2: Subtle paw in footer
    const footerTriggers = document.querySelectorAll('#secretFooterPaw, .secret-paw-trigger');
    footerTriggers.forEach((b) => {
      b.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        unlockEasterEgg('🎉 Campfire secret found! Kodi & Nodi are active! 🍢');
      });
    });

    // Secret 3: Green window dot in code showcase
    const greenDots = document.querySelectorAll('.window-dots i:last-child, #secretWindowDot');
    greenDots.forEach((dot) => {
      dot.classList.add('secret-dot');
      dot.setAttribute('title', 'Campfire dot');
      dot.addEventListener('click', (e) => {
        e.stopPropagation();
        unlockEasterEgg('💻 Terminal secret! Kodi Bear unlocked! 🍢');
      });
    });

    // Secret 4: Keyboard secret - typing "kodi" or "bear"
    let keyBuffer = '';
    window.addEventListener('keydown', (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (typeof e.key === 'string' && e.key.length === 1) {
        keyBuffer = (keyBuffer + e.key.toLowerCase()).slice(-8);
        if (keyBuffer.includes('kodi') || keyBuffer.includes('bear')) {
          keyBuffer = '';
          unlockEasterEgg('🎉 Keyword secret unlocked! Kodi & Nodi are here! 🍢');
        }
      }
    });

    // Nav Dark/Light mode toggle
    const navModeBtns = document.querySelectorAll('.nav-mode-btn, #navModeBtn');
    navModeBtns.forEach((b) => {
      b.addEventListener('click', () => {
        if (window.SiteMode) {
          window.SiteMode.toggle();
        }
      });
    });

    if (!btn || !panel) {
      syncPill();
      return;
    }

    const range = panel.querySelector('#msSpeed');
    const readout = panel.querySelector('#msSpeedValue');
    const presets = panel.querySelectorAll('[data-speed]');
    const jumpRange = panel.querySelector('#msJump');
    const jumpReadout = panel.querySelector('#msJumpValue');
    const jumpPresets = panel.querySelectorAll('[data-jump]');
    const toggles = {
      animations: panel.querySelector('[data-toggle="animations"]'),
      run: panel.querySelector('[data-toggle="run"]'),
      kodi: panel.querySelector('[data-toggle="kodi"]'),
      nodi: panel.querySelector('[data-toggle="nodi"]'),
    };
    const removeBoth = panel.querySelector('#msRemoveBoth');
    const reset = panel.querySelector('#msReset');

    function render() {
      applyBodyClasses();
      syncPill();
      if (range) {
        range.value = state.speed;
        readout.textContent = speedLabel(state.speed);
        range.style.setProperty('--fill', ((state.speed - 0.4) / 1.6 * 100) + '%');
      }
      presets.forEach((b) => {
        b.classList.toggle('active', Math.abs(parseFloat(b.dataset.speed) - state.speed) < 0.05);
      });
      Object.keys(toggles).forEach((k) => {
        if (toggles[k]) toggles[k].setAttribute('aria-checked', String(state[k]));
      });
      if (jumpRange) {
        jumpRange.value = state.jump;
        jumpReadout.textContent = speedLabel(state.jump);
        jumpRange.style.setProperty('--fill', ((state.jump - 0.5) / 2 * 100) + '%');
      }
      jumpPresets.forEach((b) => {
        b.classList.toggle('active', Math.abs(parseFloat(b.dataset.jump) - state.jump) < 0.05);
      });
      panel.classList.toggle('ms-anim-off', !state.animations);
      panel.classList.toggle('ms-run-off', !state.run);
      const bothGone = !state.kodi && !state.nodi;
      if (removeBoth) {
        removeBoth.textContent = bothGone ? 'Bring back both' : 'Remove both';
        removeBoth.classList.toggle('is-restore', bothGone);
      }
    }

    function update(patch) {
      Object.assign(state, patch);
      save();
      render();
    }

    function open() {
      panel.hidden = false;
      requestAnimationFrame(() => panel.classList.add('open'));
      btn.setAttribute('aria-expanded', 'true');
    }
    function close() {
      panel.classList.remove('open');
      btn.setAttribute('aria-expanded', 'false');
      setTimeout(() => { if (!panel.classList.contains('open')) panel.hidden = true; }, 220);
    }

    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      panel.classList.contains('open') ? close() : open();
    });
    panel.querySelector('#msClose').addEventListener('click', close);
    panel.addEventListener('click', (e) => e.stopPropagation());
    document.addEventListener('click', (e) => {
      if (panel.classList.contains('open')) close();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && panel.classList.contains('open')) { close(); btn.focus(); }
    });

    range.addEventListener('input', () => update({ speed: parseFloat(range.value) }));
    presets.forEach((b) => b.addEventListener('click', () => update({ speed: parseFloat(b.dataset.speed) })));
    jumpRange.addEventListener('input', () => update({ jump: parseFloat(jumpRange.value) }));
    jumpPresets.forEach((b) => b.addEventListener('click', () => update({ jump: parseFloat(b.dataset.jump) })));
    Object.keys(toggles).forEach((k) => {
      toggles[k].addEventListener('click', () => update({ [k]: !state[k] }));
    });
    removeBoth.addEventListener('click', () => {
      const bothGone = !state.kodi && !state.nodi;
      update({ kodi: bothGone, nodi: bothGone });
    });
    reset.addEventListener('click', () => update(Object.assign({}, DEFAULTS)));

    render();
  }

  document.addEventListener('DOMContentLoaded', init);
})();


// ============================================================
// KODI EXTRAS — foodie marshmallow chat + site theme picker
// ============================================================
(function () {
  'use strict';

  const PRO_THEMES = [
    { id: 'pro-light',   name: 'Stripe SaaS',     emoji: 'Pill Nav · Bento',       bg: '#f8fafc', bg2: '#ffffff', green: '#2563eb', blue: '#0f172a', purple: '#64748b', defaultMode: 'light' },
    { id: 'pro-minimal', name: 'Swiss Paper',     emoji: 'Zero Motion · Print CV', bg: '#faf8f5', bg2: '#ede9e0', green: '#15803d', blue: '#18181b', purple: '#57534e', defaultMode: 'light' },
    { id: 'pro-dark',    name: 'Linear Carbon',   emoji: '1px Grid · Minimal',     bg: '#09090b', bg2: '#141418', green: '#10b981', blue: '#fafafa', purple: '#71717a', defaultMode: 'dark' },
    { id: 'pro-adv',     name: 'Terminal CLI',    emoji: '0px Box · Mono Shell',   bg: '#050a07', bg2: '#0b140e', green: '#22c55e', blue: '#facc15', purple: '#4ade80', defaultMode: 'dark' }
  ];

  const CLASSIC_THEMES = [
    { id: 'midnight', name: 'Midnight Arcade', emoji: 'Full Mascots & FX', bg: '#080d19', bg2: '#0c1424', green: '#a1f4c2', blue: '#8eb5ff', purple: '#c0a5ff', defaultMode: 'dark' }
  ];

  const THEMES = PRO_THEMES.concat(CLASSIC_THEMES);

  const FOODIE = window.KodiFoodie;

  const DESC = {
    'pro-light':   'detached pill nav, centered hero, elevated squircle bento & spring motion',
    'pro-minimal': 'zero animations, Instrument Serif print CV & ruled ledger layout',
    'pro-dark':    'obsidian 1px seamless grid, stationary hover & monochrome clarity',
    'pro-adv':     '0px square terminal chrome, monospace everywhere & CLI prefixes',
    midnight:      'original interactive portfolio with Kodi, Nodi & ambient particles'
  };

  const root = document.documentElement;
  let current = 'midnight';
  try { current = localStorage.getItem('siteTheme') || 'midnight'; } catch (e) { /* ignore */ }
  if (!THEMES.some((t) => t.id === current)) current = 'midnight';

  function syncColors() {
    const cs = getComputedStyle(root);
    const get = (n) => cs.getPropertyValue(n).trim();
    const tc = window.ThemeColors;
    tc.green = get('--green') || tc.green;
    tc.blue = get('--blue') || tc.blue;
    tc.purple = get('--purple') || tc.purple;
    tc.greenRgb = get('--green-rgb') || tc.greenRgb;
    tc.blueRgb = get('--blue-rgb') || tc.blueRgb;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', get('--bg') || '#080d19');
  }

  let mode = 'dark';
  try { mode = localStorage.getItem('siteMode') === 'light' ? 'light' : 'dark'; } catch (e) { /* ignore */ }

  let fadeTimer = null;
  function fadeSwitch() {
    root.classList.add('theme-fade');
    clearTimeout(fadeTimer);
    fadeTimer = setTimeout(() => root.classList.remove('theme-fade'), 750);
  }

  function setMode(next, animate) {
    if (animate) fadeSwitch();
    mode = next;
    root.setAttribute('data-mode', mode);
    try { localStorage.setItem('siteMode', mode); } catch (e) { /* ignore */ }
    syncColors();
    document.dispatchEvent(new Event('theme:change'));
    return mode;
  }

  window.SiteMode = {
    get mode() { return mode; },
    toggle() { return setMode(mode === 'light' ? 'dark' : 'light', true); }
  };

  function setTheme(id, animate, syncDefaultMode) {
    if (animate) {
      root.classList.add('theme-fade');
      clearTimeout(fadeTimer);
      fadeTimer = setTimeout(() => root.classList.remove('theme-fade'), 750);
    }
    current = id;
    root.setAttribute('data-theme', id);
    try { localStorage.setItem('siteTheme', id); } catch (e) { /* ignore */ }
    if (syncDefaultMode) {
      const meta = THEMES.find((t) => t.id === id);
      if (meta && meta.defaultMode && meta.defaultMode !== mode) {
        mode = meta.defaultMode;
        root.setAttribute('data-mode', mode);
        try { localStorage.setItem('siteMode', mode); } catch (e) { /* ignore */ }
      }
    }
    syncColors();
    document.dispatchEvent(new Event('theme:change'));
  }

  function init() {
    setTheme(current, false);
    setMode(mode, false);

    // Each click on Kodi steps to the next theme and returns his message; works on every page
    let onThemeChange = null;
    window.kodiCycleTheme = function () {
      const i = (THEMES.findIndex((t) => t.id === current) + 1) % THEMES.length;
      const t = THEMES[i];
      setTheme(t.id, true, true);
      if (onThemeChange) onThemeChange();
      return 'Theme ' + (i + 1) + '/' + THEMES.length + ' · ' + t.name + ' · ' + DESC[t.id];
    };

    // Marshmallow: tap for a random foodie message
    const marsh = document.querySelector('.kb-marsh');
    if (marsh) {
      let last = -1;
      marsh.addEventListener('click', (e) => {
        e.stopPropagation();
        let i;
        do { i = Math.floor(Math.random() * FOODIE.length); } while (i === last && FOODIE.length > 1);
        last = i;
        marsh.classList.remove('jiggle');
        void marsh.getBoundingClientRect();
        marsh.classList.add('jiggle');
        if (window.kodiSay) window.kodiSay(FOODIE[i]);
      });
    }

    // Theme picker
    const btn = document.getElementById('kbThemeBtn');
    const panel = document.getElementById('kbThemePanel');
    const grid = document.getElementById('kbThemeGrid');
    if (!btn || !panel || !grid) return;

    const renderThemeBtn = (t) => (
      '<button class="kb-theme-opt" type="button" data-theme-id="' + t.id + '" aria-pressed="false">' +
        '<span class="kb-swatch" style="background:linear-gradient(145deg,' + t.bg2 + ',' + t.bg + ')">' +
          '<i style="background:' + t.green + '"></i><i style="background:' + t.blue + '"></i><i style="background:' + t.purple + '"></i>' +
        '</span>' +
        '<span class="kb-theme-name">' + t.name + '<small>' + t.emoji + '</small></span>' +
      '</button>'
    );

    grid.innerHTML =
      '<div class="kb-theme-sec">FULL SITE ARCHITECTURES</div>' +
      '<div class="kb-theme-subgrid">' + PRO_THEMES.map(renderThemeBtn).join('') + '</div>' +
      '<div class="kb-theme-sec">ORIGINAL INTERACTIVE</div>' +
      '<div class="kb-theme-subgrid" style="grid-template-columns:1fr">' + CLASSIC_THEMES.map(renderThemeBtn).join('') + '</div>' +
      '<div class="kb-mode-bar">' +
        '<span>Appearance</span>' +
        '<div class="kb-mode-pills">' +
          '<button type="button" class="kb-mode-pill" data-mode-pick="light">☀️ Light</button>' +
          '<button type="button" class="kb-mode-pill" data-mode-pick="dark">🌙 Dark</button>' +
        '</div>' +
      '</div>';

    function markActive() {
      grid.querySelectorAll('.kb-theme-opt').forEach((b) => {
        b.setAttribute('aria-pressed', String(b.dataset.themeId === current));
      });
      grid.querySelectorAll('.kb-mode-pill').forEach((m) => {
        m.classList.toggle('active', m.dataset.modePick === mode);
      });
    }
    markActive();
    document.addEventListener('theme:change', markActive);

    const box = document.getElementById('cornerBear');
    const cornerBubble = document.getElementById('cornerBearBubble');
    let leaveTimer = null;

    // While Kodi is hovered, touched or showing themes, the chase waits for him
    function setBusy(on) { document.body.classList.toggle('kodi-busy', on); }
    function releaseBusy(delay) {
      clearTimeout(leaveTimer);
      leaveTimer = setTimeout(() => {
        if (!panel.classList.contains('open')) setBusy(false);
      }, delay);
    }
    if (box) {
      box.addEventListener('mouseenter', () => { clearTimeout(leaveTimer); setBusy(true); });
      box.addEventListener('mouseleave', () => releaseBusy(700));
      box.addEventListener('focusin', () => { clearTimeout(leaveTimer); setBusy(true); });
      box.addEventListener('focusout', () => releaseBusy(700));
      box.addEventListener('touchstart', () => { clearTimeout(leaveTimer); setBusy(true); releaseBusy(5000); }, { passive: true });
    }

    function open() {
      panel.hidden = false;
      requestAnimationFrame(() => panel.classList.add('open'));
      btn.setAttribute('aria-expanded', 'true');
      if (box) box.classList.add('peek-active');
      if (cornerBubble) cornerBubble.classList.remove('bubble-visible');
      clearTimeout(leaveTimer);
      setBusy(true);
    }
    function close() {
      panel.classList.remove('open');
      btn.setAttribute('aria-expanded', 'false');
      if (box) box.classList.remove('peek-active');
      setTimeout(() => { if (!panel.classList.contains('open')) panel.hidden = true; }, 240);
      releaseBusy(900);
    }
    function toggle() { panel.classList.contains('open') ? close() : open(); }
    window.kodiToggleThemes = toggle;

    onThemeChange = markActive;

    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      toggle();
    });
    panel.addEventListener('click', (e) => e.stopPropagation());
    document.addEventListener('click', () => { if (panel.classList.contains('open')) close(); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && panel.classList.contains('open')) { close(); btn.focus(); }
    });

    grid.addEventListener('click', (e) => {
      const mBtn = e.target.closest('.kb-mode-pill');
      if (mBtn) {
        const nextMode = mBtn.dataset.modePick;
        if (nextMode && nextMode !== mode) setMode(nextMode, true);
        markActive();
        return;
      }
      const opt = e.target.closest('.kb-theme-opt');
      if (!opt) return;
      const id = opt.dataset.themeId;
      setTheme(id, true, true);
      markActive();
      const meta = THEMES.find((t) => t.id === id);
      if (window.showToast && meta) window.showToast(meta.name + ' · ' + meta.emoji, '🎨');
    });
  }

  document.addEventListener('DOMContentLoaded', init);
})();


// ============================================================
// HANGING CORD — fixed at the top only, loose under gravity, bead at the end.
// Tap = it swings. Tap Nodi = he jumps on, dark/light flips, he climbs up and away.
// ============================================================
(function () {
  'use strict';

  const N = 20;              // points along the cord
  let W = 150;               // canvas width in px (grows on wide screens)

  const LEAP_SVG = `
<svg class="cl-leap" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <radialGradient id="nLeapFur" cx="40%" cy="30%" r="72%">
      <stop offset="0%" stop-color="#DDA262"/>
      <stop offset="60%" stop-color="#C48242"/>
      <stop offset="100%" stop-color="#B06F32"/>
    </radialGradient>
    <radialGradient id="nLeapHead" cx="38%" cy="30%" r="70%">
      <stop offset="0%" stop-color="#E2A86A"/>
      <stop offset="62%" stop-color="#C98644"/>
      <stop offset="100%" stop-color="#B57436"/>
    </radialGradient>
    <radialGradient id="nLeapCream" cx="40%" cy="35%" r="72%">
      <stop offset="0%" stop-color="#FFF8EA"/>
      <stop offset="70%" stop-color="#F2D6AA"/>
      <stop offset="100%" stop-color="#E8C692"/>
    </radialGradient>
    <linearGradient id="nLeapEar" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#F7BA9F"/>
      <stop offset="100%" stop-color="#EA9882"/>
    </linearGradient>
  </defs>
  <!-- Subtle golden wind-streak trails behind bounding leap -->
  <g class="cl-speedlines" stroke="#FFCE6B" stroke-linecap="round">
    <path d="M4 58 Q12 56 20 55" stroke-width="1.8" opacity="0.65"/>
    <path d="M2 68 Q10 67 17 66" stroke-width="1.5" opacity="0.5"/>
    <path d="M8 78 Q15 76 21 75" stroke-width="1.2" opacity="0.4"/>
  </g>
  <!-- Far hind leg -->
  <g class="cl-legL" stroke-linecap="round" stroke-linejoin="round">
    <path d="M35 70 Q24 75 18 83 Q14 88 9 91" stroke="#4E2F15" stroke-width="8.4" fill="none"/>
    <path d="M35 70 Q24 75 18 83 Q14 88 9 91" stroke="#B06E34" stroke-width="6.2" fill="none"/>
    <ellipse cx="8" cy="92" rx="4.2" ry="3" transform="rotate(-28 8 92)" fill="#3A2616" stroke="#1D120A" stroke-width="0.9"/>
    <ellipse cx="8.2" cy="90.8" rx="1.7" ry="0.8" transform="rotate(-28 8.2 90.8)" fill="#8B6A4C" opacity="0.75"/>
  </g>
  <!-- Fluffy tail -->
  <path class="cl-tail" d="M24 63 C17 57 18 49 24 49 C28 49 30 56 27 63 Z" fill="#FFF8EC" stroke="#E2CFA6" stroke-width="1"/>
  <!-- Far reaching foreleg -->
  <g class="cl-armL" stroke-linecap="round" stroke-linejoin="round">
    <path d="M65 59 Q79 52 90 45 Q96 41 102 36" stroke="#4E2F15" stroke-width="8" fill="none"/>
    <path d="M65 59 Q79 52 90 45 Q96 41 102 36" stroke="#B87A3C" stroke-width="5.8" fill="none"/>
    <ellipse cx="103.5" cy="35" rx="4.2" ry="3" transform="rotate(-32 103.5 35)" fill="#3A2616" stroke="#1D120A" stroke-width="0.9"/>
  </g>
  <!-- Volumetric 3D-shaded leaping torso & neck -->
  <path d="M24 65 C24 53 39 47 54 51 C61 52 66 46 69 40 L80 46 C76 56 71 67 58 74 C44 81 25 77 24 65 Z" fill="url(#nLeapFur)" stroke="#4E2F15" stroke-width="1.15" stroke-linejoin="round"/>
  <path d="M35 72 C44 76 58 72 65 62 C67 58 67 54 63 54 C56 55 45 65 35 72 Z" fill="url(#nLeapCream)"/>
  <g fill="#FFF2DE" opacity="0.92">
    <ellipse cx="35" cy="57" rx="2.3" ry="1.7" transform="rotate(-14 35 57)"/>
    <ellipse cx="43" cy="54.5" rx="2.6" ry="1.9" transform="rotate(-12 43 54.5)"/>
    <ellipse cx="50.5" cy="57.5" rx="2" ry="1.5" transform="rotate(-10 50.5 57.5)"/>
    <circle cx="31" cy="63" r="1.5"/>
  </g>
  <!-- Near hind leg kicking back -->
  <g class="cl-legR" stroke-linecap="round" stroke-linejoin="round">
    <path d="M37 72 Q30 82 24 89 Q20 94 16 99" stroke="#4E2F15" stroke-width="8.8" fill="none"/>
    <path d="M37 72 Q30 82 24 89 Q20 94 16 99" stroke="#C98644" stroke-width="6.5" fill="none"/>
    <ellipse cx="14.8" cy="100.2" rx="4.4" ry="3.1" transform="rotate(-38 14.8 100.2)" fill="#3A2616" stroke="#1D120A" stroke-width="0.9"/>
    <ellipse cx="15.2" cy="98.9" rx="1.9" ry="0.8" transform="rotate(-38 15.2 98.9)" fill="#8B6A4C" opacity="0.75"/>
  </g>
  <!-- Near foreleg reaching forward with cream wrist -->
  <g class="cl-armR" stroke-linecap="round" stroke-linejoin="round">
    <path d="M63 64 Q78 62 91 57 Q99 53 106 48" stroke="#4E2F15" stroke-width="8.4" fill="none"/>
    <path d="M63 64 Q78 62 91 57 Q99 53 106 48" stroke="#C98644" stroke-width="6.1" fill="none"/>
    <ellipse cx="100.5" cy="51.2" rx="2.7" ry="3.1" transform="rotate(-24 100.5 51.2)" fill="#F2D6AA"/>
    <ellipse cx="107.5" cy="47.2" rx="4.4" ry="3.1" transform="rotate(-22 107.5 47.2)" fill="#3A2616" stroke="#1D120A" stroke-width="0.9"/>
    <ellipse cx="107.4" cy="46" rx="1.8" ry="0.8" transform="rotate(-22 107.4 46)" fill="#8B6A4C" opacity="0.75"/>
  </g>
  <!-- Head matched identically to corner Nodi (big cranium, #D9B27C antlers, glossy big eyes) -->
  <g class="cl-leap-head">
    <g stroke="#D9B27C" stroke-width="2.3" stroke-linecap="round" fill="none">
      <path d="M68 23 C65 16 61 12 57 10 M66 17 C62 16 60 14 59 12"/>
      <path d="M84 22 C86 15 90 11 94 9 M86 16 C90 15 92 13 93 11"/>
    </g>
    <g class="cl-leap-ear-b">
      <ellipse cx="90" cy="27" rx="5.2" ry="9" transform="rotate(28 90 27)" fill="#A56030" stroke="#4E2F15" stroke-width="1"/>
      <ellipse cx="89.6" cy="27.3" rx="2.8" ry="5.8" transform="rotate(28 89.6 27.3)" fill="url(#nLeapEar)"/>
    </g>
    <g class="cl-leap-ear-f">
      <ellipse cx="60" cy="29" rx="6.2" ry="10.8" transform="rotate(-42 60 29)" fill="#B06E34" stroke="#4E2F15" stroke-width="1.1"/>
      <ellipse cx="60.5" cy="29.5" rx="3.4" ry="7" transform="rotate(-42 60.5 29.5)" fill="url(#nLeapEar)"/>
    </g>
    <ellipse cx="76" cy="39" rx="20.5" ry="18" fill="url(#nLeapHead)" stroke="#4E2F15" stroke-width="1.15"/>
    <ellipse cx="74" cy="31" rx="13" ry="7.5" fill="#E6B274" opacity="0.45"/>
    <g fill="#FFF2DE" opacity="0.92">
      <circle cx="69" cy="25" r="1.5"/>
      <circle cx="75.5" cy="22.8" r="1.7"/>
      <circle cx="82" cy="25.2" r="1.5"/>
    </g>
    <!-- Wide soft cream muzzle matching peeking Nodi -->
    <ellipse cx="91" cy="44.5" rx="10.8" ry="8" fill="url(#nLeapCream)" stroke="#4E2F15" stroke-width="0.95"/>
    <ellipse cx="99.2" cy="42" rx="3.8" ry="2.9" fill="#2A1A10"/>
    <ellipse cx="98.1" cy="40.9" rx="1.3" ry="0.75" fill="#fff" opacity="0.85"/>
    <path d="M86 47.2 Q92 50.8 97.5 46.8" stroke="#2A1A10" stroke-width="1.3" stroke-linecap="round" fill="none"/>
    <ellipse cx="92.2" cy="49.5" rx="2.1" ry="1.2" fill="#FF6B81"/>
    <ellipse cx="81" cy="43.8" rx="3.4" ry="2" fill="#F28B82" opacity="0.55"/>
    <!-- Big glossy corner-Nodi eyes -->
    <ellipse cx="87.5" cy="35" rx="3.9" ry="4.7" fill="#1B1410"/>
    <circle cx="86.3" cy="33.2" r="1.6" fill="#fff"/>
    <circle cx="88.8" cy="36.8" r="0.7" fill="#fff"/>
  </g>
</svg>`;

  const CLIMBER_SVG = `
<svg class="cl-climb" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <radialGradient id="nClimbFur" cx="38%" cy="30%" r="72%">
      <stop offset="0%" stop-color="#DDA262"/>
      <stop offset="60%" stop-color="#C48242"/>
      <stop offset="100%" stop-color="#B06F32"/>
    </radialGradient>
    <radialGradient id="nClimbHead" cx="36%" cy="28%" r="70%">
      <stop offset="0%" stop-color="#E2A86A"/>
      <stop offset="62%" stop-color="#C98644"/>
      <stop offset="100%" stop-color="#B57436"/>
    </radialGradient>
    <radialGradient id="nClimbCream" cx="42%" cy="35%" r="72%">
      <stop offset="0%" stop-color="#FFF8EA"/>
      <stop offset="70%" stop-color="#F2D6AA"/>
      <stop offset="100%" stop-color="#E8C692"/>
    </radialGradient>
    <linearGradient id="nClimbEar" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#F7BA9F"/>
      <stop offset="100%" stop-color="#EA9882"/>
    </linearGradient>
  </defs>

  <!-- VIEW 1: 3/4 SIDE CLIMBING POSE (left 3/4 at 0°, mirrored to right 3/4 at 180°) -->
  <g class="cl-view cl-view-side">
    <g class="cl-armL" stroke-linecap="round" stroke-linejoin="round">
      <path d="M47 56 Q55 38 60 20" stroke="#4E2F15" stroke-width="8.2" fill="none"/>
      <path d="M47 56 Q55 38 60 20" stroke="#B06E34" stroke-width="6" fill="none"/>
      <ellipse cx="60.5" cy="18.5" rx="4.2" ry="3.4" transform="rotate(14 60.5 18.5)" fill="#3A2616" stroke="#1D120A" stroke-width="0.9"/>
      <ellipse cx="60" cy="17.2" rx="1.6" ry="0.8" transform="rotate(14 60 17.2)" fill="#8B6A4C" opacity="0.75"/>
    </g>
    <g class="cl-legL" stroke-linecap="round" stroke-linejoin="round">
      <path d="M44 79 Q56 83 60 94" stroke="#4E2F15" stroke-width="8.4" fill="none"/>
      <path d="M44 79 Q56 83 60 94" stroke="#B06E34" stroke-width="6.2" fill="none"/>
      <ellipse cx="60.5" cy="95.5" rx="4.3" ry="3.2" transform="rotate(-12 60.5 95.5)" fill="#3A2616" stroke="#1D120A" stroke-width="0.9"/>
    </g>
    <path class="cl-tail" d="M28 76 C21 74 19 65 25 64 C29 63 32 69 30 76 Z" fill="#FFF8EC" stroke="#E2CFA6" stroke-width="1"/>
    <path d="M29 68 C27 54 36 47 47 50 C54 52 58 60 56 72 C54 83 40 89 32 81 C29 78 29 73 29 68 Z" fill="url(#nClimbFur)" stroke="#4E2F15" stroke-width="1.15" stroke-linejoin="round"/>
    <path d="M45 52 C52 55 55 64 53 74 C51 81 45 82 41 78 C43 69 43 59 45 52 Z" fill="url(#nClimbCream)"/>
    <g fill="#FFF2DE" opacity="0.92">
      <ellipse cx="35" cy="60" rx="2.2" ry="1.7" transform="rotate(-18 35 60)"/>
      <ellipse cx="33" cy="68" rx="2" ry="1.5" transform="rotate(-12 33 68)"/>
      <ellipse cx="38" cy="74" rx="1.8" ry="1.4"/>
      <circle cx="40" cy="56" r="1.4"/>
    </g>
    <!-- Head matching exact corner/leap Nodi cranium, #D9B27C antlers & big glossy eye -->
    <g class="cl-head-group">
      <g stroke="#D9B27C" stroke-width="2.3" stroke-linecap="round" fill="none">
        <path d="M47 18 C48 11 51 7 55 5 M49 12 C52 11 54 9 55 7"/>
        <path d="M34 21 C31 14 27 10 22 9 M31 15 C27 15 25 13 24 11"/>
      </g>
      <g class="cl-earR">
        <ellipse cx="53" cy="21" rx="4.8" ry="8.4" transform="rotate(18 53 21)" fill="#A56030" stroke="#4E2F15" stroke-width="1"/>
        <ellipse cx="52.8" cy="21.4" rx="2.5" ry="5.3" transform="rotate(18 52.8 21.4)" fill="url(#nClimbEar)"/>
      </g>
      <ellipse cx="44" cy="36" rx="19.8" ry="17.5" transform="rotate(-10 44 36)" fill="url(#nClimbHead)" stroke="#4E2F15" stroke-width="1.15"/>
      <ellipse cx="40" cy="29" rx="12" ry="6.8" transform="rotate(-14 40 29)" fill="#E6B274" opacity="0.45"/>
      <g fill="#FFF2DE" opacity="0.92">
        <circle cx="35" cy="25" r="1.5"/>
        <circle cx="41" cy="23.2" r="1.7"/>
        <circle cx="47" cy="25.5" r="1.4"/>
      </g>
      <g class="cl-earL">
        <ellipse cx="28" cy="30" rx="6" ry="10.4" transform="rotate(-44 28 30)" fill="#B06E34" stroke="#4E2F15" stroke-width="1.1"/>
        <ellipse cx="28.5" cy="30.5" rx="3.2" ry="6.6" transform="rotate(-44 28.5 30.5)" fill="url(#nClimbEar)"/>
      </g>
      <ellipse cx="58" cy="35" rx="10.2" ry="7.6" transform="rotate(-12 58 35)" fill="url(#nClimbCream)" stroke="#4E2F15" stroke-width="0.95"/>
      <ellipse cx="65.6" cy="31.5" rx="3.6" ry="2.7" transform="rotate(-12 65.6 31.5)" fill="#2A1A10"/>
      <ellipse cx="64.6" cy="30.5" rx="1.25" ry="0.7" fill="#fff" opacity="0.85"/>
      <path d="M54.5 37.8 Q60 40.8 64.8 36.8" stroke="#2A1A10" stroke-width="1.3" stroke-linecap="round" fill="none"/>
      <ellipse cx="60" cy="40" rx="2" ry="1.15" fill="#FF6B81"/>
      <ellipse cx="49" cy="38.5" rx="3.4" ry="2" fill="#F28B82" opacity="0.56"/>
      <ellipse cx="53.5" cy="29.5" rx="3.7" ry="4.5" transform="rotate(-8 53.5 29.5)" fill="#1B1410"/>
      <circle cx="52.4" cy="27.8" r="1.55" fill="#fff"/>
      <circle cx="54.8" cy="31.2" r="0.68" fill="#fff"/>
    </g>
    <g class="cl-legR" stroke-linecap="round" stroke-linejoin="round">
      <path d="M37 77 Q47 76 55 82 Q58 85 60 88" stroke="#4E2F15" stroke-width="8.8" fill="none"/>
      <path d="M37 77 Q47 76 55 82 Q58 85 60 88" stroke="#C98644" stroke-width="6.5" fill="none"/>
      <ellipse cx="60" cy="89" rx="4.4" ry="3.2" transform="rotate(14 60 89)" fill="#3A2616" stroke="#1D120A" stroke-width="0.9"/>
      <ellipse cx="59.4" cy="87.8" rx="1.8" ry="0.8" transform="rotate(14 59.4 87.8)" fill="#8B6A4C" opacity="0.75"/>
    </g>
    <g class="cl-armR" stroke-linecap="round" stroke-linejoin="round">
      <path d="M41 58 Q46 47 54 38 Q57 34 60 31" stroke="#4E2F15" stroke-width="8.5" fill="none"/>
      <path d="M41 58 Q46 47 54 38 Q57 34 60 31" stroke="#C98644" stroke-width="6.2" fill="none"/>
      <ellipse cx="57.4" cy="34.5" rx="2.6" ry="3" transform="rotate(35 57.4 34.5)" fill="#F2D6AA"/>
      <ellipse cx="60.4" cy="30.5" rx="4.4" ry="3.4" transform="rotate(24 60.4 30.5)" fill="#3A2616" stroke="#1D120A" stroke-width="0.9"/>
      <ellipse cx="59.8" cy="29.3" rx="1.8" ry="0.8" transform="rotate(24 59.8 29.3)" fill="#8B6A4C" opacity="0.75"/>
    </g>
  </g>

  <!-- VIEW 2: TRUE 3D FRONT VIEW (90° during 360° spin around the cord!) -->
  <g class="cl-view cl-view-front">
    <!-- Hind legs wrapping forward toward camera around cord -->
    <g stroke-linecap="round" stroke-linejoin="round">
      <path d="M49 78 Q42 87 52 93" stroke="#4E2F15" stroke-width="8.6" fill="none"/>
      <path d="M49 78 Q42 87 52 93" stroke="#B87A3C" stroke-width="6.3" fill="none"/>
      <ellipse cx="53.5" cy="94" rx="4.4" ry="3.2" fill="#3A2616" stroke="#1D120A" stroke-width="0.9"/>
      <path d="M71 78 Q78 87 68 93" stroke="#4E2F15" stroke-width="8.6" fill="none"/>
      <path d="M71 78 Q78 87 68 93" stroke="#C98644" stroke-width="6.3" fill="none"/>
      <ellipse cx="66.5" cy="94" rx="4.4" ry="3.2" fill="#3A2616" stroke="#1D120A" stroke-width="0.9"/>
    </g>
    <!-- Fluffy round 3D torso & cream chest -->
    <ellipse cx="60" cy="68" rx="17" ry="18" fill="url(#nClimbFur)" stroke="#4E2F15" stroke-width="1.15"/>
    <ellipse cx="60" cy="67" rx="10.5" ry="13.5" fill="url(#nClimbCream)"/>
    <!-- Front paws hugging cord cleanly right down the middle -->
    <g stroke-linecap="round" stroke-linejoin="round">
      <path d="M45 58 Q48 44 58 34" stroke="#4E2F15" stroke-width="8.4" fill="none"/>
      <path d="M45 58 Q48 44 58 34" stroke="#B87A3C" stroke-width="6.1" fill="none"/>
      <ellipse cx="59" cy="33" rx="4.3" ry="3.4" fill="#3A2616" stroke="#1D120A" stroke-width="0.9"/>
      <path d="M75 58 Q72 44 62 24" stroke="#4E2F15" stroke-width="8.4" fill="none"/>
      <path d="M75 58 Q72 44 62 24" stroke="#C98644" stroke-width="6.1" fill="none"/>
      <ellipse cx="61" cy="23" rx="4.3" ry="3.4" fill="#3A2616" stroke="#1D120A" stroke-width="0.9"/>
    </g>
    <!-- Symmetric 3D Front Head -->
    <g stroke="#D9B27C" stroke-width="2.3" stroke-linecap="round" fill="none">
      <path d="M51 18 C48 11 44 7 40 6 M48 13 L43 12"/>
      <path d="M69 18 C72 11 76 7 80 6 M72 13 L77 12"/>
    </g>
    <ellipse cx="40.5" cy="29" rx="5.8" ry="10.2" transform="rotate(-38 40.5 29)" fill="#B06E34" stroke="#4E2F15" stroke-width="1.1"/>
    <ellipse cx="41" cy="29.4" rx="3.1" ry="6.4" transform="rotate(-38 41 29.4)" fill="url(#nClimbEar)"/>
    <ellipse cx="79.5" cy="29" rx="5.8" ry="10.2" transform="rotate(38 79.5 29)" fill="#B06E34" stroke="#4E2F15" stroke-width="1.1"/>
    <ellipse cx="79" cy="29.4" rx="3.1" ry="6.4" transform="rotate(38 79 29.4)" fill="url(#nClimbEar)"/>
    <ellipse cx="60" cy="36" rx="20" ry="17.5" fill="url(#nClimbHead)" stroke="#4E2F15" stroke-width="1.15"/>
    <ellipse cx="60" cy="28" rx="12" ry="6.2" fill="#E6B274" opacity="0.45"/>
    <g fill="#FFF2DE" opacity="0.92">
      <circle cx="53" cy="24" r="1.4"/><circle cx="60" cy="22" r="1.7"/><circle cx="67" cy="24" r="1.4"/>
    </g>
    <ellipse cx="60" cy="41.5" rx="10.5" ry="7.4" fill="url(#nClimbCream)" stroke="#4E2F15" stroke-width="0.95"/>
    <ellipse cx="60" cy="38.5" rx="3.7" ry="2.6" fill="#2A1A10"/>
    <ellipse cx="59" cy="37.5" rx="1.25" ry="0.65" fill="#fff" opacity="0.85"/>
    <path d="M55 43.2 Q60 47 65 43.2" stroke="#2A1A10" stroke-width="1.3" stroke-linecap="round" fill="none"/>
    <ellipse cx="60" cy="46.2" rx="2.1" ry="1.2" fill="#FF6B81"/>
    <ellipse cx="48.5" cy="38.5" rx="3.2" ry="1.8" fill="#F28B82" opacity="0.55"/>
    <ellipse cx="71.5" cy="38.5" rx="3.2" ry="1.8" fill="#F28B82" opacity="0.55"/>
    <!-- Two bright shiny eyes facing camera -->
    <ellipse cx="51.5" cy="31.5" rx="3.7" ry="4.5" fill="#1B1410"/>
    <circle cx="50.4" cy="29.8" r="1.5" fill="#fff"/><circle cx="52.6" cy="33.1" r="0.65" fill="#fff"/>
    <ellipse cx="68.5" cy="31.5" rx="3.7" ry="4.5" fill="#1B1410"/>
    <circle cx="67.4" cy="29.8" r="1.5" fill="#fff"/><circle cx="69.6" cy="33.1" r="0.65" fill="#fff"/>
  </g>

  <!-- VIEW 3: TRUE 3D BACK VIEW (270° during 360° spin behind the cord!) -->
  <g class="cl-view cl-view-back">
    <g stroke-linecap="round" stroke-linejoin="round">
      <path d="M50 78 Q44 87 54 93" stroke="#4E2F15" stroke-width="8.4" fill="none"/>
      <path d="M50 78 Q44 87 54 93" stroke="#B87A3C" stroke-width="6.1" fill="none"/>
      <ellipse cx="55" cy="94" rx="4.2" ry="3" fill="#3A2616"/>
      <path d="M70 78 Q76 87 66 93" stroke="#4E2F15" stroke-width="8.4" fill="none"/>
      <path d="M70 78 Q76 87 66 93" stroke="#C98644" stroke-width="6.1" fill="none"/>
      <ellipse cx="65" cy="94" rx="4.2" ry="3" fill="#3A2616"/>
      <path d="M46 56 Q48 40 58 30" stroke="#4E2F15" stroke-width="8.2" fill="none"/>
      <path d="M46 56 Q48 40 58 30" stroke="#B87A3C" stroke-width="6" fill="none"/>
      <path d="M74 56 Q72 40 62 22" stroke="#4E2F15" stroke-width="8.2" fill="none"/>
      <path d="M74 56 Q72 40 62 22" stroke="#C98644" stroke-width="6" fill="none"/>
    </g>
    <ellipse cx="60" cy="67" rx="16.5" ry="17.5" fill="url(#nClimbFur)" stroke="#4E2F15" stroke-width="1.15"/>
    <g fill="#FFF2DE" opacity="0.9">
      <circle cx="53" cy="59" r="1.8"/><circle cx="66" cy="58" r="1.6"/>
      <circle cx="60" cy="66" r="1.9"/><circle cx="54" cy="73" r="1.6"/><circle cx="67" cy="72" r="1.6"/>
    </g>
    <ellipse cx="60" cy="80" rx="5.4" ry="6.8" fill="#FFF8EC" stroke="#E2CFA6" stroke-width="1"/>
    <g stroke="#D9B27C" stroke-width="2.3" stroke-linecap="round" fill="none">
      <path d="M51 18 C48 11 44 7 40 6 M48 13 L43 12"/>
      <path d="M69 18 C72 11 76 7 80 6 M72 13 L77 12"/>
    </g>
    <ellipse cx="41" cy="30" rx="5.6" ry="9.8" transform="rotate(-34 41 30)" fill="#B06E34" stroke="#4E2F15" stroke-width="1.1"/>
    <ellipse cx="79" cy="30" rx="5.6" ry="9.8" transform="rotate(34 79 30)" fill="#B06E34" stroke="#4E2F15" stroke-width="1.1"/>
    <ellipse cx="60" cy="36" rx="19.5" ry="17" fill="url(#nClimbHead)" stroke="#4E2F15" stroke-width="1.15"/>
    <g fill="#FFF2DE" opacity="0.9">
      <circle cx="54" cy="30" r="1.6"/><circle cx="60" cy="27" r="1.8"/><circle cx="66" cy="30" r="1.6"/>
    </g>
  </g>
</svg>`;

  function init() {
    const rope = document.getElementById('pullRope');
    if (!rope) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const canvas = document.createElement('canvas');
    canvas.className = 'rope-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(canvas);
    const ctx = canvas.getContext('2d');

    let pts = [];
    let segLen = 10;
    let targetLength = 0;
    let targetSegLen = 10;
    let rolling = false;
    let rollT = 0;
    const ROLL_DURATION = 1.15;
    let isDragging = false;
    let dragPointIdx = N - 1;
    let dragX = 0, dragY = 0;
    let dragStartX = 0, dragStartY = 0;
    let pullOffset = 0;
    let hasMovedFar = false;
    let ax = 0, ay = 50;
    let canvasLeft = 0;
    let time = 0, last = 0, raf = null;
    let climber = null;

    function triggerRollDown() {
      rolling = true;
      rollT = 0;
      pts = [];
      for (let i = 0; i < N; i++) {
        const t = i / (N - 1);
        pts.push({ x: ax, y: ay + t * 4, px: ax, py: ay + t * 4 });
      }
      segLen = 4 / (N - 1);
      rope.style.setProperty('--rl', '4px');
    }

    function layout() {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const dpr = window.devicePixelRatio || 1;

      // Calculate anchor X (ax) safely in the right viewport margin
      // so the pull cord NEVER overlaps with the header, hamburger button, or desktop nav links!
      const menuToggle = document.querySelector('.menu-toggle');
      const isMobile = menuToggle && window.getComputedStyle(menuToggle).display !== 'none';

      let computedAx;
      if (isMobile) {
        // On mobile: cord hangs in the right margin outside the header
        computedAx = Math.min(vw - 12, Math.max(80, vw - 16));
      } else {
        // On desktop: cord hangs gracefully in the right margin
        computedAx = Math.min(vw - 24, Math.max(100, vw - 36));
      }

      const shiftX = pts.length > 0 ? (computedAx - ax) : 0;
      ax = computedAx;
      ay = 0; // Cord hangs cleanly from ceiling mount (y = 0)

      W = vw;
      canvas.style.width  = vw + 'px';
      canvas.style.height = vh + 'px';
      canvas.width  = Math.round(vw * dpr);
      canvas.height = Math.round(vh * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      canvasLeft = 0;

      // Cord spans from ceiling (0px) down to around mid-to-lower screen, clamped for small viewports
      targetLength = Math.max(120, Math.min(vh - 96, Math.round((vh - 110 - ay) * 0.68)));
      targetSegLen = targetLength / (N - 1);

      // Position Nodi on the opposite (left) edge, slightly below the rope's grab point
      // so clicking him launches a clean arc across the screen to catch the rope
      const nodiTop = Math.max(88, Math.min(vh - 90, Math.round(ay + targetLength * 0.68)));
      document.documentElement.style.setProperty('--nodi-top', nodiTop + 'px');
      document.documentElement.style.setProperty('--nodi-transform', 'translateY(-50%)');

      // Position the touch target DOM element to match ax exactly
      const ropeRightPx = Math.round(vw - ax - 22);
      rope.style.setProperty('--rope-right', ropeRightPx + 'px');
      rope.style.setProperty('--rl', targetLength.toFixed(1) + 'px');
      rope.style.setProperty('--tilt', '0deg');

      // If points already exist (window resized), smoothly align them to new ax and targetLength
      if (pts.length > 0) {
        for (let i = 0; i < pts.length; i++) {
          const t = i / (N - 1);
          pts[i].x = ax;
          pts[i].px = ax;
          pts[i].y = ay + targetLength * t;
          pts[i].py = pts[i].y;
        }
      }

      if (!rolling) {
        segLen = targetSegLen;
        if (pts.length === 0) {
          pts = [];
          for (let i = 0; i < N; i++) {
            const t = i / (N - 1);
            const x = ax + Math.sin(t * Math.PI * 2) * 2.5 * t;
            pts.push({ x, y: ay + targetLength * t, px: x, py: ay + targetLength * t });
          }
        }
      }
      draw();
    }

    function colors() {
      const light = document.documentElement.getAttribute('data-mode') === 'light';
      return light
        ? { rope: '#1b2437', twist: 'rgba(255,255,255,0.38)', shadow: 'rgba(20,30,60,0.28)', halo: 'rgba(255,255,255,0.0)' }
        : { rope: '#f4f7ff', twist: 'rgba(90,105,135,0.6)', shadow: 'rgba(0,0,0,0.5)', halo: 'rgba(255,255,255,0.18)' };
    }

    function step(dt) {
      time += dt;
      if (rolling) {
        rollT += dt;
        const u = Math.min(1, rollT / ROLL_DURATION);
        // Smooth cubic roll down: 1 - (1 - u)^3
        const ease = 1 - Math.pow(1 - u, 3);
        const curLen = Math.max(6, targetLength * ease);
        segLen = curLen / (N - 1);
        rope.style.setProperty('--rl', curLen.toFixed(1) + 'px');
        if (u >= 1) {
          rolling = false;
          segLen = targetSegLen;
          rope.style.setProperty('--rl', targetLength.toFixed(1) + 'px');
          pluck(N - 1, (Math.random() < 0.5 ? -1 : 1), 0.6);
        }
      }

      if (isDragging) {
        // Keep the rope inextensible (fixed segment length) while under tension.
        // Pulling down draws a small amount of slack (pullOffset) from the ceiling switch,
        // and the lower tail hangs naturally from the user's hand.
        for (let i = 1; i <= dragPointIdx; i++) {
          const t = i / dragPointIdx;
          pts[i].x = ax + (dragX - ax) * t;
          pts[i].y = ay + (dragY - ay) * t;
          pts[i].px = pts[i].x;
          pts[i].py = pts[i].y;
        }
        for (let i = dragPointIdx + 1; i < N; i++) {
          const stepsBelow = i - dragPointIdx;
          pts[i].x = dragX;
          pts[i].y = Math.min((window.innerHeight || 800) - 22, dragY + stepsBelow * targetSegLen);
          pts[i].px = pts[i].x;
          pts[i].py = pts[i].y;
        }
        pts[0].x = ax;
        pts[0].y = ay;
        return;
      }

      const gravity = 1250;
      for (let i = 1; i < N; i++) {
        const p = pts[i];
        const f = i / (N - 1);
        const vx = (p.x - p.px) * 0.965;
        const vy = (p.y - p.py) * 0.965;
        // a light breeze: stronger lower down, so the loose end drifts like a real cord
        const wind = (Math.sin(time * 1.05 + i * 0.45) * 16 + Math.sin(time * 0.37) * 12) * f;
        // the bead at the bottom has some weight
        const g = i >= N - 3 ? gravity * 1.6 : gravity;
        p.px = p.x;
        p.py = p.y;
        p.x += vx + wind * dt * dt;
        p.y += vy + g * dt * dt;
      }
      pts[0].x = ax; pts[0].y = ay;

      for (let it = 0; it < 16; it++) {
        for (let i = 0; i < N - 1; i++) {
          const a = pts[i], b = pts[i + 1];
          const dx = b.x - a.x, dy = b.y - a.y;
          const d = Math.hypot(dx, dy) || 0.0001;
          const diff = (d - segLen) / d;
          if (i === 0) {
            b.x -= dx * diff;
            b.y -= dy * diff;
          } else {
            a.x += dx * diff * 0.5;
            a.y += dy * diff * 0.5;
            b.x -= dx * diff * 0.5;
            b.y -= dy * diff * 0.5;
          }
        }
        pts[0].x = ax; pts[0].y = ay;
      }

      // Safeguard: clamp all physics points strictly inside the viewport boundaries
      // so the rope, halo, shadow, and bottom bead are NEVER cut off at the screen edges!
      const vhBound = window.innerHeight || 800;
      for (let i = 1; i < N; i++) {
        pts[i].x = Math.max(10, Math.min(W - 10, pts[i].x));
        pts[i].y = Math.max(ay, Math.min(vhBound - 22, pts[i].y));
      }
    }

    function tracePath(offsetX) {
      ctx.beginPath();
      ctx.moveTo(pts[0].x + offsetX, pts[0].y);
      for (let i = 1; i < N - 1; i++) {
        const mx = (pts[i].x + pts[i + 1].x) / 2 + offsetX;
        const my = (pts[i].y + pts[i + 1].y) / 2;
        ctx.quadraticCurveTo(pts[i].x + offsetX, pts[i].y, mx, my);
      }
      ctx.lineTo(pts[N - 1].x + offsetX, pts[N - 1].y);
    }

    function draw() {
      const col = colors();
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Ceiling fixture grommet
      ctx.save();
      ctx.fillStyle = col.shadow;
      ctx.fillRect(ax - 7, 0, 14, 3);
      ctx.fillStyle = col.rope;
      ctx.beginPath();
      ctx.ellipse(ax, 3, 5, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      tracePath(0);
      ctx.strokeStyle = col.halo;
      ctx.lineWidth = 7;
      ctx.setLineDash([]);
      ctx.stroke();

      tracePath(2);
      ctx.strokeStyle = col.shadow;
      ctx.lineWidth = 2.8;
      ctx.stroke();

      tracePath(0);
      ctx.strokeStyle = col.rope;
      ctx.lineWidth = 3.4;
      ctx.stroke();
      ctx.setLineDash([1.4, 2.4]);
      ctx.strokeStyle = col.twist;
      ctx.stroke();
      ctx.setLineDash([]);

      // Bead and tassel hang from the end of the last segment
      const e = pts[N - 1], p = pts[N - 2];
      const ang = Math.atan2(e.y - p.y, e.x - p.x);
      ctx.save();
      ctx.translate(e.x, e.y);
      ctx.rotate(ang - Math.PI / 2);
      ctx.strokeStyle = col.rope;
      ctx.lineWidth = 1.1;
      for (let s = -1; s <= 1; s++) {
        ctx.beginPath();
        ctx.moveTo(s * 1.2, 7);
        ctx.lineTo(s * 3.2, 15);
        ctx.stroke();
      }
      const g = ctx.createRadialGradient(-2, 1, 1, 0, 3, 8);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.35, col.rope);
      g.addColorStop(1, col.shadow);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(0, 3, 4.8, 6.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // ---- Nodi on the cord ----
    function pointAt(dist) {
      // dist measured up the cord from its bottom end; past the top it keeps going straight up
      let idx = (N - 1) - dist / segLen;
      if (idx <= 0) {
        return { x: pts[0].x, y: pts[0].y + idx * segLen, ang: 0 };
      }
      const i0 = Math.floor(idx), i1 = Math.min(N - 1, i0 + 1), f = idx - i0;
      const a = pts[i0], b = pts[i1];
      return {
        x: a.x + (b.x - a.x) * f,
        y: a.y + (b.y - a.y) * f,
        ang: Math.atan2(b.x - a.x, b.y - a.y) * -1
      };
    }

    function getGrabDist() {
      return Math.min(62, Math.max(32, Math.round(targetLength * 0.25)));
    }

    function spawnClSparks(x, y, count) {
      const icons = ['✨', '💛', '🌟', '🐾'];
      for (let i = 0; i < count; i++) {
        const sp = document.createElement('span');
        sp.className = 'cl-spark';
        sp.textContent = icons[i % icons.length];
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
        const dist = 22 + Math.random() * 24;
        sp.style.left = x.toFixed(1) + 'px';
        sp.style.top = y.toFixed(1) + 'px';
        sp.style.setProperty('--sx', (Math.cos(angle) * dist).toFixed(1) + 'px');
        sp.style.setProperty('--sy', (Math.sin(angle) * dist - 14).toFixed(1) + 'px');
        document.body.appendChild(sp);
        setTimeout(() => sp.remove(), 700);
      }
    }

    function kickCord(dir, gripIndex, power) {
      // Real Verlet velocity impulse: shoves the cord sideways with a traveling wave ripple
      const strength = power || 7.5;
      for (let i = 1; i < N; i++) {
        const f = i / (N - 1);
        const ripple = Math.sin((i - gripIndex) * 0.9) * Math.exp(-Math.abs(i - gripIndex) / 4.2);
        const dx = dir * strength * (0.52 * f + 0.78 * ripple);
        pts[i].x += dx;
        pts[i].px = pts[i].x - dx * 0.82;
        pts[i].y += 0.35 * Math.abs(ripple);
      }
    }

    function place(x, y, rotDeg, sx, sy) {
      const ox = (climber.w || 104) * 0.5;
      const oy = (climber.h || 104) * 0.46;
      climber.x = x;
      climber.y = y;
      climber.el.style.transform =
        'translate3d(' + (x - ox).toFixed(1) + 'px,' + (y - oy).toFixed(1) + 'px,0) rotate(' + rotDeg.toFixed(2) + 'deg) scale(' + sx.toFixed(3) + ',' + sy.toFixed(3) + ')';
    }

    const SPIN_CLIPS = [
      'Wheee! 3D 360° cord spin! 🦌✨',
      'Around the rope we go! 🌀✨'
    ];
    const HOP_CLIPS = [
      'Boing!! Big rope leap! 🦌🚀',
      'Hup! Jumping higher up! ⚡🐾'
    ];

    function setBubbleClip(el, msg) {
      const b = el.querySelector('.cl-bubble');
      if (!b) return;
      b.textContent = msg;
      b.classList.remove('on');
      void b.offsetWidth;
      b.classList.add('on');
    }

    const SPIN_DUR = 0.78;
    const HOP_DUR  = 0.58;

    function triggerClimbAct(e) {
      if (!climber || !climber.started) return;
      if (e) {
        e.stopPropagation();
        if (e.cancelable) e.preventDefault();
      }
      const el = climber.el;
      climber.actIdx++;
      const isSecondJump = (climber.actIdx % 2 === 0);

      // Clear any residual timers/classes cleanly
      clearTimeout(climber.actTimer);
      el.classList.remove('land', 'acting', 'act-spin', 'act-hop', 'hopping');
      el.dataset.view = 'side';
      el.style.zIndex = '';
      el.style.filter = '';

      if (isSecondJump && climber.phase !== 'flight') {
        // 2nd / 4th / 6th click: Little Big Jump up the cord + update bubble clip!
        climber.spinT = 0;
        climber.hopT = HOP_DUR;
        climber.hopApplied = 0;
        climber.hopLanded = false;
        climber.hopGoal = Math.min(72, Math.max(46, targetLength * 0.22));
        el.classList.add('acting', 'act-hop');
        const k = Math.max(1, Math.min(N - 1, Math.floor((N - 1) - climber.dist / segLen)));
        pluck(k, -1, 4.4);
        if (window.SoundFX && window.SoundFX.nodiJump) window.SoundFX.nodiJump();
        spawnClSparks(climber.x || targetLength, climber.y || 220, 6);
        setBubbleClip(el, HOP_CLIPS[Math.floor((climber.actIdx / 2 - 1)) % HOP_CLIPS.length]);
      } else {
        // 1st / 3rd / 5th click: Full volumetric 3D 360° turntable spin around the cord!
        climber.hopT = 0;
        climber.spinT = SPIN_DUR;
        el.classList.add('acting', 'act-spin');
        const k = Math.max(1, Math.min(N - 1, Math.floor((N - 1) - climber.dist / segLen)));
        pluck(k, 1, 4.2);
        if (window.SoundFX && window.SoundFX.nodiAct) window.SoundFX.nodiAct();
        spawnClSparks(climber.x || targetLength, climber.y || 220, 5);
        setBubbleClip(el, SPIN_CLIPS[Math.floor(climber.actIdx / 2) % SPIN_CLIPS.length]);
      }
    }

    const HOLD_DURATION = 0.40;

    function updateClimber(dt) {
      if (!climber) return;
      climber.t += dt;
      if (climber.t < 0) return;

      // ---- 1. flight: projectile arc across the screen with reach & seamless takeoff ----
      if (climber.phase === 'flight') {
        if (!climber.started) {
          climber.started = true;
          climber.el.dataset.view = 'side';
          climber.el.classList.add('show', 'flying');
          if (climber.onTakeoff) climber.onTakeoff();
          spawnClSparks(climber.from.x + 14, climber.from.y - 6, 4);
        }
        const grabDist = getGrabDist();
        const target = pointAt(grabDist);
        const dx = target.x - climber.from.x;
        const dy = target.y - climber.from.y;
        const T = climber.flightTime;
        const g = climber.gravity;
        const tt = Math.min(T, climber.t);
        const u = tt / T;
        // launch speed so gravity brings him cleanly onto the cord at time T
        const vy = (dy - 0.5 * g * T * T) / T;
        const x = climber.from.x + dx * u;
        const y = climber.from.y + vy * tt + 0.5 * g * tt * tt;
        const velY = vy + g * tt;
        const dir = Math.sign(dx) || 1;
        // smooth arc nose pitch: tilts upward on takeoff, levels into grab reach near impact
        const rot = dir * Math.max(-20, Math.min(20, velY * -0.022)) * (1 - u * 0.4);
        const speedStretch = 1 + Math.min(0.11, Math.abs(velY) / 5200);
        const launchSquash = tt < 0.06 ? 1 - (0.06 - tt) * 1.4 : 1;
        place(x, y, rot, (1 / speedStretch) * launchSquash, speedStretch / launchSquash);
        const tuck = Math.sin(Math.PI * Math.min(1, u * 1.12));
        climber.el.style.setProperty('--ay', (-2 - 7 * u).toFixed(2));
        climber.el.style.setProperty('--ly', (3 - 8 * tuck).toFixed(2));
        if (climber.t >= T) {
          climber.phase = 'hold';
          climber.t = 0;
          climber.dist = grabDist;
          climber.gripDir = dir;
          climber.el.classList.remove('flying');
          climber.el.classList.add('holding', 'land');
          const gripIdx = Math.max(1, Math.min(N - 1, Math.floor((N - 1) - grabDist / segLen)));
          kickCord(dir, gripIdx, 8.2);
          spawnClSparks(target.x - 10, target.y, 5);
          if (window.SoundFX && window.SoundFX.ropeGrab) window.SoundFX.ropeGrab();
          if (climber.onLand) climber.onLand();
        }
        return;
      }

      // ---- 2. hold: catches & clings onto the cord, shaking it as weight settles before climbing ----
      if (climber.phase === 'hold') {
        const p = pointAt(climber.dist);
        const settle = Math.sin(climber.t * 28) * Math.max(0, 1 - climber.t / 0.34) * 1.8;
        place(p.x, p.y + settle, p.ang * 0.85 * 57.2958, 1, 1);
        if (climber.t < 0.32) {
          const gripIdx = Math.max(1, Math.min(N - 1, Math.floor((N - 1) - climber.dist / segLen)));
          const trem = Math.sin(climber.t * 42) * (1 - climber.t / 0.32) * 0.95;
          pts[gripIdx].x += trem;
          pts[gripIdx].px = pts[gripIdx].x - trem * 0.6;
        }
        if (climber.t >= HOLD_DURATION && climber.spinT <= 0 && climber.hopT <= 0) {
          climber.phase = 'climb';
          climber.t = 0;
          climber.step = -1;
          climber.el.classList.remove('holding', 'land');
          climber.el.classList.add('climbing');
        }
        if (climber.spinT <= 0 && climber.hopT <= 0) return;
      }

      // ---- 3. climbing: hand over hand, with 3D 360° spin & 2nd-click big rope hop ----
      const ease = Math.min(1, climber.t / 0.55);
      const pulse = 0.38 + 0.62 * Math.abs(Math.sin(Math.PI * climber.t / 0.42));
      const baseSpeed = Math.max(118, Math.min(176, targetLength * 0.41));
      const speed = climber.phase === 'climb' ? baseSpeed * ease * pulse : 0;
      climber.dist += speed * dt;

      let extraX = 0;
      let extraY = Math.sin(climber.t * 14.9) * 1.4;
      let extraRot = 0;
      let sx = 1;
      let sy = 1;
      const svgEl = climber.el.querySelector('.cl-climb');

      // True volumetric 3D 360° turntable spin around the cord (zero paper thinning!)
      if (climber.spinT > 0) {
        climber.spinT = Math.max(0, climber.spinT - dt);
        const su = 1 - climber.spinT / SPIN_DUR;
        const theta = su * Math.PI * 2;
        const lift = -Math.sin(su * Math.PI) * 9;
        extraY += lift;

        let viewMode = 'side';
        let flipX = 1;
        let rotY = 0;
        let depthScale = 1;
        let zIdx = 1003;
        let dim = 1;

        if (su < 0.15) {
          const q = su / 0.15;
          viewMode = 'side';
          rotY = q * 24;
          depthScale = 1 + q * 0.06;
        } else if (su < 0.39) {
          const q = (su - 0.15) / 0.24;
          viewMode = 'front';
          rotY = -20 + q * 40;
          depthScale = 1.06 + Math.sin(q * Math.PI) * 0.07;
        } else if (su < 0.61) {
          const q = (su - 0.39) / 0.22;
          viewMode = 'side';
          flipX = -1;
          rotY = 22 - q * 44;
          depthScale = 1.0 - q * 0.06;
          zIdx = q > 0.6 ? 999 : 1003;
        } else if (su < 0.85) {
          const q = (su - 0.61) / 0.24;
          viewMode = 'back';
          rotY = -20 + q * 40;
          depthScale = 0.94 - Math.sin(q * Math.PI) * 0.06;
          zIdx = 999; // passes cleanly BEHIND the rope canvas (z-index 1000)!
          dim = 0.96;
        } else {
          const q = (su - 0.85) / 0.15;
          viewMode = 'side';
          rotY = -22 + q * 22;
          depthScale = 0.94 + q * 0.06;
        }

        climber.el.dataset.view = viewMode;
        climber.el.style.zIndex = String(zIdx);
        climber.el.style.filter = dim < 1 ? 'drop-shadow(0 3px 6px rgba(0,0,0,0.2)) brightness(' + dim + ')' : '';
        if (svgEl) {
          svgEl.style.transform = 'perspective(460px) rotateY(' + rotY.toFixed(1) + 'deg) scaleX(' + flipX + ')';
        }
        sx = depthScale;
        sy = depthScale;

        if (climber.spinT <= 0) {
          climber.el.dataset.view = 'side';
          climber.el.style.zIndex = '';
          climber.el.style.filter = '';
          if (svgEl) svgEl.style.transform = '';
          climber.el.classList.remove('acting', 'act-spin');
          if (climber.phase === 'hold') {
            climber.phase = 'climb';
            climber.t = 0;
            climber.el.classList.remove('holding', 'land');
            climber.el.classList.add('climbing');
          }
        }
      }

      // 2nd-click Little Big Jump up the rope!
      if (climber.hopT > 0) {
        climber.hopT = Math.max(0, climber.hopT - dt);
        const hu = 1 - climber.hopT / HOP_DUR;
        if (hu < 0.16) {
          // Coil crouch
          const c = hu / 0.16;
          sx = 1 + 0.09 * c;
          sy = 1 - 0.12 * c;
          extraY += 5 * c;
          climber.el.classList.remove('hopping');
        } else if (hu < 0.78) {
          // Soaring upward leap off the left side of the rope!
          const lu = (hu - 0.16) / 0.62;
          const easeOut = 1 - Math.pow(1 - lu, 2.2);
          const targetApplied = (climber.hopGoal || 60) * easeOut;
          climber.dist += (targetApplied - (climber.hopApplied || 0));
          climber.hopApplied = targetApplied;

          climber.el.classList.add('hopping');
          extraX = -Math.sin(lu * Math.PI) * 20;
          extraRot = -54 + lu * 22;
          const stretch = 1 + Math.sin(lu * Math.PI) * 0.08;
          sx = 1 / stretch;
          sy = stretch;
        } else {
          // Catch rope higher up with elastic squeeze & cord shake!
          const cu = (hu - 0.78) / 0.22;
          climber.el.classList.remove('hopping');
          if (!climber.hopLanded) {
            climber.hopLanded = true;
            const k = Math.max(1, Math.min(N - 1, Math.floor((N - 1) - climber.dist / segLen)));
            kickCord(1, k, 6.2);
            if (window.SoundFX && window.SoundFX.ropeGrab) window.SoundFX.ropeGrab();
            spawnClSparks((climber.x || targetLength) - 6, climber.y || 180, 5);
          }
          const bounce = Math.sin(cu * Math.PI);
          sx = 1 + 0.09 * bounce;
          sy = 1 - 0.1 * bounce;
        }

        if (climber.hopT <= 0) {
          climber.el.classList.remove('acting', 'act-hop', 'hopping');
          if (climber.phase === 'hold') {
            climber.phase = 'climb';
            climber.t = 0;
            climber.el.classList.remove('holding', 'land');
            climber.el.classList.add('climbing');
          }
        }
      }

      const p = pointAt(climber.dist);
      place(p.x + extraX, p.y + extraY, p.ang * 0.82 * 57.2958 + extraRot, sx, sy);
      if (climber.phase === 'climb' && climber.hopT <= 0 && Math.floor(climber.t / 0.21) !== climber.step) {
        climber.step = Math.floor(climber.t / 0.21);
        const k = Math.max(1, Math.min(N - 1, Math.floor((N - 1) - climber.dist / segLen)));
        const tug = (climber.step % 2 ? 1 : -1) * 1.15;
        pts[k].x += tug;
        pts[k].px = pts[k].x - tug * 0.65;
      }
      if (p.y < -105) {
        clearTimeout(climber.actTimer);
        climber.el.remove();
        const done = climber.onDone;
        climber = null;
        if (done) done();
      }
    }

    function frame(now) {
      const dt = Math.min(0.033, (now - last) / 1000 || 0.016);
      last = now;
      step(dt);
      updateClimber(dt);
      draw();
      raf = requestAnimationFrame(frame);
    }
    function start() {
      if (reduced || raf || document.body.classList.contains('mascots-off')) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
    function stop() { cancelAnimationFrame(raf); raf = null; }
    document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));

    // Pluck the cord where it was touched: a gentle sideways sway without vertical spring bouncing
    function pluck(gripIndex, dir, strength) {
      gripIndex = Math.max(1, Math.min(N - 1, gripIndex));
      for (let i = 1; i < N; i++) {
        const f = i / (N - 1);
        const ripple = Math.sin((i - gripIndex) * 0.8) * Math.exp(-Math.abs(i - gripIndex) / 5);
        const dx = dir * strength * (0.42 * f + 0.58 * ripple);
        pts[i].x += dx;
        pts[i].px = pts[i].x - dx * 0.72;
      }
    }
    function pluckAt(e, strength) {
      const r = rope.getBoundingClientRect();
      const idx = Math.round(((e && e.clientY != null ? e.clientY : r.top + r.height * 0.5) - r.top) / r.height * (N - 1));
      const cx = r.left + r.width / 2;
      const dir = e && e.clientX != null && Math.abs(e.clientX - cx) > 2 ? (e.clientX < cx ? 1 : -1) : (Math.random() < 0.5 ? -1 : 1);
      pluck(idx, dir, strength);
    }

    function flip() {
      const next = window.SiteMode ? window.SiteMode.toggle() : 'dark';
      return next === 'light'
        ? 'Lights on! ☀️ Light mode'
        : 'Lights out! 🌙 Dark mode';
    }

    // Called by Nodi: he lands on the cord, the page flips mode, holds on, and climbs to the top
    window.nodiClimbRope = function (opts) {
      const o = opts || {};
      if (document.body.classList.contains('mascots-off')) {
        flip();
        if (o.onTakeoff) o.onTakeoff();
        if (o.onDone) o.onDone();
        return;
      }
      if (reduced || climber) {
        flip();
        if (o.onTakeoff) o.onTakeoff();
        if (o.onDone) o.onDone();
        return;
      }
      const el = document.createElement('div');
      el.className = 'nodi-climber';
      el.innerHTML = LEAP_SVG + CLIMBER_SVG + '<span class="cl-bubble"></span>';
      document.body.appendChild(el);
      el.addEventListener('pointerdown', triggerClimbAct);
      const elRect = el.getBoundingClientRect();
      const r = o.from;
      const from = r
        ? { x: r.left + r.width * 0.6, y: r.top + r.height * 0.52 }
        : { x: 40, y: pts[N - 1].y };
      const grabDist = getGrabDist();
      const target = pointAt(grabDist);
      const vh = window.innerHeight || 700;
      const dx = Math.abs(target.x - from.x);
      // Scale flight duration and parabolic arc height cleanly to viewport
      const flightTime = Math.max(0.54, Math.min(0.92, 0.44 + dx / 1750));
      const maxSafeRise = Math.max(55, Math.min(from.y, target.y) - 36);
      const arcRise = Math.min(170, Math.max(68, vh * 0.21), maxSafeRise);
      const gravity = (8 * arcRise) / (flightTime * flightTime);
      climber = {
        el, w: elRect.width || 104, h: elRect.height || 104,
        from, x: from.x, y: from.y, flightTime, gravity,
        phase: 'flight', t: -(o.delay || 0) / 1000, dist: grabDist, started: false, step: -1,
        actTimer: null, actIdx: 0, spinT: 0, hopT: 0, hopGoal: 60, hopApplied: 0, hopLanded: false,
        onTakeoff: o.onTakeoff,
        onDone: o.onDone,
        onLand() {
          const msg = flip();
          const b = el.querySelector('.cl-bubble');
          if (b) {
            b.textContent = msg;
            b.classList.remove('on');
            void b.offsetWidth;
            b.classList.add('on');
          }
        }
      };
      start();
    };

    function nodiAvailable() {
      const cl = document.body.classList;
      return !cl.contains('no-nodi') && !cl.contains('mascots-off');
    }

    function syncBulbGlow() {
      const b = document.getElementById('themeBulb');
      if (!b) return;
      const isLight = document.documentElement.getAttribute('data-mode') === 'light';
      b.classList.toggle('is-lit', isLight);
      b.setAttribute('aria-pressed', String(isLight));
      b.setAttribute('aria-label', isLight ? 'Switch to dark mode (currently light)' : 'Switch to light mode (currently dark)');
      b.setAttribute('title', isLight ? 'Switch to dark mode' : 'Switch to light mode');
    }

    function toggleThemeWithRope() {
      if (window.SoundFX && window.SoundFX.ropeSnap) {
        window.SoundFX.ropeSnap();
      }
      flip();
      syncBulbGlow();
      const b = document.getElementById('themeBulb');
      if (b) {
        b.classList.remove('igniting');
        void b.offsetWidth;
        b.classList.add('igniting');
      }
    }

    // Mechanical lamp pull-chain switch click sound
    function playTick() {
      try {
        const ac = window.SoundFX && window.SoundFX.getCtx ? window.SoundFX.getCtx() : null;
        if (!ac) return;
        const t = ac.currentTime;
        const o = ac.createOscillator();
        const g = ac.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(2200, t);
        o.frequency.exponentialRampToValueAtTime(480, t + 0.038);
        g.gain.setValueAtTime(0.38, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
        o.connect(g); g.connect(ac.destination);
        o.start(t); o.stop(t + 0.05);
      } catch (_) {}
    }

    // Pull threshold: how far down (px) user must drag to trigger the switch click
    const PULL_TRIGGER_PX = 20;
    let pullTriggered = false;

    function onPointerDown(e) {
      if (document.body.classList.contains('mascots-off') || reduced) return;
      e.preventDefault();
      isDragging = true;
      hasMovedFar = false;
      pullTriggered = false;
      pullOffset = 0;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      const r = rope.getBoundingClientRect();
      const relY = Math.max(0, Math.min(r.height, e.clientY - r.top));
      dragPointIdx = Math.max(3, Math.min(N - 1, Math.round((relY / r.height) * (N - 1))));
      dragX = ax;
      dragY = ay + dragPointIdx * targetSegLen;
      rope.classList.add('is-pulling');
      try { rope.setPointerCapture(e.pointerId); } catch (_) {}
      start();
    }

    function onPointerMove(e) {
      if (!isDragging) return;
      const dx = e.clientX - dragStartX;
      const dy = e.clientY - dragStartY;
      const totalDist = Math.hypot(dx, dy);
      if (totalDist > 5) hasMovedFar = true;

      // Rope itself is inextensible: pulling down draws a small switch travel (max 24px)
      const pullDown = Math.max(0, dy);
      pullOffset = Math.min(pullDown * 0.45, 24);
      segLen = targetSegLen;
      rope.style.setProperty('--rl', (targetLength + pullOffset).toFixed(1) + 'px');

      // Keep the grabbed point strictly within the rope's fixed reach from the ceiling anchor
      const maxReach = dragPointIdx * targetSegLen + pullOffset;
      const desiredY = ay + dragPointIdx * targetSegLen + pullOffset;
      dragY = Math.max(ay + 12, Math.min(ay + maxReach, desiredY));
      const vertDist = Math.max(1, dragY - ay);
      const maxHoriz = Math.sqrt(Math.max(0, maxReach * maxReach - vertDist * vertDist)) + 16;
      dragX = Math.max(12, Math.min(W - 12, ax + Math.max(-maxHoriz, Math.min(maxHoriz, dx * 0.35))));

      // Lamp pull-chain switch threshold at 13px downward travel
      const triggerThreshold = 13;
      if (!pullTriggered && pullOffset >= triggerThreshold) {
        pullTriggered = true;
        playTick();
        const b = document.getElementById('themeBulb');
        if (b) b.classList.add('pull-armed');
      } else if (pullTriggered && pullOffset < triggerThreshold * 0.5) {
        pullTriggered = false;
        const b = document.getElementById('themeBulb');
        if (b) b.classList.remove('pull-armed');
      }
    }

    function onPointerUp(e) {
      if (!isDragging) return;
      isDragging = false;
      pullOffset = 0;
      rope.classList.remove('is-pulling');
      const b = document.getElementById('themeBulb');
      if (b) b.classList.remove('pull-armed');
      try { rope.releasePointerCapture(e.pointerId); } catch (_) {}

      const deltaY = e.clientY - dragStartY;
      const deltaX = e.clientX - dragStartX;
      const totalPull = Math.hypot(deltaX, deltaY);

      // Return to resting cord length with a crisp mechanical pullback retraction
      segLen = targetSegLen;
      rope.style.setProperty('--rl', targetLength.toFixed(1) + 'px');

      for (let i = 1; i < N; i++) {
        const t = i / (N - 1);
        const restY = ay + targetLength * t;
        pts[i].x = ax + (pts[i].x - ax) * 0.2;
        pts[i].px = pts[i].x;
        pts[i].y = restY;
        pts[i].py = restY + 1.6; // tiny 1.6px gravity settle, zero catapulting!
      }
      pluck(N - 1, deltaX < 0 ? 0.35 : -0.35, 0.45);

      // Only toggle if pulled down past the mechanical threshold!
      // Clicking or tapping sways the cord gently without flipping the theme.
      const wasClick = !hasMovedFar || totalPull < 8;
      if (pullTriggered) {
        pullTriggered = false;
        toggleThemeWithRope();
      } else if (wasClick) {
        pluck(dragPointIdx, Math.random() < 0.5 ? 0.4 : -0.4, 0.5);
      }
    }

    function onPointerCancel(e) {
      if (!isDragging) return;
      isDragging = false;
      pullOffset = 0;
      pullTriggered = false;
      rope.classList.remove('is-pulling');
      const b = document.getElementById('themeBulb');
      if (b) b.classList.remove('pull-armed');
      segLen = targetSegLen;
      rope.style.setProperty('--rl', targetLength.toFixed(1) + 'px');
      for (let i = 1; i < N; i++) {
        const t = i / (N - 1);
        pts[i].x = ax; pts[i].px = ax;
        pts[i].y = ay + targetLength * t; pts[i].py = pts[i].y;
      }
      pluck(dragPointIdx, 1, 0.4);
    }

    rope.addEventListener('pointerdown', onPointerDown);
    rope.addEventListener('pointermove', onPointerMove);
    rope.addEventListener('pointerup', onPointerUp);
    rope.addEventListener('pointercancel', onPointerCancel);

    // Clicking the lamp bulb in the header toggles theme with ignition burst
    const bulb = document.getElementById('themeBulb');
    if (bulb) {
      bulb.addEventListener('click', (e) => {
        e.preventDefault();
        toggleThemeWithRope();
        if (!document.body.classList.contains('mascots-off') && !reduced) {
          pluck(Math.floor(N * 0.35), (Math.random() < 0.5 ? 0.6 : -0.6), 0.8);
        }
      });
    }

    rope.addEventListener('keydown', (e) => {
      if (document.body.classList.contains('mascots-off')) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        pluck(N - 1, (Math.random() < 0.5 ? -1 : 1), 2.5);
        toggleThemeWithRope();
      }
    });

    document.addEventListener('theme:change', () => {
      syncBulbGlow();
      if (reduced) draw();
    });
    syncBulbGlow();

    let wasOff = true;
    function syncRope() {
      const off = document.body.classList.contains('mascots-off');
      if (off) {
        wasOff = true;
        stop();
        if (canvas) canvas.style.display = 'none';
        if (rope) rope.style.display = 'none';
      } else {
        if (canvas) canvas.style.display = '';
        if (rope) rope.style.display = '';
        layout();
        if (wasOff) {
          triggerRollDown();
        }
        wasOff = false;
        start();
      }
    }
    document.addEventListener('mascots:change', syncRope);

    layout();
    window.addEventListener('resize', layout);
    syncRope();
  }

  document.addEventListener('DOMContentLoaded', init);
})();


// ============================================================
// LIVE COMPILER STUDIO — Real Python (WASM), JS (Worker), Java (OpenJDK)
// ============================================================
(function () {
  'use strict';

  const LANGS = {
    python: {
      label: 'Python 3',
      badge: 'Python 3.15 · Latest',
      ext: 'main.py',
      indent: 4,
      defaultVersion: '3.15',
      versions: [
        { id: '3.15', label: 'Python 3.15 (Latest)', sub: 'CPython 3.15.2', badge: 'Python 3.15.2 · Latest', wandbox: 'cpython-3.15.2' },
        { id: '3.14', label: 'Python 3.14', sub: 'CPython 3.14.10', badge: 'Python 3.14.10 · Cloud', wandbox: 'cpython-3.14.10' },
        { id: '3.13', label: 'Python 3.13', sub: 'CPython 3.13.18', badge: 'Python 3.13.18 · Cloud', wandbox: 'cpython-3.13.18' },
        { id: '3.12', label: 'Python 3.12 (WASM)', sub: 'Browser WASM', badge: 'Python 3.12 · Browser WebAssembly', wasm: true }
      ],
      stdin: '',
      code: `print("Hello, World!")


def greet(name):
    return f"Welcome to Python 3, {name}!"


print(greet("Developer"))
`
    },
    javascript: {
      label: 'JavaScript',
      badge: 'ES2025 · Latest',
      ext: 'index.js',
      indent: 2,
      defaultVersion: 'es2025',
      versions: [
        { id: 'es2025', label: 'ES2025 (Latest)', sub: 'Browser Engine', badge: 'ES2025 · Latest (Browser Engine)', worker: true },
        { id: 'node20', label: 'Node.js 20 LTS', sub: 'v20.17.0', badge: 'Node.js v20.17.0 · Cloud', wandbox: 'nodejs-20.17.0' },
        { id: 'node18', label: 'Node.js 18 LTS', sub: 'v18.20.4', badge: 'Node.js v18.20.4 · Cloud', wandbox: 'nodejs-18.20.4' }
      ],
      stdin: '',
      code: `console.log("Hello, World!");

function greet(name) {
  return \`Welcome to JavaScript, \${name}!\`;
}

console.log(greet("Developer"));
`
    },
    java: {
      label: 'Java',
      badge: 'OpenJDK 25.0.1 · Latest',
      ext: 'Main.java',
      indent: 4,
      defaultVersion: '25',
      versions: [
        { id: '8', short: '8', label: 'Java 8 (LTS)', sub: '--release 8', badge: 'OpenJDK 8 LTS · javac --release 8' },
        { id: '11', short: '11', label: 'Java 11 (LTS)', sub: '--release 11', badge: 'OpenJDK 11 LTS · javac --release 11' },
        { id: '17', short: '17', label: 'Java 17 (LTS)', sub: '--release 17', badge: 'OpenJDK 17 LTS · javac --release 17' },
        { id: '21', short: '21', label: 'Java 21 (LTS)', sub: '--release 21', badge: 'OpenJDK 21 LTS · javac --release 21' },
        { id: '25', short: '25', label: 'Java 25 (Latest)', sub: 'OpenJDK 25.0.1', badge: 'OpenJDK 25.0.1 · Latest' }
      ],
      stdin: '',
      code: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        System.out.println("Hello, World!");
    }
}
`
    }
  };

  // Columns: label, type, background, bar, text, muted, accent, ok, error, then syntax colours
  // keyword, control, type, function, string, number, constant, property, annotation, comment,
  // operator, and three bracket-pair colours.
  const EDITOR_THEMES = {
    'vscode-dark': ['VS Code Dark+', 'dark', '#1e1e1e', '#252526', '#d4d4d4', '#8b8b8b', '#4fc1ff', '#89d185', '#f48771', '#569cd6', '#c586c0', '#4ec9b0', '#dcdcaa', '#ce9178', '#b5cea8', '#4fc1ff', '#9cdcfe', '#d7ba7d', '#6a9955', '#d4d4d4', '#ffd700', '#da70d6', '#179fff'],
    'one-dark': ['One Dark Pro', 'dark', '#282c34', '#21252b', '#abb2bf', '#7f848e', '#61afef', '#98c379', '#e06c75', '#c678dd', '#c678dd', '#e5c07b', '#61afef', '#98c379', '#d19a66', '#d19a66', '#e06c75', '#e5c07b', '#7f848e', '#56b6c2', '#e5c07b', '#c678dd', '#56b6c2'],
    'dracula': ['Dracula', 'dark', '#282a36', '#21222c', '#f8f8f2', '#7b8bbd', '#bd93f9', '#50fa7b', '#ff6e6e', '#ff79c6', '#ff79c6', '#8be9fd', '#50fa7b', '#f1fa8c', '#bd93f9', '#bd93f9', '#ffb86c', '#50fa7b', '#7b8bbd', '#ff79c6', '#f8f8f2', '#ff79c6', '#8be9fd'],
    'github-dark': ['GitHub Dark', 'dark', '#0d1117', '#161b22', '#e6edf3', '#8b949e', '#79c0ff', '#3fb950', '#ff7b72', '#ff7b72', '#ff7b72', '#ffa657', '#d2a8ff', '#a5d6ff', '#79c0ff', '#79c0ff', '#79c0ff', '#ffa657', '#8b949e', '#ff7b72', '#79c0ff', '#56d364', '#e3b341'],
    'monokai': ['Monokai Pro', 'dark', '#2d2a2e', '#221f22', '#fcfcfa', '#939293', '#78dce8', '#a9dc76', '#ff6188', '#ff6188', '#ff6188', '#78dce8', '#a9dc76', '#ffd866', '#ab9df2', '#ab9df2', '#fc9867', '#78dce8', '#939293', '#ff6188', '#ffd866', '#ff6188', '#78dce8'],
    'night-owl': ['Night Owl', 'dark', '#011627', '#010e1a', '#d6deeb', '#6b8aa3', '#82aaff', '#addb67', '#ef5350', '#c792ea', '#c792ea', '#ffcb8b', '#82aaff', '#ecc48d', '#f78c6c', '#82aaff', '#7fdbca', '#ffcb8b', '#6f8b8b', '#7fdbca', '#ffd700', '#da70d6', '#179fff'],
    'tokyo-night': ['Tokyo Night', 'dark', '#1a1b26', '#16161e', '#c0caf5', '#737aa2', '#7aa2f7', '#9ece6a', '#f7768e', '#bb9af7', '#bb9af7', '#2ac3de', '#7aa2f7', '#9ece6a', '#ff9e64', '#ff9e64', '#73daca', '#e0af68', '#737aa2', '#89ddff', '#7aa2f7', '#bb9af7', '#7dcfff'],
    'catppuccin-mocha': ['Catppuccin Mocha', 'dark', '#1e1e2e', '#181825', '#cdd6f4', '#7f849c', '#89b4fa', '#a6e3a1', '#f38ba8', '#cba6f7', '#cba6f7', '#f9e2af', '#89b4fa', '#a6e3a1', '#fab387', '#fab387', '#b4befe', '#f9e2af', '#7f849c', '#89dceb', '#f38ba8', '#f9e2af', '#74c7ec'],
    'darcula': ['IntelliJ Darcula', 'dark', '#2b2b2b', '#313335', '#a9b7c6', '#808080', '#6897bb', '#59a869', '#ff6b68', '#cc7832', '#cc7832', '#a9b7c6', '#ffc66d', '#6a8759', '#6897bb', '#9876aa', '#9876aa', '#bbb529', '#808080', '#a9b7c6', '#e8bf6a', '#cc7832', '#6897bb'],
    'nord': ['Nord', 'dark', '#2e3440', '#292e39', '#d8dee9', '#7b88a1', '#88c0d0', '#a3be8c', '#e5808a', '#81a1c1', '#81a1c1', '#8fbcbb', '#88c0d0', '#a3be8c', '#b48ead', '#b48ead', '#d8dee9', '#d08770', '#7b88a1', '#81a1c1', '#ebcb8b', '#b48ead', '#88c0d0'],
    'gruvbox-dark': ['Gruvbox Dark', 'dark', '#282828', '#1d2021', '#ebdbb2', '#928374', '#83a598', '#b8bb26', '#fb4934', '#fb4934', '#fb4934', '#fabd2f', '#8ec07c', '#b8bb26', '#d3869b', '#d3869b', '#83a598', '#fe8019', '#928374', '#fe8019', '#fabd2f', '#d3869b', '#83a598'],
    'solarized-dark': ['Solarized Dark', 'dark', '#002b36', '#073642', '#93a1a1', '#657b83', '#268bd2', '#859900', '#ff5f5b', '#859900', '#859900', '#b58900', '#268bd2', '#2aa198', '#e0559a', '#e0559a', '#268bd2', '#e0662f', '#657b83', '#859900', '#b58900', '#d33682', '#268bd2'],
    'github-light': ['GitHub Light', 'light', '#ffffff', '#f6f8fa', '#1f2328', '#6e7781', '#0969da', '#1a7f37', '#cf222e', '#cf222e', '#cf222e', '#953800', '#8250df', '#0a3069', '#0550ae', '#0550ae', '#0550ae', '#953800', '#6e7781', '#0550ae', '#0550ae', '#116329', '#953800'],
    'vscode-light': ['VS Code Light+', 'light', '#ffffff', '#f3f3f3', '#1f1f1f', '#6e7681', '#005fb8', '#107c10', '#cd3131', '#0000ff', '#af00db', '#267f99', '#795e26', '#a31515', '#098658', '#0070c1', '#001080', '#267f99', '#008000', '#1f1f1f', '#0431fa', '#319331', '#7b3814'],
    'intellij-light': ['IntelliJ Light', 'light', '#ffffff', '#f7f8fa', '#080808', '#767676', '#1750eb', '#067d17', '#d0021b', '#0033b3', '#0033b3', '#000000', '#00627a', '#067d17', '#1750eb', '#871094', '#871094', '#7a6a00', '#767676', '#080808', '#0033b3', '#00627a', '#871094'],
    'one-light': ['One Light', 'light', '#fafafa', '#eaeaeb', '#383a42', '#7d7e85', '#4078f2', '#3d8b40', '#ca4034', '#a626a4', '#a626a4', '#986801', '#3a6fe0', '#3d8b40', '#986801', '#986801', '#ca4034', '#986801', '#7d7e85', '#0177a8', '#986801', '#a626a4', '#0177a8'],
    'solarized-light': ['Solarized Light', 'light', '#fdf6e3', '#eee8d5', '#586e75', '#7b8a8b', '#1f74b3', '#687800', '#c22a27', '#687800', '#687800', '#8f6c00', '#1f74b3', '#1d7f78', '#c02f75', '#c02f75', '#1f74b3', '#b54113', '#7b8a8b', '#687800', '#8f6c00', '#c02f75', '#1f74b3'],
    'catppuccin-latte': ['Catppuccin Latte', 'light', '#eff1f5', '#e6e9ef', '#4c4f69', '#6c6f85', '#1e66f5', '#2f7d1f', '#d20f39', '#8839ef', '#8839ef', '#a5670f', '#1e66f5', '#2f7d1f', '#c24a06', '#c24a06', '#5566d6', '#a5670f', '#6c6f85', '#0479a8', '#d20f39', '#a5670f', '#17808f'],
    'gruvbox-light': ['Gruvbox Light', 'light', '#fbf1c7', '#f2e5bc', '#3c3836', '#7c6f64', '#076678', '#79740e', '#9d0006', '#9d0006', '#9d0006', '#8f5d0f', '#427b58', '#6c680d', '#8f3f71', '#8f3f71', '#076678', '#af3a03', '#7c6f64', '#af3a03', '#8f5d0f', '#8f3f71', '#076678']
  };
  const EDITOR_SYNTAX_KEYS = ['kw', 'kw-ctrl', 'type', 'fn', 'str', 'num', 'const', 'prop', 'anno', 'cmt', 'op', 'br0', 'br1', 'br2'];

  function editorThemeVars(theme) {
    const [, type, bg, bar, text, muted, accent, ok, error, ...syntax] = theme;
    const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(',');
    const ov = type === 'light' ? '20,24,32' : '255,255,255';
    const vars = {
      '--ed-bg': bg, '--ed-bar': bar,
      '--bg-rgb': rgb(bg), '--panel-rgb': rgb(bar), '--ov-rgb': ov, '--line': 'rgba(' + ov + ',0.12)',
      '--t1': text, '--t2': text, '--t3': muted, '--strong': text, '--muted': muted,
      '--blue': accent, '--blue-rgb': rgb(accent), '--green': ok, '--green-rgb': rgb(ok),
      '--err': error, '--warn': syntax[2]
    };
    EDITOR_SYNTAX_KEYS.forEach((key, i) => { vars['--ed-' + key] = syntax[i]; });
    return vars;
  }

  function editorThemeOptions() {
    return ['dark', 'light'].map((type) => '<optgroup label="' + (type === 'dark' ? 'Dark themes' : 'Light themes') + '">' +
      Object.entries(EDITOR_THEMES).filter(([, t]) => t[1] === type)
        .map(([id, t]) => '<option value="' + id + '">' + t[0] + '</option>').join('') + '</optgroup>').join('');
  }

  // Official language logos (from the Devicon set) and toolbar line icons.
  const LANG_LOGOS = {
    python: '<svg class="comp-logo" viewBox="12 10 104 106" aria-hidden="true"><linearGradient id="comp-py-a" gradientUnits="userSpaceOnUse" x1="70.252" y1="1237.476" x2="170.659" y2="1151.089" gradientTransform="matrix(.563 0 0 -.568 -29.215 707.817)"><stop offset="0" stop-color="#5A9FD4"/><stop offset="1" stop-color="#306998"/></linearGradient><linearGradient id="comp-py-b" gradientUnits="userSpaceOnUse" x1="209.474" y1="1098.811" x2="173.62" y2="1149.537" gradientTransform="matrix(.563 0 0 -.568 -29.215 707.817)"><stop offset="0" stop-color="#FFD43B"/><stop offset="1" stop-color="#FFE873"/></linearGradient><path fill="url(#comp-py-a)" d="M63.391 1.988c-4.222.02-8.252.379-11.8 1.007-10.45 1.846-12.346 5.71-12.346 12.837v9.411h24.693v3.137H29.977c-7.176 0-13.46 4.313-15.426 12.521-2.268 9.405-2.368 15.275 0 25.096 1.755 7.311 5.947 12.519 13.124 12.519h8.491V67.234c0-8.151 7.051-15.34 15.426-15.34h24.665c6.866 0 12.346-5.654 12.346-12.548V15.833c0-6.693-5.646-11.72-12.346-12.837-4.244-.706-8.645-1.027-12.866-1.008zM50.037 9.557c2.55 0 4.634 2.117 4.634 4.721 0 2.593-2.083 4.69-4.634 4.69-2.56 0-4.633-2.097-4.633-4.69-.001-2.604 2.073-4.721 4.633-4.721z" transform="translate(0 10.26)"/><path fill="url(#comp-py-b)" d="M91.682 28.38v10.966c0 8.5-7.208 15.655-15.426 15.655H51.591c-6.756 0-12.346 5.783-12.346 12.549v23.515c0 6.691 5.818 10.628 12.346 12.547 7.816 2.297 15.312 2.713 24.665 0 6.216-1.801 12.346-5.423 12.346-12.547v-9.412H63.938v-3.138h37.012c7.176 0 9.852-5.005 12.348-12.519 2.578-7.735 2.467-15.174 0-25.096-1.774-7.145-5.161-12.521-12.348-12.521h-9.268zM77.809 87.927c2.561 0 4.634 2.097 4.634 4.692 0 2.602-2.074 4.719-4.634 4.719-2.55 0-4.633-2.117-4.633-4.719 0-2.595 2.083-4.692 4.633-4.692z" transform="translate(0 10.26)"/></svg>',
    javascript: '<svg class="comp-logo" viewBox="0 0 128 128" aria-hidden="true"><path fill="#F0DB4F" d="M1.408 1.408h125.184v125.185H1.408z"/><path fill="#323330" d="M116.347 96.736c-.917-5.711-4.641-10.508-15.672-14.981-3.832-1.761-8.104-3.022-9.377-5.926-.452-1.69-.512-2.642-.226-3.665.821-3.32 4.784-4.355 7.925-3.403 2.023.678 3.938 2.237 5.093 4.724 5.402-3.498 5.391-3.475 9.163-5.879-1.381-2.141-2.118-3.129-3.022-4.045-3.249-3.629-7.676-5.498-14.756-5.355l-3.688.477c-3.534.893-6.902 2.748-8.877 5.235-5.926 6.724-4.236 18.492 2.975 23.335 7.104 5.332 17.54 6.545 18.873 11.531 1.297 6.104-4.486 8.08-10.234 7.378-4.236-.881-6.592-3.034-9.139-6.949-4.688 2.713-4.688 2.713-9.508 5.485 1.143 2.499 2.344 3.63 4.26 5.795 9.068 9.198 31.76 8.746 35.83-5.176.165-.478 1.261-3.666.38-8.581zM69.462 58.943H57.753l-.048 30.272c0 6.438.333 12.34-.714 14.149-1.713 3.558-6.152 3.117-8.175 2.427-2.059-1.012-3.106-2.451-4.319-4.485-.333-.584-.583-1.036-.667-1.071l-9.52 5.83c1.583 3.249 3.915 6.069 6.902 7.901 4.462 2.678 10.459 3.499 16.731 2.059 4.082-1.189 7.604-3.652 9.448-7.401 2.666-4.915 2.094-10.864 2.07-17.444.06-10.735.001-21.468.001-32.237z"/></svg>',
    java: '<svg class="comp-logo" viewBox="0 0 128 128" aria-hidden="true"><path fill="#0074BD" d="M47.617 98.12s-4.767 2.774 3.397 3.71c9.892 1.13 14.947.968 25.845-1.092 0 0 2.871 1.795 6.873 3.351-24.439 10.47-55.308-.607-36.115-5.969zm-2.988-13.665s-5.348 3.959 2.823 4.805c10.567 1.091 18.91 1.18 33.354-1.6 0 0 1.993 2.025 5.132 3.131-29.542 8.64-62.446.68-41.309-6.336z"/><path fill="#EA2D2E" d="M69.802 61.271c6.025 6.935-1.58 13.17-1.58 13.17s15.289-7.891 8.269-17.777c-6.559-9.215-11.587-13.792 15.635-29.58 0 .001-42.731 10.67-22.324 34.187z"/><path fill="#0074BD" d="M102.123 108.229s3.529 2.91-3.888 5.159c-14.102 4.272-58.706 5.56-71.094.171-4.451-1.938 3.899-4.625 6.526-5.192 2.739-.593 4.303-.485 4.303-.485-4.953-3.487-32.013 6.85-13.743 9.815 49.821 8.076 90.817-3.637 77.896-9.468zM49.912 70.294s-22.686 5.389-8.033 7.348c6.188.828 18.518.638 30.011-.326 9.39-.789 18.813-2.474 18.813-2.474s-3.308 1.419-5.704 3.053c-23.042 6.061-67.544 3.238-54.731-2.958 10.832-5.239 19.644-4.643 19.644-4.643zm40.697 22.747c23.421-12.167 12.591-23.86 5.032-22.285-1.848.385-2.677.72-2.677.72s.688-1.079 2-1.543c14.953-5.255 26.451 15.503-4.823 23.725 0-.002.359-.327.468-.617z"/><path fill="#EA2D2E" d="M76.491 1.587S89.459 14.563 64.188 34.51c-20.266 16.006-4.621 25.13-.007 35.559-11.831-10.673-20.509-20.07-14.688-28.815C58.041 28.42 81.722 22.195 76.491 1.587z"/><path fill="#0074BD" d="M52.214 126.021c22.476 1.437 57-.8 57.817-11.436 0 0-1.571 4.032-18.577 7.231-19.186 3.612-42.854 3.191-56.887.874 0 .001 2.875 2.381 17.647 3.331z"/></svg>'
  };
  const ICON_PATHS = {
    run: '<path d="M7 4.5v15l12-7.5z" fill="currentColor"/>',
    debug: '<rect x="8" y="7" width="8" height="13" rx="4"/><path d="M19 8l-3 2M5 8l3 2M19 19l-3-2M5 19l3-2M20 14h-4M4 14h4M9.5 4l1.5 3M14.5 4L13 7"/>',
    format: '<path d="M4 6h16M9 10h11M9 14h11M4 18h16"/>',
    reset: '<path d="M3.5 12a8.5 8.5 0 1 0 2.8-6.3L3.5 8"/><path d="M3.5 3.5V8H8"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h8"/>',
    download: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
    check: '<path d="M4.5 12.5l5 5 10-11"/>',
    settings:'<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
    full: '<path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5"/>',
    exitFull: '<path d="M3 8h5V3M21 8h-5V3M3 16h5v5M21 16h-5v5"/>',
    tab: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>'
  };
  const icon = (name) => '<svg class="comp-ico" viewBox="0 0 24 24" aria-hidden="true">' + ICON_PATHS[name] + '</svg>';
  const RUN_BTN_HTML = icon('run') + '<span class="comp-lbl">Run</span>';

  // Standard formatters, fetched on first use: Prettier (JavaScript, Java) and Ruff (Python, Black style).
  const FORMATTER_CDN = 'https://cdn.jsdelivr.net/npm';
  const formatterPromises = {};

  async function buildFormatter(lang) {
    if (lang === 'python') {
      const ruff = await import(FORMATTER_CDN + '/@wasm-fmt/ruff_fmt@0.17.7/web/+esm');
      await ruff.default();
      return async (src, tabWidth) => ruff.format(src, { indent_width: tabWidth });
    }
    const prettier = await import(FORMATTER_CDN + '/prettier@3.10.1/standalone/+esm');
    if (lang === 'java') {
      const java = await import(FORMATTER_CDN + '/prettier-plugin-java@2.12.0/+esm');
      return async (src, tabWidth) => tightenJavaBlocks(
        await prettier.format(src, { parser: 'java', plugins: [java.default], tabWidth, printWidth: 100 })
      );
    }
    const [babel, estree] = await Promise.all([
      import(FORMATTER_CDN + '/prettier@3.10.1/plugins/babel/+esm'),
      import(FORMATTER_CDN + '/prettier@3.10.1/plugins/estree/+esm')
    ]);
    return (src, tabWidth) => prettier.format(src, { parser: 'babel', plugins: [babel.default, estree.default], tabWidth });
  }

  function loadFormatter(lang) {
    if (!formatterPromises[lang]) {
      formatterPromises[lang] = buildFormatter(lang).catch((err) => {
        delete formatterPromises[lang];
        throw err;
      });
    }
    return formatterPromises[lang];
  }

  // prettier-plugin-java leaves an empty line after a type's opening brace.
  function tightenJavaBlocks(src) {
    let inTextBlock = false;
    const out = [];
    for (const line of src.split('\n')) {
      if (!inTextBlock && !line && out.length && out[out.length - 1].endsWith('{')) continue;
      if ((line.split('"""').length - 1) % 2) inTextBlock = !inTextBlock;
      out.push(line);
    }
    return out.join('\n');
  }

  let pyodidePromise = null;
  let wandboxJavaCompiler = null;

  function loadPyodideRuntime(onStatus) {
    if (pyodidePromise) return pyodidePromise;
    pyodidePromise = new Promise((resolve, reject) => {
      if (window.loadPyodide) {
        if (onStatus) onStatus('Initializing CPython runtime...');
        window.loadPyodide().then(resolve).catch(reject);
        return;
      }
      if (onStatus) onStatus('Downloading Python 3.12 WebAssembly...');
      const script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js';
      script.async = true;
      script.onload = () => {
        if (onStatus) onStatus('Booting Python interpreter...');
        window.loadPyodide().then(resolve).catch(reject);
      };
      script.onerror = () => {
        pyodidePromise = null;
        reject(new Error('Failed to load Pyodide CDN'));
      };
      document.head.appendChild(script);
    });
    return pyodidePromise;
  }

  function runJsWorker(code, stdin) {
    return new Promise((resolve) => {
      const start = performance.now();
      const lines = (stdin || '').split(/\r?\n/);
      const workerSrc = `
        self.onmessage = function(ev) {
          const { code, stdinLines } = ev.data;
          let stdinIdx = 0;
          const logs = [];
          const fmt = (v) => {
            if (typeof v === 'string') return v;
            if (v instanceof Error) return v.stack || (v.name + ': ' + v.message);
            try { return JSON.stringify(v); } catch (_) { return String(v); }
          };
          const pushLog = (kind, args) => logs.push({ kind, text: args.map(fmt).join(' ') });
          const console = {
            log: (...a) => pushLog('out', a),
            info: (...a) => pushLog('out', a),
            warn: (...a) => pushLog('sys', a),
            error: (...a) => pushLog('err', a),
            table: (d) => pushLog('out', [d])
          };
          const input = () => (stdinIdx < stdinLines.length ? stdinLines[stdinIdx++] : '');
          const readline = input;
          try {
            const fn = new Function('console', 'input', 'readline', code);
            const ret = fn(console, input, readline);
            if (ret !== undefined && logs.length === 0) pushLog('out', [ret]);
            self.postMessage({ ok: true, logs });
          } catch (err) {
            pushLog('err', [err]);
            self.postMessage({ ok: false, logs });
          }
        };
      `;
      const blob = new Blob([workerSrc], { type: 'application/javascript' });
      const url = URL.createObjectURL(blob);
      const worker = new Worker(url);
      let settled = false;

      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        worker.terminate();
        URL.revokeObjectURL(url);
        resolve({
          ok: false,
          ms: Math.round(performance.now() - start),
          logs: [{ kind: 'err', text: 'Execution timed out after 4000ms (possible infinite loop).' }]
        });
      }, 4000);

      worker.onmessage = (e) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        worker.terminate();
        URL.revokeObjectURL(url);
        resolve({
          ok: e.data.ok,
          ms: Math.round(performance.now() - start),
          logs: e.data.logs || []
        });
      };

      worker.onerror = (err) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        worker.terminate();
        URL.revokeObjectURL(url);
        resolve({
          ok: false,
          ms: Math.round(performance.now() - start),
          logs: [{ kind: 'err', text: err.message || 'JavaScript execution error' }]
        });
      };

      worker.postMessage({ code, stdinLines: lines });
    });
  }

  async function runCodapi(sandbox, files, stdin) {
    const res = await fetch('https://api.codapi.org/v1/exec', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sandbox, command: 'run', files, stdin: stdin || '' })
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return res.json();
  }

  async function getWandboxJavaCompiler() {
    if (wandboxJavaCompiler) return wandboxJavaCompiler;
    try {
      const res = await fetch('https://wandbox.org/api/list.json');
      if (res.ok) {
        const list = await res.json();
        const found = list.find((c) => /java/i.test(c.language || '') && /openjdk/i.test(c.name || ''));
        if (found && found.name) {
          wandboxJavaCompiler = found.name;
          return wandboxJavaCompiler;
        }
      }
    } catch (_) {}
    return 'openjdk-jdk-22+36';
  }

  async function runWandbox(compiler, code, stdin, compilerOptionRaw) {
    const payload = { compiler, code, stdin: stdin || '' };
    if (compilerOptionRaw) payload['compiler-option-raw'] = compilerOptionRaw;
    const res = await fetch('https://wandbox.org/api/compile.json', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error('Remote runtime HTTP ' + res.status);
    return res.json();
  }

  async function runJavaRemote(code, stdin, customUrl, javaVer) {
    const start = performance.now();
    const ver = String(javaVer || '25');
    const classMatch = code.match(/public\s+class\s+([A-Za-z_]\w*)/);
    const fileName = (classMatch ? classMatch[1] : 'Main') + '.java';

    // Optional user-configured local/custom compiler endpoint (Codapi/Judge0-simple JSON compatible)
    if (customUrl) {
      const res = await fetch(customUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ language: 'java', version: ver, sandbox: 'java', command: 'run', code, files: { [fileName]: code }, stdin: stdin || '' })
      });
      if (!res.ok) throw new Error('Custom API HTTP ' + res.status);
      const data = await res.json();
      const logs = [];
      if (data.compile_output || data.compiler_message) logs.push({ kind: 'err', text: data.compile_output || data.compiler_message });
      if (data.stdout || data.program_output) logs.push({ kind: 'out', text: data.stdout || data.program_output });
      if (data.stderr || data.program_message) logs.push({ kind: 'err', text: data.stderr || data.program_message });
      return { ok: data.ok !== false && !data.stderr && !data.compile_output, ms: Math.round(performance.now() - start), logs };
    }

    const runViaWandbox = async () => {
      const compiler = ver === '25' ? await getWandboxJavaCompiler() : 'openjdk-jdk-21+35';
      const wandboxCode = code.replace(/\bpublic\s+class\s+/g, 'class ');
      const relOpt = ver === '8'
        ? '--release\n8\n-Xlint:-options'
        : ['11', '17', '21'].includes(ver)
          ? '--release\n' + ver
          : '';
      const data = await runWandbox(compiler, wandboxCode, stdin, relOpt);
      const ok = data.status === '0';
      const logs = [];
      if (data.compiler_message && !ok) logs.push({ kind: 'err', text: data.compiler_message });
      if (data.program_output) logs.push({ kind: 'out', text: data.program_output });
      if (data.program_error) logs.push({ kind: 'err', text: data.program_error });
      return { ok, ms: Math.round(performance.now() - start), logs };
    };

    // Java 8 / 11 / 17 / 21 use exact --release targets on OpenJDK 21 (with Codapi fallback)
    if (ver !== '25') {
      try {
        return await runViaWandbox();
      } catch (_) {}
    }

    // Java 25 (Latest · 25.0.1) runs directly on Codapi OpenJDK 25 (with Wandbox fallback)
    try {
      const data = await runCodapi('java', { '': code }, stdin);
      const errText = data.stderr || '';
      const runnerMismatch = !data.ok && /(ClassNotFoundException:\s*main\.java|file not found:\s*main\.java)/i.test(errText);
      if (!runnerMismatch) {
        const logs = [];
        if (data.stdout) logs.push({ kind: 'out', text: data.stdout });
        if (data.stderr) logs.push({ kind: 'err', text: data.stderr });
        return { ok: Boolean(data.ok) && !data.stderr, ms: data.duration || Math.round(performance.now() - start), logs };
      }
    } catch (_) {}

    return runViaWandbox();
  }

  function initLiveCompiler() {
    const isStandalone = document.body && document.body.dataset.standalone === 'compiler';
    const triggers = document.querySelectorAll('.open-compiler-btn');
    if (!triggers.length && !isStandalone) return;

    const modal = document.createElement('div');
    modal.className = isStandalone ? 'compiler-modal open standalone' : 'compiler-modal';
    modal.id = 'compilerModal';
    modal.setAttribute('aria-hidden', isStandalone ? 'false' : 'true');
    modal.innerHTML = `
      <div class="compiler-backdrop" id="compBackdrop"></div>
      <div class="compiler-dialog" role="dialog" aria-modal="${isStandalone ? 'false' : 'true'}" aria-label="Live Compiler Studio">
        <div class="comp-topbar">
          <div class="comp-group comp-langs comp-pop-wrap" id="compLangWrap">
            <button class="comp-lang-toggle" id="compLangToggle" type="button" aria-haspopup="listbox" aria-expanded="false" title="Programming language"><span class="comp-lang-current" id="compLangCurrent">${LANG_LOGOS.java}<span class="comp-lang-name">Java</span></span><span class="comp-caret" aria-hidden="true">▾</span></button>
            <div class="comp-lang-menu" id="compLangMenu" role="listbox" aria-label="Programming language" hidden>
              <button class="comp-lang-btn" type="button" role="option" aria-selected="false" data-lang="python">${LANG_LOGOS.python}<span class="comp-lang-name">Python</span></button>
              <button class="comp-lang-btn" type="button" role="option" aria-selected="false" data-lang="javascript">${LANG_LOGOS.javascript}<span class="comp-lang-name">JavaScript</span></button>
              <button class="comp-lang-btn active" type="button" role="option" aria-selected="true" data-lang="java">${LANG_LOGOS.java}<span class="comp-lang-name">Java</span></button>
            </div>
          </div>
          <span class="comp-break" aria-hidden="true"></span>
          <div class="comp-group comp-run-group" role="group" aria-label="Run and debug">
            <button class="comp-run-btn" id="compRunBtn" type="button" title="Run Code (Ctrl/Cmd + Enter)">${RUN_BTN_HTML}</button>
            <button class="comp-tool-btn comp-auto-btn active" id="compAutoBtn" type="button" title="Auto-Compile is on: errors are checked while you type" aria-pressed="true"><span class="comp-switch" aria-hidden="true"></span><span class="comp-auto-text">Auto<span class="comp-lbl">-Compile</span></span></button>
            <button class="comp-tool-btn" id="compDebugBtn" type="button" title="Debug: step through your code (F8). Click a line number to set a breakpoint." aria-pressed="false">${icon('debug')}<span class="comp-lbl">Debug</span></button>
          </div>
          <div class="comp-group comp-tool-group" role="group" aria-label="Editor tools">
            <button class="comp-tool-btn" id="compFormatBtn" type="button" title="Format code (Shift+Alt+F)">${icon('format')}<span class="comp-lbl">Format</span></button>
            <button class="comp-tool-btn" id="compResetBtn" type="button" title="Reset starter template">${icon('reset')}<span class="comp-lbl">Reset</span></button>
            <button class="comp-tool-btn" id="compCopyBtn" type="button" title="Copy editor code">${icon('copy')}<span class="comp-lbl">Copy</span></button>
            <div class="comp-pop-wrap" id="compDlWrap">
              <button class="comp-tool-btn" id="compDownloadBtn" type="button" title="Download code with custom filename">${icon('download')}<span class="comp-lbl">Download</span></button>
              <form class="comp-inline-pop comp-dl-pop" id="compDlPop" hidden>
                <label class="comp-pop-label" for="compDlName">File name</label>
                <div class="comp-pop-row">
                  <input class="comp-pop-input" id="compDlName" type="text" spellcheck="false" autocomplete="off" placeholder="Main.java">
                  <button class="comp-pop-save" type="submit">Save</button>
                </div>
              </form>
            </div>
            <div class="comp-pop-wrap" id="compSetWrap">
              <button class="comp-tool-btn" id="compSetBtn" type="button" title="Preferences: editor theme, font, tab size and wrap" aria-expanded="false">${icon('settings')}<span class="comp-lbl">Preferences</span></button>
              <div class="comp-inline-pop comp-settings-pop" id="compSetPop" hidden>
                <div class="comp-set-head">
                  <span class="comp-set-title">EDITOR SETTINGS</span>
                  <button type="button" class="comp-set-reset" id="compSetReset">Reset</button>
                </div>
                <div class="comp-set-grid">
                  <label class="comp-set-field full">
                    <span class="comp-pop-label">Menu &amp; Console Text Size</span>
                    <select class="comp-set-select" id="compPrefUi">
                      <option value="0.9">Small (90%)</option>
                      <option value="1">Default (100%)</option>
                      <option value="1.15">Large (115%)</option>
                      <option value="1.3">Extra large (130%)</option>
                      <option value="1.5">Huge (150%)</option>
                    </select>
                  </label>
                  <label class="comp-set-field full">
                    <span class="comp-pop-label">Font Family</span>
                    <select class="comp-set-select" id="compPrefFont">
                      <option value="jetbrains">JetBrains Mono</option>
                      <option value="fira">Fira Code</option>
                      <option value="dm">DM Mono (Default)</option>
                      <option value="source">Source Code Pro</option>
                      <option value="system">System Monospace</option>
                    </select>
                  </label>
                  <label class="comp-set-field">
                    <span class="comp-pop-label">Code Size</span>
                    <select class="comp-set-select" id="compPrefSize">
                      <option value="11px">11 px</option>
                      <option value="12.5px">12.5 px</option>
                      <option value="14px">14 px</option>
                      <option value="16px">16 px</option>
                      <option value="18px">18 px</option>
                      <option value="20px">20 px</option>
                      <option value="24px">24 px</option>
                    </select>
                  </label>
                  <label class="comp-set-field">
                    <span class="comp-pop-label">Weight</span>
                    <select class="comp-set-select" id="compPrefWeight">
                      <option value="400">Regular (400)</option>
                      <option value="500">Medium (500)</option>
                      <option value="600">SemiBold (600)</option>
                    </select>
                  </label>
                  <label class="comp-set-field">
                    <span class="comp-pop-label">Color Theme</span>
                    <select class="comp-set-select" id="compPrefTheme">
                      <option value="auto">Match Site (Default)</option>
                      ${editorThemeOptions()}
                    </select>
                  </label>
                  <label class="comp-set-field">
                    <span class="comp-pop-label">Tab Width</span>
                    <select class="comp-set-select" id="compPrefTab">
                      <option value="auto">Auto (Lang)</option>
                      <option value="2">2 Spaces</option>
                      <option value="4">4 Spaces</option>
                    </select>
                  </label>
                  <label class="comp-set-field">
                    <span class="comp-pop-label">Input / Output</span>
                    <select class="comp-set-select" id="compPrefDock">
                      <option value="right">Right side</option>
                      <option value="bottom">Bottom</option>
                    </select>
                  </label>
                </div>
                <div class="comp-set-toggles">
                  <label class="comp-set-chk"><input type="checkbox" id="compPrefLigatures"> Ligatures</label>
                  <label class="comp-set-chk"><input type="checkbox" id="compPrefWrap"> Word Wrap</label>
                  <label class="comp-set-chk"><input type="checkbox" id="compPrefGutter"> Line Numbers</label>
                  <label class="comp-set-chk"><input type="checkbox" id="compPrefGuides"> Indent Guides</label>
                  <label class="comp-set-chk"><input type="checkbox" id="compPrefPairs"> Auto-Pairs</label>
                </div>
              </div>
            </div>
          </div>
          ${isStandalone ? '' : `<div class="comp-group comp-win-group" role="group" aria-label="Window">
            <button class="comp-tool-btn comp-win-btn" id="compTabBtn" type="button" title="Open compiler in a new browser tab">${icon('tab')}<span class="comp-lbl">Tab</span></button>
            <button class="comp-tool-btn comp-win-btn" id="compMaxBtn" type="button" title="Expand to full browser window" aria-pressed="false">${icon('full')}<span class="comp-lbl">Full</span></button>
            <button class="comp-close-btn" id="compCloseBtn" type="button" aria-label="Close compiler" title="Close compiler">&times;</button>
          </div>`}
        </div>
        <div class="comp-subbar">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0">
            <div class="comp-file-tabs" id="compFileTabs" role="tablist" aria-label="Editor files"></div>
            <div class="comp-pop-wrap" id="compNewFileWrap">
              <button type="button" class="comp-newfile-btn" id="compNewFileBtn" title="Create new file">+ New File</button>
              <form class="comp-inline-pop comp-new-pop" id="compNewFilePop" hidden>
                <label class="comp-pop-label" for="compNewFileName">New file name</label>
                <div class="comp-pop-row">
                  <input class="comp-pop-input" id="compNewFileName" type="text" spellcheck="false" autocomplete="off" placeholder="Solution.java">
                  <button class="comp-pop-save" type="submit">Create</button>
                </div>
              </form>
            </div>
            <button type="button" class="comp-rename-btn" id="compRenameBtn" title="Rename active file">✎ Rename</button>
            <div class="comp-ver-drop" id="compVersionBar" style="display:none">
              <button type="button" class="comp-ver-toggle" id="compVerToggle" aria-haspopup="listbox" aria-expanded="false">
                <span id="compVerLabel">Java 25 (Latest)</span>
                <span class="comp-ver-caret" aria-hidden="true">▾</span>
              </button>
              <div class="comp-ver-menu" id="compVerMenu" role="listbox" aria-label="Select version" hidden></div>
            </div>
          </div>
          <span class="comp-engine-pill" id="compEngineBadge">Python 3.15.2 · Latest</span>
        </div>
        <div class="comp-workspace">
          <div class="comp-editor-pane">
            <div class="comp-editor-wrap">
              <div class="comp-gutter" id="compGutter" aria-hidden="true">01</div>
              <div class="comp-code-stage" id="compStage">
                <pre class="comp-highlight" id="compHighlight" aria-hidden="true"></pre>
                <textarea class="comp-textarea" id="compCode" wrap="off" spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="Code editor"></textarea>
                <button type="button" class="comp-float-copy" id="compFloatCopy" title="Copy code" aria-label="Copy code">${icon('copy')}</button>
                <div class="comp-suggest" id="compSuggest" role="listbox" aria-label="Code completions" hidden></div>
              </div>
            </div>
            <div class="comp-problems" id="compProblems" aria-live="polite">
              <span class="comp-prob-ok">✓ No compile errors detected</span>
            </div>
            <div class="comp-statusbar">
              <span id="compCursorPos">Ln 1, Col 1 · main.py</span>
              <span>Ctrl+Enter Run · Shift+Enter New Line · Ctrl+/ Comment · Shift+Alt+F Format</span>
            </div>
          </div>
          <div class="comp-splitter comp-split-main" id="compSplitMain" role="separator" tabindex="0" aria-label="Resize code and input/output" title="Drag to resize · double-click to reset"></div>
          <div class="comp-io-pane">
            <div class="comp-stdin-box">
              <div class="comp-pane-head">
                <span>STDIN (INPUT)</span>
                <div class="comp-pane-actions">
                  <span class="comp-line-mute" id="compApiToggle" style="cursor:pointer" title="Optional custom Java API endpoint">⚙️ API</span>
                  <button class="comp-min-btn comp-dock-btn" id="compDockBtn" type="button"></button>
                  <button class="comp-min-btn" id="compMinInput" type="button"></button>
                </div>
              </div>
              <textarea class="comp-stdin" id="compStdin" placeholder="Optional program input lines..."></textarea>
              <input class="comp-stdin" id="compCustomApi" type="url" placeholder="Optional custom Java API URL (leave empty for default)" style="display:none;min-height:32px" autocomplete="off">
            </div>
            <div class="comp-splitter comp-split-io" id="compSplitIo" role="separator" tabindex="0" aria-label="Resize input and output" title="Drag to resize · double-click to reset"></div>
            <div class="comp-output-box">
              <div class="comp-pane-head">
                <span>OUTPUT CONSOLE</span>
                <div class="comp-pane-actions">
                  <span class="comp-status-pill" id="compStatus">● Ready</span>
                  <button class="comp-tool-btn" id="compClearBtn" type="button" style="padding:3px 8px;font-size:8.5px">Clear</button>
                  <button class="comp-min-btn" id="compMinOutput" type="button"></button>
                </div>
              </div>
              <div class="comp-output" id="compOutput" aria-live="polite"><span class="comp-line-mute">Write Python, JavaScript, or Java and press Run (or Ctrl+Enter).</span></div>
            </div>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    const stageEl = modal.querySelector('#compStage');
    const codeEl = modal.querySelector('#compCode');
    const highlightEl = modal.querySelector('#compHighlight');
    const suggestEl = modal.querySelector('#compSuggest');
    const gutterEl = modal.querySelector('#compGutter');
    const cursorEl = modal.querySelector('#compCursorPos');
    const stdinEl = modal.querySelector('#compStdin');
    const outEl = modal.querySelector('#compOutput');
    const statusEl = modal.querySelector('#compStatus');
    const runBtn = modal.querySelector('#compRunBtn');
    const autoBtn = modal.querySelector('#compAutoBtn');
    const formatBtn = modal.querySelector('#compFormatBtn');
    const problemsEl = modal.querySelector('#compProblems');
    const resetBtn = modal.querySelector('#compResetBtn');
    const copyBtn = modal.querySelector('#compCopyBtn');
    const dlBtn = modal.querySelector('#compDownloadBtn');
    const dlPop = modal.querySelector('#compDlPop');
    const dlNameEl = modal.querySelector('#compDlName');
    const dlWrap = modal.querySelector('#compDlWrap');
    const setWrap = modal.querySelector('#compSetWrap');
    const setBtn = modal.querySelector('#compSetBtn');
    const setPop = modal.querySelector('#compSetPop');
    const setResetBtn = modal.querySelector('#compSetReset');
    const prefFontEl = modal.querySelector('#compPrefFont');
    const prefSizeEl = modal.querySelector('#compPrefSize');
    const prefUiEl = modal.querySelector('#compPrefUi');
    const prefWeightEl = modal.querySelector('#compPrefWeight');
    const prefThemeEl = modal.querySelector('#compPrefTheme');
    const prefTabEl = modal.querySelector('#compPrefTab');
    const prefLigEl = modal.querySelector('#compPrefLigatures');
    const prefWrapEl = modal.querySelector('#compPrefWrap');
    const prefGutterEl = modal.querySelector('#compPrefGutter');
    const prefGuidesEl = modal.querySelector('#compPrefGuides');
    const prefPairsEl = modal.querySelector('#compPrefPairs');
    const prefDockEl = modal.querySelector('#compPrefDock');
    const dockBtn = modal.querySelector('#compDockBtn');
    const maxBtn = modal.querySelector('#compMaxBtn');
    const tabBtn = modal.querySelector('#compTabBtn');
    const closeBtn = modal.querySelector('#compCloseBtn');
    const backdrop = modal.querySelector('#compBackdrop');
    const clearBtn = modal.querySelector('#compClearBtn');
    const fileTabsEl = modal.querySelector('#compFileTabs');
    const newFileBtn = modal.querySelector('#compNewFileBtn');
    const newFilePop = modal.querySelector('#compNewFilePop');
    const newFileNameEl = modal.querySelector('#compNewFileName');
    const newFileWrap = modal.querySelector('#compNewFileWrap');
    const renameBtn = modal.querySelector('#compRenameBtn');
    const verBarEl = modal.querySelector('#compVersionBar');
    const verToggleEl = modal.querySelector('#compVerToggle');
    const verLabelEl = modal.querySelector('#compVerLabel');
    const verMenuEl = modal.querySelector('#compVerMenu');
    const badgeEl = modal.querySelector('#compEngineBadge');
    const langBtns = modal.querySelectorAll('.comp-lang-btn');
    const langWrapEl = modal.querySelector('#compLangWrap');
    const langToggleEl = modal.querySelector('#compLangToggle');
    const langMenuEl = modal.querySelector('#compLangMenu');
    const langCurrentEl = modal.querySelector('#compLangCurrent');
    const dialogEl = modal.querySelector('.compiler-dialog');
    const topbarEl = modal.querySelector('.comp-topbar');
    const apiToggle = modal.querySelector('#compApiToggle');
    const customApiEl = modal.querySelector('#compCustomApi');
    const workspaceEl = modal.querySelector('.comp-workspace');
    const panels = [
      { key: 'minInput', name: 'input', cls: 'min-input', btn: modal.querySelector('#compMinInput'), box: modal.querySelector('.comp-stdin-box') },
      { key: 'minOutput', name: 'output', cls: 'min-output', btn: modal.querySelector('#compMinOutput'), box: modal.querySelector('.comp-output-box') }
    ];

    let activeLang = 'java';
    let editorReady = false;
    const versions = {
      python: LANGS.python.defaultVersion,
      javascript: LANGS.javascript.defaultVersion,
      java: LANGS.java.defaultVersion
    };
    const filesByLang = {
      python: [{ name: LANGS.python.ext, code: LANGS.python.code }],
      javascript: [{ name: LANGS.javascript.ext, code: LANGS.javascript.code }],
      java: [{ name: LANGS.java.ext, code: LANGS.java.code }]
    };
    const activeFileIdx = { python: 0, javascript: 0, java: 0 };
    function getActiveFile(lang) {
      const l = lang || activeLang;
      const list = filesByLang[l];
      const idx = Math.min(Math.max(0, activeFileIdx[l] || 0), list.length - 1);
      activeFileIdx[l] = idx;
      return list[idx];
    }
    function getActiveFileName(lang) {
      return getActiveFile(lang).name;
    }
    const buffers = {};
    ['python', 'javascript', 'java'].forEach((l) => {
      Object.defineProperty(buffers, l, {
        enumerable: true,
        get() { return getActiveFile(l).code; },
        set(val) { getActiveFile(l).code = val; }
      });
    });
    const stdinBuffers = {
      python: LANGS.python.stdin,
      javascript: LANGS.javascript.stdin,
      java: LANGS.java.stdin
    };

    let initialLang = 'java';
    if (isStandalone) {
      try {
        const params = new URLSearchParams(window.location.search);
        const qLang = params.get('lang');
        const saved = JSON.parse(localStorage.getItem('compilerTransfer.v1') || 'null');
        if (saved) {
          if (saved.filesByLang) {
            for (const l of ['python', 'javascript', 'java']) {
              if (Array.isArray(saved.filesByLang[l]) && saved.filesByLang[l].length) filesByLang[l] = saved.filesByLang[l];
            }
          }
          if (saved.activeFileIdx) Object.assign(activeFileIdx, saved.activeFileIdx);
          if (saved.buffers && !saved.filesByLang) {
            for (const l of ['python', 'javascript', 'java']) {
              if (typeof saved.buffers[l] === 'string') filesByLang[l][0].code = saved.buffers[l];
            }
          }
          if (saved.stdinBuffers) Object.assign(stdinBuffers, saved.stdinBuffers);
          if (saved.versions) Object.assign(versions, saved.versions);
        }
        if (qLang && LANGS[qLang]) initialLang = qLang;
      } catch (_) {}
    }

    try { customApiEl.value = localStorage.getItem('compilerJavaApi') || ''; } catch (_) {}
    customApiEl.addEventListener('input', () => {
      try { localStorage.setItem('compilerJavaApi', customApiEl.value.trim()); } catch (_) {}
    });
    apiToggle.addEventListener('click', () => {
      customApiEl.style.display = customApiEl.style.display === 'none' ? 'block' : 'none';
    });

    const FONT_MAP = {
      jetbrains: "'JetBrains Mono', 'DM Mono', monospace",
      fira: "'Fira Code', 'DM Mono', monospace",
      dm: "'DM Mono', monospace",
      source: "'Source Code Pro', 'DM Mono', monospace",
      system: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
    };
    const DEFAULT_PREFS = {
      fontFamily: 'jetbrains',
      fontSize: '12.5px',
      uiScale: '1',
      fontWeight: '500',
      editorTheme: 'auto',
      tabSize: 'auto',
      ligatures: false,
      wordWrap: false,
      lineNumbers: true,
      indentGuides: true,
      autoPairs: true,
      minInput: false,
      minOutput: false,
      ioWidth: null,
      ioHeight: null,
      inHeight: null,
      dock: 'right',
      inWidth: null
    };
    let prefs = Object.assign({}, DEFAULT_PREFS);
    try {
      const savedPrefs = JSON.parse(localStorage.getItem('compilerPrefs.v1') || 'null');
      if (savedPrefs && typeof savedPrefs === 'object') Object.assign(prefs, savedPrefs);
    } catch (_) {}

    function getIndentSize(lang) {
      if (prefs.tabSize === '2' || prefs.tabSize === '4') return Number(prefs.tabSize);
      return LANGS[lang || activeLang].indent || 4;
    }

    const ioEl = modal.querySelector('.comp-io-pane');
    const mainSplit = modal.querySelector('#compSplitMain');
    const ioSplit = modal.querySelector('#compSplitIo');
    const COLLAPSE_BELOW = 0.1; // Input/Output closes when released with the code above 90%.
    const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

    const DOCK_ICONS = {
      bottom: '<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><rect x="1.7" y="2.7" width="12.6" height="10.6" rx="1.5"/><path d="M2 9.5h12"/></svg>',
      right: '<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><rect x="1.7" y="2.7" width="12.6" height="10.6" rx="1.5"/><path d="M9.8 3v10"/></svg>'
    };
    // Input and output sit side by side when docked at the bottom of a wide screen.
    const ioRow = () => getComputedStyle(ioEl).flexDirection === 'row';
    const inShare = () => {
      const box = modal.querySelector('.comp-stdin-box').getBoundingClientRect();
      const io = ioEl.getBoundingClientRect();
      return ioRow() ? box.width / io.width : box.height / io.height;
    };

    function savePrefs() {
      try { localStorage.setItem('compilerPrefs.v1', JSON.stringify(prefs)); } catch (_) {}
    }

    function applyPanels() {
      panels.forEach(({ key, name, cls, btn }) => {
        const min = Boolean(prefs[key]);
        workspaceEl.classList.toggle(cls, min);
        btn.textContent = min ? '+' : '\u2212';
        btn.title = (min ? 'Restore ' : 'Minimize ') + name;
        btn.setAttribute('aria-label', btn.title);
        btn.setAttribute('aria-expanded', String(!min));
      });
      // The dock class only has an effect on screens wide enough to choose a side.
      const bottom = prefs.dock === 'bottom';
      workspaceEl.classList.toggle('dock-bottom', bottom);
      dockBtn.innerHTML = DOCK_ICONS[bottom ? 'right' : 'bottom'];
      dockBtn.title = 'Move input/output to the ' + (bottom ? 'right side' : 'bottom');
      dockBtn.setAttribute('aria-label', dockBtn.title);
      [[workspaceEl, '--comp-io-w', prefs.ioWidth], [workspaceEl, '--comp-io-h', prefs.ioHeight], [ioEl, '--comp-in-h', prefs.inHeight], [ioEl, '--comp-in-w', prefs.inWidth]]
        .forEach(([el, name, share]) => {
          if (share) el.style.setProperty(name, (share * 100).toFixed(2) + '%');
          else el.style.removeProperty(name);
        });
      workspaceEl.classList.toggle('sized', Boolean(prefs.ioHeight));
      ioEl.classList.toggle('sized-in', Boolean(prefs.inHeight) && !ioRow());
    }

    function setPanelMinimized(panel, min) {
      prefs[panel.key] = min;
      applyPanels();
      savePrefs();
    }

    panels.forEach((panel) => {
      // The whole header restores a minimized panel; only the button minimizes it.
      panel.box.querySelector('.comp-pane-head').addEventListener('click', (e) => {
        if (e.target.closest('button') === panel.btn) setPanelMinimized(panel, !prefs[panel.key]);
        else if (prefs[panel.key] && !e.target.closest('button')) setPanelMinimized(panel, false);
      });
    });

    const sideBySide = () => {
      const r = mainSplit.getBoundingClientRect();
      return r.height > r.width;
    };
    let beforeResize = prefs;
    const mainKey = () => (sideBySide() ? 'ioWidth' : 'ioHeight');
    const ioShare = () => {
      const io = ioEl.getBoundingClientRect();
      const all = workspaceEl.getBoundingClientRect();
      return sideBySide() ? io.width / all.width : io.height / all.height;
    };

    // While dragging, the panel follows the pointer. share = the part given to input/output.
    function resizeMain(share) {
      if (beforeResize.minInput && beforeResize.minOutput) prefs.minInput = prefs.minOutput = false;
      prefs[mainKey()] = clamp(share, 0.02, 0.75);
      applyPanels();
    }

    // On release, a sliver closes; the earlier size is kept for reopening.
    function settleMain() {
      const key = mainKey();
      if (prefs[key] >= COLLAPSE_BELOW) return;
      prefs.minInput = prefs.minOutput = true;
      prefs[key] = beforeResize[key];
      applyPanels();
    }

    function dragSplitter(el, begin, move, end) {
      el.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        beforeResize = Object.assign({}, prefs);
        const start = begin();
        let moved = false;
        const onMove = (ev) => {
          const dx = ev.clientX - e.clientX;
          const dy = ev.clientY - e.clientY;
          if (!moved && !dx && !dy) return;
          moved = true;
          workspaceEl.classList.add('resizing');
          move(dx, dy, start);
        };
        el.setPointerCapture(e.pointerId);
        el.classList.add('dragging');
        el.addEventListener('pointermove', onMove);
        el.addEventListener('lostpointercapture', () => {
          el.removeEventListener('pointermove', onMove);
          el.classList.remove('dragging');
          workspaceEl.classList.remove('resizing');
          if (moved) end();
          savePrefs();
        }, { once: true });
      });
    }

    dragSplitter(mainSplit, () => {
      const all = workspaceEl.getBoundingClientRect();
      return { share: ioShare(), size: sideBySide() ? all.width : all.height };
    }, (dx, dy, start) => {
      resizeMain(start.share - (sideBySide() ? dx : dy) / start.size);
    }, settleMain);

    const inKey = () => (ioRow() ? 'inWidth' : 'inHeight');
    dragSplitter(ioSplit, () => ({ share: inShare(), all: ioRow() ? ioEl.getBoundingClientRect().width : ioEl.getBoundingClientRect().height }), (dx, dy, start) => {
      prefs.minInput = prefs.minOutput = false;
      prefs[inKey()] = clamp(start.share + (ioRow() ? dx : dy) / start.all, 0.04, 0.96);
      applyPanels();
    }, () => {
      // Released with only its header showing: that panel is meant to be closed.
      const head = modal.querySelector('.comp-stdin-box .comp-pane-head').getBoundingClientRect().height;
      const edge = ioRow() ? COLLAPSE_BELOW : Math.max(COLLAPSE_BELOW, (head + 12) / ioEl.getBoundingClientRect().height);
      const share = prefs[inKey()];
      const key = share < edge ? 'minInput' : share > 1 - edge ? 'minOutput' : '';
      if (!key) return;
      prefs[key] = true;
      prefs[inKey()] = beforeResize[inKey()];
      applyPanels();
    });

    mainSplit.addEventListener('keydown', (e) => {
      const side = sideBySide();
      const dir = e.key === (side ? 'ArrowLeft' : 'ArrowUp') ? 1 : e.key === (side ? 'ArrowRight' : 'ArrowDown') ? -1 : 0;
      if (!dir) return;
      e.preventDefault();
      const closed = prefs.minInput && prefs.minOutput;
      if (closed && dir < 0) return;
      beforeResize = Object.assign({}, prefs);
      resizeMain(closed ? COLLAPSE_BELOW : ioShare() + dir * 0.03);
      settleMain();
      savePrefs();
    });
    ioSplit.addEventListener('keydown', (e) => {
      const row = ioRow();
      const dir = e.key === (row ? 'ArrowRight' : 'ArrowDown') ? 1 : e.key === (row ? 'ArrowLeft' : 'ArrowUp') ? -1 : 0;
      if (!dir) return;
      e.preventDefault();
      const share = inShare();
      prefs.minInput = prefs.minOutput = false;
      prefs[inKey()] = clamp(share + dir * 0.04, 0.15, 0.85);
      applyPanels();
      savePrefs();
    });
    dockBtn.addEventListener('click', () => {
      prefs.dock = prefs.dock === 'bottom' ? 'right' : 'bottom';
      applyEditorPrefs();
    });
    mainSplit.addEventListener('dblclick', () => {
      prefs.ioWidth = prefs.ioHeight = null;
      applyPanels();
      savePrefs();
    });
    ioSplit.addEventListener('dblclick', () => {
      prefs.inHeight = null;
      applyPanels();
      savePrefs();
    });

    function applyEditorPrefs() {
      applyPanels();
      const pane = modal.querySelector('.comp-editor-pane');
      const fontCss = FONT_MAP[prefs.fontFamily] || FONT_MAP.jetbrains;
      pane.style.setProperty('--comp-font', fontCss);
      pane.style.setProperty('--comp-size', prefs.fontSize || '12.5px');
      pane.style.setProperty('--comp-weight', prefs.fontWeight || '500');
      const theme = EDITOR_THEMES[prefs.editorTheme];
      if (!theme) prefs.editorTheme = 'auto';
      Object.keys(editorThemeVars(EDITOR_THEMES.dracula)).forEach((name) => pane.style.removeProperty(name));
      if (theme) {
        Object.entries(editorThemeVars(theme)).forEach(([name, value]) => pane.style.setProperty(name, value));
        pane.setAttribute('data-comp-theme', prefs.editorTheme);
        pane.setAttribute('data-comp-type', theme[1]);
      } else {
        pane.removeAttribute('data-comp-theme');
        pane.removeAttribute('data-comp-type');
      }
      stageEl.classList.toggle('ligatures-on', Boolean(prefs.ligatures));
      stageEl.classList.toggle('wrap-on', Boolean(prefs.wordWrap));
      stageEl.classList.toggle('no-guides', !prefs.indentGuides);
      codeEl.setAttribute('wrap', prefs.wordWrap ? 'soft' : 'off');
      gutterEl.style.display = prefs.lineNumbers ? 'block' : 'none';
      const ts = String(getIndentSize(activeLang));
      codeEl.style.tabSize = highlightEl.style.tabSize = ts;

      prefFontEl.value = prefs.fontFamily;
      prefSizeEl.value = prefs.fontSize;
      prefUiEl.value = prefs.uiScale;
      modal.style.setProperty('--comp-ui', prefs.uiScale);
      fitLayout();
      prefWeightEl.value = prefs.fontWeight;
      prefThemeEl.value = prefs.editorTheme;
      prefTabEl.value = String(prefs.tabSize);
      prefLigEl.checked = Boolean(prefs.ligatures);
      prefWrapEl.checked = Boolean(prefs.wordWrap);
      prefGutterEl.checked = Boolean(prefs.lineNumbers);
      prefGuidesEl.checked = Boolean(prefs.indentGuides);
      prefPairsEl.checked = Boolean(prefs.autoPairs);
      prefDockEl.value = prefs.dock;
      savePrefs();
      updateGutter();
    }

    [
      [prefFontEl, 'fontFamily', 'value'],
      [prefSizeEl, 'fontSize', 'value'],
      [prefUiEl, 'uiScale', 'value'],
      [prefWeightEl, 'fontWeight', 'value'],
      [prefThemeEl, 'editorTheme', 'value'],
      [prefTabEl, 'tabSize', 'value'],
      [prefLigEl, 'ligatures', 'checked'],
      [prefWrapEl, 'wordWrap', 'checked'],
      [prefGutterEl, 'lineNumbers', 'checked'],
      [prefGuidesEl, 'indentGuides', 'checked'],
      [prefPairsEl, 'autoPairs', 'checked'],
      [prefDockEl, 'dock', 'value']
    ].forEach(([el, key, prop]) => {
      el.addEventListener('change', () => {
        prefs[key] = el[prop];
        applyEditorPrefs();
      });
    });

    setResetBtn.addEventListener('click', () => {
      prefs = Object.assign({}, DEFAULT_PREFS);
      applyEditorPrefs();
      if (window.showToast) window.showToast('Editor settings reset to defaults', '⚙');
    });

    setBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = setPop.hidden;
      closeFilePops();
      closeVerMenu();
      setPop.hidden = !willOpen;
      setBtn.setAttribute('aria-expanded', String(willOpen));
      setBtn.classList.toggle('active', willOpen);
    });

    function esc(s) {
      return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    const KW_CTRL_SETS = {
      java: new Set(['import','package','return','if','else','for','while','do','switch','case','default','break','continue','try','catch','finally','throw','throws','yield']),
      javascript: new Set(['import','export','from','as','return','if','else','for','while','do','switch','case','default','break','continue','try','catch','finally','throw','await','yield']),
      python: new Set(['import','from','as','return','if','elif','else','for','while','break','continue','pass','try','except','finally','raise','with','yield','await'])
    };
    const KW_SETS = {
      java: new Set(['abstract','assert','boolean','byte','char','class','const','double','enum','extends','final','float','implements','instanceof','int','interface','long','native','new','private','protected','public','short','static','strictfp','super','synchronized','this','transient','var','void','volatile','record','sealed','permits']),
      javascript: new Set(['async','class','const','debugger','delete','extends','function','in','instanceof','let','new','of','static','super','this','typeof','var','void']),
      python: new Set(['and','assert','async','class','def','del','global','in','is','lambda','nonlocal','not','or'])
    };
    const CONST_SETS = {
      java: new Set(['true','false','null']),
      javascript: new Set(['true','false','null','undefined','NaN','Infinity','globalThis']),
      python: new Set(['True','False','None'])
    };
    const TYPE_SETS = {
      java: new Set(['String','System','Object','Integer','Long','Double','Float','Boolean','Character','List','ArrayList','Map','HashMap','Set','HashSet','Arrays','Collections','Scanner','Math','StringBuilder','Optional','Stream','Collectors','Exception','RuntimeException','Thread','Main']),
      javascript: new Set(['console','Math','JSON','Object','Array','String','Number','Boolean','Map','Set','WeakMap','WeakSet','Promise','Date','RegExp','Error','Intl','Symbol','BigInt','window','document']),
      python: new Set(['print','len','range','int','str','float','bool','list','dict','set','tuple','sum','min','max','abs','enumerate','zip','sorted','map','filter','input','open','type','isinstance','Exception','ValueError'])
    };

    const SNIPPETS = {
      java: [
        { trigger: 'sout', kind: 'snippet', detail: 'System.out.println()', body: 'System.out.println(|);' },
        { trigger: 'sysout', kind: 'snippet', detail: 'System.out.println()', body: 'System.out.println(|);' },
        { trigger: 'serr', kind: 'snippet', detail: 'System.err.println()', body: 'System.err.println(|);' },
        { trigger: 'souf', kind: 'snippet', detail: 'System.out.printf()', body: 'System.out.printf("|%n");' },
        { trigger: 'psvm', kind: 'snippet', detail: 'public static void main', body: 'public static void main(String[] args) {\n    |\n}' },
        { trigger: 'main', kind: 'snippet', detail: 'public static void main', body: 'public static void main(String[] args) {\n    |\n}' },
        { trigger: 'fori', kind: 'snippet', detail: 'for (int i = 0; i < n; i++)', body: 'for (int i = 0; i < |; i++) {\n    \n}' },
        { trigger: 'forr', kind: 'snippet', detail: 'Reverse for loop', body: 'for (int i = | - 1; i >= 0; i--) {\n    \n}' },
        { trigger: 'iter', kind: 'snippet', detail: 'for (var item : col)', body: 'for (var item : |) {\n    \n}' },
        { trigger: 'foreach', kind: 'snippet', detail: 'Enhanced for-each loop', body: 'for (var item : |) {\n    \n}' },
        { trigger: 'while', kind: 'snippet', detail: 'while condition loop', body: 'while (|) {\n    \n}' },
        { trigger: 'ifelse', kind: 'snippet', detail: 'if / else block', body: 'if (|) {\n    \n} else {\n    \n}' },
        { trigger: 'switch', kind: 'snippet', detail: 'switch expression', body: 'switch (|) {\n    case 1 -> ;\n    default -> ;\n}' },
        { trigger: 'trycatch', kind: 'snippet', detail: 'try / catch block', body: 'try {\n    |\n} catch (Exception e) {\n    e.printStackTrace();\n}' },
        { trigger: 'scanner', kind: 'snippet', detail: 'Scanner(System.in)', body: 'Scanner sc = new Scanner(System.in);|' },
        { trigger: 'br', kind: 'snippet', detail: 'BufferedReader stdin', body: 'BufferedReader br = new BufferedReader(new InputStreamReader(System.in));|' },
        { trigger: 'st', kind: 'snippet', detail: 'StringTokenizer line', body: 'StringTokenizer st = new StringTokenizer(|);' },
        { trigger: 'list', kind: 'snippet', detail: 'List<Integer> ArrayList', body: 'List<Integer> list = new ArrayList<>();|' },
        { trigger: 'map', kind: 'snippet', detail: 'Map<Integer, Integer> HashMap', body: 'Map<Integer, Integer> map = new HashMap<>();|' },
        { trigger: 'set', kind: 'snippet', detail: 'Set<Integer> HashSet', body: 'Set<Integer> set = new HashSet<>();|' },
        { trigger: 'stack', kind: 'snippet', detail: 'Deque<Integer> stack', body: 'Deque<Integer> stack = new ArrayDeque<>();|' },
        { trigger: 'queue', kind: 'snippet', detail: 'Queue<Integer> queue', body: 'Queue<Integer> queue = new ArrayDeque<>();|' },
        { trigger: 'pq', kind: 'snippet', detail: 'PriorityQueue min-heap', body: 'PriorityQueue<Integer> pq = new PriorityQueue<>();|' },
        { trigger: 'minheap', kind: 'snippet', detail: 'Min-heap PriorityQueue', body: 'PriorityQueue<Integer> pq = new PriorityQueue<>();|' },
        { trigger: 'maxheap', kind: 'snippet', detail: 'Max-heap PriorityQueue', body: 'PriorityQueue<Integer> pq = new PriorityQueue<>((a, b) -> Integer.compare(b, a));|' },
        { trigger: 'sb', kind: 'snippet', detail: 'StringBuilder buffer', body: 'StringBuilder sb = new StringBuilder(|);' },
        { trigger: 'cls', kind: 'snippet', detail: 'class declaration', body: 'class | {\n    \n}' },
        { trigger: 'System.out.println', kind: 'method', detail: 'Print line to stdout', body: 'System.out.println(|);' },
        { trigger: 'System.out.print', kind: 'method', detail: 'Print inline to stdout', body: 'System.out.print(|);' },
        { trigger: 'System.out.printf', kind: 'method', detail: 'Formatted print', body: 'System.out.printf("|%n");' },
        { trigger: 'Arrays.toString', kind: 'method', detail: 'Format array as string', body: 'Arrays.toString(|)' },
        { trigger: 'Arrays.sort', kind: 'method', detail: 'Sort array in place', body: 'Arrays.sort(|);' },
        { trigger: 'Arrays.fill', kind: 'method', detail: 'Fill array with value', body: 'Arrays.fill(|, 0);' },
        { trigger: 'Collections.sort', kind: 'method', detail: 'Sort list in place', body: 'Collections.sort(|);' },
        { trigger: 'Collections.reverse', kind: 'method', detail: 'Reverse list in place', body: 'Collections.reverse(|);' },
        { trigger: 'Math.max', kind: 'method', detail: 'Maximum of two values', body: 'Math.max(|, )' },
        { trigger: 'Math.min', kind: 'method', detail: 'Minimum of two values', body: 'Math.min(|, )' },
        { trigger: 'Integer.parseInt', kind: 'method', detail: 'Parse string to int', body: 'Integer.parseInt(|)' },
        { trigger: 'StringBuilder', kind: 'class', detail: 'Mutable string builder', body: 'StringBuilder sb = new StringBuilder(|);' },
        { trigger: 'ArrayList', kind: 'class', detail: 'Resizable list collection', body: 'List<|> list = new ArrayList<>();' },
        { trigger: 'HashMap', kind: 'class', detail: 'Key-value hash map', body: 'Map<|, ?> map = new HashMap<>();' },
        { trigger: 'HashSet', kind: 'class', detail: 'Unique hash set', body: 'Set<|> set = new HashSet<>();' },
        { trigger: 'PriorityQueue', kind: 'class', detail: 'Heap priority queue', body: 'PriorityQueue<|> pq = new PriorityQueue<>();' }
      ],
      python: [
        { trigger: 'pr', kind: 'snippet', detail: 'print()', body: 'print(|)' },
        { trigger: 'pf', kind: 'snippet', detail: 'print(f"...")', body: 'print(f"|")' },
        { trigger: 'def', kind: 'snippet', detail: 'def func():', body: 'def |():\n    pass' },
        { trigger: 'cls', kind: 'snippet', detail: 'class with __init__', body: 'class |:\n    def __init__(self):\n        pass' },
        { trigger: 'init', kind: 'snippet', detail: 'def __init__(self):', body: 'def __init__(self, |):\n    pass' },
        { trigger: 'fori', kind: 'snippet', detail: 'for i in range(n):', body: 'for i in range(|):\n    ' },
        { trigger: 'forr', kind: 'snippet', detail: 'Reverse range loop', body: 'for i in range(| - 1, -1, -1):\n    ' },
        { trigger: 'fore', kind: 'snippet', detail: 'for idx, val in enumerate()', body: 'for idx, val in enumerate(|):\n    ' },
        { trigger: 'while', kind: 'snippet', detail: 'while condition:', body: 'while |:\n    ' },
        { trigger: 'ifelse', kind: 'snippet', detail: 'if / else block', body: 'if |:\n    pass\nelse:\n    pass' },
        { trigger: 'lc', kind: 'snippet', detail: 'List comprehension', body: '[x for x in |]' },
        { trigger: 'dc', kind: 'snippet', detail: 'Dict comprehension', body: '{k: v for k, v in |}' },
        { trigger: 'grid', kind: 'snippet', detail: '2D matrix grid', body: '[[0] * m for _ in range(|)]' },
        { trigger: 'deque', kind: 'snippet', detail: 'collections.deque BFS queue', body: 'from collections import deque\nq = deque([|])' },
        { trigger: 'counter', kind: 'snippet', detail: 'collections.Counter', body: 'from collections import Counter\ncounts = Counter(|)' },
        { trigger: 'ddict', kind: 'snippet', detail: 'collections.defaultdict', body: 'from collections import defaultdict\nadj = defaultdict(list)|' },
        { trigger: 'heap', kind: 'snippet', detail: 'import heapq min-heap', body: 'import heapq\nh = []\nheapq.heappush(h, |)' },
        { trigger: 'lru', kind: 'snippet', detail: '@lru_cache(None) memoization', body: 'from functools import lru_cache\n@lru_cache(None)\ndef dfs(|):\n    pass' },
        { trigger: 'inf', kind: 'snippet', detail: 'float("inf") infinity', body: 'float("inf")|' },
        { trigger: 'readline', kind: 'snippet', detail: 'Fast sys.stdin input', body: 'import sys\nline = sys.stdin.readline().strip()|' },
        { trigger: 'tryexcept', kind: 'snippet', detail: 'try / except block', body: 'try:\n    |\nexcept Exception as e:\n    print(e)' },
        { trigger: 'ifmain', kind: 'snippet', detail: 'if __name__ == "__main__":', body: 'if __name__ == "__main__":\n    |' },
        { trigger: 'main', kind: 'snippet', detail: 'def main() + entrypoint', body: 'def main():\n    |\n\n\nif __name__ == "__main__":\n    main()' },
        { trigger: 'print', kind: 'method', detail: 'Print to stdout', body: 'print(|)' },
        { trigger: 'enumerate', kind: 'method', detail: 'Index + value iterator', body: 'enumerate(|)' },
        { trigger: 'sorted', kind: 'method', detail: 'Return sorted list', body: 'sorted(|)' },
        { trigger: 'bisect_left', kind: 'method', detail: 'Binary search lower bound', body: 'bisect_left(|, target)' },
        { trigger: 'zip', kind: 'method', detail: 'Zip parallel iterables', body: 'zip(|, )' }
      ],
      javascript: [
        { trigger: 'clg', kind: 'snippet', detail: 'console.log()', body: 'console.log(|);' },
        { trigger: 'log', kind: 'snippet', detail: 'console.log()', body: 'console.log(|);' },
        { trigger: 'cerr', kind: 'snippet', detail: 'console.error()', body: 'console.error(|);' },
        { trigger: 'cwarn', kind: 'snippet', detail: 'console.warn()', body: 'console.warn(|);' },
        { trigger: 'ctab', kind: 'snippet', detail: 'console.table()', body: 'console.table(|);' },
        { trigger: 'fn', kind: 'snippet', detail: 'function name() {}', body: 'function |() {\n  \n}' },
        { trigger: 'afn', kind: 'snippet', detail: 'const fn = () => {}', body: 'const | = () => {\n  \n};' },
        { trigger: 'asyncfn', kind: 'snippet', detail: 'async function', body: 'async function |() {\n  \n}' },
        { trigger: 'cls', kind: 'snippet', detail: 'class declaration', body: 'class | {\n  constructor() {\n    \n  }\n}' },
        { trigger: 'fori', kind: 'snippet', detail: 'for (let i = 0; i < n; i++)', body: 'for (let i = 0; i < |; i++) {\n  \n}' },
        { trigger: 'forr', kind: 'snippet', detail: 'Reverse for loop', body: 'for (let i = | - 1; i >= 0; i--) {\n  \n}' },
        { trigger: 'forof', kind: 'snippet', detail: 'for (const item of arr)', body: 'for (const item of |) {\n  \n}' },
        { trigger: 'forin', kind: 'snippet', detail: 'for (const key in obj)', body: 'for (const key in |) {\n  \n}' },
        { trigger: 'while', kind: 'snippet', detail: 'while condition loop', body: 'while (|) {\n  \n}' },
        { trigger: 'ifelse', kind: 'snippet', detail: 'if / else block', body: 'if (|) {\n  \n} else {\n  \n}' },
        { trigger: 'trycatch', kind: 'snippet', detail: 'try / catch block', body: 'try {\n  |\n} catch (err) {\n  console.error(err);\n}' },
        { trigger: 'map', kind: 'snippet', detail: 'new Map() hash map', body: 'const map = new Map(|);' },
        { trigger: 'set', kind: 'snippet', detail: 'new Set() unique set', body: 'const set = new Set(|);' },
        { trigger: 'arr2d', kind: 'snippet', detail: '2D matrix array', body: 'const grid = Array.from({ length: | }, () => Array(m).fill(0));' },
        { trigger: 'sortasc', kind: 'snippet', detail: 'Numeric ascending sort', body: '.sort((a, b) => a - b)|' },
        { trigger: 'sortdesc', kind: 'snippet', detail: 'Numeric descending sort', body: '.sort((a, b) => b - a)|' },
        { trigger: 'console.log', kind: 'method', detail: 'Log output to console', body: 'console.log(|);' },
        { trigger: 'JSON.stringify', kind: 'method', detail: 'Serialize to JSON', body: 'JSON.stringify(|)' },
        { trigger: 'JSON.parse', kind: 'method', detail: 'Parse JSON string', body: 'JSON.parse(|)' },
        { trigger: 'Object.entries', kind: 'method', detail: 'Key-value pairs array', body: 'Object.entries(|)' },
        { trigger: 'Math.max', kind: 'method', detail: 'Maximum number', body: 'Math.max(|)' },
        { trigger: 'Math.min', kind: 'method', detail: 'Minimum number', body: 'Math.min(|)' },
        { trigger: 'Promise.all', kind: 'method', detail: 'Await parallel promises', body: 'await Promise.all([|])' }
      ]
    };

    let suggestItems = [];
    let suggestIdx = 0;
    let suggestStart = 0;

    function measureCharWidth() {
      const canvas = measureCharWidth._c || (measureCharWidth._c = document.createElement('canvas'));
      const ctx = canvas.getContext('2d');
      const cs = getComputedStyle(codeEl);
      ctx.font = cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
      return ctx.measureText('M').width || 7.5;
    }

    function hideSuggest() {
      suggestItems = [];
      suggestEl.hidden = true;
      suggestEl.innerHTML = '';
    }

    function applySnippetItem(item, startPos, endPos) {
      const text = codeEl.value;
      const lineStart = text.lastIndexOf('\n', startPos - 1) + 1;
      const lineIndent = (text.slice(lineStart, startPos).match(/^\s+/) || [''])[0];
      const expanded = item.body.replace(/\n/g, '\n' + lineIndent);
      const caretOffset = expanded.indexOf('|');
      const cleanBody = expanded.replace('|', '');
      codeEl.value = text.slice(0, startPos) + cleanBody + text.slice(endPos);
      const nextPos = startPos + (caretOffset === -1 ? cleanBody.length : caretOffset);
      codeEl.selectionStart = codeEl.selectionEnd = nextPos;
      buffers[activeLang] = codeEl.value;
      hideSuggest();
      updateGutter();
    }

    function renderSuggestMenu(forceOpen) {
      const pos = codeEl.selectionStart || 0;
      if (pos !== codeEl.selectionEnd) { hideSuggest(); return; }
      const before = codeEl.value.slice(0, pos);
      const match = before.match(/([A-Za-z_][A-Za-z0-9_.]*)$/);
      if (!match && !forceOpen) { hideSuggest(); return; }
      const prefix = match ? match[1] : '';
      if (!forceOpen && prefix.length < 2 && !prefix.includes('.')) { hideSuggest(); return; }
      const lower = prefix.toLowerCase();
      const pool = SNIPPETS[activeLang] || [];
      const matches = prefix
        ? pool.filter((s) => s.trigger.toLowerCase().startsWith(lower) && s.trigger !== prefix)
        : pool.slice(0, 7);
      if (!matches.length) { hideSuggest(); return; }

      suggestItems = matches.slice(0, 7);
      suggestIdx = 0;
      suggestStart = pos - prefix.length;

      suggestEl.innerHTML = suggestItems.map((it, idx) => (
        '<button type="button" class="comp-suggest-item' + (idx === 0 ? ' active' : '') + '" data-idx="' + idx + '">' +
          '<span class="comp-sug-kind ' + it.kind + '">' + (it.kind === 'snippet' ? '⚡' : it.kind === 'class' ? 'C' : 'ƒ') + '</span>' +
          '<span class="comp-sug-label">' + esc(it.trigger) + '</span>' +
          '<span class="comp-sug-detail">' + esc(it.detail) + '</span>' +
        '</button>'
      )).join('');

      const lines = before.split('\n');
      const ln = lines.length - 1;
      const col = lines[ln].length;
      const lineH = parseFloat(getComputedStyle(codeEl).lineHeight) || 20.6;
      const chW = measureCharWidth();
      const wrapped = stageEl.classList.contains('wrap-on');
      const lineEl = wrapped ? highlightEl.querySelectorAll('.comp-hl-line')[ln] : null;
      const below = lineEl ? lineEl.offsetTop + lineEl.offsetHeight : 14 + (ln + 1) * lineH;
      const x = wrapped ? 16 : 16 + col * chW - codeEl.scrollLeft;
      const left = Math.min(Math.max(12, x), Math.max(12, stageEl.clientWidth - 290));
      const top = Math.min(Math.max(12, below - codeEl.scrollTop + 4), Math.max(12, stageEl.clientHeight - 180));
      suggestEl.style.left = left + 'px';
      suggestEl.style.top = top + 'px';
      suggestEl.hidden = false;
    }

    function tokenizeLines(src, lang) {
      const ctrlKws = KW_CTRL_SETS[lang] || KW_CTRL_SETS.java;
      const kws = KW_SETS[lang] || KW_SETS.java;
      const consts = CONST_SETS[lang] || CONST_SETS.java;
      const types = TYPE_SETS[lang] || TYPE_SETS.java;
      const lines = [[]];
      const brStack = [];
      let prevSig = '';
      const pushTok = (cls, text) => {
        const cur = lines[lines.length - 1];
        const last = cur[cur.length - 1];
        if (last && last.cls === cls) last.text += text;
        else cur.push({ cls, text });
      };
      const pushSplit = (cls, text) => {
        const parts = text.split('\n');
        parts.forEach((p, idx) => {
          if (p) pushTok(cls, p);
          if (idx < parts.length - 1) lines.push([]);
        });
      };

      let i = 0;
      const n = src.length;
      while (i < n) {
        const ch = src[i];
        if (ch === '\n') {
          lines.push([]);
          i++;
          continue;
        }
        if (ch === ' ' || ch === '\t' || ch === '\r') {
          let j = i + 1;
          while (j < n && (src[j] === ' ' || src[j] === '\t')) j++;
          pushTok('ws', src.slice(i, j).replace(/\t/g, ' '.repeat(getIndentSize(lang))));
          i = j;
          continue;
        }
        if (lang === 'python' && ch === '#') {
          let j = src.indexOf('\n', i);
          if (j === -1) j = n;
          pushTok('tok-cmt', src.slice(i, j));
          i = j;
          continue;
        }
        if (lang !== 'python' && ch === '/' && src[i + 1] === '/') {
          let j = src.indexOf('\n', i);
          if (j === -1) j = n;
          pushTok('tok-cmt', src.slice(i, j));
          i = j;
          continue;
        }
        if (lang !== 'python' && ch === '/' && src[i + 1] === '*') {
          let j = src.indexOf('*/', i + 2);
          j = j === -1 ? n : j + 2;
          pushSplit('tok-cmt', src.slice(i, j));
          i = j;
          continue;
        }
        if (lang === 'python' && (src.slice(i, i + 3) === '"""' || src.slice(i, i + 3) === "'''")) {
          const q = src.slice(i, i + 3);
          let j = src.indexOf(q, i + 3);
          j = j === -1 ? n : j + 3;
          pushSplit('tok-str', src.slice(i, j));
          prevSig = 'str';
          i = j;
          continue;
        }
        if (ch === '"' || ch === "'" || (lang === 'javascript' && ch === '`')) {
          const q = ch;
          let j = i + 1;
          while (j < n) {
            if (src[j] === '\\') { j += 2; continue; }
            if (src[j] === '\n' && q !== '`') break;
            if (src[j] === q) { j++; break; }
            j++;
          }
          pushSplit('tok-str', src.slice(i, j));
          prevSig = 'str';
          i = j;
          continue;
        }
        if (ch === '@' && /[A-Za-z_]/.test(src[i + 1] || '')) {
          let j = i + 2;
          while (j < n && /[A-Za-z0-9_]/.test(src[j])) j++;
          pushTok('tok-anno', src.slice(i, j));
          prevSig = 'anno';
          i = j;
          continue;
        }
        if (/[0-9]/.test(ch) || (ch === '.' && /[0-9]/.test(src[i + 1] || ''))) {
          let j = i + 1;
          while (j < n && /[0-9A-Fa-fxXbBoO_.eElLfF]/.test(src[j])) j++;
          pushTok('tok-num', src.slice(i, j));
          prevSig = 'num';
          i = j;
          continue;
        }
        if (/[A-Za-z_$]/.test(ch)) {
          let j = i + 1;
          while (j < n && /[A-Za-z0-9_$]/.test(src[j])) j++;
          const word = src.slice(i, j);
          let k = j;
          while (k < n && (src[k] === ' ' || src[k] === '\t')) k++;
          const nextCh = src[k] || '';
          let cls = 'tok-id';
          if (ctrlKws.has(word)) cls = 'tok-kw-ctrl';
          else if (kws.has(word)) cls = 'tok-kw';
          else if (consts.has(word)) cls = 'tok-const';
          else if (prevSig === 'class') cls = 'tok-type';
          else if (nextCh === '(' && prevSig !== 'new') cls = 'tok-fn';
          else if (types.has(word) || (lang === 'java' && /^[A-Z][A-Za-z0-9_]*$/.test(word))) cls = 'tok-type';
          else if (prevSig === '.') cls = 'tok-prop';
          pushTok(cls, word);
          prevSig = word;
          i = j;
          continue;
        }
        if (ch === '(' || ch === '[' || ch === '{') {
          const depth = brStack.length % 3;
          brStack.push(ch);
          pushTok('tok-br-' + depth, ch);
          prevSig = ch;
          i++;
          continue;
        }
        if (ch === ')' || ch === ']' || ch === '}') {
          if (brStack.length) brStack.pop();
          const depth = brStack.length % 3;
          pushTok('tok-br-' + depth, ch);
          prevSig = ch;
          i++;
          continue;
        }
        pushTok('tok-op', ch);
        prevSig = ch;
        i++;
      }
      return lines;
    }

    function renderLineWithGuides(tokens, indentSize) {
      if (!tokens.length) return '<span class="tok-empty"> </span>';
      let html = '';
      tokens.forEach((tok, idx) => {
        if (idx === 0 && tok.cls === 'ws') {
          const step = indentSize || 4;
          const spaces = tok.text;
          let pos = 0;
          while (pos + step <= spaces.length) {
            html += '<span class="comp-indent">' + ' '.repeat(step) + '</span>';
            pos += step;
          }
          if (pos < spaces.length) html += spaces.slice(pos);
          return;
        }
        if (tok.cls === 'ws') html += tok.text;
        else html += '<span class="' + tok.cls + '">' + esc(tok.text) + '</span>';
      });
      return html;
    }

    function renderSyntaxHighlight() {
      const code = codeEl.value.replace(/\r\n/g, '\n');
      const pos = codeEl.selectionStart || 0;
      const activeLine = code.slice(0, pos).split('\n').length - 1;
      const indentSize = getIndentSize(activeLang);
      const lines = tokenizeLines(code, activeLang);
      let html = '';
      for (let i = 0; i < lines.length; i++) {
        const cls = 'comp-hl-line' + (i === activeLine ? ' active' : '') + (errorLines.has(i + 1) ? ' err' : '');
        html += '<div class="' + cls + '">' + renderLineWithGuides(lines[i], indentSize) + '</div>';
      }
      highlightEl.innerHTML = html;
      highlightEl.scrollTop = codeEl.scrollTop;
      highlightEl.scrollLeft = codeEl.scrollLeft;
      syncGutterHeights();
    }

    // A wrapped line is taller than one row, so its number has to be as tall.
    function syncGutterHeights() {
      if (!stageEl.classList.contains('wrap-on')) return;
      const lineDivs = highlightEl.querySelectorAll('.comp-hl-line');
      const numbers = gutterEl.querySelectorAll('.comp-g-ln');
      if (lineDivs.length !== numbers.length) return;
      const heights = Array.from(lineDivs, (el) => getComputedStyle(el).height);
      numbers.forEach((el, i) => { el.style.height = heights[i]; });
      gutterEl.scrollTop = codeEl.scrollTop;
    }
    if (window.ResizeObserver) new ResizeObserver(syncGutterHeights).observe(stageEl);
    if (document.fonts) document.fonts.addEventListener('loadingdone', syncGutterHeights);

    // Position of the caret counted in non-space characters, so it survives re-indentation.
    function caretAfterFormat(before, caret, after) {
      let count = before.slice(0, caret).replace(/\s/g, '').length;
      let i = 0;
      while (i < after.length && count > 0) {
        if (!/\s/.test(after[i])) count--;
        i++;
      }
      return i;
    }

    // Inserted as a typed edit so Ctrl/Cmd+Z can undo it.
    function replaceEditorText(next) {
      const prev = codeEl.value;
      const caret = caretAfterFormat(prev, codeEl.selectionStart, next);
      const top = codeEl.scrollTop;
      codeEl.focus();
      codeEl.select();
      if (!document.execCommand('insertText', false, next) || codeEl.value !== next) codeEl.value = next;
      codeEl.selectionStart = codeEl.selectionEnd = caret;
      codeEl.scrollTop = top;
      buffers[activeLang] = codeEl.value;
      hideSuggest();
      updateGutter();
      scheduleLiveDiagnostics();
    }

    let formatting = false;
    async function formatActiveEditor() {
      if (formatting || !codeEl.value.trim()) return;
      formatting = true;
      formatBtn.disabled = true;
      formatBtn.classList.add('busy');
      const lang = activeLang;
      const src = codeEl.value;
      const file = getActiveFileName();
      const toast = (message, icon) => { if (window.showToast) window.showToast(message, icon); };
      try {
        let format;
        try {
          format = await loadFormatter(lang);
        } catch (err) {
          console.error(err);
          toast('Could not load the formatter. Check your connection and try again.', '⚠');
          return;
        }
        let next;
        try {
          next = await format(src.replace(/\r\n/g, '\n'), getIndentSize(lang));
        } catch (err) {
          const line = err && err.loc && err.loc.start && err.loc.start.line;
          toast('Not formatted: fix the syntax error' + (line ? ' on line ' + line : '') + ' first', '⚠');
          return;
        }
        // The user may have typed or switched file while the formatter was loading.
        if (codeEl.value !== src || activeLang !== lang || getActiveFileName() !== file) return;
        if (next === src) {
          toast(file + ' is already formatted', '✓');
          return;
        }
        replaceEditorText(next);
        toast('Formatted ' + file + ' ✨', '✓');
      } finally {
        formatting = false;
        formatBtn.disabled = false;
        formatBtn.classList.remove('busy');
      }
    }

    let errorLines = new Set();
    let currentDiags = [];
    let autoCompile = true;
    let lintTimer = null;
    let compileTimer = null;
    let compileSeq = 0;
    let lastCaretLine = 1;

    const debugBtn = modal.querySelector('#compDebugBtn');
    const debug = window.CompilerDebugger && window.CompilerDebugger.create({
      modal, codeEl, gutterEl, highlightEl, outEl, esc, setStatus,
      button: debugBtn,
      editorPane: modal.querySelector('.comp-editor-pane'),
      applyDiagnostics: (diags) => applyDiagnostics(diags),
      getLang: () => activeLang,
      getFile: () => getActiveFileName(),
      getStdin: () => stdinEl.value,
      getVerId: () => versions[activeLang],
      getWandbox: () => ((LANGS[activeLang].versions || []).find((v) => v.id === versions[activeLang]) || {}).wandbox,
      deps: { runWandbox, runCodapi, loadPyodideRuntime },
      // A run still in flight must not overwrite the debugger's console.
      onStart: () => {
        compileSeq++;
        clearTimeout(lintTimer);
        clearTimeout(compileTimer);
        applyDiagnostics([]);
        if (prefs.minOutput) setPanelMinimized(panels[1], false);
      }
    });

    function getActiveLineNum() {
      const pos = codeEl.selectionStart || 0;
      return codeEl.value.slice(0, pos).split('\n').length;
    }

    function jumpToLine(lineNum) {
      const lines = codeEl.value.split('\n');
      const target = Math.max(1, Math.min(lineNum, lines.length));
      let pos = 0;
      for (let i = 0; i < target - 1; i++) pos += lines[i].length + 1;
      const indent = (lines[target - 1].match(/^\s*/) || [''])[0].length;
      codeEl.focus();
      codeEl.selectionStart = codeEl.selectionEnd = pos + indent;
      const lineH = parseFloat(getComputedStyle(codeEl).lineHeight) || 20.6;
      codeEl.scrollTop = Math.max(0, (target - 3) * lineH);
      updateCursor();
    }

    function applyDiagnostics(diags, checkingMsg) {
      currentDiags = diags || [];
      errorLines = new Set(currentDiags.filter((d) => d.line > 0).map((d) => d.line));
      const lineDivs = highlightEl.querySelectorAll('.comp-hl-line');
      lineDivs.forEach((el, idx) => el.classList.toggle('err', errorLines.has(idx + 1)));
      const gLines = gutterEl.querySelectorAll('.comp-g-ln');
      gLines.forEach((el, idx) => el.classList.toggle('err', errorLines.has(idx + 1)));

      if (checkingMsg) {
        problemsEl.innerHTML = '<span class="comp-prob-busy"><span class="comp-spinner"></span> ' + esc(checkingMsg) + '</span>';
        return;
      }
      if (!currentDiags.length) {
        problemsEl.innerHTML = '<span class="comp-prob-ok">✓ 0 compile errors · Ready</span>';
        return;
      }
      problemsEl.innerHTML = currentDiags.slice(0, 3).map((d) => (
        '<button type="button" class="comp-prob-err" data-line="' + d.line + '" title="Jump to line ' + d.line + '">' +
          '<span>✕ ' + (d.line ? 'Ln ' + d.line + ': ' : '') + esc(d.message) + '</span>' +
        '</button>'
      )).join('');
    }

    problemsEl.addEventListener('click', (e) => {
      const btn = e.target.closest('.comp-prob-err');
      if (btn && Number(btn.dataset.line)) jumpToLine(Number(btn.dataset.line));
    });

    function parseCompilerDiagnostics(rawText, lang) {
      const diags = [];
      const seen = new Set();
      const add = (line, message) => {
        const clean = String(message || '').trim();
        if (!clean) return;
        const key = line + ':' + clean;
        if (seen.has(key)) return;
        seen.add(key);
        diags.push({ line: line || 1, message: clean });
      };
      const lines = String(rawText || '').split('\n');
      if (lang === 'java') {
        for (const l of lines) {
          const m = l.match(/(?:^|\s)[\w./-]+\.java:(\d+):\s*(?:error:\s*)?(.+)$/);
          if (m) add(Number(m[1]), m[2]);
        }
      } else if (lang === 'python') {
        for (let i = 0; i < lines.length; i++) {
          const m = lines[i].match(/File\s+"[^"]+",\s+line\s+(\d+)/);
          if (m) {
            let msg = '';
            for (let k = lines.length - 1; k > i; k--) {
              if (/(Error|Exception):/.test(lines[k])) { msg = lines[k].trim(); break; }
            }
            add(Number(m[1]), msg || 'Python error');
          }
        }
      } else if (lang === 'javascript') {
        for (const l of lines) {
          const m = l.match(/<anonymous>:(\d+):(\d+)/) || l.match(/[\w./-]+\.js:(\d+)/) || l.match(/Line\s+(\d+)/i);
          if (m) add(Number(m[1]), lines.find((x) => /Error:/.test(x)) || lines[0] || 'SyntaxError');
        }
      }
      if (!diags.length && rawText && /error|exception/i.test(rawText)) {
        add(0, lines.find((l) => l.trim()) || rawText);
      }
      return diags;
    }

    function analyzeCodeLocal(src, lang, skipLine) {
      const diags = [];
      const brStack = [];
      const matching = { '(': ')', '[': ']', '{': '}' };
      const closing = { ')': '(', ']': '[', '}': '{' };
      const n = src.length;
      let line = 1;
      let i = 0;

      while (i < n) {
        const ch = src[i];
        if (ch === '\n') { line++; i++; continue; }
        if (lang === 'python' && ch === '#') {
          const nl = src.indexOf('\n', i);
          i = nl === -1 ? n : nl;
          continue;
        }
        if (lang !== 'python' && ch === '/' && src[i + 1] === '/') {
          const nl = src.indexOf('\n', i);
          i = nl === -1 ? n : nl;
          continue;
        }
        if (lang !== 'python' && ch === '/' && src[i + 1] === '*') {
          const end = src.indexOf('*/', i + 2);
          if (end === -1) {
            diags.push({ line, message: "Unclosed block comment '/*'" });
            break;
          }
          line += (src.slice(i, end + 2).match(/\n/g) || []).length;
          i = end + 2;
          continue;
        }
        if (lang === 'python' && (src.slice(i, i + 3) === '"""' || src.slice(i, i + 3) === "'''")) {
          const q = src.slice(i, i + 3);
          const end = src.indexOf(q, i + 3);
          if (end === -1) {
            diags.push({ line, message: 'Unclosed multiline string literal' });
            break;
          }
          line += (src.slice(i, end + 3).match(/\n/g) || []).length;
          i = end + 3;
          continue;
        }
        if (ch === '"' || ch === "'" || (lang === 'javascript' && ch === '`')) {
          const q = ch;
          const startLine = line;
          let j = i + 1;
          let closed = false;
          while (j < n) {
            if (src[j] === '\\') { j += 2; continue; }
            if (src[j] === '\n') {
              if (q !== '`') break;
              line++;
            }
            if (src[j] === q) { closed = true; j++; break; }
            j++;
          }
          if (!closed) {
            diags.push({ line: startLine, message: 'Unclosed string literal ' + q + '...' + q });
            if (q === '`') break;
          }
          i = j;
          continue;
        }
        if (matching[ch]) {
          brStack.push({ ch, line });
        } else if (closing[ch]) {
          if (!brStack.length || brStack[brStack.length - 1].ch !== closing[ch]) {
            diags.push({ line, message: "Unexpected '" + ch + "'" });
          } else {
            brStack.pop();
          }
        }
        i++;
      }

      if (brStack.length) {
        const last = brStack[brStack.length - 1];
        diags.push({ line: last.line, message: "Unclosed '" + last.ch + "' — missing '" + matching[last.ch] + "'" });
      }

      const rawLines = src.split('\n');
      if (lang === 'java' && !diags.length) {
        for (let idx = 0; idx < rawLines.length; idx++) {
          if (skipLine && idx + 1 === skipLine) continue;
          const t = rawLines[idx].replace(/\/\/.*$/, '').trim();
          if (!t || t.startsWith('/*') || t.startsWith('*') || t.startsWith('@')) continue;
          if (/^System\.(out|err)$/.test(t) || /\.$/.test(t)) {
            diags.push({ line: idx + 1, message: "Incomplete expression — expected method call and ';'" });
            continue;
          }
          const nextLine = (rawLines.slice(idx + 1).find((x) => x.replace(/\/\/.*$/, '').trim()) || '').trim();
          const endsControl = /[;{},:+\-*/.|&=?(]$/.test(t) || /\b(class|interface|enum|else|try|finally)\b/.test(t) || /^\s*(public|private|protected)\s+.*\)\s*$/.test(t) || /^(if|else if|for|while|switch|catch)\s*\(.*\)\s*$/.test(t);
          const continuesNext = /^[.?):{]/.test(nextLine);
          if (!endsControl && !continuesNext) {
            diags.push({ line: idx + 1, message: "Missing ';' at end of statement" });
          }
        }
      } else if (lang === 'python' && !diags.length) {
        for (let idx = 0; idx < rawLines.length; idx++) {
          if (skipLine && idx + 1 === skipLine) continue;
          const raw = rawLines[idx];
          const t = raw.replace(/#.*$/, '').trim();
          if (!t) continue;
          if (/^\t+ +|^ +\t+/.test(raw)) {
            diags.push({ line: idx + 1, message: 'IndentationError: mixed tabs and spaces' });
          }
          if (/^(def|class|if|elif|else|for|while|try|except|finally|with)\b/.test(t) && !t.endsWith(':') && !t.endsWith('\\')) {
            diags.push({ line: idx + 1, message: "SyntaxError: expected ':'" });
          }
          if (/^(if|elif|while)\s+[^=]*[^=!<>]=[^=]/.test(t)) {
            diags.push({ line: idx + 1, message: "SyntaxError: invalid '=' in condition (use '==')" });
          }
        }
      } else if (lang === 'javascript' && !diags.length && !skipLine) {
        try {
          new Function(src);
        } catch (err) {
          diags.push({ line: 1, message: err.name + ': ' + err.message });
        }
      }
      return skipLine ? diags.filter((d) => d.line !== skipLine) : diags;
    }

    async function runBackgroundCompileCheck() {
      if (!autoCompile || !modal.classList.contains('open') || (debug && debug.busy())) return;
      if (!suggestEl.hidden) return;
      const codeSnapshot = codeEl.value;
      const langSnapshot = activeLang;
      if (!codeSnapshot.trim()) { applyDiagnostics([]); return; }
      const localDiags = analyzeCodeLocal(codeSnapshot, langSnapshot, 0);
      if (localDiags.length) { applyDiagnostics(localDiags); return; }
      if (/while\s*\(\s*true\s*\)|while\s+True\b|for\s*\(\s*;\s*;/.test(codeSnapshot)) {
        problemsEl.innerHTML = '<span class="comp-prob-mute">○ Auto-run skipped (loop detected) — press Run</span>';
        return;
      }
      await execute(true);
    }

    function scheduleLiveDiagnostics() {
      clearTimeout(lintTimer);
      clearTimeout(compileTimer);
      if (!autoCompile) {
        problemsEl.innerHTML = '<span class="comp-prob-mute">○ Auto-Compile OFF · Press Run (or Ctrl+Enter)</span>';
        return;
      }
      if (debug && debug.busy()) return;
      const code = codeEl.value;
      const lang = activeLang;
      const activeLn = getActiveLineNum();
      lastCaretLine = activeLn;
      // Only lint already-finished lines while typing; never error the active line mid-word
      lintTimer = setTimeout(() => {
        if (!autoCompile || codeEl.value !== code || activeLang !== lang) return;
        const completedDiags = analyzeCodeLocal(code, lang, activeLn);
        applyDiagnostics(completedDiags);
        if (!completedDiags.length) {
          compileTimer = setTimeout(runBackgroundCompileCheck, lang === 'java' ? 1200 : 750);
        }
      }, 200);
    }

    function updateGutter() {
      const count = codeEl.value.split('\n').length;
      const pos = codeEl.selectionStart || 0;
      const activeLn = codeEl.value.slice(0, pos).split('\n').length;
      let html = '';
      for (let i = 1; i <= count; i++) {
        const label = i < 10 ? '0' + i : String(i);
        html += '<div class="comp-g-ln' + (i === activeLn ? ' active' : '') + (errorLines.has(i) ? ' err' : '') + '">' + label + '</div>';
      }
      gutterEl.innerHTML = html;
      gutterEl.scrollTop = codeEl.scrollTop;
      renderSyntaxHighlight();
      updateCursor();
      if (debug) debug.sync();
    }

    function updateCursor() {
      const pos = codeEl.selectionStart || 0;
      const before = codeEl.value.slice(0, pos);
      const lines = before.split('\n');
      const ln = lines.length;
      const col = lines[lines.length - 1].length + 1;
      const totalLines = codeEl.value.split('\n').length;
      const totalChars = codeEl.value.length;
      cursorEl.textContent = 'Ln ' + ln + ', Col ' + col + ' · ' + getActiveFileName() + ' · ' + totalLines + ' lines · ' + totalChars + ' chars';
      const lineDivs = highlightEl.querySelectorAll('.comp-hl-line');
      lineDivs.forEach((el, idx) => el.classList.toggle('active', idx === ln - 1));
      const gLines = gutterEl.querySelectorAll('.comp-g-ln');
      gLines.forEach((el, idx) => el.classList.toggle('active', idx === ln - 1));
      if (ln !== lastCaretLine) {
        lastCaretLine = ln;
        scheduleLiveDiagnostics();
      }
    }

    function setStatus(text, kind) {
      statusEl.textContent = text;
      statusEl.className = 'comp-status-pill' + (kind ? ' ' + kind : '');
    }

    function appendOutput(text, kind) {
      if (text === '') return;
      const span = document.createElement('div');
      span.className = kind === 'err' ? 'comp-line-err' : kind === 'sys' ? 'comp-line-sys' : kind === 'ok' ? 'comp-line-ok' : '';
      span.innerHTML = esc(text);
      outEl.appendChild(span);
      outEl.scrollTop = outEl.scrollHeight;
    }

    function closeVerMenu() {
      verMenuEl.hidden = true;
      verToggleEl.setAttribute('aria-expanded', 'false');
      verBarEl.classList.remove('open');
    }

    function renderVersions(lang) {
      const list = LANGS[lang].versions || [];
      const cur = versions[lang] || LANGS[lang].defaultVersion;
      const picked = list.find((v) => v.id === cur) || list[0];
      verBarEl.style.display = 'inline-block';
      verLabelEl.textContent = picked ? picked.label : LANGS[lang].label;
      verMenuEl.setAttribute('aria-label', 'Select ' + LANGS[lang].label + ' version');
      verMenuEl.innerHTML = list.map((v) => {
        const active = v.id === cur;
        const sub = v.sub || '';
        return (
          '<button type="button" role="option" aria-selected="' + active + '" class="comp-ver-opt' + (active ? ' active' : '') + '" data-ver="' + esc(v.id) + '">' +
            '<span>' + esc(v.label) + '</span>' +
            '<span class="comp-ver-sub">' + esc(sub) + (active ? ' ✓' : '') + '</span>' +
          '</button>'
        );
      }).join('');
      if (picked && picked.badge) badgeEl.textContent = picked.badge;
    }

    verToggleEl.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = verMenuEl.hidden;
      verMenuEl.hidden = !willOpen;
      verToggleEl.setAttribute('aria-expanded', String(willOpen));
      verBarEl.classList.toggle('open', willOpen);
    });

    verMenuEl.addEventListener('click', (e) => {
      const btn = e.target.closest('.comp-ver-opt');
      if (!btn) return;
      versions[activeLang] = btn.dataset.ver;
      closeVerMenu();
      renderVersions(activeLang);
      errorLines.clear();
      updateGutter();
      if (autoCompile && !analyzeCodeLocal(codeEl.value, activeLang, 0).length) {
        runBackgroundCompileCheck();
      } else {
        scheduleLiveDiagnostics();
      }
      const picked = (LANGS[activeLang].versions || []).find((v) => v.id === btn.dataset.ver);
      const icon = activeLang === 'python' ? '🐍' : activeLang === 'javascript' ? '⚡' : '☕';
      if (window.showToast && picked) window.showToast('Switched to ' + picked.label, icon);
    });

    let renameMode = false;

    function normalizeFileName(rawName, lang) {
      const clean = String(rawName || '').replace(/[/\\:*?"<>|]/g, '').trim();
      if (!clean) return '';
      const defExt = '.' + LANGS[lang].ext.split('.').pop();
      if (!clean.includes('.')) return clean + defExt;
      return clean;
    }

    function starterForFile(fileName, lang) {
      if (lang === 'java') {
        const cls = fileName.replace(/\.java$/i, '').replace(/[^A-Za-z0-9_$]/g, '') || 'Main';
        return 'import java.util.*;\n\npublic class ' + cls + ' {\n    public static void main(String[] args) {\n        System.out.println("Hello from ' + cls + '!");\n    }\n}\n';
      }
      if (lang === 'python') {
        return '# ' + fileName + '\nprint("Hello from ' + fileName + '!")\n';
      }
      return '// ' + fileName + '\nconsole.log("Hello from ' + fileName + '!");\n';
    }

    function renderFileTabs() {
      const list = filesByLang[activeLang];
      const curIdx = activeFileIdx[activeLang] || 0;
      fileTabsEl.innerHTML = list.map((f, idx) => (
        '<div class="comp-file-tab' + (idx === curIdx ? ' active' : '') + '" data-fidx="' + idx + '">' +
          '<button type="button" class="comp-file-tab-btn" role="tab" aria-selected="' + (idx === curIdx) + '" data-fidx="' + idx + '" title="Switch to ' + esc(f.name) + ' (double-click to rename)">' + esc(f.name) + '</button>' +
          (list.length > 1 ? '<button type="button" class="comp-file-close" data-fdel="' + idx + '" aria-label="Close ' + esc(f.name) + '" title="Delete file">&times;</button>' : '') +
        '</div>'
      )).join('');
    }

    function selectFileTab(idx) {
      const list = filesByLang[activeLang];
      if (idx < 0 || idx >= list.length) return;
      if (editorReady) getActiveFile(activeLang).code = codeEl.value;
      activeFileIdx[activeLang] = idx;
      codeEl.value = getActiveFile(activeLang).code;
      renderFileTabs();
      errorLines.clear();
      updateGutter();
      scheduleLiveDiagnostics();
    }

    function closeFilePops() {
      newFilePop.hidden = true;
      dlPop.hidden = true;
      setPop.hidden = true;
      setBtn.setAttribute('aria-expanded', 'false');
      setBtn.classList.remove('active');
      renameMode = false;
    }

    newFileBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = newFilePop.hidden;
      closeFilePops();
      closeVerMenu();
      if (willOpen) {
        renameMode = false;
        newFilePop.querySelector('.comp-pop-label').textContent = 'New file name';
        newFilePop.querySelector('.comp-pop-save').textContent = 'Create';
        const ext = '.' + LANGS[activeLang].ext.split('.').pop();
        newFileNameEl.placeholder = activeLang === 'java' ? 'Solution.java' : activeLang === 'python' ? 'script.py' : 'app.js';
        newFileNameEl.value = activeLang === 'java' ? 'Solution' + ext : activeLang === 'python' ? 'app' + ext : 'app' + ext;
        newFilePop.hidden = false;
        newFileNameEl.focus();
        newFileNameEl.select();
      }
    });

    function openRenamePrompt() {
      closeFilePops();
      closeVerMenu();
      renameMode = true;
      newFilePop.querySelector('.comp-pop-label').textContent = 'Rename active file';
      newFilePop.querySelector('.comp-pop-save').textContent = 'Rename';
      newFileNameEl.value = getActiveFileName();
      newFilePop.hidden = false;
      newFileNameEl.focus();
      const dot = newFileNameEl.value.lastIndexOf('.');
      newFileNameEl.setSelectionRange(0, dot > 0 ? dot : newFileNameEl.value.length);
    }

    renameBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      openRenamePrompt();
    });

    fileTabsEl.addEventListener('click', (e) => {
      const del = e.target.closest('[data-fdel]');
      if (del) {
        e.stopPropagation();
        const delIdx = Number(del.dataset.fdel);
        const list = filesByLang[activeLang];
        if (list.length <= 1) return;
        list.splice(delIdx, 1);
        if (activeFileIdx[activeLang] >= list.length) activeFileIdx[activeLang] = list.length - 1;
        else if (delIdx < activeFileIdx[activeLang]) activeFileIdx[activeLang]--;
        codeEl.value = getActiveFile(activeLang).code;
        renderFileTabs();
        errorLines.clear();
        updateGutter();
        scheduleLiveDiagnostics();
        return;
      }
      const tab = e.target.closest('[data-fidx]');
      if (tab) selectFileTab(Number(tab.dataset.fidx));
    });

    fileTabsEl.addEventListener('dblclick', (e) => {
      const tab = e.target.closest('[data-fidx]');
      if (!tab) return;
      selectFileTab(Number(tab.dataset.fidx));
      openRenamePrompt();
    });

    newFilePop.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = normalizeFileName(newFileNameEl.value, activeLang);
      if (!name) return;
      const list = filesByLang[activeLang];
      if (renameMode) {
        const cur = getActiveFile(activeLang);
        if (list.some((f, idx) => idx !== activeFileIdx[activeLang] && f.name.toLowerCase() === name.toLowerCase())) {
          if (window.showToast) window.showToast(name + ' already exists', '⚠️');
          return;
        }
        cur.name = name;
        closeFilePops();
        renderFileTabs();
        updateCursor();
        if (window.showToast) window.showToast('Renamed to ' + name, '✎');
        return;
      }
      if (list.some((f) => f.name.toLowerCase() === name.toLowerCase())) {
        if (window.showToast) window.showToast(name + ' already exists — switched to it', '📄');
        const hit = list.findIndex((f) => f.name.toLowerCase() === name.toLowerCase());
        closeFilePops();
        selectFileTab(hit);
        return;
      }
      if (editorReady) getActiveFile(activeLang).code = codeEl.value;
      list.push({ name, code: starterForFile(name, activeLang) });
      activeFileIdx[activeLang] = list.length - 1;
      closeFilePops();
      codeEl.value = getActiveFile(activeLang).code;
      renderFileTabs();
      errorLines.clear();
      updateGutter();
      scheduleLiveDiagnostics();
      codeEl.focus();
      if (window.showToast) window.showToast('Created ' + name, '📄');
    });

    dlBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = dlPop.hidden;
      closeFilePops();
      closeVerMenu();
      if (willOpen) {
        dlNameEl.value = getActiveFileName();
        dlPop.hidden = false;
        dlNameEl.focus();
        const dot = dlNameEl.value.lastIndexOf('.');
        dlNameEl.setSelectionRange(0, dot > 0 ? dot : dlNameEl.value.length);
      }
    });

    dlPop.addEventListener('submit', (e) => {
      e.preventDefault();
      const fileName = normalizeFileName(dlNameEl.value || getActiveFileName(), activeLang) || getActiveFileName();
      const blob = new Blob([codeEl.value], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      closeFilePops();
      if (window.showToast) window.showToast('Downloaded ' + fileName + ' ⬇', '✓');
    });

    document.addEventListener('click', (e) => {
      if (!verMenuEl.hidden && !verBarEl.contains(e.target)) closeVerMenu();
      if (!newFilePop.hidden && !newFileWrap.contains(e.target) && e.target !== renameBtn) closeFilePops();
      if (!dlPop.hidden && !dlWrap.contains(e.target)) closeFilePops();
      if (!setPop.hidden && !setWrap.contains(e.target)) closeFilePops();
    });

    function switchLanguage(lang) {
      if (!LANGS[lang]) return;
      if (editorReady) {
        buffers[activeLang] = codeEl.value;
        stdinBuffers[activeLang] = stdinEl.value;
      }
      editorReady = true;
      activeLang = lang;
      langBtns.forEach((b) => {
        const on = b.dataset.lang === lang;
        b.classList.toggle('active', on);
        b.setAttribute('aria-selected', String(on));
        if (on) langCurrentEl.innerHTML = b.innerHTML;
      });
      closeLangMenu();
      fitLayout();
      badgeEl.textContent = LANGS[lang].badge;
      renderFileTabs();
      renderVersions(lang);
      closeFilePops();
      codeEl.value = buffers[lang] != null ? buffers[lang] : LANGS[lang].code;
      stdinEl.value = stdinBuffers[lang] || '';
      codeEl.style.tabSize = highlightEl.style.tabSize = String(getIndentSize(lang));
      hideSuggest();
      errorLines.clear();
      updateGutter();
      scheduleLiveDiagnostics();
      if (lang === 'python' && versions.python === '3.12' && modal.classList.contains('open') && !pyodidePromise) {
        loadPyodideRuntime().then(() => { if (activeLang === 'python') scheduleLiveDiagnostics(); }).catch(() => {});
      }
    }

    suggestEl.addEventListener('mousedown', (e) => {
      const btn = e.target.closest('.comp-suggest-item');
      if (!btn) return;
      e.preventDefault();
      const it = suggestItems[Number(btn.dataset.idx)];
      if (it) applySnippetItem(it, suggestStart, codeEl.selectionStart || 0);
    });

    langBtns.forEach((b) => b.addEventListener('click', () => switchLanguage(b.dataset.lang)));

    function closeLangMenu() {
      langMenuEl.hidden = true;
      langToggleEl.setAttribute('aria-expanded', 'false');
    }
    langToggleEl.addEventListener('click', () => {
      const willOpen = langMenuEl.hidden;
      closeFilePops();
      closeVerMenu();
      langMenuEl.hidden = !willOpen;
      langToggleEl.setAttribute('aria-expanded', String(willOpen));
    });
    // Capture phase: some toolbar buttons stop the click before it bubbles.
    document.addEventListener('click', (e) => {
      if (!langMenuEl.hidden && !langWrapEl.contains(e.target)) closeLangMenu();
    }, true);

    // Below this width the IDE stops reflowing and shrinks as a whole.
    const MIN_IDE_WIDTH = 320;
    // Toolbar layouts from roomiest to tightest, with the rows each may take.
    const TOOLBAR_LEVELS = [['', 1], ['tb-icons', 1], ['tb-icons tb-mini', 1], ['tb-two', 2], ['tb-two tb-icons', 2], ['tb-two tb-icons tb-mini', 3], ['tb-two tb-icons tb-mini tb-tiny', 9]];

    function toolbarRows() {
      const rows = [];
      for (const el of topbarEl.children) {
        if (el.classList.contains('comp-break') || !el.offsetHeight) continue;
        const middle = el.offsetTop + el.offsetHeight / 2;
        if (!rows.some((y) => Math.abs(y - middle) < 14)) rows.push(middle);
      }
      return rows.length;
    }

    function fitLayout() {
      if (!dialogEl.clientWidth) return;
      modal.style.setProperty('--comp-fit', String(Math.min(1, dialogEl.clientWidth / MIN_IDE_WIDTH)));
      for (const [level, maxRows] of TOOLBAR_LEVELS) {
        topbarEl.className = ('comp-topbar ' + level).trim();
        if (toolbarRows() <= maxRows && topbarEl.scrollWidth <= topbarEl.clientWidth) break;
      }
    }
    if (window.ResizeObserver) new ResizeObserver(fitLayout).observe(dialogEl);
    window.addEventListener('resize', fitLayout);
    // Which way the panels stack depends on the window, not just the preference.
    window.addEventListener('resize', applyPanels);
    if (document.fonts) document.fonts.addEventListener('loadingdone', fitLayout);

    codeEl.addEventListener('input', () => {
      buffers[activeLang] = codeEl.value;
      updateGutter();
      renderSuggestMenu(false);
      scheduleLiveDiagnostics();
    });
    codeEl.addEventListener('scroll', () => {
      gutterEl.scrollTop = codeEl.scrollTop;
      highlightEl.scrollTop = codeEl.scrollTop;
      highlightEl.scrollLeft = codeEl.scrollLeft;
    });
    codeEl.addEventListener('blur', () => setTimeout(hideSuggest, 120));
    codeEl.addEventListener('click', () => { hideSuggest(); updateCursor(); });
    codeEl.addEventListener('keyup', (e) => {
      if (!['ArrowUp', 'ArrowDown', 'Enter', 'Tab', 'Escape'].includes(e.key)) updateCursor();
    });
    codeEl.addEventListener('keydown', (e) => {
      if (!suggestEl.hidden && suggestItems.length) {
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          suggestIdx = (suggestIdx + 1) % suggestItems.length;
          suggestEl.querySelectorAll('.comp-suggest-item').forEach((el, i) => el.classList.toggle('active', i === suggestIdx));
          return;
        }
        if (e.key === 'ArrowUp') {
          e.preventDefault();
          suggestIdx = (suggestIdx - 1 + suggestItems.length) % suggestItems.length;
          suggestEl.querySelectorAll('.comp-suggest-item').forEach((el, i) => el.classList.toggle('active', i === suggestIdx));
          return;
        }
        if (e.key === 'Enter' || e.key === 'Tab') {
          e.preventDefault();
          applySnippetItem(suggestItems[suggestIdx], suggestStart, codeEl.selectionStart || 0);
          return;
        }
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          hideSuggest();
          return;
        }
      }

      if ((e.metaKey || e.ctrlKey) && e.code === 'Space') {
        e.preventDefault();
        renderSuggestMenu(true);
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
        e.preventDefault();
        execute();
        return;
      }
      if (e.shiftKey && e.key === 'Enter' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        const text = codeEl.value;
        const pos = codeEl.selectionStart || 0;
        const lineEnd = text.indexOf('\n', pos);
        const targetEnd = lineEnd === -1 ? text.length : lineEnd;
        const lineStart = text.lastIndexOf('\n', pos - 1) + 1;
        const lineText = text.slice(lineStart, targetEnd);
        const baseIndent = (lineText.match(/^\s+/) || [''])[0];
        const pad = ' '.repeat(LANGS[activeLang].indent || 4);
        const extra = (activeLang === 'python' ? lineText.trimEnd().endsWith(':') : lineText.trimEnd().endsWith('{')) ? pad : '';
        const ins = '\n' + baseIndent + extra;
        codeEl.value = text.slice(0, targetEnd) + ins + text.slice(targetEnd);
        codeEl.selectionStart = codeEl.selectionEnd = targetEnd + ins.length;
        buffers[activeLang] = codeEl.value;
        updateGutter();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key === '/') {
        e.preventDefault();
        const text = codeEl.value;
        const s = codeEl.selectionStart || 0;
        const end = codeEl.selectionEnd || 0;
        const blockStart = text.lastIndexOf('\n', s - 1) + 1;
        let blockEnd = text.indexOf('\n', end);
        if (blockEnd === -1) blockEnd = text.length;
        const prefix = activeLang === 'python' ? '# ' : '// ';
        const slice = text.slice(blockStart, blockEnd).split('\n');
        const allCommented = slice.every((l) => !l.trim() || l.trimStart().startsWith(prefix.trim()));
        const updated = slice.map((l) => {
          if (!l.trim()) return l;
          if (allCommented) return l.replace(prefix, '').replace(prefix.trim(), '');
          const indent = (l.match(/^\s*/) || [''])[0];
          return indent + prefix + l.slice(indent.length);
        }).join('\n');
        codeEl.value = text.slice(0, blockStart) + updated + text.slice(blockEnd);
        codeEl.selectionStart = blockStart;
        codeEl.selectionEnd = blockStart + updated.length;
        buffers[activeLang] = codeEl.value;
        updateGutter();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        const text = codeEl.value;
        const pos = codeEl.selectionStart || 0;
        const ls = text.lastIndexOf('\n', pos - 1) + 1;
        const leRaw = text.indexOf('\n', pos);
        const le = leRaw === -1 ? text.length : leRaw;
        const line = text.slice(ls, le);
        codeEl.value = text.slice(0, le) + '\n' + line + text.slice(le);
        codeEl.selectionStart = codeEl.selectionEnd = pos + line.length + 1;
        buffers[activeLang] = codeEl.value;
        updateGutter();
        return;
      }
      if (e.altKey && !e.shiftKey && !e.ctrlKey && !e.metaKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
        e.preventDefault();
        const lines = codeEl.value.split('\n');
        const pos = codeEl.selectionStart || 0;
        const ls = codeEl.value.lastIndexOf('\n', pos - 1) + 1;
        const col = pos - ls;
        const idx = codeEl.value.slice(0, pos).split('\n').length - 1;
        const targetIdx = e.key === 'ArrowUp' ? idx - 1 : idx + 1;
        if (targetIdx < 0 || targetIdx >= lines.length) return;
        const tmp = lines[idx];
        lines[idx] = lines[targetIdx];
        lines[targetIdx] = tmp;
        codeEl.value = lines.join('\n');
        let newStart = 0;
        for (let k = 0; k < targetIdx; k++) newStart += lines[k].length + 1;
        codeEl.selectionStart = codeEl.selectionEnd = newStart + Math.min(col, lines[targetIdx].length);
        buffers[activeLang] = codeEl.value;
        updateGutter();
        return;
      }
      if (e.shiftKey && e.altKey && (e.code === 'KeyF' || e.key.toLowerCase() === 'f')) {
        e.preventDefault();
        formatActiveEditor();
        return;
      }
      const pairs = { '(': ')', '[': ']', '{': '}', '"': '"', "'": "'" };
      if (prefs.autoPairs && pairs[e.key] && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const s = codeEl.selectionStart;
        const end = codeEl.selectionEnd;
        const nextChar = codeEl.value[end];
        if ((e.key === '"' || e.key === "'") && nextChar === e.key && s === end) {
          e.preventDefault();
          codeEl.selectionStart = codeEl.selectionEnd = s + 1;
          updateCursor();
          return;
        }
        e.preventDefault();
        const selected = codeEl.value.slice(s, end);
        const close = pairs[e.key];
        codeEl.value = codeEl.value.slice(0, s) + e.key + selected + close + codeEl.value.slice(end);
        codeEl.selectionStart = s + 1;
        codeEl.selectionEnd = end + 1;
        buffers[activeLang] = codeEl.value;
        updateGutter();
        return;
      }
      if ((e.key === ')' || e.key === ']' || e.key === '}') && codeEl.selectionStart === codeEl.selectionEnd && codeEl.value[codeEl.selectionStart] === e.key) {
        e.preventDefault();
        codeEl.selectionStart = codeEl.selectionEnd = codeEl.selectionStart + 1;
        updateCursor();
        return;
      }
      if (e.key === 'Backspace' && codeEl.selectionStart === codeEl.selectionEnd && codeEl.selectionStart > 0) {
        const s = codeEl.selectionStart;
        const prev = codeEl.value[s - 1];
        const next = codeEl.value[s];
        if (pairs[prev] && pairs[prev] === next) {
          e.preventDefault();
          codeEl.value = codeEl.value.slice(0, s - 1) + codeEl.value.slice(s + 1);
          codeEl.selectionStart = codeEl.selectionEnd = s - 1;
          buffers[activeLang] = codeEl.value;
          updateGutter();
          return;
        }
      }
      if (e.key === 'Tab') {
        e.preventDefault();
        const s = codeEl.selectionStart;
        const end = codeEl.selectionEnd;
        if (s === end) {
          const beforeWord = codeEl.value.slice(0, s).match(/([A-Za-z_][A-Za-z0-9_]*)$/);
          if (beforeWord) {
            const trig = beforeWord[1].toLowerCase();
            const hit = (SNIPPETS[activeLang] || []).find((it) => it.kind === 'snippet' && it.trigger.toLowerCase() === trig);
            if (hit) {
              applySnippetItem(hit, s - beforeWord[1].length, s);
              return;
            }
          }
        }
        const pad = ' '.repeat(getIndentSize(activeLang));
        codeEl.value = codeEl.value.slice(0, s) + pad + codeEl.value.slice(end);
        codeEl.selectionStart = codeEl.selectionEnd = s + pad.length;
        buffers[activeLang] = codeEl.value;
        updateGutter();
        return;
      }
      if (e.key === 'Enter') {
        const s = codeEl.selectionStart;
        const end = codeEl.selectionEnd;
        const lineStart = codeEl.value.lastIndexOf('\n', s - 1) + 1;
        const beforeCaret = codeEl.value.slice(lineStart, s);
        const baseIndent = (beforeCaret.match(/^\s+/) || [''])[0];
        const pad = ' '.repeat(getIndentSize(activeLang));
        const prevTrim = beforeCaret.trimEnd();
        const openBlock = activeLang === 'python' ? prevTrim.endsWith(':') : prevTrim.endsWith('{');
        const nextChar = codeEl.value[end];

        if (activeLang !== 'python' && prevTrim.endsWith('{') && nextChar === '}') {
          e.preventDefault();
          const ins = '\n' + baseIndent + pad + '\n' + baseIndent;
          codeEl.value = codeEl.value.slice(0, s) + ins + codeEl.value.slice(end);
          codeEl.selectionStart = codeEl.selectionEnd = s + 1 + baseIndent.length + pad.length;
          buffers[activeLang] = codeEl.value;
          updateGutter();
          return;
        }
        if (baseIndent || openBlock) {
          e.preventDefault();
          const ins = '\n' + baseIndent + (openBlock ? pad : '');
          codeEl.value = codeEl.value.slice(0, s) + ins + codeEl.value.slice(end);
          codeEl.selectionStart = codeEl.selectionEnd = s + ins.length;
          buffers[activeLang] = codeEl.value;
          updateGutter();
        }
      }
    });

    function showLoader(message) {
      let loader = outEl.querySelector('#compLoader');
      if (!loader) {
        loader = document.createElement('div');
        loader.id = 'compLoader';
        loader.className = 'comp-loading';
        outEl.appendChild(loader);
      }
      loader.innerHTML = '<span class="comp-spinner" aria-hidden="true"></span><span>' + esc(message) + '</span>';
    }

    function hideLoader() {
      const loader = outEl.querySelector('#compLoader');
      if (loader) loader.remove();
    }

    async function execute(isAuto) {
      const autoMode = isAuto === true;
      const code = codeEl.value;
      const lang = activeLang;
      const verId = versions[lang];
      const stdin = stdinEl.value;
      if (!code.trim()) return;
      if (debug && debug.busy()) {
        if (autoMode) return;
        debug.stop();
      }

      const seq = ++compileSeq;
      const isStale = () => autoMode && (seq !== compileSeq || codeEl.value !== code || activeLang !== lang || !autoCompile || (debug && debug.busy()));

      if (!autoMode) {
        if (prefs.minOutput) setPanelMinimized(panels[1], false);
        outEl.innerHTML = '';
        runBtn.disabled = true;
        runBtn.innerHTML = '<span class="comp-spinner" aria-hidden="true"></span><span class="comp-lbl">Running...</span>';
        setStatus('◌ Running...', 'busy');
        outEl.scrollIntoView({ block: 'nearest' });
      } else {
        setStatus('◌ Auto-compiling...', 'busy');
        applyDiagnostics([], 'Live compiling ' + getActiveFileName(lang) + '...');
      }
      const start = performance.now();

      const beginConsole = (cmdLine, loaderMsg) => {
        outEl.innerHTML = '';
        appendOutput(cmdLine, 'sys');
        if (!autoMode && loaderMsg) showLoader(loaderMsg);
      };

      try {
        const verObj = (LANGS[lang].versions || []).find((v) => v.id === verId) || {};

        if (lang === 'javascript') {
          const fname = getActiveFileName('javascript');
          if (verObj.wandbox) {
            if (!autoMode) beginConsole('$ ' + verObj.wandbox + ' ' + fname, 'Running on ' + verObj.label + '...');
            try {
              const data = await runWandbox(verObj.wandbox, code, stdin);
              if (isStale()) return;
              if (autoMode) beginConsole('$ ' + verObj.wandbox + ' ' + fname + ' (auto)');
              else hideLoader();
              if (data.program_output) appendOutput(data.program_output, 'out');
              if (data.program_error) appendOutput(data.program_error, 'err');
              if (data.compiler_message) appendOutput(data.compiler_message, 'err');
              if (!data.program_output && !data.program_error && !data.compiler_message) appendOutput('(Program finished with no output)', 'sys');
              const ok = data.status === '0';
              if (!ok) applyDiagnostics(parseCompilerDiagnostics(data.program_error || data.compiler_message || '', 'javascript'));
              else applyDiagnostics([]);
              setStatus((ok ? (autoMode ? '✓ Live · ' : '✓ Exited 0 · ') : '✕ Error · ') + Math.round(performance.now() - start) + 'ms', ok ? 'ok' : 'err');
              return;
            } catch (_) {
              if (!autoMode) hideLoader();
              if (isStale()) return;
            }
          }
          if (!autoMode) beginConsole('$ node ' + fname + ' (' + (verObj.label || 'Latest') + ')', 'Running ' + fname + '...');
          const res = await runJsWorker(code, stdin);
          if (isStale()) return;
          if (autoMode) beginConsole('$ node ' + fname + ' (auto)');
          else hideLoader();
          res.logs.forEach((l) => appendOutput(l.text, l.kind));
          if (res.logs.length === 0) appendOutput('(Program finished with no output)', 'sys');
          const errTxt = res.logs.filter((l) => l.kind === 'err').map((l) => l.text).join('\n');
          if (!res.ok || errTxt) applyDiagnostics(parseCompilerDiagnostics(errTxt, 'javascript'));
          else applyDiagnostics([]);
          setStatus((res.ok ? (autoMode ? '✓ Live · ' : '✓ Exited 0 · ') : '✕ Error · ') + res.ms + 'ms', res.ok ? 'ok' : 'err');
        } else if (lang === 'python') {
          const fname = getActiveFileName('python');
          if (verObj.wandbox) {
            if (!autoMode) beginConsole('$ python' + verId + ' ' + fname, 'Running on ' + verObj.label + '...');
            try {
              const data = await runWandbox(verObj.wandbox, code, stdin);
              if (isStale()) return;
              if (autoMode) beginConsole('$ python' + verId + ' ' + fname + ' (auto)');
              else hideLoader();
              if (data.program_output) appendOutput(data.program_output, 'out');
              if (data.program_error) appendOutput(data.program_error, 'err');
              if (data.compiler_message) appendOutput(data.compiler_message, 'err');
              if (!data.program_output && !data.program_error && !data.compiler_message) appendOutput('(Program finished with no output)', 'sys');
              const ok = data.status === '0';
              if (!ok) applyDiagnostics(parseCompilerDiagnostics(data.program_error || data.compiler_message || '', 'python'));
              else applyDiagnostics([]);
              setStatus((ok ? (autoMode ? '✓ Live · ' : '✓ Exited 0 · ') : '✕ Error · ') + Math.round(performance.now() - start) + 'ms', ok ? 'ok' : 'err');
              return;
            } catch (_) {
              if (!autoMode) hideLoader();
              if (isStale()) return;
            }
          }
          if (!autoMode) beginConsole('$ python3 ' + fname + ' (WASM)', 'Loading Python 3.12 runtime...');
          try {
            const pyodide = await loadPyodideRuntime((msg) => {
              if (isStale()) return;
              setStatus('◌ ' + msg, 'busy');
              if (!autoMode) showLoader(msg);
            });
            if (isStale()) return;
            if (autoMode) beginConsole('$ python3 ' + fname + ' (auto)');
            else hideLoader();
            const pyStart = performance.now();
            const lines = stdin.split(/\r?\n/);
            let lineIdx = 0;
            pyodide.setStdin({ stdin: () => (lineIdx < lines.length ? lines[lineIdx++] + '\n' : undefined) });
            pyodide.setStdout({ batched: (txt) => appendOutput(txt, 'out') });
            pyodide.setStderr({ batched: (txt) => appendOutput(txt, 'err') });
            await pyodide.runPythonAsync(code);
            const ms = Math.round(performance.now() - pyStart);
            if (outEl.children.length <= 1) appendOutput('(Program finished with no output)', 'sys');
            applyDiagnostics([]);
            setStatus((autoMode ? '✓ Live · ' : '✓ Exited 0 · ') + ms + 'ms', 'ok');
          } catch (pyErr) {
            if (isStale()) return;
            if (!autoMode) hideLoader();
            const msg = String(pyErr && pyErr.message ? pyErr.message : pyErr);
            if (/Pyodide CDN/i.test(msg)) {
              try {
                if (!autoMode) showLoader('Running on Python cloud fallback...');
                const c = await runCodapi('python', { [fname]: code }, stdin);
                if (isStale()) return;
                if (autoMode) beginConsole('$ python3 ' + fname + ' (auto)');
                else hideLoader();
                if (c.stdout) appendOutput(c.stdout, 'out');
                if (c.stderr) appendOutput(c.stderr, 'err');
                if (c.stderr || !c.ok) applyDiagnostics(parseCompilerDiagnostics(c.stderr || '', 'python'));
                else applyDiagnostics([]);
                setStatus((c.ok && !c.stderr ? (autoMode ? '✓ Live · ' : '✓ Exited 0 · ') : '✕ Error · ') + (c.duration || 0) + 'ms', c.ok && !c.stderr ? 'ok' : 'err');
              } catch (apiErr) {
                if (!autoMode) {
                  hideLoader();
                  appendOutput('Python runtime failed to load (offline or CDN/API blocked): ' + apiErr.message, 'err');
                }
                setStatus('✕ Offline / Blocked', 'err');
              }
            } else {
              if (autoMode) beginConsole('$ python3 ' + fname + ' (auto)');
              appendOutput(msg, 'err');
              applyDiagnostics(parseCompilerDiagnostics(msg, 'python'));
              setStatus('✕ Error · ' + Math.round(performance.now() - start) + 'ms', 'err');
            }
          }
        } else if (lang === 'java') {
          const jv = verId;
          const fname = getActiveFileName('java');
          const clsMatch = code.match(/public\s+class\s+([A-Za-z_]\w*)/) || code.match(/\bclass\s+([A-Za-z_]\w*)/);
          const mainCls = clsMatch ? clsMatch[1] : fname.replace(/\.java$/i, '');
          const relFlag = jv !== '25' ? '--release ' + jv + ' ' : '';
          if (!autoMode) beginConsole('$ javac ' + relFlag + fname + ' && java ' + mainCls, 'Compiling & running ' + fname + ' (Java ' + jv + ')...');
          const res = await runJavaRemote(code, stdin, customApiEl.value.trim(), jv);
          if (isStale()) return;
          if (autoMode) beginConsole('$ javac ' + relFlag + fname + ' && java ' + mainCls + ' (auto)');
          else hideLoader();
          res.logs.forEach((l) => appendOutput(l.text, l.kind));
          if (res.logs.length === 0) appendOutput('(Program finished with no output)', 'sys');
          const errTxt = res.logs.filter((l) => l.kind === 'err').map((l) => l.text).join('\n');
          if (!res.ok || errTxt) applyDiagnostics(parseCompilerDiagnostics(errTxt, 'java'));
          else applyDiagnostics([]);
          setStatus((res.ok ? (autoMode ? '✓ Live · ' : '✓ Exited 0 · ') : '✕ Error · ') + res.ms + 'ms', res.ok ? 'ok' : 'err');
        }
      } catch (err) {
        if (isStale()) return;
        if (!autoMode) {
          hideLoader();
          appendOutput(String(err && err.message ? err.message : err), 'err');
          if (lang === 'java') {
            appendOutput('Tip: Java compilation uses public OpenJDK endpoints (Codapi/Wandbox). If blocked by network/CORS, click "⚙️ API" above to set your own Spring Boot / Judge0 endpoint.', 'sys');
          }
        } else {
          applyDiagnostics([]);
        }
        setStatus('✕ Execution Failed', 'err');
      } finally {
        if (!autoMode) {
          runBtn.disabled = false;
          runBtn.innerHTML = RUN_BTN_HTML;
        }
      }
    }

    function openCompiler(lang) {
      modal.classList.add('open');
      modal.setAttribute('aria-hidden', 'false');
      document.body.classList.add('modal-open');
      if (lang && LANGS[lang]) switchLanguage(lang);
      else switchLanguage(activeLang);
      setTimeout(() => codeEl.focus(), 60);
    }
    function closeCompiler() {
      if (debug) debug.stop();
      modal.classList.remove('open');
      modal.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('modal-open');
    }

    window.openLiveCompiler = openCompiler;
    triggers.forEach((btn) => {
      btn.addEventListener('click', () => openCompiler(btn.dataset.lang || 'java'));
    });

    runBtn.addEventListener('click', () => execute(false));
    autoBtn.addEventListener('click', () => {
      autoCompile = !autoCompile;
      compileSeq++;
      clearTimeout(lintTimer);
      clearTimeout(compileTimer);
      autoBtn.classList.toggle('active', autoCompile);
      autoBtn.setAttribute('aria-pressed', String(autoCompile));
      autoBtn.title = autoCompile ? 'Auto-Compile is on: errors are checked while you type' : 'Auto-Compile is off: use Run';
      if (autoCompile) {
        if (window.showToast) window.showToast('Auto-Compile ON — live output & diagnostics enabled', '⚡');
        runBackgroundCompileCheck();
      } else {
        errorLines.clear();
        updateGutter();
        problemsEl.innerHTML = '<span class="comp-prob-mute">○ Auto-Compile OFF · Manual Run Mode (click Run)</span>';
        setStatus('● Manual Mode', '');
        if (window.showToast) window.showToast('Auto-Compile OFF — manual Run mode', '○');
      }
    });
    formatBtn.addEventListener('click', formatActiveEditor);
    resetBtn.addEventListener('click', () => {
      const def = LANGS[activeLang];
      const fname = getActiveFileName();
      const resetCode = fname === def.ext ? def.code : starterForFile(fname, activeLang);
      codeEl.value = resetCode;
      stdinEl.value = def.stdin || '';
      buffers[activeLang] = resetCode;
      stdinBuffers[activeLang] = stdinEl.value;
      errorLines.clear();
      applyDiagnostics([]);
      updateGutter();
      scheduleLiveDiagnostics();
    });
    const floatCopyBtn = modal.querySelector('#compFloatCopy');
    let copiedTimer = 0;
    const showCopied = (copied) => {
      clearTimeout(copiedTimer);
      floatCopyBtn.classList.toggle('copied', copied);
      floatCopyBtn.innerHTML = icon(copied ? 'check' : 'copy');
      floatCopyBtn.title = copied ? 'Copied!' : 'Copy code';
      floatCopyBtn.setAttribute('aria-label', floatCopyBtn.title);
      if (copied) copiedTimer = setTimeout(() => showCopied(false), 1500);
    };
    // For browsers that refuse the async clipboard API.
    const copyBySelection = (text) => {
      const focused = document.activeElement;
      const box = document.createElement('textarea');
      box.value = text;
      box.style.cssText = 'position:fixed;opacity:0';
      modal.appendChild(box);
      box.select();
      const done = document.execCommand('copy');
      box.remove();
      if (focused) focused.focus({ preventScroll: true });
      return done;
    };
    const copyCode = () => {
      const text = codeEl.value;
      const finish = (done) => {
        if (done) showCopied(true);
        if (window.showToast) window.showToast(done ? 'Compiler code copied! 📋' : 'Could not copy. Select the code and copy it.', done ? '✓' : '✕');
      };
      if (!navigator.clipboard) { finish(copyBySelection(text)); return; }
      navigator.clipboard.writeText(text).then(() => finish(true), () => finish(copyBySelection(text)));
    };
    copyBtn.addEventListener('click', copyCode);
    // Keeps the caret in the editor while copying.
    floatCopyBtn.addEventListener('mousedown', (e) => e.preventDefault());
    floatCopyBtn.addEventListener('click', copyCode);
    clearBtn.addEventListener('click', () => {
      if (debug) debug.stop();
      outEl.innerHTML = '<span class="comp-line-mute">Console cleared.</span>';
      setStatus('● Ready', '');
    });
    if (maxBtn) {
      maxBtn.addEventListener('click', () => {
        const isMax = modal.classList.toggle('maximized');
        maxBtn.classList.toggle('active', isMax);
        maxBtn.setAttribute('aria-pressed', String(isMax));
        maxBtn.innerHTML = icon(isMax ? 'exitFull' : 'full') + '<span class="comp-lbl">' + (isMax ? 'Exit Full' : 'Full') + '</span>';
        maxBtn.title = isMax ? 'Restore centered modal size' : 'Expand to full browser window';
        fitLayout();
        updateGutter();
      });
    }
    if (tabBtn) {
      tabBtn.addEventListener('click', () => {
        buffers[activeLang] = codeEl.value;
        stdinBuffers[activeLang] = stdinEl.value;
        try {
          localStorage.setItem('compilerTransfer.v1', JSON.stringify({
            lang: activeLang,
            versions,
            filesByLang,
            activeFileIdx,
            stdinBuffers
          }));
        } catch (_) {}
        window.open('compiler.html?lang=' + encodeURIComponent(activeLang), '_blank', 'noopener');
      });
    }
    if (closeBtn) closeBtn.addEventListener('click', closeCompiler);
    if (!isStandalone) backdrop.addEventListener('click', closeCompiler);
    // Debugger shortcuts come first, but Escape still closes an open menu before it stops debugging.
    document.addEventListener('keydown', (e) => {
      if (!debug || !modal.classList.contains('open')) return;
      const menuOpen = [langMenuEl, newFilePop, dlPop, setPop, verMenuEl, suggestEl].some((el) => !el.hidden);
      if (e.key === 'Escape' && menuOpen) return;
      if (!debug.key(e)) return;
      e.preventDefault();
      e.stopPropagation();
    }, true);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (!langMenuEl.hidden) { closeLangMenu(); return; }
        if (!newFilePop.hidden || !dlPop.hidden || !setPop.hidden) { closeFilePops(); return; }
        if (!verMenuEl.hidden) { closeVerMenu(); return; }
        if (!isStandalone && modal.classList.contains('open')) closeCompiler();
      }
    });

    applyEditorPrefs();
    switchLanguage(initialLang);
    if (isStandalone) {
      document.body.classList.add('modal-open');
      setTimeout(() => { codeEl.focus(); runBackgroundCompileCheck(); }, 60);
    }
  }

  document.addEventListener('DOMContentLoaded', initLiveCompiler);
})();
