export interface ExternalLinkRequest {
  url: string;
  label: string;
}

/**
 * Safely dispatches external links in desktop shell / iframe without window.alert or window.open popups.
 * Triggers a clean in-app external launch handler callback so the user can open via anchor target="_blank" or copy URI.
 */
export function requestExternalOpen(
  url: string,
  label: string,
  onNotify: (req: ExternalLinkRequest) => void
): void {
  onNotify({ url, label });
}
