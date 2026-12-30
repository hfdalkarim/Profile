/* Behaviour added on top of the Ryker template:
   1. newest version check     2. dialogs and project view (shared element transition)
   3. text scramble            4. magnetic buttons            5. stacking cards
   6. light and dark             7. photo wall on the opening screen
   8. opening animation         9. photo decks               10. smooth wheel, circuit traces, clock and year, contact boxes */
(function () {
	'use strict';

	var $ = function (s, r) { return (r || document).querySelector(s); };
	var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
	var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
	var mouse = window.matchMedia('(hover: hover) and (pointer: fine)');
	var root = document.documentElement;

	/* 1. Browsers may keep a copy of the page for 10 minutes. If GitHub has a newer one, load it once. */
	(function () {
		if (!window.fetch || !/^https?:$/.test(location.protocol)) { return; }
		var page = location.pathname + location.search;
		fetch(page, { method: 'HEAD', cache: 'no-store' }).then(function (r) {
			var live = Date.parse(r.headers.get('Last-Modified'));
			if (!r.ok || !live || live <= Date.parse(document.lastModified) || sessionStorage.getItem('loaded') === String(live)) { return; }
			sessionStorage.setItem('loaded', String(live));
			return fetch(page, { cache: 'reload' }).then(function () { location.reload(); });
		}).catch(function () {});
	})();

	/* 2. Dialogs ------------------------------------------------------------------ */
	var view = $('#projectView');
	var frame = $('.pv_frame', view);
	var layers = [];        // open dialogs, oldest first
	var origin = null;      // the element the shared picture came from
	var current = null;     // slug in the project view
	var group = [];         // photos that belong together in the photo view
	var at = 0;             // which of them is shown
	var running = null;     // view transition in progress
	var leaving = false;    // waiting for the browser to go back

	/* Runs `update` and morphs the picture from one element to the other.
	   Without View Transitions the change is instant and the dialog fades in through CSS. */
	function morph(from, to, update) {
		if (running) { running.skipTransition(); }
		if (!document.startViewTransition || calm.matches || !from) { update(); return; }
		from.style.viewTransitionName = 'shared-picture';
		root.classList.add('morphing');
		var after;
		var t = running = document.startViewTransition(function () {
			from.style.viewTransitionName = '';
			update();
			after = to();
			if (!after) { return; }
			after.style.viewTransitionName = 'shared-picture';
			var img = after.tagName === 'IMG' ? after : null;
			if (img && !img.complete) {
				return Promise.race([img.decode().catch(function () {}), new Promise(function (ok) { setTimeout(ok, 150); })]);
			}
		});
		t.ready.catch(function () {});
		t.finished.catch(function () {}).then(function () {
			from.style.viewTransitionName = '';
			if (after) { after.style.viewTransitionName = ''; }
			if (running === t) { running = null; root.classList.remove('morphing'); }
		});
	}

	function show(dialog, hash) {
		if (!dialog.open) {
			dialog.showModal();
			layers.push(dialog);
			history.pushState({ layers: layers.length }, '', hash || location.pathname + location.search);
		}
		if (!root.classList.contains('locked')) { root.style.setProperty('--bar', innerWidth - root.clientWidth + 'px'); }
		root.classList.add('locked');
		$('.modal-body', dialog).scrollTop = 0;
		dialog.scrollTop = 0;
	}

	function onScreen(el) {
		if (!el || !el.isConnected) { return false; }
		var r = el.getBoundingClientRect();
		return r.width > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
	}

	function drop() {
		var dialog = layers.pop();
		if (!dialog) { return; }
		var close = function () {
			dialog.close();
			if (!layers.length) { root.classList.remove('locked'); }
		};
		if (dialog === view) {
			var target = origin;
			var card = current && $('#card-' + current);
			if (!current && group.length) { target = $('img', group[at]); }
			if (layers.length && card && !card.hidden) { target = picture(card); }
			current = null;
			if (layers.length || onScreen(target)) {
				morph(frame.firstElementChild, function () { return onScreen(target) ? target : null; }, close);
				return;
			}
		}
		close();
	}

	/* The Back button and Back gesture close one layer, as they would in an app */
	window.addEventListener('popstate', function (e) {
		var want = (e.state && e.state.layers) || 0;
		leaving = false;
		while (layers.length > want) { drop(); }
	});

	function leave() {
		if (leaving) { return; }
		if (history.state && history.state.layers) { leaving = true; history.back(); } else { drop(); }
	}

	function picture(card) { return $('.project-image > *', card); }

	function fill(card, src) {
		var pic = picture(card).cloneNode(true);
		var shots = JSON.parse(card.dataset.shots || '[]');
		var caption = pic.alt || '';
		current = card.dataset.slug;
		$('#projectViewTitle').textContent = $('h3', card).textContent;
		pic.removeAttribute('loading');
		if (src && pic.tagName === 'IMG') { pic.src = src; }
		frame.replaceChildren(pic);
		$('figcaption', view).textContent = caption;
		if (pic.dataset && pic.dataset.full) { swap(pic, pic.dataset.full); }

		var thumbs = $('.pv_thumbs', view);
		thumbs.replaceChildren();
		if (shots.length) {
			[[pic.dataset.full, caption]].concat(shots.map(function (s) { return ['img/' + s[0], s[1]]; })).forEach(function (s, i) {
				var b = document.createElement('button');
				b.type = 'button';
				b.className = i ? '' : 'on';
				b.setAttribute('aria-label', 'Show photo: ' + s[1]);
				var im = new Image();
				im.src = s[0];
				im.alt = '';
				b.append(im);
				b.addEventListener('click', function () {
					$$('button', thumbs).forEach(function (x) { x.classList.toggle('on', x === b); });
					pic.src = s[0];
					pic.alt = s[1];
					$('figcaption', view).textContent = s[1];
				});
				thumbs.append(b);
			});
		}

		var text = $('.pv_text', view);
		var date = $('.project-date', card).cloneNode(true);
		var body = $('.project-content', card).cloneNode(true);
		text.replaceChildren(date, body);
		view.classList.remove('photo', 'single');
		group = [];
		view.classList.toggle('tall', !!pic.naturalWidth && +pic.getAttribute('height') > +pic.getAttribute('width'));
	}

	/* Show the small file first (it is already loaded), then the sharp one */
	function swap(pic, full) {
		var small = pic.src;
		var big = new Image();
		big.onload = function () { if (pic.isConnected && pic.src === small) { pic.src = full; } };
		big.src = full;
	}

	function openProject(slug, from) {
		var card = $('#card-' + slug);
		if (!card) { return; }
		origin = from || null;
		var src = from && from.currentSrc;
		morph(from, function () { return frame.firstElementChild; }, function () {
			fill(card, src);
			show(view, '#project/' + slug);
		});
	}

	/* One photo from a group. The frame gets its final size at once, so nothing jumps when the sharp file arrives */
	function fillPhoto(src) {
		var button = group[at];
		var from = $('img', button);
		var pic = new Image();
		var w = +(button.dataset.w || from.getAttribute('width')), h = +(button.dataset.h || from.getAttribute('height'));
		pic.src = src || from.currentSrc || from.src;
		pic.alt = from.alt || button.dataset.photo;
		pic.style.setProperty('--w', w);
		pic.style.setProperty('--h', h);
		frame.replaceChildren(pic);
		if (from.dataset.full) { swap(pic, from.dataset.full); }
		$('#projectViewTitle').textContent = button.dataset.photo;
		$('figcaption', view).textContent = group.length > 1 ? 'Photo ' + (at + 1) + ' of ' + group.length : '';
		$('.pv_text', view).replaceChildren();
		view.classList.add('photo');
		view.classList.toggle('single', group.length < 2);
		view.classList.remove('tall');
		var thumbs = $('.pv_thumbs', view);
		thumbs.replaceChildren();
		if (group.length < 2) { return; }
		group.forEach(function (g, i) {
			var b = document.createElement('button');
			var im = $('img', g).cloneNode();
			b.type = 'button';
			b.className = i === at ? 'on' : '';
			b.setAttribute('aria-label', 'Show photo: ' + g.dataset.photo);
			if (i === at) { b.setAttribute('aria-current', 'true'); }
			im.alt = '';
			b.append(im);
			b.addEventListener('click', function () { at = i; fillPhoto(); $$('button', thumbs)[i].focus(); });
			thumbs.append(b);
		});
	}

	/* `shown` is given when the click was on a repeated photo in the wall */
	function openPhoto(button, shown) {
		var from = $('img', shown || button);
		var set = button.closest('[data-group]');
		group = set ? $$('[data-photo]', set) : [button];
		at = group.indexOf(button);
		origin = from;
		current = null;
		morph(from, function () { return frame.firstElementChild; }, function () {
			fillPhoto(from.currentSrc);
			show(view);
		});
	}

	function step(by) {
		if (!current) {
			if (group.length > 1) { at = (at + by + group.length) % group.length; fillPhoto(); }
			return;
		}
		var cards = $$('#projectsModal .project-card').filter(function (c) { return !c.hidden; });
		var i = cards.findIndex(function (c) { return c.dataset.slug === current; });
		var next = cards[(i + by + cards.length) % cards.length];
		fill(next);
		origin = null;
		history.replaceState(history.state, '', '#project/' + next.dataset.slug);
		$('.modal-body', view).scrollTop = 0;
		view.scrollTop = 0;
	}

	function filterProjects(value) {
		$$('#projectsModal .filter-btn').forEach(function (b) {
			var on = b.dataset.filter === value;
			b.classList.toggle('active', on);
			b.setAttribute('aria-pressed', on);
		});
		$$('#projectsModal .project-card').forEach(function (c) {
			c.hidden = value !== 'all' && c.dataset.category.split(' ').indexOf(value) < 0;
		});
		$('#projectsModal .modal-body').scrollTop = 0;
	}

	document.addEventListener('click', function (e) {
		var t = e.target;
		var el;
		if ((el = t.closest('.deck:not(.open) .deck_card'))) {
			/* A card that peeks out comes to the top. The top card opens the whole deck */
			var behind = +el.dataset.pos;
			if (behind > 0) { el.closest('.deck').turn(behind); } else if (behind === 0) { spread(el.closest('.deck')); }
		} else if ((el = t.closest('.deck_more'))) {
			spread(el.closest('.deck'));
		} else if ((el = t.closest('.deck')) && performance.now() - el.opened < 450) {
			return;      // the second half of a double click, on a photo that is still moving
		} else if ((el = t.closest('[data-project]'))) {
			var card = el.closest('.project-card');
			var stack = el.closest('.stack_card');
			openProject(el.dataset.project, card ? picture(card) : $('img', stack || el));
		} else if ((el = t.closest('#projectsModal .project-image'))) {
			card = el.closest('.project-card');
			openProject(card.dataset.slug, picture(card));
		} else if ((el = t.closest('[data-twin]'))) {
			openPhoto($$('.hero_wall [data-photo]')[el.dataset.twin], el);
		} else if ((el = t.closest('[data-photo]'))) {
			openPhoto(el);
		} else if ((el = t.closest('[data-modal]'))) {
			if (el.dataset.show) { filterProjects(el.dataset.show); }
			show($('#' + el.dataset.modal));
		} else if ((el = t.closest('.filter-btn'))) {
			filterProjects(el.dataset.filter);
		} else if (t.closest('.pv_prev')) {
			step(-1);
		} else if (t.closest('.pv_next')) {
			step(1);
		} else if (t.closest('.modal .close') || t.classList.contains('modal')) {
			leave();
		}
	});

	$$('dialog.modal').forEach(function (d) {
		d.addEventListener('cancel', function (e) { e.preventDefault(); leave(); });
	});

	document.addEventListener('keydown', function (e) {
		if (layers[layers.length - 1] === view && !e.altKey && !e.ctrlKey && !e.metaKey) {
			if (e.key === 'ArrowLeft') { step(-1); }
			if (e.key === 'ArrowRight') { step(1); }
		}
		if (e.target.classList && e.target.classList.contains('hamburger') && (e.key === 'Enter' || e.key === ' ')) {
			e.preventDefault();
			e.target.click();
		}
	});

	/* A shared link such as #project/pantau opens that project */
	(function () {
		var m = /^#project\/([\w-]+)$/.exec(location.hash);
		history.replaceState(null, '', location.pathname + location.search + (m ? '' : location.hash));
		if (m) { openProject(m[1]); }
	})();

	/* 3. Text scramble: the heading starts as noise and settles into a clean signal.
	      The real text keeps its place, so nothing on the page moves. */
	var NOISE = '/\\|_-~^<>*+=';
	function scramble(el, time) {
		if (calm.matches || el.dataset.busy) { return; }
		el.dataset.busy = '1';
		var plain = el.innerHTML;
		var label = el.textContent.replace(/\s+/g, ' ').trim();
		var words = [];
		var total = 0;
		var walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
		var nodes = [];
		while (walk.nextNode()) { nodes.push(walk.currentNode); }
		nodes.forEach(function (n) {
			var part = document.createDocumentFragment();
			n.nodeValue.split(/(\s+)/).forEach(function (w) {
				if (!w.trim()) { part.append(w); return; }
				var box = document.createElement('span');
				var real = document.createElement('span');
				var noise = document.createElement('span');
				box.className = 'scr';
				real.textContent = w;
				noise.setAttribute('aria-hidden', 'true');
				box.append(real, noise);
				part.append(box);
				words.push({ text: w, at: total, noise: noise });
				total += w.length;
			});
			n.replaceWith(part);
		});
		el.setAttribute('aria-label', label);
		var start = performance.now();
		var last = 0;
		(function tick(now) {
			var p = Math.min(1, (now - start) / time);
			if (now - last > 40 || p === 1) {
				last = now;
				var done = (1 - Math.pow(1 - p, 2)) * total;
				words.forEach(function (w) {
					var out = '';
					for (var i = 0; i < w.text.length; i++) {
						out += w.at + i < done ? w.text[i] : NOISE[(Math.random() * NOISE.length) | 0];
					}
					w.noise.textContent = out;
				});
			}
			if (p < 1) { requestAnimationFrame(tick); return; }
			el.innerHTML = plain;
			el.removeAttribute('aria-label');
			delete el.dataset.busy;
		})(start);
	}

	if ('IntersectionObserver' in window) {
		var seen = new IntersectionObserver(function (list) {
			list.forEach(function (e) {
				if (!e.isIntersecting) { return; }
				seen.unobserve(e.target);
				scramble(e.target, 700);
			});
		}, { rootMargin: '0px 0px -12% 0px' });
		$$('.ryker_tm_title h3').forEach(function (h) { seen.observe(h); });
	}
	if (mouse.matches) {
		$$('.ryker_tm_topbar .anchor_nav a').forEach(function (a) {
			a.addEventListener('mouseenter', function () { scramble(a, 260); });
		});
	}

	/* 4. Magnetic buttons: a spring pulls the button toward the pointer */
	(function () {
		if (!mouse.matches || calm.matches) { return; }
		var items = $$('[data-magnetic]').map(function (el) { return { el: el, x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0 }; });
		var px = -1e4, py = -1e4, frameId = 0, before = 0;
		function aim() {
			items.forEach(function (m) {
				var r = m.el.getBoundingClientRect();
				m.tx = m.ty = 0;
				if (!r.width || r.bottom < 0 || r.top > innerHeight) { return; }
				var cx = r.left - m.x + r.width / 2, cy = r.top - m.y + r.height / 2;
				var dx = px - cx, dy = py - cy;
				if (Math.abs(dx) < r.width / 2 + 26 && Math.abs(dy) < r.height / 2 + 26) {
					m.tx = Math.max(-14, Math.min(14, dx * 0.28));
					m.ty = Math.max(-12, Math.min(12, dy * 0.38));
				}
			});
		}
		function run(now) {
			var dt = Math.min(0.032, (now - before) / 1000 || 0.016), moving = false;
			before = now;
			items.forEach(function (m) {
				m.vx += ((m.tx - m.x) * 190 - m.vx * 19) * dt;
				m.vy += ((m.ty - m.y) * 190 - m.vy * 19) * dt;
				m.x += m.vx * dt;
				m.y += m.vy * dt;
				if (Math.abs(m.tx - m.x) + Math.abs(m.ty - m.y) + Math.abs(m.vx) + Math.abs(m.vy) < 0.08) {
					m.x = m.tx; m.y = m.ty; m.vx = m.vy = 0;
				} else { moving = true; }
				var v = m.x || m.y ? m.x.toFixed(2) + 'px ' + m.y.toFixed(2) + 'px' : '';
				if (m.v !== v) { m.v = v; m.el.style.translate = v; }
			});
			frameId = moving ? requestAnimationFrame(run) : 0;
		}
		function wake() { if (!frameId) { before = performance.now(); frameId = requestAnimationFrame(run); } }
		window.addEventListener('pointermove', function (e) { px = e.clientX; py = e.clientY; aim(); wake(); }, { passive: true });
		window.addEventListener('scroll', function () { aim(); wake(); }, { passive: true });
		root.addEventListener('pointerleave', function () { px = py = -1e4; aim(); wake(); });
	})();

	/* 5. Stacking cards: each card pins, then settles back as the next one slides over it */
	(function () {
		var stack = $('.stack');
		var cards = $$('.stack_card', stack);
		var inner = cards.map(function (c) { return $('.stack_inner', c); });
		var on = false, queued = false;
		function measure() {
			stack.classList.add('pinned');
			var top = parseFloat(getComputedStyle(cards[0]).top) || 0;
			var gap = parseFloat(getComputedStyle(cards[1]).top) - top || 0;
			on = cards.every(function (c, i) { return top + i * gap + inner[i].offsetHeight + 8 <= innerHeight; });
			stack.classList.toggle('pinned', on);
			paint();
		}
		function paint() {
			queued = false;
			inner.forEach(function (el, i) {
				var p = 0;
				if (on && !calm.matches && i < cards.length - 1) {
					var a = cards[i].getBoundingClientRect(), b = cards[i + 1].getBoundingClientRect();
					p = Math.max(0, Math.min(1, 1 - (b.top - a.top - 12) / a.height));
				}
				el.style.transform = p ? 'scale(' + (1 - p * 0.045).toFixed(4) + ')' : '';
				el.style.setProperty('--shade', (p * 0.1).toFixed(3));
			});
		}
		window.addEventListener('scroll', function () { if (!queued) { queued = true; requestAnimationFrame(paint); } }, { passive: true });
		/* Tabbing to a card that is buried under the next one brings it back to the front */
		stack.addEventListener('focusin', function (e) {
			var i = cards.indexOf(e.target.closest('.stack_card'));
			if (!on || i < 0 || !e.target.matches(':focus-visible')) { return; }
			var y = stack.getBoundingClientRect().top + window.scrollY;
			for (var j = 0; j < i; j++) { y += cards[j].offsetHeight + parseFloat(getComputedStyle(cards[j]).marginBottom); }
			window.scrollTo(0, y - parseFloat(getComputedStyle(cards[i]).top));
		});
		window.addEventListener('resize', measure);
		window.addEventListener('load', measure);
		measure();
	})();

	/* 6. Light and dark. Dark is the default; a choice is remembered in this browser */
	(function () {
		var buttons = $$('.theme_btn');
		var bar = $('meta[name="theme-color"]');
		var now = root.dataset.theme === 'light' ? 'light' : 'dark';   // the mode asked for last, even mid-crossfade
		function set(theme) {
			root.dataset.theme = theme;
			bar.content = getComputedStyle(root).getPropertyValue('--bg-alt').trim();
			buttons.forEach(function (b) { b.setAttribute('aria-label', 'Switch to ' + (theme === 'dark' ? 'light' : 'dark') + ' mode'); });
		}
		/* Everything crossfades together, instead of each element at its own speed */
		function change(theme) {
			var done = function () { root.classList.remove('theming'); };
			now = theme;
			if (running) { running.skipTransition(); }
			root.classList.add('theming');
			if (!document.startViewTransition || calm.matches) { set(theme); requestAnimationFrame(function () { requestAnimationFrame(done); }); return; }
			var t = running = document.startViewTransition(function () { set(theme); });
			t.ready.catch(function () {});
			t.finished.catch(function () {}).then(function () { if (running === t) { running = null; done(); } });
		}
		buttons.forEach(function (b) {
			b.addEventListener('click', function () {
				var next = now === 'light' ? 'dark' : 'light';
				try { localStorage.setItem('theme', next); } catch (e) {}
				change(next);
			});
		});
		/* During the crossfade the browser sends clicks to <html>. Pass them on, so a quick second click still counts */
		root.addEventListener('click', function (e) {
			if (e.target !== root || !root.classList.contains('theming')) { return; }
			buttons.some(function (b) {
				var r = b.getBoundingClientRect();
				var hit = r.width && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
				if (hit) { b.click(); }
				return hit;
			});
		});
		window.addEventListener('storage', function (e) { if (e.key === 'theme') { change(e.newValue === 'light' ? 'light' : 'dark'); } });
		set(now);
	})();

	/* The headline video rests while it is off screen */
	(function () {
		var v = $('.ryker_tm_hero video');
		if (!v || !('IntersectionObserver' in window)) { return; }
		if (calm.matches) { v.removeAttribute('autoplay'); v.pause(); return; }
		new IntersectionObserver(function (l) {
			if (l[0].isIntersecting) { var p = v.play(); if (p) { p.catch(function () {}); } } else { v.pause(); }
		}).observe(v);
	})();

	/* The buttons on the opening screen and the links in the footer glide to their section, like the menu does */
	$$('.hero_links a, .foot_nav a[href^="#"], .to_top').forEach(function (a) {
		a.addEventListener('click', function (e) {
			e.preventDefault();
			$(a.getAttribute('href')).scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' });
		});
	});

	/* 7. Photo wall. The rows drift in opposite directions, follow the page scroll, and can be dragged sideways */
	(function () {
		var wall = $('.hero_wall');
		var DRIFT = 22;                          // pixels per second
		var rows = $$('.hero_row', wall).map(function (el, i) { return { el: el, dir: i ? 1 : -1, x: 0, v: 0, loop: 0, own: el.children.length }; });
		var visible = true, over = false, held = null, moved = false, frameId = 0, before = 0, lastY = window.scrollY;
		var count = 0;
		rows.forEach(function (r) { $$('.frame', r.el).forEach(function (f) { f.twin = count++; }); });

		/* Repeat each row until it covers the screen at every position */
		function measure() {
			rows.forEach(function (r) {
				var kids = r.el.children, first = kids[0];
				do {
					if (kids.length === r.own || kids.length / r.own * r.loop < innerWidth + r.loop) {
						for (var i = 0; i < r.own; i++) {
							var c = kids[i].cloneNode(true);
							c.removeAttribute('data-photo');
							c.dataset.twin = kids[i].twin;
							r.el.append(c);
						}
					}
					var was = r.loop;
					r.loop = kids[r.own].offsetLeft - first.offsetLeft;
					if (was) { r.x *= r.loop / was; }
				} while (r.loop && (kids.length / r.own - 1) * r.loop < innerWidth);
			});
			draw();
		}
		function draw() {
			rows.forEach(function (r) {
				if (!r.loop) { return; }
				r.x = ((r.x % r.loop) - r.loop) % r.loop;      // always between -loop and 0
				r.el.style.transform = 'translate3d(' + r.x.toFixed(2) + 'px,0,0)';
			});
		}
		function run(now) {
			var dt = Math.min(0.05, (now - before) / 1000);
			before = now;
			rows.forEach(function (r) {
				if (held && held.on) { return; }
				var rest = calm.matches ? 0 : DRIFT * r.dir * (over ? 0.25 : 1);
				r.v = rest + (r.v - rest) * Math.exp(-dt * 2.6);    // glides back to the slow drift after a throw
				r.x += r.v * dt;
			});
			draw();
			var busy = !calm.matches || (held && held.on) || rows.some(function (r) { return Math.abs(r.v) > 2; });
			frameId = visible && busy && !root.classList.contains('locked') ? requestAnimationFrame(run) : 0;
		}
		function wake() { if (!frameId && visible) { before = performance.now(); frameId = requestAnimationFrame(run); } }

		window.addEventListener('scroll', function () {
			var by = window.scrollY - lastY;
			lastY = window.scrollY;
			if (calm.matches || !visible) { return; }
			rows.forEach(function (r) { r.x += by * 0.45 * r.dir; });
			wake();
		}, { passive: true });

		wall.addEventListener('pointerover', function (e) { over = mouse.matches && !!e.target.closest('.frame'); });
		wall.addEventListener('pointerleave', function () { over = false; });
		wall.addEventListener('pointerdown', function (e) {
			if (e.button) { return; }
			moved = false;
			var row = e.target.closest('.hero_row');
			held = { id: e.pointerId, from: e.clientX, x: e.clientX, t: e.timeStamp, v: 0, on: false, row: rows.filter(function (r) { return r.el === row; })[0] || rows[0] };
		});
		/* The row under the finger follows it exactly, the other row goes the opposite way */
		wall.addEventListener('pointermove', function (e) {
			if (!held || e.pointerId !== held.id) { return; }
			if (!held.on) {
				if (Math.abs(e.clientX - held.from) < 7) { return; }
				held.on = moved = true;
				held.x = e.clientX;
				wall.setPointerCapture(e.pointerId);
				wall.classList.add('held');
				wake();
			}
			var by = e.clientX - held.x, dt = Math.max(1, e.timeStamp - held.t) / 1000;
			held.v = held.v * 0.6 + by / dt * 0.4;
			held.x = e.clientX;
			held.t = e.timeStamp;
			rows.forEach(function (r) { r.x += r === held.row ? by : -by * 0.6; });
			draw();
		});
		function release(e) {
			if (!held || e.pointerId !== held.id) { return; }
			var still = e.timeStamp - held.t > 90, v = Math.max(-2600, Math.min(2600, held.v));
			if (held.on && !still && !calm.matches) { rows.forEach(function (r) { r.v = r === held.row ? v : -v * 0.6; }); }
			held = null;
			wall.classList.remove('held');
			wake();
		}
		wall.addEventListener('pointerup', release);
		wall.addEventListener('pointercancel', release);
		/* A drag is not a click */
		wall.addEventListener('click', function (e) { if (moved) { moved = false; e.stopPropagation(); } }, true);

		if ('IntersectionObserver' in window) {
			new IntersectionObserver(function (l) { visible = l[0].isIntersecting; lastY = window.scrollY; wake(); }).observe(wall);
		}
		/* Dialogs stop the wall; it goes on when they close */
		new MutationObserver(function () { if (!root.classList.contains('locked')) { wake(); } }).observe(root, { attributes: true, attributeFilter: ['class'] });
		window.addEventListener('resize', measure);
		measure();
		wake();
	})();

	/* 8. Opening animation, about two and a half seconds. A tap, a key or a scroll skips it */
	(function () {
		var headline = $('.ryker_tm_hero h1');
		var box = $('#intro');
		if (!root.classList.contains('intro') || !box.animate) { root.classList.remove('intro'); return; }
		var OUT = 'cubic-bezier(.23,1,.32,1)', BOTH = 'cubic-bezier(.77,0,.175,1)';
		var all = [], ended = false;
		var logo = $('.intro_logo', box), bg = $('.intro_bg', box), letters = $$('path', $('g', logo));
		function play(el, frames, delay, time, ease) {
			var a = el.animate(frames, { delay: delay, duration: time, easing: ease || OUT, fill: 'both' });
			all.push(a);
			return a;
		}
		function end() {
			if (ended) { return; }
			ended = true;
			root.classList.remove('intro');
			all.forEach(function (a) { a.cancel(); });
			['pointerdown', 'keydown', 'wheel', 'touchmove'].forEach(function (n) { window.removeEventListener(n, end, true); });
		}
		['pointerdown', 'keydown', 'wheel', 'touchmove'].forEach(function (n) { window.addEventListener(n, end, { capture: true, passive: true }); });

		play($('.ring', logo), [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], 60, 620, BOTH);
		play($('.disc', logo), [{ transform: 'scale(0)' }, { transform: 'scale(1)' }], 430, 520);
		letters.forEach(function (l, i) { play(l, [{ transform: 'translateY(200px)' }, { transform: 'none' }], 540 + i * 80, 620); });

		/* Wait for the photos on screen, but not for long */
		var shown = $$('.frame').filter(function (f) { var r = f.getBoundingClientRect(); return r.right > 0 && r.left < innerWidth; });
		var loaded = Promise.all(shown.map(function (f) { return $('img', f).decode().catch(function () {}); }));
		var wait = function (ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); };
		Promise.all([wait(1300), Promise.race([loaded, wait(2300)])]).then(function () {
			if (ended) { return; }
			var face = $('.ryker_tm_hero .avatar');
			var f = face.getBoundingClientRect(), fx = f.left + f.width / 2, fy = f.top + f.height / 2;
			var home = $$('.logo .mha').filter(function (l) { return l.getBoundingClientRect().width; })[0];
			var from = logo.getBoundingClientRect(), to = home.getBoundingClientRect();
			var fly = 'translate(' + (to.left + to.width / 2 - from.left - from.width / 2) + 'px,' + (to.top + to.height / 2 - from.top - from.height / 2) + 'px) scale(' + to.width / from.width + ')';
			play(bg, [{ opacity: 1 }, { opacity: 0 }], 0, 380, 'ease');
			play(logo, [{ transform: 'none' }, { transform: fly }], 0, 760, BOTH);

			play(face, [{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'none' }], 40, 620);
			shown = $$('.frame').map(function (el) {
				var r = el.getBoundingClientRect();
				return { el: el, r: r, dx: fx - r.left - r.width / 2, dy: fy - r.top - r.height / 2 };
			}).filter(function (p) { return p.r.right > -60 && p.r.left < innerWidth + 60; });
			$$('.frame').forEach(function (el) { el.style.visibility = 'visible'; });
			shown.forEach(function (p, i) {
				var far = Math.hypot(p.dx, p.dy) / Math.hypot(innerWidth, innerHeight);
				var small = f.width * 0.9 / p.r.height;
				play(p.el, [
					{ transform: 'translate(' + p.dx + 'px,' + p.dy + 'px) rotate(' + (i % 2 ? 9 : -9) + 'deg) scale(' + small + ')' },
					{ transform: 'none' }
				], 120 + far * 260, 1050);
			});
			[['.hero_name', 420], ['.ryker_tm_hero .job', 490], ['.ryker_tm_hero .desc', 560], ['.now', 620], ['.hero_links', 680]].forEach(function (t) {
				play($(t[0]), [{ opacity: 0, transform: 'translateY(22px)' }, { opacity: 1, transform: 'none' }], t[1], 620);
			});
			$$('.bar_end').forEach(function (b) { play(b, [{ opacity: 0 }, { opacity: 1 }], 500, 400, 'ease'); });
			setTimeout(function () { if (!ended) { scramble(headline, 900); } }, 480);
			setTimeout(end, 1500);
		});
	})();

	/* 9. Photo decks. Closed, a deck is a hand of cards: swipe left for the next photo, right for the one before.
	      Open, all photos slide from the hand to their place in a grid.
	      In a closed deck only the button takes the focus (arrow keys turn the cards); the photos join in when it is open */
	function label(deck) {
		var open = deck.classList.contains('open');
		$('.deck_more', deck).setAttribute('aria-expanded', open);
		$$('.deck_card', deck).forEach(function (c) { c.tabIndex = open ? 0 : -1; if (open) { c.removeAttribute('aria-hidden'); } else { c.setAttribute('aria-hidden', 'true'); } });
	}
	function spread(deck) {
		var box = $('.deck_cards', deck), cards = $$('.deck_card', deck);
		var place = function (c) {
			c.style.transition = 'none'; c.style.rotate = c.style.translate = 'none';
			var r = c.getBoundingClientRect();
			c.style.rotate = c.style.translate = '';
			return r;
		};
		deck.settle();
		cards.concat(box).forEach(function (c) { c.getAnimations().forEach(function (a) { a.cancel(); }); });
		var tilt = cards.map(function (c) { var g = getComputedStyle(c); return { rotate: g.rotate, translate: g.translate }; });
		var before = cards.map(place), tall = box.offsetHeight;
		var open = deck.classList.toggle('open');
		deck.opened = open ? performance.now() : 0;
		/* An open pile can be taller than the screen, so its column lets go where it is and scrolls with the page */
		var side = deck.closest('.side');
		if (side) {
			var held = side.getBoundingClientRect().top - side.parentElement.getBoundingClientRect().top - (parseFloat(getComputedStyle(side.parentElement).paddingTop) || 0);
			side.style.position = open ? 'relative' : '';
			side.style.top = open ? 'auto' : '';
			side.style.marginTop = open && held > 1 ? held + 'px' : '';
		}
		label(deck);
		var after = cards.map(place), high = box.offsetHeight;
		void box.offsetWidth;
		cards.forEach(function (c) { c.style.transition = ''; });
		if (!open && deck.getBoundingClientRect().top < 70) { deck.scrollIntoView({ block: 'center', behavior: 'instant' }); }
		if (calm.matches || !box.animate) { return; }
		var hand = function (c) { return +(c.dataset.pos || 9); };           // place in the closed hand
		var last = cards.reduce(function (n, c, i) { return hand(c) < 3 && hand(c) > hand(cards[n]) ? i : n; }, cards.findIndex(function (c) { return hand(c) === 0; }));
		var time = open ? 460 : 300, ease = 'cubic-bezier(.23,1,.32,1)';
		box.animate([{ height: tall + 'px' }, { height: high + 'px' }], { duration: time, easing: ease });
		if (open) { $$('.t', deck).forEach(function (t) { t.animate([{ opacity: 0 }, { opacity: 1 }], { delay: 380, duration: 200, fill: 'backwards' }); }); }
		cards.forEach(function (c, i) {
			var hid = open && hand(c) > 2, b = hid ? before[last] : before[i], a = after[i];
			if (!a.width || (!open && hand(c) > 2)) { return; }
			var from = tilt[hid ? last : i], now = getComputedStyle(c);
			c.animate([
				{ transformOrigin: '0 0', transform: 'translate(' + (b.left - a.left) + 'px,' + (b.top - a.top) + 'px) scale(' + b.width / a.width + ',' + b.height / a.height + ')', rotate: from.rotate, translate: from.translate, opacity: hid ? 0 : 1, zIndex: 20 - hand(c) },
				{ opacity: 1, offset: 0.35 },
				{ transformOrigin: '0 0', transform: 'none', rotate: now.rotate, translate: now.translate, opacity: 1, zIndex: 20 - hand(c) }
			], { duration: time, delay: open ? Math.min(i, 8) * 22 : 0, easing: ease, fill: 'backwards' });
		});
	}

	/* Follows a sideways drag on `el`. `on.start` may refuse it. A vertical move is left to the page */
	function swipe(el, on) {
		var d = null, moved = false;
		el.addEventListener('pointerdown', function (e) {
			moved = false;
			if (e.button || !e.isPrimary || !on.start(e)) { return; }
			d = { id: e.pointerId, x: e.clientX, y: e.clientY, last: e.clientX, t: e.timeStamp, v: 0, on: false };
		});
		el.addEventListener('pointermove', function (e) {
			if (!d || e.pointerId !== d.id) { return; }
			var dx = e.clientX - d.x, dy = e.clientY - d.y;
			if (!d.on) {
				if (Math.abs(dx) < 7 && Math.abs(dy) < 7) { return; }
				if (Math.abs(dy) > Math.abs(dx)) { d = null; return; }
				d.on = moved = true;
				d.x += dx > 0 ? 7 : -7;
				dx = e.clientX - d.x;
				el.setPointerCapture(e.pointerId);
				if (on.grab) { on.grab(); }
			}
			d.v = d.v * 0.5 + (e.clientX - d.last) / Math.max(1, e.timeStamp - d.t) * 0.5;
			d.last = e.clientX;
			d.t = e.timeStamp;
			on.move(dx);
		});
		function end(e) {
			if (!d || e.pointerId !== d.id) { return; }
			var was = d;
			d = null;
			if (!was.on) { return; }
			var dx = e.type === 'pointercancel' ? 0 : was.last - was.x, v = e.timeStamp - was.t > 90 ? 0 : was.v;
			/* Far enough, or a quick flick in the same direction */
			on.end(Math.abs(dx) > el.offsetWidth * 0.24 || (Math.abs(v) > 0.3 && v * dx > 0 && Math.abs(dx) > 14) ? (dx < 0 ? 1 : -1) : 0, dx);
		}
		el.addEventListener('pointerup', end);
		el.addEventListener('pointercancel', end);
		/* A swipe is not a tap */
		el.addEventListener('click', function (e) { if (moved) { moved = false; e.stopPropagation(); e.preventDefault(); } }, true);
		el.addEventListener('dragstart', function (e) { e.preventDefault(); });
	}

	$$('.deck').forEach(function (deck) {
		var box = $('.deck_cards', deck), cards = $$('.deck_card', deck), n = cards.length, top = 0, timer = 0;
		var load = function () { $$('img', deck).forEach(function (i) { i.loading = 'eager'; }); };
		cards.forEach(function (c, i) { c.dataset.nr = i + 1 + '/' + n; });
		function free(c) { c.style.translate = c.style.rotate = c.style.opacity = ''; }
		/* Every card back in its place, without the ones that are still flying out */
		function seat(flying) {
			cards.forEach(function (c, i) {
				var k = (i - top + n) % n;
				if (flying && flying.indexOf(c) >= 0) { return; }
				if (k < 4) { c.dataset.pos = k; } else { c.removeAttribute('data-pos'); }
			});
		}
		function still(list, change) {
			list.forEach(function (c) { c.classList.add('still'); });
			change();
			void box.offsetWidth;
			list.forEach(function (c) { c.classList.remove('still'); });
		}
		deck.settle = function () {
			if (!timer) { return; }
			clearTimeout(timer);
			timer = 0;
			var out = $$('[data-pos^="out"]', box);
			still(out, function () { seat(); });
			if (!calm.matches) { out.forEach(function (c) { if (c.dataset.pos < 3) { c.animate([{ opacity: 0 }, { opacity: 1 }], 180); } }); }
		};
		/* by > 0: that many cards leave to the left (or right, for a pair of photos). by < 0: the last card comes back on top */
		deck.turn = function (by, right) {
			deck.settle();
			load();
			if (by > 0) {
				var out = [];
				for (var i = 0; i < by; i++) { out.push(cards[(top + i) % n]); }
				top = (top + by) % n;
				out.forEach(function (c) { free(c); c.dataset.pos = right ? 'outr' : 'out'; });
				seat(out);
				timer = setTimeout(deck.settle, calm.matches ? 0 : 300);
			} else {
				var back = cards[(top - 1 + n) % n];
				if (back.dataset.pos !== 'in') { still([back], function () { back.dataset.pos = 'in'; }); }
				free(back);
				top = (top - 1 + n) % n;
				seat();
			}
			box.style.setProperty('--p', 0);
		};
		swipe(box, {
			start: function () { return !deck.classList.contains('open'); },
			grab: function () { deck.settle(); load(); box.classList.add('drag'); },
			move: function (dx) {
				var w = cards[top].offsetWidth, first = cards[top], back = cards[(top - 1 + n) % n], p;
				if (dx <= 0 || n === 2) {
					if (n > 2 && back.dataset.pos === 'in') { free(back); seat(); }
					p = Math.min(1, Math.abs(dx) / (w * 0.75));
					first.style.translate = dx + 'px 0';
					first.style.rotate = dx / w * 7 + 'deg';
				} else {
					p = Math.min(1, dx / (w * 0.9));
					free(first);
					back.dataset.pos = 'in';
					back.style.translate = (p - 1) * 104 + '% 0';
					back.style.rotate = (p - 1) * 7 + 'deg';
					back.style.opacity = Math.min(1, p * 2.2);
					p = -p;
				}
				box.style.setProperty('--p', p.toFixed(3));
			},
			end: function (go, dx) {
				box.classList.remove('drag');
				if (go && (go > 0 || n === 2)) { deck.turn(1, dx > 0); return; }
				if (go) { deck.turn(-1); return; }
				/* Not far enough: everything glides back */
				var back = cards[(top - 1 + n) % n];
				free(cards[top]);
				free(back);
				box.style.setProperty('--p', 0);
				if (back.dataset.pos === 'in') { setTimeout(function () { if (back.dataset.pos === 'in') { still([back], function () { seat(); }); } }, calm.matches ? 0 : 300); }
			}
		});
		/* Two fingers sideways on a trackpad */
		var roll = 0, rest = 0;
		box.addEventListener('wheel', function (e) {
			if (deck.classList.contains('open') || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) { return; }
			e.preventDefault();
			if (e.timeStamp < rest) { return; }
			roll += e.deltaX;
			if (Math.abs(roll) > 40) { deck.turn(roll > 0 ? 1 : -1); roll = 0; rest = e.timeStamp + 420; }
		}, { passive: false });
		$('.deck_more', deck).addEventListener('keydown', function (e) {
			if (deck.classList.contains('open') || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) { return; }
			e.preventDefault();
			deck.turn(e.key === 'ArrowRight' ? 1 : -1);
		});
		label(deck);
		/* The other photos are loaded as soon as someone reaches for the deck */
		deck.addEventListener('pointerenter', load, { once: true });
		deck.addEventListener('focusin', load, { once: true });
	});

	/* On a touch screen the first deck in view gives a small nudge, once, to show that it can be swiped */
	if ('IntersectionObserver' in window && window.matchMedia('(pointer: coarse)').matches && !calm.matches) {
		var nudge = new IntersectionObserver(function (list) {
			var hit = list.filter(function (e) { return e.isIntersecting; })[0];
			if (!hit) { return; }
			nudge.disconnect();
			setTimeout(function () {
				var c = $('[data-pos="0"]', hit.target);
				if (!c || hit.target.classList.contains('open') || $('.drag', hit.target)) { return; }
				c.animate([{ transform: 'none' }, { transform: 'translateX(-34px) rotate(-3deg)', offset: 0.4 }, { transform: 'none' }], { duration: 900, easing: 'cubic-bezier(.77,0,.175,1)' });
			}, 450);
		}, { threshold: 0.95 });
		$$('.ryker_tm_section .deck').forEach(function (d) { nudge.observe(d); });
	}

	/* The photo view: swipe to the next or the previous photo */
	(function () {
		var pic = function () { return frame.firstElementChild; };
		var many = function () { return current ? true : group.length > 1; };
		swipe(frame, {
			start: function (e) { return many() && e.pointerType !== 'mouse' && !(window.visualViewport && visualViewport.scale > 1.05); },
			move: function (dx) { pic().style.translate = dx + 'px 0'; pic().style.opacity = Math.max(0.35, 1 - Math.abs(dx) / frame.offsetWidth); },
			end: function (go, dx) {
				var p = pic(), w = frame.offsetWidth;
				p.style.translate = p.style.opacity = '';
				if (!go) { if (!calm.matches) { p.animate([{ translate: dx + 'px 0' }, { translate: '0 0' }], { duration: 260, easing: 'cubic-bezier(.23,1,.32,1)' }); } return; }
				step(go);
				if (!calm.matches) { pic().animate([{ translate: go * w * 0.5 + 'px 0', opacity: 0 }, { translate: '0 0', opacity: 1 }], { duration: 300, easing: 'cubic-bezier(.23,1,.32,1)' }); }
			}
		});
	})();

	/* 10. A mouse wheel moves the page in steps; Lenis turns them into one glide. Fingers and keys keep the scrolling of the device */
	(function () {
		if (!window.Lenis || !mouse.matches || calm.matches) { return; }
		var lenis = new window.Lenis({ lerp: 0.14, wheelMultiplier: 1, autoRaf: true, prevent: function (n) { return !!(n.closest && n.closest('dialog')); } });
		new MutationObserver(function () { if (root.classList.contains('locked')) { lenis.stop(); } else { lenis.start(); } }).observe(root, { attributes: true, attributeFilter: ['class'] });
	})();

	/* The traces route themselves the first time they are seen. The heartbeat in the footer runs only while it is on screen */
	(function () {
		var ecg = $('.ecg'), all = $$('.pcb');
		if (!('IntersectionObserver' in window)) { all.forEach(function (p) { p.classList.add('live'); }); return; }
		var see = new IntersectionObserver(function (list) {
			list.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('live'); see.unobserve(e.target); } });
		}, { rootMargin: '0px 0px -14% 0px' });
		all.forEach(function (p) { see.observe(p); });
		new IntersectionObserver(function (l) { ecg.classList.toggle('live', l[0].isIntersecting); }).observe(ecg);
	})();

	/* The time and the year where I am. The year in the footer follows the calendar, also in a page that stays open on 31 December */
	(function () {
		var clock = $('.clock'), year = $('.this_year');
		var part = function (o) { o.timeZone = 'Asia/Jakarta'; return new Intl.DateTimeFormat('en-GB', o).format(new Date()); };
		(function tick() {
			try {
				clock.textContent = part({ hour: '2-digit', minute: '2-digit' }) + ' (GMT+7)';
				year.textContent = Math.max(2026, parseInt(part({ year: 'numeric' }), 10));
			} catch (e) { return; }
			setTimeout(tick, 60100 - Date.now() % 60000);
		})();
	})();

	/* Contact boxes */
	document.addEventListener('click', function (e) {
		var b = e.target.closest('.copy');
		if (!b) { return; }
		var label = b.label = b.label || b.innerHTML;
		var say = function (t) { b.textContent = t; clearTimeout(b.wait); b.wait = setTimeout(function () { b.innerHTML = label; }, 2200); };
		if (!navigator.clipboard) { say('Press the box instead'); return; }
		navigator.clipboard.writeText(b.dataset.copy).then(function () { say('Copied'); }, function () { say('Could not copy'); });
	});
	if (mouse.matches) {
		$$('.tile:not(.main):not(.here), .ryker_tm_services .right .list_inner').forEach(function (t) {
			t.classList.add('spot');
			t.addEventListener('pointermove', function (e) {
				var r = t.getBoundingClientRect();
				t.style.setProperty('--mx', e.clientX - r.left + 'px');
				t.style.setProperty('--my', e.clientY - r.top + 'px');
			}, { passive: true });
		});
	}
})();
