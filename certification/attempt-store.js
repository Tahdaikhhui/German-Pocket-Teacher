// One key per existing attempt. Keep the exact snapshot read at boot so a
// suspended or second tab cannot casually replace a newer submission.
export function attemptStore(host, key, halt) {
  let raw, blocked = false, pending = false;
  const read = () => localStorage.getItem(key);
  function notice(text, retry) {
    let box = host.querySelector('[data-save-warning]');
    if (!box) {
      box = document.createElement('div');
      box.className = 'cp-panel cp-alert';
      box.dataset.saveWarning = '';
      box.setAttribute('role', 'alert');
      host.prepend(box);
    }
    box.textContent = text + ' ';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'cp-button secondary';
    button.textContent = retry ? 'Retry save' : 'Reload saved attempt';
    button.onclick = retry || (() => location.reload());
    box.append(button);
    return box;
  }
  function lock(message) {
    if (blocked) return;
    blocked = true;
    halt();
    // Keep the text visible and selectable, including unsaved local work.
    for (const el of host.querySelectorAll('textarea')) el.readOnly = true;
    for (const el of host.querySelectorAll('button,input,select')) el.disabled = true;
    notice(message + ' Copy any unsaved text before reloading.').scrollIntoView({block:'nearest'});
  }
  function load(validate) {
    try {
      raw = read();
      if (raw === null) return null;
      const attempt = validate(JSON.parse(raw));
      if (attempt) return attempt;
    } catch {}
    lock('This attempt could not be read. Check storage permissions or export a progress backup. No saved record has been replaced.');
  }
  function current() {
    if (blocked) return false;
    try {
      if (read() === raw) return true;
      lock('This attempt changed in another tab. The saved deadline and answers take precedence.');
    } catch {
      // Surface transient storage errors through the same recovery path as quota errors.
      throw Error('Storage unavailable');
    }
    return false;
  }
  function save(attempt, retry) {
    try {
      if (!current()) return false;
      const next = JSON.stringify(attempt);
      localStorage.setItem(key, next);
      raw = next;
      pending = false;
      host.querySelector('[data-save-warning]')?.remove();
      return true;
    } catch {
      if (retry) {
        pending = true;
        notice('Changes have not been saved. Keep this page open and copy your writing before leaving. Check browser storage, then retry.', retry);
      }
      return false;
    }
  }
  function remove(beforeRemove) {
    if (pending || !current()) return false;
    beforeRemove?.();
    localStorage.removeItem(key);
    raw = null;
    return true;
  }
  function check() {
    if (raw === undefined || blocked) return;
    try { current(); } catch {} // A write will display the retry control.
  }
  window.addEventListener('storage', e => {
    if (e.key === key || e.key === null) check();
  });
  window.addEventListener('pageshow', check);
  window.addEventListener('beforeunload', e => {
    if (pending) { e.preventDefault(); e.returnValue = true; }
  });
  return { load, save, remove, get blocked() { return blocked; } };
}
