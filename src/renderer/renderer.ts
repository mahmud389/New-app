/**
 * Aircimpco Organizations IDE — Renderer Process
 *
 * Handles the welcome page interactions, activity bar switching,
 * and IPC communication with the main process.
 */

document.addEventListener('DOMContentLoaded', () => {
  // ── Version Display ─────────────────────────────────────────────────────
  const versionEl = document.getElementById('version-display');
  if (versionEl && window.aircimpcoIDE?.brand) {
    versionEl.textContent = `v${window.aircimpcoIDE.brand.version}`;
  }

  // ── Activity Bar ────────────────────────────────────────────────────────
  const activityBtns = document.querySelectorAll('.activity-btn');
  activityBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      activityBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const panel = (btn as HTMLElement).dataset.panel;
      console.log(`Aircimpco IDE: switched to panel "${panel}"`);
    });
  });

  // ── Welcome Page Actions ────────────────────────────────────────────────
  const btnNewFile = document.getElementById('btn-new-file');
  const btnOpenFolder = document.getElementById('btn-open-folder');
  const btnCloneRepo = document.getElementById('btn-clone-repo');

  btnNewFile?.addEventListener('click', () => {
    console.log('Aircimpco IDE: New File action');
  });

  btnOpenFolder?.addEventListener('click', () => {
    if (window.aircimpcoIDE?.ipc) {
      window.aircimpcoIDE.ipc.invoke('dialog:open').catch(console.error);
    }
  });

  btnCloneRepo?.addEventListener('click', () => {
    console.log('Aircimpco IDE: Clone Repository action');
  });

  // ── Feedback Button ─────────────────────────────────────────────────────
  const feedbackBtn = document.getElementById('feedback-btn');
  feedbackBtn?.addEventListener('click', () => {
    if (window.aircimpcoIDE?.brand) {
      window.open(window.aircimpcoIDE.brand.websiteUrl, '_blank');
    }
  });

  // ── Tab Close ───────────────────────────────────────────────────────────
  const tabClose = document.querySelector('.tab-close');
  tabClose?.addEventListener('click', (e) => {
    e.stopPropagation();
    console.log('Aircimpco IDE: close tab');
  });

  // ── Sidebar file click ──────────────────────────────────────────────────
  document.querySelectorAll('.sidebar-file').forEach((file) => {
    file.addEventListener('click', () => {
      const fileName = (file as HTMLElement).dataset.file;
      console.log(`Aircimpco IDE: clicked file "${fileName}"`);
    });
  });

  // Log branding info
  if (window.aircimpcoIDE?.brand) {
    console.log(
      `%c${window.aircimpcoIDE.brand.productName} %cv${window.aircimpcoIDE.brand.version}`,
      'color: #00b4d8; font-weight: bold;',
      'color: #8899aa;'
    );
    console.log(
      `%c${window.aircimpcoIDE.brand.organizationName}`,
      'color: #8899aa; font-style: italic;'
    );
    console.log(
      `%c${window.aircimpcoIDE.brand.copyright}`,
      'color: #556677; font-size: 10px;'
    );
  }
});
