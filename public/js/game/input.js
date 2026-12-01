// public/js/game/input.js
//
// ---------------------------------------------------------------------
// Birds are no longer collected by clicking - the player types a bird's
// name into the textbox in views/level.js, and game/birdSpawner.js's
// attemptCatch() checks it. This file handles zoom input.
//
// Space vs. the name textbox: names contain spaces ("Northern Cardinal"),
// but Space is also the zoom key. The rule, in one line: while the textbox
// has text in it, Space types a space; otherwise (empty box, or focus
// somewhere else) Space zooms. A zoom that started on an empty box keeps
// swallowing Space until it's released, so a held zoom never types spaces
// into a name you start typing mid-zoom.
// ---------------------------------------------------------------------
//
// Wires game/renderer.js's scene handle together with
// components/binocularMask.js: holding Space or a touch zooms in
// (CSS-scale, no asset reload, per design doc #3), releasing it zooms back out.

import { createBinocularMask } from '../components/binocularMask.js';

/**
 * @param {object} options
 * @param {HTMLElement} options.sceneHost - the `.scene-root` container
 *   you passed into renderer.js's mountScene()/renderScene().
 * @param {{root: HTMLElement}} options.scene - the handle mountScene()
 *   returned; `.root` (the `.scene` node) is what gets CSS-scaled.
 * @param {number} [options.zoomMultiplier] - see binocularMask.js.
 * @param {(zoomed: boolean) => void} [options.onZoomChange]
 * @param {EventTarget} [options.eventTarget] - defaults to `window`.
 *   Tests pass a plain element instead of touching real global listeners.
 */
export function attachLevelInput({
  sceneHost,
  scene,
  zoomMultiplier = 3,
  onZoomChange = () => {},
  eventTarget = window
}) {
  if (!sceneHost || !scene?.root) {
    throw new Error('attachLevelInput: sceneHost and scene (with .root) are required');
  }

  const mask = createBinocularMask({ container: sceneHost, target: scene.root, zoomMultiplier });
  let zoomed = false;
  let spaceZoomed = false;
  let touchPointerId = null;

  function syncZoomState() {
    const shouldZoom = spaceZoomed || touchPointerId !== null;
    if (zoomed === shouldZoom) return;
    zoomed = shouldZoom;
    mask.setZoomed(zoomed);
    onZoomChange(zoomed);
  }

  function isTextEntry(target) {
    return (
      target instanceof HTMLElement &&
      (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
    );
  }

  function isSpacebar(event) {
    // event.code is preferred (layout-independent); event.key covers
    // engines/tests that only set `key`.
    return event.code === 'Space' || event.key === ' ' || event.key === 'Spacebar';
  }

  // #27: cursor/finger-following pan.
  function handleMousemove(event) {
    mask.panTo(event.clientX, event.clientY);
  }

  function handlePointerdown(event) {
    if (event.pointerType !== 'touch' || touchPointerId !== null) return;
    if (event.target instanceof Element && event.target.closest('button, a, input, textarea, [contenteditable="true"]')) {
      return;
    }

    event.preventDefault();
    touchPointerId = event.pointerId;
    syncZoomState();
    mask.panTo(event.clientX, event.clientY);
    if (typeof sceneHost.setPointerCapture === 'function') {
      sceneHost.setPointerCapture(event.pointerId);
    }
  }

  function handlePointermove(event) {
    if (event.pointerId === touchPointerId) {
      mask.panTo(event.clientX, event.clientY);
    }
  }

  function handlePointerup(event) {
    if (event.pointerId !== touchPointerId) return;
    touchPointerId = null;
    syncZoomState();
  }

  function handleKeydown(event) {
    if (!isSpacebar(event)) return;
    if (spaceZoomed) {
      // Held-key repeat: already zooming. Still swallow it so it can't
      // type spaces into the name textbox while Space is held down.
      event.preventDefault();
      return;
    }
    // Mid-name in the textbox: this Space is part of the name.
    if (isTextEntry(event.target) && event.target.value.trim() !== '') return;

    event.preventDefault(); // Space's default action scrolls the page
    spaceZoomed = true;
    syncZoomState();
    eventTarget.addEventListener('mousemove', handleMousemove);
  }

  function handleKeyup(event) {
    if (!isSpacebar(event) || !spaceZoomed) return; // a Space typed into the name box
    event.preventDefault();
    spaceZoomed = false;
    syncZoomState();
    eventTarget.removeEventListener('mousemove', handleMousemove);
  }

  eventTarget.addEventListener('keydown', handleKeydown);
  eventTarget.addEventListener('keyup', handleKeyup);
  sceneHost.addEventListener('pointerdown', handlePointerdown);
  eventTarget.addEventListener('pointermove', handlePointermove);
  eventTarget.addEventListener('pointerup', handlePointerup);
  eventTarget.addEventListener('pointercancel', handlePointerup);

  return {
    get zoomed() {
      return zoomed;
    },
    setZoomMultiplier(multiplier) {
      mask.setZoomMultiplier(multiplier);
    },
    /**
     * Removes listeners and the mask overlay. Forces zoom off first so
     * leaving a level mid-hold (e.g. clicking "Back to menu" while Space
     * is still down) doesn't leave a stuck-zoomed scene or fire
     * onZoomChange(false) after the caller's already torn things down.
     */
    destroy() {
      if (zoomed) {
        spaceZoomed = false;
        touchPointerId = null;
        zoomed = false;
        mask.setZoomed(false);
        onZoomChange(false);
      }
      // Unconditional and harmless if it was never attached (e.g.
      // destroy() called while not zoomed) — removeEventListener on a
      // listener that isn't registered is a silent no-op.
      eventTarget.removeEventListener('mousemove', handleMousemove);
      eventTarget.removeEventListener('keydown', handleKeydown);
      eventTarget.removeEventListener('keyup', handleKeyup);
      sceneHost.removeEventListener('pointerdown', handlePointerdown);
      eventTarget.removeEventListener('pointermove', handlePointermove);
      eventTarget.removeEventListener('pointerup', handlePointerup);
      eventTarget.removeEventListener('pointercancel', handlePointerup);
      mask.destroy();
    }
  };
}