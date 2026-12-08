let cachedWebGLSupport: boolean | null = null;

/**
 * Safely checks whether WebGL is supported by the browser/GPU without leaking a context.
 */
export function detectWebGLSupport(): boolean {
  if (cachedWebGLSupport !== null) return cachedWebGLSupport;
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return false;
  }

  try {
    const canvas = document.createElement('canvas');
    const gl =
      canvas.getContext('webgl2', { powerPreference: 'low-power', failIfMajorPerformanceCaveat: true }) ||
      canvas.getContext('webgl', { powerPreference: 'low-power', failIfMajorPerformanceCaveat: true }) ||
      canvas.getContext('webgl');
    if (!gl) {
      cachedWebGLSupport = false;
      return false;
    }
    const ext = (gl as WebGLRenderingContext).getExtension('WEBGL_lose_context');
    ext?.loseContext();
    cachedWebGLSupport = true;
    return true;
  } catch {
    cachedWebGLSupport = false;
    return false;
  }
}
