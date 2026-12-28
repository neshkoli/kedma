const $ = (id) => document.getElementById(id);

const els = {
  topbarTitle: $('topbarTitle'),
  r2StatusPill: $('r2StatusPill'),
  r2StatusText: $('r2StatusText'),
  gitStatusPill: $('gitStatusPill'),
  gitStatusText: $('gitStatusText'),
  navEditorBtn: $('navEditorBtn'),
  navEpisodesBtn: $('navEpisodesBtn'),
  episodesCountBadge: $('episodesCountBadge'),
  episodesScreen: $('episodesScreen'),
  editorWorkspace: $('editorWorkspace'),
  episodesShowingCount: $('episodesShowingCount'),
  newEpisodeFromListBtn: $('newEpisodeFromListBtn'),
  episodeSearchInput: $('episodeSearchInput'),
  episodeYearFilter: $('episodeYearFilter'),
  episodesLoadError: $('episodesLoadError'),
  episodesListContainer: $('episodesListContainer'),
  draftStatus: $('draftStatus'),
  resetDraftBtn: $('resetDraftBtn'),
  openPublishBtn: $('openPublishBtn'),
  editModeBanner: $('editModeBanner'),
  editModeLabel: $('editModeLabel'),
  exitEditModeBtn: $('exitEditModeBtn'),

  spotify: $('spotify'),
  fetchSpotifyBtn: $('fetchSpotifyBtn'),
  spotifyStatus: $('spotifyStatus'),
  spotifyOffer: $('spotifyOffer'),
  spotifyOfferText: $('spotifyOfferText'),
  applySpotifyTitleBtn: $('applySpotifyTitleBtn'),
  applySpotifyBodyBtn: $('applySpotifyBodyBtn'),
  appendSpotifyBodyBtn: $('appendSpotifyBodyBtn'),
  applySpotifyDurationBtn: $('applySpotifyDurationBtn'),
  dismissSpotifyOfferBtn: $('dismissSpotifyOfferBtn'),

  title: $('title'),
  number: $('number'),
  date: $('date'),
  year: $('year'),
  month: $('month'),
  periodName: $('periodName'),
  period: $('period'),
  periodsList: $('periodsList'),
  tagsList: $('tagsList'),
  tagChips: $('tagChips'),
  tagInput: $('tagInput'),

  audioUploadedBadge: $('audioUploadedBadge'),
  audioDropzone: $('audioDropzone'),
  audioFileInput: $('audioFileInput'),
  audioDropLabel: $('audioDropLabel'),
  audioDropMeta: $('audioDropMeta'),
  audioPreviewPlayer: $('audioPreviewPlayer'),
  duration: $('duration'),
  audioFile: $('audioFile'),
  r2BucketName: $('r2BucketName'),
  r2Key: $('r2Key'),
  resetR2KeyBtn: $('resetR2KeyBtn'),
  audioUrlHint: $('audioUrlHint'),
  checkR2Btn: $('checkR2Btn'),
  uploadR2Btn: $('uploadR2Btn'),
  skipR2Upload: $('skipR2Upload'),
  r2ActionStatus: $('r2ActionStatus'),

  coverDropzone: $('coverDropzone'),
  coverFileInput: $('coverFileInput'),
  coverThumb: $('coverThumb'),
  coverDropText: $('coverDropText'),
  coverFilename: $('coverFilename'),
  resetCoverNameBtn: $('resetCoverNameBtn'),
  imageCaption: $('imageCaption'),

  body: $('body'),
  editorDropWrap: $('editorDropWrap'),
  bodyImagesInput: $('bodyImagesInput'),
  addBodyImageBtn: $('addBodyImageBtn'),
  imagesTray: $('imagesTray'),
  insertImageBtn: $('insertImageBtn'),
  insertYoutubeBtn: $('insertYoutubeBtn'),

  slug: $('slug'),
  resetSlugBtn: $('resetSlugBtn'),
  audioUrl: $('audioUrl'),
  resetAudioUrlBtn: $('resetAudioUrlBtn'),
  mdPathPreview: $('mdPathPreview'),
  imagesDirPreview: $('imagesDirPreview'),
  siteUrlPreview: $('siteUrlPreview'),
  mdExistsWarning: $('mdExistsWarning'),

  prevDate: $('prevDate'),
  prevTitle: $('prevTitle'),
  prevPlayPill: $('prevPlayPill'),
  prevDurationShort: $('prevDurationShort'),
  prevBadges: $('prevBadges'),
  prevHeroFigure: $('prevHeroFigure'),
  prevHeroImage: $('prevHeroImage'),
  prevHeroCaption: $('prevHeroCaption'),
  prevBodyHtml: $('prevBodyHtml'),
  prevAudioBar: $('prevAudioBar'),
  prevAudioBarTitle: $('prevAudioBarTitle'),
  prevBarAudio: $('prevBarAudio'),
  visualPreviewTab: $('visualPreviewTab'),
  markdownPreviewTab: $('markdownPreviewTab'),
  markdownRawOutput: $('markdownRawOutput'),
  copyMarkdownBtn: $('copyMarkdownBtn'),

  imageInsertDialog: $('imageInsertDialog'),
  imageInsertForm: $('imageInsertForm'),
  dlgImageFile: $('dlgImageFile'),
  dlgImageAlt: $('dlgImageAlt'),
  dlgImageLink: $('dlgImageLink'),
  dlgImageCancel: $('dlgImageCancel'),

  youtubeDialog: $('youtubeDialog'),
  youtubeForm: $('youtubeForm'),
  dlgYtUrl: $('dlgYtUrl'),
  dlgYtCaption: $('dlgYtCaption'),
  dlgYtCancel: $('dlgYtCancel'),

  publishModal: $('publishModal'),
  publishModalTitle: $('publishModalTitle'),
  publishSummaryView: $('publishSummaryView'),
  publishValidationError: $('publishValidationError'),
  publishChecklist: $('publishChecklist'),
  commitMessage: $('commitMessage'),
  dryRunToggle: $('dryRunToggle'),
  runBuildToggle: $('runBuildToggle'),
  overwriteWrap: $('overwriteWrap'),
  overwriteToggle: $('overwriteToggle'),
  cancelPublishBtn: $('cancelPublishBtn'),
  confirmPublishBtn: $('confirmPublishBtn'),
  publishProgressView: $('publishProgressView'),
  publishProgressTitle: $('publishProgressTitle'),
  progressSteps: $('progressSteps'),
  buildLogDetails: $('buildLogDetails'),
  buildLogOutput: $('buildLogOutput'),
  publishResultBox: $('publishResultBox'),
  closeProgressBtn: $('closeProgressBtn'),

  toast: $('toast'),
};

const state = {
  activeView: 'editor', // 'editor' | 'episodes'
  mode: 'new', // 'new' | 'edit'
  editingId: null,
  episodesLoadFailed: false,
  publicBaseUrl: 'https://audio.kedma.xyz',
  siteBaseUrl: 'https://www.kedma.xyz',
  bucket: 'kedma-audio',
  nextNumber: 1,
  periods: [],
  tagsCatalog: [],
  tags: [],
  episodesList: [],
  dirty: {
    yearMonth: false,
    slug: false,
    r2Key: false,
    audioUrl: false,
    coverFilename: false,
    title: false,
  },
  stagedCover: null, // { filename, mimeType, size }
  existingCover: null, // { filename, src, size, existsInRepo: true }
  stagedAudio: null, // { filename, mimeType, size, duration, uploadedR2Key }
  bodyImages: [], // [{ filename, mimeType, size }]
  existingBodyImages: [], // [{ filename, src, size, existsInRepo: true }]
  lastImageBase: '',
  lastPreviewPaths: null,
  lastSpotifyUrl: '',
  pendingSpotify: null,
  dryRunDefault: false,
  r2Configured: false,
  gitStatus: null,
};

let toastTimer = null;
function showToast(msg) {
  els.toast.textContent = msg;
  els.toast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.add('hidden'), 2800);
}

function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function sanitizeAudioKeyName(filename, fallback) {
  const base = String(filename || '').split(/[\\/]/).pop().trim();
  const cleaned = base
    .replace(/[\x00-\x1f\x7f#?%\\"'<>`]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^[.-]+|[.-]+$/g, '');
  return cleaned || `${fallback}.mp3`;
}

function formatDurationShort(duration) {
  const parts = String(duration || '').split(':').map(Number);
  if (parts.some(Number.isNaN)) return duration || '';
  if (parts.length === 3) return `${parts[0] * 60 + parts[1]}:${String(parts[2]).padStart(2, '0')}`;
  if (parts.length === 2) return `${parts[0]}:${String(parts[1]).padStart(2, '0')}`;
  return duration;
}

function formatHebrewDate(isoDate) {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return '';
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('he-IL', { year: 'numeric', month: 'long', day: 'numeric' });
}

function isDefaultTitle(val) {
  const trimmed = String(val || '').trim();
  return !trimmed || /^פרק\s*\d*\s*[•\-–—]?\s*$/.test(trimmed);
}

function currentImageBase() {
  const y = els.year.value.trim() || '2026';
  const m = (els.month.value.trim() || '01').padStart(2, '0');
  const n = els.number.value.trim() || '1';
  return `/images/episodes/${y}/${m}/${n}`;
}

function rewriteBodyImagePaths() {
  const nextBase = currentImageBase();
  if (state.lastImageBase && state.lastImageBase !== nextBase) {
    const escaped = state.lastImageBase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`${escaped}/`, 'g');
    if (re.test(els.body.value)) {
      els.body.value = els.body.value.replace(re, `${nextBase}/`);
      showToast('נתיבי התמונות בגוף הפרק עודכנו אוטומטית');
    }
  }
  state.lastImageBase = nextBase;
}

function syncDerivedFields() {
  const year = els.year.value.trim() || String(new Date().getFullYear());
  const month = (els.month.value.trim() || '01').padStart(2, '0');
  const num = els.number.value.trim() || String(state.nextNumber);

  if (!state.dirty.slug) {
    els.slug.value = `${year}/${month}/${num}.html`;
  }

  if (!state.dirty.r2Key) {
    const orig = els.audioFile.value.trim() || state.stagedAudio?.filename || '';
    const keyName = orig ? sanitizeAudioKeyName(orig, num) : `${num}.mp3`;
    els.r2Key.value = `episodes/${year}/${month}/${keyName}`;
  }

  if (!state.dirty.audioUrl) {
    const key = els.r2Key.value.trim().replace(/^\/+/, '');
    els.audioUrl.value = `${state.publicBaseUrl}/${key}`;
  }

  if (!state.dirty.coverFilename && state.stagedCover?.filename) {
    els.coverFilename.value = state.stagedCover.filename;
  }

  els.audioUrlHint.textContent = els.audioUrl.value;
  els.mdPathPreview.textContent = `src/content/episodes/${year}/${month}/${num}.md`;
  els.imagesDirPreview.textContent = `public/images/episodes/${year}/${month}/${num}/`;
  els.siteUrlPreview.textContent = `${state.siteBaseUrl}/${els.slug.value.replace(/^\/+/, '')}`;

  updateAudioUploadedBadge();
  rewriteBodyImagePaths();
}

function updateAudioUploadedBadge() {
  const currentKey = els.r2Key.value.trim().replace(/^\/+/, '');
  const isUploaded = Boolean(state.stagedAudio?.uploadedR2Key && state.stagedAudio.uploadedR2Key === currentKey);
  els.audioUploadedBadge.classList.toggle('hidden', !isUploaded);
  if (isUploaded) {
    els.skipR2Upload.checked = true;
  }
  els.uploadR2Btn.disabled = !state.stagedAudio || !state.r2Configured;
}

function collectFields() {
  return {
    number: els.number.value.trim(),
    year: els.year.value.trim(),
    month: els.month.value.trim().padStart(2, '0'),
    date: els.date.value.trim(),
    title: els.title.value,
    spotify: els.spotify.value.trim(),
    period: els.period.value.trim(),
    periodName: els.periodName.value.trim(),
    tags: [...state.tags],
    duration: els.duration.value.trim(),
    audioFile: els.audioFile.value.trim(),
    r2Key: els.r2Key.value.trim(),
    audioUrl: els.audioUrl.value.trim(),
    slug: els.slug.value.trim(),
    coverFilename: els.coverFilename.value.trim(),
    imageCaption: els.imageCaption.value,
    body: els.body.value,
  };
}

let previewTimer = null;
let draftTimer = null;

function scheduleSync() {
  syncDerivedFields();
  renderLocalPreviewChrome();
  clearTimeout(previewTimer);
  previewTimer = setTimeout(refreshServerPreview, 180);
  clearTimeout(draftTimer);
  draftTimer = setTimeout(persistDraft, 600);
}

function applyModeUI() {
  const isEdit = state.mode === 'edit';
  const showBanner = isEdit && state.activeView === 'editor';
  els.editModeBanner.classList.toggle('hidden', !showBanner);
  els.topbarTitle.textContent =
    state.activeView === 'episodes'
      ? 'קדמא — כל הפרקים'
      : isEdit
        ? 'קדמא — עריכת פרק קיים'
        : 'קדמא — פרסום פרק חדש';
  els.openPublishBtn.textContent = isEdit ? 'שמור ופרסם שינויים…' : 'אישור ופרסום…';
  if (isEdit) {
    const label = `${els.number.value.trim()} · src/content/episodes/${state.editingId}.md`;
    els.editModeLabel.textContent = label;
  }

  const lockHint = isEdit ? 'נעול במצב עריכה כדי לשמור על כתובת הפרק הקיימת באתר' : '';
  els.number.readOnly = isEdit;
  els.year.readOnly = isEdit;
  els.month.readOnly = isEdit;
  els.number.title = lockHint;
  els.year.title = lockHint;
  els.month.title = lockHint;
  els.coverFilename.readOnly = isEdit && !state.stagedCover;
  els.coverFilename.title = isEdit && !state.stagedCover ? 'העלה תמונה חדשה כדי לשנות שם קובץ' : '';
}

function setView(view) {
  state.activeView = view === 'episodes' ? 'episodes' : 'editor';
  const onEpisodes = state.activeView === 'episodes';
  els.episodesScreen.classList.toggle('hidden', !onEpisodes);
  els.editorWorkspace.classList.toggle('hidden', onEpisodes);
  els.navEpisodesBtn.classList.toggle('active', onEpisodes);
  els.navEditorBtn.classList.toggle('active', !onEpisodes);
  applyModeUI();
  if (onEpisodes) {
    loadEpisodesList().then(() => {
      if (!state.episodesLoadFailed) els.episodeSearchInput.focus();
    });
  }
}

function activeCoverSrc() {
  if (state.stagedCover) return '/staging/cover';
  if (state.existingCover?.src) return state.existingCover.src;
  return '';
}

function renderLocalPreviewChrome() {
  const f = collectFields();
  els.prevDate.textContent = formatHebrewDate(f.date);
  els.prevTitle.textContent = f.title.trim() || 'כותרת הפרק תופיע כאן';

  const hasAudio = Boolean(state.stagedAudio || f.audioUrl);
  els.prevPlayPill.classList.toggle('hidden', !hasAudio);
  els.prevDurationShort.textContent = formatDurationShort(f.duration);

  els.prevBadges.innerHTML = '';
  if (f.periodName) {
    const span = document.createElement('span');
    span.className = 'badge-period';
    span.textContent = f.periodName;
    els.prevBadges.appendChild(span);
  }
  for (const tag of f.tags) {
    const span = document.createElement('span');
    span.className = 'badge-tag';
    span.textContent = tag;
    els.prevBadges.appendChild(span);
  }

  const hasCover = Boolean(state.stagedCover || state.existingCover);
  els.prevHeroFigure.classList.toggle('hidden', !hasCover);
  if (f.imageCaption.trim()) {
    els.prevHeroCaption.textContent = f.imageCaption.trim();
    els.prevHeroCaption.classList.remove('hidden');
  } else {
    els.prevHeroCaption.classList.add('hidden');
  }

  els.prevAudioBarTitle.textContent = f.title.trim() || 'פרק חדש';
  els.prevAudioBar.classList.toggle('hidden', !hasAudio);
}

async function refreshServerPreview() {
  const f = collectFields();
  try {
    const res = await fetch('/api/preview', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...f,
        hasStagedCover: Boolean(state.stagedCover),
        existingImage: state.stagedCover ? '' : state.existingCover?.src || '',
      }),
    });
    if (!res.ok) return;
    const data = await res.json();
    els.prevBodyHtml.innerHTML = data.bodyHtml || '';
    els.markdownRawOutput.textContent = data.markdown || '';
    state.lastPreviewPaths = data.paths || null;
    if (data.paths?.mdExists && state.mode !== 'edit') {
      els.mdExistsWarning.textContent = `שים לב: כבר קיים קובץ פרק בנתיב ${data.paths.relMd}`;
      els.mdExistsWarning.classList.remove('hidden');
    } else {
      els.mdExistsWarning.classList.add('hidden');
    }
  } catch {
    // ignore transient preview error during typing
  }
}

async function persistDraft() {
  els.draftStatus.textContent = 'שומר…';
  try {
    const res = await fetch('/api/draft', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: state.mode,
        editingId: state.editingId,
        fields: collectFields(),
        dirty: state.dirty,
        existingCover: state.existingCover,
        existingBodyImages: state.existingBodyImages,
      }),
    });
    if (res.ok) {
      els.draftStatus.textContent = 'טיוטה נשמרה';
    }
  } catch {
    els.draftStatus.textContent = 'שגיאה בשמירה';
  }
}

function setR2StatusUI(status) {
  state.r2Configured = Boolean(status?.configured);
  if (status?.bucket) {
    state.bucket = status.bucket;
    els.r2BucketName.textContent = status.bucket;
  }
  if (status?.publicBaseUrl) {
    state.publicBaseUrl = status.publicBaseUrl;
  }
  if (status?.configured) {
    els.r2StatusPill.className = 'pill pill-ok';
    els.r2StatusText.textContent = `R2: ${status.detail}`;
    els.r2StatusPill.title = 'מחובר ל-Cloudflare R2 — לחץ לבדיקה מחדש';
  } else {
    els.r2StatusPill.className = 'pill pill-warn';
    els.r2StatusText.textContent = 'R2 לא מחובר';
    els.r2StatusPill.title = status?.error || 'הרץ cf auth login או הגדר .env';
  }
  updateAudioUploadedBadge();
}

function setGitStatusUI(git) {
  state.gitStatus = git;
  if (!git) return;
  const dirtyText = git.dirtyCount > 0 ? ` (${git.dirtyCount} שינויים)` : '';
  els.gitStatusText.textContent = `Git: ${git.branch}${dirtyText}`;
  els.gitStatusPill.className = git.dirtyCount > 0 ? 'pill pill-warn' : 'pill pill-ok';
}

function renderTagChips() {
  els.tagChips.innerHTML = '';
  for (const tag of state.tags) {
    const chip = document.createElement('span');
    chip.className = 'tag-chip';
    chip.textContent = tag;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = '×';
    btn.setAttribute('aria-label', `הסר ${tag}`);
    btn.addEventListener('click', () => {
      state.tags = state.tags.filter((t) => t !== tag);
      renderTagChips();
      scheduleSync();
    });
    chip.appendChild(btn);
    els.tagChips.appendChild(chip);
  }
}

function addTagsFromText(text) {
  const parts = String(text || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  let changed = false;
  for (const p of parts) {
    if (!state.tags.includes(p)) {
      state.tags.push(p);
      changed = true;
    }
  }
  if (changed) {
    renderTagChips();
    scheduleSync();
  }
}

function renderAudioState(audio, previewUrl) {
  state.stagedAudio = audio || null;
  if (!audio) {
    if (state.mode === 'edit' && els.audioUrl.value.trim()) {
      const liveUrl = els.audioUrl.value.trim();
      els.audioDropLabel.textContent = els.audioFile.value.trim() || 'אודיו קיים ב-R2';
      els.audioDropMeta.textContent = 'משתמש בקובץ האודיו הקיים ב-R2 — גרור קובץ חדש רק אם ברצונך להחליף';
      els.audioPreviewPlayer.src = liveUrl;
      els.audioPreviewPlayer.classList.remove('hidden');
      els.prevBarAudio.src = liveUrl;
      updateAudioUploadedBadge();
      return;
    }
    els.audioDropLabel.textContent = 'גרור לכאן קובץ MP3 / M4A או לחץ לבחירה';
    els.audioDropMeta.textContent = 'הקובץ נשמר פעם אחת וממופה אוטומטית ל-Cloudflare R2';
    els.audioPreviewPlayer.classList.add('hidden');
    els.audioPreviewPlayer.removeAttribute('src');
    els.prevBarAudio.removeAttribute('src');
    updateAudioUploadedBadge();
    return;
  }
  els.audioDropLabel.textContent = audio.filename;
  els.audioDropMeta.textContent = `${formatBytes(audio.size)}${audio.duration ? ` · משך: ${audio.duration}` : ''}`;
  const src = previewUrl || `/staging/audio?t=${Date.now()}`;
  els.audioPreviewPlayer.src = src;
  els.audioPreviewPlayer.classList.remove('hidden');
  els.prevBarAudio.src = src;
  updateAudioUploadedBadge();
}

function renderCoverState(cover, previewUrl) {
  if (cover !== undefined) {
    state.stagedCover = cover || null;
  }
  let src = '';
  if (state.stagedCover) {
    src = previewUrl || `/staging/cover?t=${Date.now()}`;
  } else if (state.existingCover?.src) {
    src = state.existingCover.src;
  }
  if (!src) {
    els.coverThumb.classList.add('hidden');
    els.coverDropText.classList.remove('hidden');
    els.prevHeroFigure.classList.add('hidden');
    applyModeUI();
    return;
  }
  els.coverThumb.src = src;
  els.coverThumb.classList.remove('hidden');
  els.coverDropText.classList.add('hidden');
  els.prevHeroImage.src = src;
  els.prevHeroFigure.classList.remove('hidden');
  applyModeUI();
}

function renderImagesTray() {
  els.imagesTray.innerHTML = '';
  const stagedNames = new Set(state.bodyImages.map((i) => i.filename));
  const combined = [
    ...state.existingBodyImages
      .filter((i) => !stagedNames.has(i.filename))
      .map((i) => ({ ...i, isNew: false, thumbSrc: i.src })),
    ...state.bodyImages.map((i) => ({
      ...i,
      isNew: true,
      thumbSrc: `/staging/images/${encodeURIComponent(i.filename)}`,
    })),
  ];

  if (!combined.length) {
    els.imagesTray.innerHTML = '<p class="muted small">עדיין לא צורפו תמונות לגוף הפרק.</p>';
    return;
  }
  const base = currentImageBase();
  for (const img of combined) {
    const tile = document.createElement('div');
    tile.className = 'image-tile';

    const media = document.createElement('div');
    media.className = 'image-tile-media';

    const thumb = document.createElement('img');
    thumb.src = img.thumbSrc;
    thumb.alt = img.filename;
    media.appendChild(thumb);

    const badge = document.createElement('span');
    badge.className = `image-tile-badge${img.isNew ? ' is-new' : ''}`;
    badge.textContent = img.isNew ? 'חדש' : 'קיים';
    media.appendChild(badge);
    tile.appendChild(media);

    const name = document.createElement('div');
    name.className = 'image-tile-name';
    name.title = img.filename;
    name.textContent = img.filename;
    tile.appendChild(name);

    const actions = document.createElement('div');
    actions.className = 'image-tile-actions';

    const insertBtn = document.createElement('button');
    insertBtn.type = 'button';
    insertBtn.textContent = 'הכנס';
    insertBtn.addEventListener('click', () => {
      insertAtCursor(els.body, `![](${base}/${img.filename})\n`);
      scheduleSync();
    });
    actions.appendChild(insertBtn);

    if (img.isNew) {
      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'danger';
      delBtn.textContent = 'מחק';
      delBtn.addEventListener('click', async () => {
        const res = await fetch(`/api/staging/images/${encodeURIComponent(img.filename)}`, { method: 'DELETE' });
        if (res.ok) {
          const data = await res.json();
          state.bodyImages = data.bodyImages || [];
          renderImagesTray();
          scheduleSync();
          showToast('התמונה הוסרה');
        }
      });
      actions.appendChild(delBtn);
    }

    tile.appendChild(actions);
    els.imagesTray.appendChild(tile);
  }
}

function insertAtCursor(textarea, text) {
  const start = textarea.selectionStart ?? textarea.value.length;
  const end = textarea.selectionEnd ?? textarea.value.length;
  textarea.value = textarea.value.slice(0, start) + text + textarea.value.slice(end);
  const pos = start + text.length;
  textarea.focus();
  textarea.setSelectionRange(pos, pos);
}

function wrapSelection(textarea, prefix, suffix, placeholder) {
  const start = textarea.selectionStart ?? 0;
  const end = textarea.selectionEnd ?? 0;
  const selected = textarea.value.slice(start, end) || placeholder;
  const replacement = `${prefix}${selected}${suffix}`;
  textarea.value = textarea.value.slice(0, start) + replacement + textarea.value.slice(end);
  textarea.focus();
  textarea.setSelectionRange(start + prefix.length, start + prefix.length + selected.length);
  scheduleSync();
}

function extractYoutubeId(url) {
  const s = String(url || '').trim();
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([A-Za-z0-9_-]{6,})/i,
  ];
  for (const re of patterns) {
    const m = s.match(re);
    if (m?.[1]) return m[1];
  }
  return null;
}

// ---------- Uploads ----------

async function handleAudioFile(file) {
  if (!file) return;
  els.audioDropLabel.textContent = `מעלה ${file.name}…`;
  els.r2ActionStatus.hidden = true;
  const fd = new FormData();
  fd.append('audio', file);
  try {
    const res = await fetch('/api/staging/audio', { method: 'POST', body: fd });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'כשל בטעינת אודיו');

    els.audioFile.value = data.filename;
    if (data.duration) {
      els.duration.value = data.duration;
    }
    if (!state.dirty.r2Key) {
      const year = els.year.value.trim();
      const month = els.month.value.trim().padStart(2, '0');
      els.r2Key.value = `episodes/${year}/${month}/${data.suggestedKeyName}`;
    }
    els.skipR2Upload.checked = false;
    renderAudioState(data, data.previewUrl);
    scheduleSync();
    if (data.duration) {
      showToast(`אודיו נטען · משך ${data.duration}`);
    } else {
      showToast('אודיו נטען — הזן משך ידנית');
    }
  } catch (err) {
    renderAudioState(state.stagedAudio);
    showToast(`שגיאה: ${err.message}`);
  }
}

async function handleCoverFile(file) {
  if (!file) return;
  const fd = new FormData();
  fd.append('cover', file);
  try {
    const res = await fetch('/api/staging/cover', { method: 'POST', body: fd });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'כשל בטעינת תמונה ראשית');
    if (!state.dirty.coverFilename) {
      els.coverFilename.value = data.filename;
    }
    renderCoverState(data, data.previewUrl);
    scheduleSync();
    showToast('תמונה ראשית נטענה');
  } catch (err) {
    showToast(`שגיאה: ${err.message}`);
  }
}

async function uploadBodyImages(files, opts = {}) {
  const list = [...files].filter((f) => f && f.type.startsWith('image/'));
  if (!list.length) return [];
  const fd = new FormData();
  fd.append('year', els.year.value.trim());
  fd.append('month', els.month.value.trim().padStart(2, '0'));
  fd.append('number', els.number.value.trim());
  for (const f of list) fd.append('image', f);

  const res = await fetch('/api/staging/images', { method: 'POST', body: fd });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'כשל בהעלאת תמונות');

  for (const item of data.images) {
    state.bodyImages = state.bodyImages.filter((x) => x.filename !== item.filename);
    state.bodyImages.push({ filename: item.filename, mimeType: item.mimeType, size: item.size });
    if (opts.insert !== false) {
      const alt = opts.alt || '';
      const imgMd = `![${alt}](${item.src})`;
      const fullMd = opts.linkUrl ? `[${imgMd}](${opts.linkUrl})` : imgMd;
      insertAtCursor(els.body, `${fullMd}\n`);
    }
  }
  renderImagesTray();
  scheduleSync();
  showToast(`נוספו ${data.images.length} תמונות`);
  return data.images;
}

// ---------- Spotify Import ----------

async function fetchFromSpotify(rawUrl, { silentIfSame = false } = {}) {
  const url = String(rawUrl || els.spotify.value || '').trim();
  if (!url || !/^https:\/\/(open\.spotify\.com|podcasters\.spotify\.com|spotify\.link)\//i.test(url)) {
    if (!silentIfSame) {
      els.spotifyStatus.textContent = 'הזן קישור תקין לפרק ב-open.spotify.com';
      els.spotifyStatus.className = 'field-hint error';
      els.spotifyStatus.hidden = false;
    }
    return;
  }
  if (silentIfSame && url === state.lastSpotifyUrl) return;
  state.lastSpotifyUrl = url;

  els.fetchSpotifyBtn.disabled = true;
  els.spotifyStatus.textContent = 'שואב כותרת ותיאור מספוטיפיי…';
  els.spotifyStatus.className = 'field-hint';
  els.spotifyStatus.hidden = false;
  els.spotifyOffer.classList.add('hidden');

  try {
    const res = await fetch('/api/spotify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'כשל בשאיבה מספוטיפיי');

    const autoFilled = [];
    const offer = {};

    if (data.title) {
      if (isDefaultTitle(els.title.value)) {
        els.title.value = data.title;
        state.dirty.title = true;
        autoFilled.push('כותרת');
      } else if (els.title.value.trim() !== data.title.trim()) {
        offer.title = data.title;
      }
    }

    if (data.bodyMarkdown) {
      if (!els.body.value.trim()) {
        els.body.value = data.bodyMarkdown;
        autoFilled.push('תוכן הפרק');
      } else if (els.body.value.trim() !== data.bodyMarkdown.trim()) {
        offer.bodyMarkdown = data.bodyMarkdown;
      }
    }

    if (data.duration) {
      if (!els.duration.value.trim()) {
        els.duration.value = data.duration;
        autoFilled.push('משך');
      } else if (els.duration.value.trim() !== data.duration.trim()) {
        offer.duration = data.duration;
      }
    }

    if (autoFilled.length) {
      els.spotifyStatus.textContent = `מולא אוטומטית מספוטיפיי: ${autoFilled.join(', ')}`;
      els.spotifyStatus.className = 'field-hint ok';
      scheduleSync();
    } else {
      els.spotifyStatus.textContent = 'הפרטים נשלפו מספוטיפיי.';
      els.spotifyStatus.className = 'field-hint ok';
    }

    const hasOffer = Boolean(offer.title || offer.bodyMarkdown || offer.duration);
    if (hasOffer) {
      state.pendingSpotify = offer;
      const items = [];
      if (offer.title) items.push('כותרת');
      if (offer.bodyMarkdown) items.push('תיאור');
      if (offer.duration) items.push('משך');
      els.spotifyOfferText.textContent = `נמצאו מספוטיפיי שדות נוספים (${items.join(', ')}). לבחור מה להחיל?`;
      els.applySpotifyTitleBtn.classList.toggle('hidden', !offer.title);
      els.applySpotifyBodyBtn.classList.toggle('hidden', !offer.bodyMarkdown);
      els.appendSpotifyBodyBtn.classList.toggle('hidden', !offer.bodyMarkdown);
      els.applySpotifyDurationBtn.classList.toggle('hidden', !offer.duration);
      els.spotifyOffer.classList.remove('hidden');
    }
  } catch (err) {
    els.spotifyStatus.textContent = err.message;
    els.spotifyStatus.className = 'field-hint error';
  } finally {
    els.fetchSpotifyBtn.disabled = false;
  }
}

// ---------- R2 actions ----------

async function refreshR2Status() {
  els.r2StatusText.textContent = 'בודק R2…';
  try {
    const res = await fetch('/api/r2/status');
    const data = await res.json();
    setR2StatusUI(data);
  } catch (err) {
    setR2StatusUI({ configured: false, error: err.message });
  }
}

async function checkR2Exists() {
  const key = els.r2Key.value.trim();
  if (!key) return;
  els.r2ActionStatus.hidden = false;
  els.r2ActionStatus.className = 'field-hint';
  els.r2ActionStatus.textContent = 'בודק ב-R2…';
  try {
    const res = await fetch(`/api/r2/exists?key=${encodeURIComponent(key)}`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'כשל בבדיקה');
    if (data.exists) {
      els.r2ActionStatus.textContent = `הקובץ כבר קיים ב-R2 (${formatBytes(data.size)}). אפשר לדלג על העלאה או לדרוס.`;
      els.r2ActionStatus.className = 'field-hint ok';
      els.skipR2Upload.checked = true;
    } else {
      els.r2ActionStatus.textContent = 'הקובץ עדיין לא קיים ב-R2 (נתיב פנוי).';
      els.r2ActionStatus.className = 'field-hint';
    }
  } catch (err) {
    els.r2ActionStatus.textContent = err.message;
    els.r2ActionStatus.className = 'field-hint error';
  }
}

async function uploadToR2Now() {
  const key = els.r2Key.value.trim();
  if (!key || !state.stagedAudio) return;
  els.uploadR2Btn.disabled = true;
  els.r2ActionStatus.hidden = false;
  els.r2ActionStatus.className = 'field-hint';
  els.r2ActionStatus.textContent = `מעלה ל-R2 (${key})… זה עשוי לקחת מספר שניות.`;
  try {
    const res = await fetch('/api/r2/upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ r2Key: key, contentType: state.stagedAudio.mimeType }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'כשל בהעלאה ל-R2');
    state.stagedAudio.uploadedR2Key = data.key;
    els.skipR2Upload.checked = true;
    updateAudioUploadedBadge();
    els.r2ActionStatus.textContent = `הועלה בהצלחה (${data.mode}): ${data.audioUrl}`;
    els.r2ActionStatus.className = 'field-hint ok';
    showToast('האודיו הועלה ל-Cloudflare R2');
  } catch (err) {
    els.r2ActionStatus.textContent = err.message;
    els.r2ActionStatus.className = 'field-hint error';
  } finally {
    els.uploadR2Btn.disabled = !state.stagedAudio || !state.r2Configured;
  }
}

function populateYearFilter() {
  const current = els.episodeYearFilter.value;
  const years = [...new Set(state.episodesList.map((ep) => ep.year).filter(Boolean))].sort((a, b) =>
    b.localeCompare(a),
  );
  els.episodeYearFilter.innerHTML = [
    '<option value="">כל השנים</option>',
    ...years.map((y) => `<option value="${escapeHtml(y)}">${escapeHtml(y)}</option>`),
  ].join('');
  if (years.includes(current)) {
    els.episodeYearFilter.value = current;
  }
}

function renderEpisodesScreenList() {
  if (state.episodesLoadFailed) return;
  const q = String(els.episodeSearchInput.value || '').trim().toLowerCase();
  const yearFilter = els.episodeYearFilter.value;

  const filtered = state.episodesList.filter((ep) => {
    if (yearFilter && ep.year !== yearFilter) return false;
    if (!q) return true;
    const tagMatch = Array.isArray(ep.tags) && ep.tags.some((t) => t.toLowerCase().includes(q));
    return (
      ep.title.toLowerCase().includes(q) ||
      ep.number.toLowerCase().includes(q) ||
      ep.date.includes(q) ||
      ep.periodName.toLowerCase().includes(q) ||
      ep.id.toLowerCase().includes(q) ||
      tagMatch
    );
  });

  els.episodesShowingCount.textContent = `מציג ${filtered.length} מתוך ${state.episodesList.length} פרקים`;
  els.episodesListContainer.innerHTML = '';

  if (!filtered.length) {
    els.episodesListContainer.innerHTML = '<p class="muted">לא נמצאו פרקים התואמים לסינון.</p>';
    return;
  }

  for (const ep of filtered) {
    const row = document.createElement('div');
    row.className = 'episode-row';
    row.tabIndex = 0;
    row.setAttribute('role', 'button');
    row.setAttribute('aria-label', `ערוך את ${ep.title}`);

    const tags = Array.isArray(ep.tags) ? ep.tags : [];
    const shownTags = tags.slice(0, 4);
    const extraTags = tags.length - shownTags.length;

    const thumbHtml = ep.image
      ? `<img class="episode-row-thumb" src="${escapeHtml(ep.image)}" alt="" loading="lazy" />`
      : `<div class="episode-row-thumb episode-row-thumb-empty">${escapeHtml(ep.number)}</div>`;

    row.innerHTML = `
      ${thumbHtml}
      <div class="episode-row-main">
        <div class="episode-row-title">${escapeHtml(ep.title)}</div>
        <div class="episode-row-meta">
          <span>${escapeHtml(formatHebrewDate(ep.date) || ep.date)}</span>
          ${ep.duration ? `<span>· ${escapeHtml(formatDurationShort(ep.duration))}</span>` : ''}
          <code>${escapeHtml(ep.id)}.md</code>
        </div>
        <div class="episode-row-badges">
          ${ep.periodName ? `<span class="badge-period">${escapeHtml(ep.periodName)}</span>` : ''}
          ${shownTags.map((t) => `<span class="badge-tag">${escapeHtml(t)}</span>`).join('')}
          ${extraTags > 0 ? `<span class="badge-tag">+${extraTags}</span>` : ''}
          ${ep.hasSpotify ? `<span class="episode-row-spotify">Spotify</span>` : ''}
        </div>
      </div>
      <button type="button" class="btn-secondary episode-row-action">ערוך פרק</button>
    `;

    const handleOpen = () => loadExistingEpisodeIntoEditor(ep.id);
    row.addEventListener('click', (e) => {
      e.preventDefault();
      handleOpen();
    });
    row.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleOpen();
      }
    });

    els.episodesListContainer.appendChild(row);
  }
}

async function loadEpisodesList({ silent = false } = {}) {
  if (!silent && !state.episodesList.length) {
    els.episodesShowingCount.textContent = 'טוען רשימת פרקים…';
  }
  try {
    const res = await fetch('/api/episodes');
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (silent) return;
      state.episodesLoadFailed = true;
      els.episodesListContainer.innerHTML = '';
      els.episodesShowingCount.textContent = 'שגיאה בטעינת הפרקים';
      if (res.status === 404) {
        els.episodesLoadError.innerHTML =
          '<strong>נתיב <code>/api/episodes</code> לא נמצא בשרת — נראה שרץ שרת ישן ברקע.</strong><br />' +
          'עצור את התהליך בטרמינל (Ctrl+C) והפעל מחדש עם: <code>npm run publish-episode</code>';
      } else {
        els.episodesLoadError.textContent = data.error || `שגיאה בטעינת רשימת הפרקים (HTTP ${res.status})`;
      }
      els.episodesLoadError.classList.remove('hidden');
      return;
    }

    state.episodesLoadFailed = false;
    els.episodesLoadError.classList.add('hidden');
    state.episodesList = data.episodes || [];
    els.episodesCountBadge.textContent = `(${state.episodesList.length})`;
    populateYearFilter();
    if (!silent || state.activeView === 'episodes') {
      renderEpisodesScreenList();
    }
  } catch (err) {
    if (silent) return;
    state.episodesLoadFailed = true;
    els.episodesListContainer.innerHTML = '';
    els.episodesShowingCount.textContent = 'שגיאה בטעינת הפרקים';
    els.episodesLoadError.textContent = `שגיאת חיבור לשרת: ${err.message}`;
    els.episodesLoadError.classList.remove('hidden');
  }
}

async function loadExistingEpisodeIntoEditor(id) {
  try {
    const res = await fetch('/api/episodes/load', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'כשל בטעינת הפרק');

    const { episode } = data;
    const f = episode.fields;

    state.mode = 'edit';
    state.editingId = episode.id;
    state.dirty = {
      yearMonth: true,
      slug: true,
      r2Key: true,
      audioUrl: true,
      coverFilename: true,
      title: true,
    };
    state.stagedCover = null;
    state.stagedAudio = null;
    state.bodyImages = [];
    state.existingCover = episode.existingCover || null;
    state.existingBodyImages = episode.existingBodyImages || [];
    state.pendingSpotify = null;
    state.lastSpotifyUrl = f.spotify || '';
    els.spotifyOffer.classList.add('hidden');
    els.spotifyStatus.hidden = true;
    els.r2ActionStatus.hidden = true;

    els.number.value = f.number || '';
    els.date.value = f.date || '';
    els.year.value = f.year || '';
    els.month.value = f.month || '';
    els.title.value = f.title || '';
    els.spotify.value = f.spotify || '';
    els.periodName.value = f.periodName || '';
    els.period.value = f.period ?? '';
    els.duration.value = f.duration || '';
    els.audioFile.value = f.audioFile || '';
    els.r2Key.value = f.r2Key || '';
    els.audioUrl.value = f.audioUrl || '';
    els.slug.value = f.slug || '';
    els.coverFilename.value = f.coverFilename || '';
    els.imageCaption.value = f.imageCaption || '';
    els.body.value = f.body || '';
    state.tags = Array.isArray(f.tags) ? f.tags : [];
    renderTagChips();

    state.lastImageBase = currentImageBase();
    els.skipR2Upload.checked = true;

    renderCoverState(null);
    renderAudioState(null);
    renderImagesTray();
    syncDerivedFields();
    renderLocalPreviewChrome();
    await refreshServerPreview();

    setView('editor');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    els.draftStatus.textContent = 'פרק נטען לעריכה';
    showToast(`נטען לעריכה: ${f.title}`);
  } catch (err) {
    showToast(`שגיאה: ${err.message}`);
  }
}

// ---------- Publish Modal & SSE ----------

function openPublishModal() {
  syncDerivedFields();
  const f = collectFields();
  const isEdit = state.mode === 'edit';
  const hasCover = Boolean(state.stagedCover || state.existingCover);
  const errors = [];
  if (!f.title.trim()) errors.push('חסרה כותרת');
  if (!f.number) errors.push('חסר מספר פרק');
  if (!f.date) errors.push('חסר תאריך');
  if (!f.duration) errors.push('חסר משך הפרק');
  if (!f.body.trim()) errors.push('חסר תוכן הפרק');
  if (!hasCover) errors.push('חסרה תמונה ראשית (Cover)');
  if (!els.skipR2Upload.checked && !state.stagedAudio && !els.dryRunToggle.checked) {
    errors.push('חסר קובץ אודיו (או סמן שימוש בקובץ שכבר קיים ב-R2)');
  }

  els.publishModalTitle.textContent = isEdit ? 'אישור עדכון פרק קיים' : 'אישור פרסום פרק';
  els.publishSummaryView.classList.remove('hidden');
  els.publishProgressView.classList.add('hidden');
  els.publishValidationError.classList.toggle('hidden', errors.length === 0);
  els.publishValidationError.textContent = errors.length ? `חסרים פרטים: ${errors.join(' · ')}` : '';
  els.confirmPublishBtn.disabled = errors.length > 0;

  const year = f.year;
  const month = f.month;
  const num = f.number;
  const r2Line = els.skipR2Upload.checked
    ? `<li>אודיו R2: שימוש בקיים <code>${escapeHtml(f.r2Key)}</code> (דילוג על העלאה)</li>`
    : `<li>העלאת אודיו ל-R2: <code>${escapeHtml(state.bucket)}/${escapeHtml(f.r2Key)}</code></li>`;
  const coverLine = state.stagedCover
    ? `החלפת תמונה ראשית`
    : `תמונה ראשית קיימת (ללא שינוי)`;
  const newImgCount = state.bodyImages.filter((i) => f.body.includes(i.filename)).length;

  els.publishChecklist.innerHTML = [
    `<li>${isEdit ? 'עדכון קובץ פרק קיים' : 'כתיבת פרק'}: <code>src/content/episodes/${escapeHtml(year)}/${escapeHtml(month)}/${escapeHtml(num)}.md</code></li>`,
    `<li>תמונות: <code>public/images/episodes/${escapeHtml(year)}/${escapeHtml(month)}/${escapeHtml(num)}/</code> (${coverLine}${newImgCount > 0 ? ` + ${newImgCount} תמונות חדשות` : ''})</li>`,
    r2Line,
    `<li>כתובת סופית באתר: <code>${escapeHtml(state.siteBaseUrl)}/${escapeHtml(f.slug)}</code></li>`,
  ].join('');

  els.commitMessage.value = `${isEdit ? 'Update' : 'Add'} episode ${num}: ${f.title.trim()}`;
  const mdExists = Boolean(state.lastPreviewPaths?.mdExists);
  els.overwriteWrap.classList.toggle('hidden', isEdit || !mdExists);
  els.overwriteToggle.checked = isEdit;

  els.publishModal.showModal();
}

function resetProgressUI() {
  els.publishProgressTitle.textContent = 'מפרסם את הפרק…';
  els.buildLogOutput.textContent = '';
  els.buildLogDetails.classList.add('hidden');
  els.buildLogDetails.open = false;
  els.publishResultBox.className = 'result-box hidden';
  els.publishResultBox.innerHTML = '';
  els.closeProgressBtn.disabled = true;
  for (const li of els.progressSteps.querySelectorAll('li')) {
    li.className = '';
    li.querySelector('.step-icon').textContent = '○';
  }
}

function updateProgressStep(step, status, message, detail) {
  const li = els.progressSteps.querySelector(`li[data-step="${step}"]`);
  if (li) {
    const icon = li.querySelector('.step-icon');
    const text = li.querySelector('.step-text');
    if (status === 'start' || status === 'progress') {
      li.className = 'is-running';
      icon.textContent = '⟳';
    } else if (status === 'done') {
      li.className = 'is-done';
      icon.textContent = '✓';
    } else if (status === 'skip') {
      li.className = 'is-skip';
      icon.textContent = '–';
    } else if (status === 'error') {
      li.className = 'is-error';
      icon.textContent = '✕';
    }
    if (message) text.textContent = message;
  }
  if (detail) {
    els.buildLogDetails.classList.remove('hidden');
    els.buildLogOutput.textContent += (detail.endsWith('\n') ? detail : `${detail}\n`);
    els.buildLogOutput.scrollTop = els.buildLogOutput.scrollHeight;
  }
}

async function runPublish() {
  const f = collectFields();
  els.publishSummaryView.classList.add('hidden');
  els.publishProgressView.classList.remove('hidden');
  resetProgressUI();

  const payload = {
    ...f,
    mode: state.mode,
    existingImage: state.stagedCover ? '' : state.existingCover?.src || '',
    commitMessage: els.commitMessage.value.trim(),
    dryRun: els.dryRunToggle.checked,
    runBuild: els.runBuildToggle.checked,
    skipR2Upload: els.skipR2Upload.checked,
    overwrite: state.mode === 'edit' || els.overwriteToggle.checked,
  };

  try {
    const res = await fetch('/api/publish', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
      throw new Error(errData.error || 'כשל בפרסום');
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const blocks = buffer.split('\n\n');
      buffer = blocks.pop() || '';
      for (const block of blocks) {
        const lines = block.split('\n');
        let eventType = 'message';
        let dataStr = '';
        for (const line of lines) {
          if (line.startsWith('event:')) eventType = line.slice(6).trim();
          if (line.startsWith('data:')) dataStr += line.slice(5).trim();
        }
        if (!dataStr) continue;
        const data = JSON.parse(dataStr);
        if (eventType === 'step') {
          updateProgressStep(data.step, data.status, data.message, data.detail);
        } else if (eventType === 'done') {
          els.publishProgressTitle.textContent = data.dryRun
            ? 'Dry Run הושלם בהצלחה'
            : 'הפרק פורסם בהצלחה!';
          els.publishResultBox.className = 'result-box';
          els.publishResultBox.innerHTML = [
            `<strong>${data.dryRun ? 'סימולציה הושלמה (לא בוצעו שינויים)' : 'הפרק בדרך לאוויר!'}</strong>`,
            `<div>עמוד באתר: <a href="${escapeHtml(data.siteUrl)}" target="_blank" rel="noopener">${escapeHtml(data.siteUrl)}</a></div>`,
            `<div>קובץ אודיו: <a href="${escapeHtml(data.audioUrl)}" target="_blank" rel="noopener">${escapeHtml(data.audioUrl)}</a></div>`,
            data.actionsUrl
              ? `<div>פריסת Vercel (GitHub Actions): <a href="${escapeHtml(data.actionsUrl)}" target="_blank" rel="noopener">צפה בריצה</a></div>`
              : '',
          ].join('');
          if (!data.dryRun) {
            state.mode = 'new';
            state.editingId = null;
            state.stagedAudio = null;
            state.stagedCover = null;
            state.existingCover = null;
            state.bodyImages = [];
            state.existingBodyImages = [];
            els.draftStatus.textContent = 'פורסם והטיוטה אופסה';
          }
        } else if (eventType === 'error') {
          els.publishProgressTitle.textContent = 'הפרסום נעצר בגלל שגיאה';
          if (data.outputTail) {
            els.buildLogDetails.classList.remove('hidden');
            els.buildLogDetails.open = true;
            els.buildLogOutput.textContent += `\n${data.outputTail}\n`;
          }
          els.publishResultBox.className = 'result-box is-error';
          els.publishResultBox.textContent = `שגיאה: ${data.error}\nצעדים שהושלמו: ${(data.completedSteps || []).join(', ') || 'אין'}`;
        }
      }
    }
  } catch (err) {
    els.publishProgressTitle.textContent = 'שגיאת חיבור';
    els.publishResultBox.className = 'result-box is-error';
    els.publishResultBox.textContent = err.message;
  } finally {
    els.closeProgressBtn.disabled = false;
  }
}

function escapeHtml(s) {
  return String(s || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

// ---------- Wire Events ----------

function bindDropzone(el, input, onFiles) {
  el.addEventListener('click', () => input.click());
  el.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      input.click();
    }
  });
  input.addEventListener('change', () => {
    if (input.files?.length) onFiles(input.files);
    input.value = '';
  });
  el.addEventListener('dragover', (e) => {
    e.preventDefault();
    el.classList.add('is-dragover');
  });
  el.addEventListener('dragleave', () => el.classList.remove('is-dragover'));
  el.addEventListener('drop', (e) => {
    e.preventDefault();
    el.classList.remove('is-dragover');
    if (e.dataTransfer?.files?.length) onFiles(e.dataTransfer.files);
  });
}

function wireEvents() {
  els.r2StatusPill.addEventListener('click', refreshR2Status);

  els.date.addEventListener('change', () => {
    const val = els.date.value;
    if (/^\d{4}-\d{2}-\d{2}$/.test(val) && !state.dirty.yearMonth) {
      const [y, m] = val.split('-');
      els.year.value = y;
      els.month.value = m;
    }
    scheduleSync();
  });

  els.year.addEventListener('input', () => {
    state.dirty.yearMonth = true;
    scheduleSync();
  });
  els.month.addEventListener('input', () => {
    state.dirty.yearMonth = true;
    scheduleSync();
  });
  els.number.addEventListener('input', () => {
    if (!state.dirty.title && isDefaultTitle(els.title.value)) {
      els.title.value = `פרק ${els.number.value.trim()} • `;
    }
    scheduleSync();
  });

  els.title.addEventListener('input', () => {
    state.dirty.title = !isDefaultTitle(els.title.value);
    scheduleSync();
  });

  els.periodName.addEventListener('input', () => {
    const match = state.periods.find((p) => p.periodName === els.periodName.value.trim());
    if (match && !els.period.value.trim()) {
      els.period.value = String(match.period);
    }
    scheduleSync();
  });
  els.periodName.addEventListener('change', () => {
    const match = state.periods.find((p) => p.periodName === els.periodName.value.trim());
    if (match) {
      els.period.value = String(match.period);
    }
    scheduleSync();
  });

  els.period.addEventListener('input', scheduleSync);
  els.duration.addEventListener('input', scheduleSync);
  els.audioFile.addEventListener('input', scheduleSync);
  els.imageCaption.addEventListener('input', scheduleSync);
  els.body.addEventListener('input', scheduleSync);
  els.spotify.addEventListener('input', scheduleSync);

  els.r2Key.addEventListener('input', () => {
    state.dirty.r2Key = true;
    scheduleSync();
  });
  els.resetR2KeyBtn.addEventListener('click', () => {
    state.dirty.r2Key = false;
    scheduleSync();
  });

  els.slug.addEventListener('input', () => {
    state.dirty.slug = true;
    scheduleSync();
  });
  els.resetSlugBtn.addEventListener('click', () => {
    state.dirty.slug = false;
    scheduleSync();
  });

  els.audioUrl.addEventListener('input', () => {
    state.dirty.audioUrl = true;
    scheduleSync();
  });
  els.resetAudioUrlBtn.addEventListener('click', () => {
    state.dirty.audioUrl = false;
    scheduleSync();
  });

  els.coverFilename.addEventListener('input', () => {
    state.dirty.coverFilename = true;
    scheduleSync();
  });
  els.resetCoverNameBtn.addEventListener('click', () => {
    state.dirty.coverFilename = false;
    scheduleSync();
  });

  // Tags chip input
  els.tagInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTagsFromText(els.tagInput.value);
      els.tagInput.value = '';
    } else if (e.key === 'Backspace' && !els.tagInput.value && state.tags.length) {
      state.tags.pop();
      renderTagChips();
      scheduleSync();
    }
  });
  els.tagInput.addEventListener('change', () => {
    if (els.tagInput.value.trim()) {
      addTagsFromText(els.tagInput.value);
      els.tagInput.value = '';
    }
  });

  // Spotify import
  els.fetchSpotifyBtn.addEventListener('click', () => fetchFromSpotify(els.spotify.value));
  els.spotify.addEventListener('blur', () => fetchFromSpotify(els.spotify.value, { silentIfSame: true }));
  els.spotify.addEventListener('paste', () => {
    setTimeout(() => fetchFromSpotify(els.spotify.value, { silentIfSame: true }), 80);
  });

  els.applySpotifyTitleBtn.addEventListener('click', () => {
    if (state.pendingSpotify?.title) {
      els.title.value = state.pendingSpotify.title;
      state.dirty.title = true;
      els.applySpotifyTitleBtn.classList.add('hidden');
      scheduleSync();
    }
  });
  els.applySpotifyBodyBtn.addEventListener('click', () => {
    if (state.pendingSpotify?.bodyMarkdown) {
      els.body.value = state.pendingSpotify.bodyMarkdown;
      els.applySpotifyBodyBtn.classList.add('hidden');
      els.appendSpotifyBodyBtn.classList.add('hidden');
      scheduleSync();
    }
  });
  els.appendSpotifyBodyBtn.addEventListener('click', () => {
    if (state.pendingSpotify?.bodyMarkdown) {
      els.body.value = `${els.body.value.trimEnd()}\n\n${state.pendingSpotify.bodyMarkdown}`;
      els.applySpotifyBodyBtn.classList.add('hidden');
      els.appendSpotifyBodyBtn.classList.add('hidden');
      scheduleSync();
    }
  });
  els.applySpotifyDurationBtn.addEventListener('click', () => {
    if (state.pendingSpotify?.duration) {
      els.duration.value = state.pendingSpotify.duration;
      els.applySpotifyDurationBtn.classList.add('hidden');
      scheduleSync();
    }
  });
  els.dismissSpotifyOfferBtn.addEventListener('click', () => {
    els.spotifyOffer.classList.add('hidden');
    state.pendingSpotify = null;
  });

  // Dropzones
  bindDropzone(els.audioDropzone, els.audioFileInput, (files) => handleAudioFile(files[0]));
  bindDropzone(els.coverDropzone, els.coverFileInput, (files) => handleCoverFile(files[0]));

  els.checkR2Btn.addEventListener('click', checkR2Exists);
  els.uploadR2Btn.addEventListener('click', uploadToR2Now);

  // Body images tray & drag-drop/paste in textarea
  els.addBodyImageBtn.addEventListener('click', () => els.bodyImagesInput.click());
  els.bodyImagesInput.addEventListener('change', () => {
    if (els.bodyImagesInput.files?.length) uploadBodyImages(els.bodyImagesInput.files);
    els.bodyImagesInput.value = '';
  });

  els.editorDropWrap.addEventListener('dragover', (e) => {
    if (e.dataTransfer?.types?.includes('Files')) {
      e.preventDefault();
      els.editorDropWrap.classList.add('is-dragover');
    }
  });
  els.editorDropWrap.addEventListener('dragleave', () => els.editorDropWrap.classList.remove('is-dragover'));
  els.editorDropWrap.addEventListener('drop', (e) => {
    if (e.dataTransfer?.files?.length) {
      e.preventDefault();
      els.editorDropWrap.classList.remove('is-dragover');
      uploadBodyImages(e.dataTransfer.files).catch((err) => showToast(err.message));
    }
  });
  els.body.addEventListener('paste', (e) => {
    const items = [...(e.clipboardData?.items || [])];
    const imageFiles = items
      .filter((it) => it.kind === 'file' && it.type.startsWith('image/'))
      .map((it) => it.getAsFile())
      .filter(Boolean);
    if (imageFiles.length) {
      e.preventDefault();
      uploadBodyImages(imageFiles).catch((err) => showToast(err.message));
    }
  });

  // Toolbar actions
  for (const btn of document.querySelectorAll('[data-md]')) {
    btn.addEventListener('click', () => {
      const action = btn.dataset.md;
      if (action === 'h2') insertAtCursor(els.body, '\n## כותרת\n');
      else if (action === 'bold') wrapSelection(els.body, '**', '**', 'טקסט מודגש');
      else if (action === 'italic') wrapSelection(els.body, '*', '*', 'טקסט נטוי');
      else if (action === 'link') wrapSelection(els.body, '[', '](https://)', 'טקסט הקישור');
      else if (action === 'quote') insertAtCursor(els.body, '\n> ציטוט\n');
      else if (action === 'br') insertAtCursor(els.body, '  \n');
      scheduleSync();
    });
  }

  // Image insert dialog
  els.insertImageBtn.addEventListener('click', () => {
    els.imageInsertForm.reset();
    els.imageInsertDialog.showModal();
  });
  els.dlgImageCancel.addEventListener('click', () => els.imageInsertDialog.close());
  els.imageInsertForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const file = els.dlgImageFile.files?.[0];
    if (!file) return;
    try {
      await uploadBodyImages([file], {
        alt: els.dlgImageAlt.value.trim(),
        linkUrl: els.dlgImageLink.value.trim(),
      });
      els.imageInsertDialog.close();
    } catch (err) {
      showToast(err.message);
    }
  });

  // YouTube dialog
  els.insertYoutubeBtn.addEventListener('click', () => {
    els.youtubeForm.reset();
    els.youtubeDialog.showModal();
  });
  els.dlgYtCancel.addEventListener('click', () => els.youtubeDialog.close());
  els.youtubeForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const id = extractYoutubeId(els.dlgYtUrl.value);
    if (!id) {
      showToast('קישור YouTube לא תקין');
      return;
    }
    const caption = els.dlgYtCaption.value.trim();
    insertAtCursor(els.body, `\n![${caption}](https://www.youtube.com/embed/${id})\n`);
    els.youtubeDialog.close();
    scheduleSync();
  });

  // Preview tabs
  for (const tabBtn of document.querySelectorAll('.tab-btn')) {
    tabBtn.addEventListener('click', () => {
      for (const b of document.querySelectorAll('.tab-btn')) b.classList.remove('active');
      tabBtn.classList.add('active');
      const tab = tabBtn.dataset.tab;
      els.visualPreviewTab.classList.toggle('hidden', tab !== 'visual');
      els.markdownPreviewTab.classList.toggle('hidden', tab !== 'markdown');
      els.copyMarkdownBtn.classList.toggle('hidden', tab !== 'markdown');
    });
  }
  els.copyMarkdownBtn.addEventListener('click', async () => {
    await navigator.clipboard.writeText(els.markdownRawOutput.textContent || '');
    showToast('הועתק ללוח');
  });

  // View navigation & episodes list screen
  els.navEditorBtn.addEventListener('click', () => setView('editor'));
  els.navEpisodesBtn.addEventListener('click', () => setView('episodes'));
  els.episodeSearchInput.addEventListener('input', renderEpisodesScreenList);
  els.episodeYearFilter.addEventListener('change', renderEpisodesScreenList);
  els.newEpisodeFromListBtn.addEventListener('click', async () => {
    if (state.mode === 'edit') {
      if (!window.confirm('לעבור ליצירת פרק חדש? שינויים שלא פורסמו בפרק הנוכחי יאבדו.')) return;
      await fetch('/api/draft', { method: 'DELETE' });
      window.location.reload();
      return;
    }
    setView('editor');
  });
  els.exitEditModeBtn.addEventListener('click', async () => {
    if (!window.confirm('לצאת ממצב עריכה ולחזור ליצירת פרק חדש? שינויים שלא פורסמו יאבדו.')) return;
    await fetch('/api/draft', { method: 'DELETE' });
    window.location.reload();
  });

  // Reset draft
  els.resetDraftBtn.addEventListener('click', async () => {
    if (!window.confirm('לאפס את הטיוטה הנוכחית ולמחוק את הקבצים הזמניים?')) return;
    await fetch('/api/draft', { method: 'DELETE' });
    window.location.reload();
  });

  // Publish modal
  els.openPublishBtn.addEventListener('click', openPublishModal);
  els.cancelPublishBtn.addEventListener('click', () => els.publishModal.close());
  els.confirmPublishBtn.addEventListener('click', runPublish);
  els.closeProgressBtn.addEventListener('click', () => {
    els.publishModal.close();
    if (state.mode === 'new' && !state.stagedCover && !state.stagedAudio) {
      window.location.reload();
    }
  });
}

// ---------- Bootstrap ----------

async function init() {
  wireEvents();
  try {
    const res = await fetch('/api/bootstrap');
    const data = await res.json();

    state.nextNumber = data.nextNumber;
    state.periods = data.periods || [];
    state.tagsCatalog = data.tags || [];
    state.publicBaseUrl = data.publicBaseUrl || state.publicBaseUrl;
    state.siteBaseUrl = data.siteBaseUrl || state.siteBaseUrl;
    state.bucket = data.bucket || state.bucket;
    state.dryRunDefault = Boolean(data.dryRunDefault);
    els.dryRunToggle.checked = state.dryRunDefault;

    setR2StatusUI(data.r2Status);
    setGitStatusUI(data.gitStatus);

    // Populate datalists
    els.periodsList.innerHTML = state.periods
      .map((p) => `<option value="${escapeHtml(p.periodName)}">${p.period}</option>`)
      .join('');
    els.tagsList.innerHTML = state.tagsCatalog
      .map((t) => `<option value="${escapeHtml(t)}"></option>`)
      .join('');

    // Apply defaults or restore active draft
    const draft = data.draft || {};
    const f = draft.fields || {};
    state.mode = draft.mode === 'edit' ? 'edit' : 'new';
    state.editingId = draft.editingId || null;
    state.existingCover = draft.existingCover || null;
    state.existingBodyImages = Array.isArray(draft.existingBodyImages) ? draft.existingBodyImages : [];
    state.dirty = { ...state.dirty, ...(draft.dirty || {}) };

    els.number.value = f.number || String(data.nextNumber);
    els.date.value = f.date || data.today.date;
    els.year.value = f.year || data.today.year;
    els.month.value = f.month || data.today.month;
    els.title.value = f.title || `פרק ${data.nextNumber} • `;
    els.spotify.value = f.spotify || '';
    els.periodName.value = f.periodName || '';
    els.period.value = f.period ?? '';
    els.duration.value = f.duration || '';
    els.audioFile.value = f.audioFile || '';
    els.r2Key.value = f.r2Key || '';
    els.audioUrl.value = f.audioUrl || '';
    els.slug.value = f.slug || '';
    els.coverFilename.value = f.coverFilename || '';
    els.imageCaption.value = f.imageCaption || '';
    els.body.value = f.body || '';
    state.tags = Array.isArray(f.tags) ? f.tags : [];
    renderTagChips();

    state.lastImageBase = currentImageBase();

    if (state.mode === 'edit' && !draft.audio) {
      els.skipR2Upload.checked = true;
    }

    if (Array.isArray(draft.bodyImages)) {
      state.bodyImages = draft.bodyImages;
    }
    applyModeUI();
    renderCoverState(draft.cover || null);
    renderAudioState(draft.audio || null);
    renderImagesTray();

    syncDerivedFields();
    renderLocalPreviewChrome();
    await refreshServerPreview();
    loadEpisodesList({ silent: true });
  } catch (err) {
    showToast(`שגיאה בטעינת הכלי: ${err.message}`);
  }
}

init();
