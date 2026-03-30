// Development on MacOS: 'http://localhost:8000'
// Production (mini-PC as WiFi hotspot): configured via Settings page at runtime
// The DEFAULT_SERVER is only the fallback when nothing is saved in localStorage
const DEFAULT_SERVER = 'http://localhost:8000'

export function getServerUrl(): string {
  return localStorage.getItem('server_url') || DEFAULT_SERVER
}

export function setServerUrl(url: string): void {
  localStorage.setItem('server_url', url)
}

export function getDeviceName(): string {
  return localStorage.getItem('device_name') || 'Tablet-01'
}

export function setDeviceName(name: string): void {
  localStorage.setItem('device_name', name)
}
