export function launchFullscreen(request: () => Promise<void>, display: MediaQueryList) {
  const controller = new AbortController()
  const { signal } = controller
  const stop = () => controller.abort()
  // Installed fullscreen windows do not necessarily have a fullscreenElement.
  if (!document.fullscreenEnabled || document.fullscreenElement || display.matches) return stop

  // Give a rejected gesture one more chance without retrying throughout a match.
  let gesturesLeft = 2
  let pendingGesture = false
  async function attempt(fromGesture: boolean) {
    if (fromGesture) {
      if (pendingGesture || navigator.userActivation?.isActive === false) return
      pendingGesture = true
      gesturesLeft--
    }
    try {
      await request()
      stop()
    } catch {
      // A blocked page-load request must never consume the first real input.
      if (fromGesture) pendingGesture = false
      if (!gesturesLeft) stop()
    }
  }

  document.addEventListener('fullscreenchange', stop, { signal })
  display.addEventListener('change', stop, { signal })
  // Wait for click so resizing the game cannot move a button out from under the pointer.
  window.addEventListener('click', () => void attempt(true), { signal })
  window.addEventListener('keydown', event => {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey ||
        event.key === 'Escape' || event.key === 'F11' || event.key === 'Shift') return
    void attempt(true)
  }, { signal })
  void attempt(false)
  return stop
}
