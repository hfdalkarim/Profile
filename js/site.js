/* Browsers may keep a copy of the page for 10 minutes. If GitHub has a newer one, load it once. */
(function () {
	'use strict';
	if (!window.fetch || !/^https?:$/.test(location.protocol)) { return; }
	var page = location.pathname + location.search;
	fetch(page, { method: 'HEAD', cache: 'no-store' }).then(function (r) {
		var live = Date.parse(r.headers.get('Last-Modified'));
		if (!r.ok || !live || live <= Date.parse(document.lastModified) || sessionStorage.getItem('loaded') === String(live)) { return; }
		sessionStorage.setItem('loaded', String(live));
		return fetch(page, { cache: 'reload' }).then(function () { location.reload(); });
	}).catch(function () {});
})();

/* Pop-up lists (projects, publications, education, experience, certificates, skills) */
(function () {
	'use strict';

	var opener = null;

	function filterProjects(value) {
		document.querySelectorAll('#projectsModal .filter-btn').forEach(function (b) {
			var on = b.dataset.filter === value;
			b.classList.toggle('active', on);
			b.setAttribute('aria-pressed', on);
		});
		document.querySelectorAll('#projectsModal .project-card').forEach(function (c) {
			c.hidden = value !== 'all' && c.dataset.category.split(' ').indexOf(value) < 0;
		});
		document.querySelector('#projectsModal .modal-body').scrollTop = 0;
	}

	function openModal(id, from) {
		var modal = document.getElementById(id);
		opener = from;
		modal.classList.add('is-open');
		document.body.classList.add('modal-open');
		modal.scrollTop = 0;
		modal.querySelector('.modal-body').scrollTop = 0;
		modal.querySelector('.modal-content').focus({ preventScroll: true });
	}

	function closeModal() {
		var modal = document.querySelector('.modal.is-open');
		if (!modal) { return; }
		modal.classList.remove('is-open');
		document.body.classList.remove('modal-open');
		if (opener) { opener.focus({ preventScroll: true }); }
	}

	document.addEventListener('click', function (e) {
		var open = e.target.closest('[data-modal]');
		var filter = e.target.closest('.filter-btn');
		if (open) {
			if (open.dataset.show) { filterProjects(open.dataset.show); }
			openModal(open.dataset.modal, open);
		} else if (filter) {
			filterProjects(filter.dataset.filter);
		} else if (e.target.closest('.modal .close') || e.target.classList.contains('modal')) {
			closeModal();
		}
	});

	document.addEventListener('keydown', function (e) {
		var modal = document.querySelector('.modal.is-open');
		if (modal && e.key === 'Escape') { closeModal(); }
		if (modal && e.key === 'Tab') {
			var items = Array.prototype.filter.call(modal.querySelectorAll('a[href],button'), function (n) { return n.offsetParent; });
			var first = items[0], last = items[items.length - 1], now = document.activeElement;
			if (e.shiftKey && (now === first || !modal.querySelector('.modal-header').parentNode.contains(now) || now.classList.contains('modal-content'))) { e.preventDefault(); last.focus(); }
			else if (!e.shiftKey && now === last) { e.preventDefault(); first.focus(); }
		}
		if (e.target.classList && e.target.classList.contains('hamburger') && (e.key === 'Enter' || e.key === ' ')) {
			e.preventDefault();
			e.target.click();
		}
	});
})();
