/* Behaviour added on top of the Ryker template:
   1. newest version check     2. dialogs and project view (shared element transition)
   3. text scramble            4. magnetic buttons            5. stacking cards
   6. light and dark */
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
		var w = +from.getAttribute('width'), h = +from.getAttribute('height');
		pic.src = src || from.currentSrc || from.src;
		pic.alt = from.alt;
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

	function openPhoto(button) {
		var from = $('img', button);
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
		if ((el = t.closest('[data-project]'))) {
			var card = el.closest('.project-card');
			var stack = el.closest('.stack_card');
			openProject(el.dataset.project, card ? picture(card) : $('img', stack || el));
		} else if ((el = t.closest('#projectsModal .project-image'))) {
			card = el.closest('.project-card');
			openProject(card.dataset.slug, picture(card));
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
	(function (go) {
		var curtain = $('#preloader');
		if (!curtain) { go(); return; }
		new MutationObserver(function (l, o) {
			if (curtain.isConnected && !curtain.classList.contains('preloaded')) { return; }
			o.disconnect();
			setTimeout(go, curtain.isConnected ? 180 : 0);
		}).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
	})(function () { scramble($('.ryker_tm_hero h1'), 1300); });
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
})();
