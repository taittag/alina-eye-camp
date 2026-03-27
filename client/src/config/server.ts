const DEFAULT_SERVER = 'http://192.168.1.100:8000'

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
