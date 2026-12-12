import { useState, type FormEvent } from 'react';
import { Plus, Trash2, Smartphone } from 'lucide-react';
import type { DeviceProfile, FrameworkConfigState, ParallelMode } from '../framework/types';

interface DeviceMatrixWorkspaceProps {
  config: FrameworkConfigState;
  testngXmlContent: string;
  onUpdateConfig: (patch: Partial<FrameworkConfigState>) => void;
}

export function DeviceMatrixWorkspace({
  config,
  testngXmlContent,
  onUpdateConfig,
}: DeviceMatrixWorkspaceProps) {
  const [name, setName] = useState('');
  const [platform, setPlatform] = useState<'android' | 'ios'>('android');
  const [platformVersion, setPlatformVersion] = useState('15.0');
  const [deviceName, setDeviceName] = useState('');
  const [udid, setUdid] = useState('');
  const [port, setPort] = useState('8203');
  const [formError, setFormError] = useState<string | null>(null);

  const toggleDevice = (id: string) => {
    const updated = config.devices.map((d) =>
      d.id === id ? { ...d, enabled: !d.enabled } : d,
    );
    onUpdateConfig({ devices: updated });
  };

  const removeDevice = (id: string) => {
    if (config.devices.length <= 1) return;
    onUpdateConfig({ devices: config.devices.filter((d) => d.id !== id) });
  };

  const handleAddDevice = (e: FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanDeviceName = deviceName.trim();
    const cleanUdid = udid.trim();
    const parsedPort = Number(port);

    if (!cleanName || !cleanDeviceName || !cleanUdid || !platformVersion.trim()) {
      setFormError('Display name, device capability name, OS version, and UDID are required.');
      return;
    }
    if (!Number.isInteger(parsedPort) || parsedPort < 1024 || parsedPort > 65535) {
      setFormError('Port must be an integer between 1024 and 65535.');
      return;
    }
    setFormError(null);

    const newDevice: DeviceProfile = {
      id: `${cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now()}`,
      name: cleanName,
      platform,
      platformVersion: platformVersion.trim(),
      deviceName: cleanDeviceName,
      udid: cleanUdid,
      ...(platform === 'android' ? { systemPort: parsedPort } : { wdaLocalPort: parsedPort }),
      browserName: platform === 'android' ? 'Chrome' : 'Safari',
      viewportWidth: platform === 'android' ? 412 : 393,
      viewportHeight: platform === 'android' ? 915 : 852,
      enabled: true,
    };

    onUpdateConfig({ devices: [...config.devices, newDevice] });
    setName('');
    setDeviceName('');
    setUdid('');
    setPort(String(parsedPort + 1));
  };

  const enabledCount = config.devices.filter((d) => d.enabled).length;

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Execution & Server Endpoint Controls */}
      <section className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-wrap items-start justify-between gap-4 mb-5">
          <div>
            <h1 className="text-base font-semibold text-slate-900">
              Device Matrix &amp; TestNG Parallelism
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Each enabled target injects isolated @Parameters (UDID and systemPort / wdaLocalPort) into testng.xml.
            </p>
          </div>
          <div className="text-xs text-slate-600 tabular-nums">
            {enabledCount} active target{enabledCount === 1 ? '' : 's'}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div>
            <label htmlFor="parallel-mode-select" className="block text-xs font-medium text-slate-700 mb-1.5">
              TestNG Parallel Mode
            </label>
            <select
              id="parallel-mode-select"
              value={config.parallelMode}
              onChange={(e) => onUpdateConfig({ parallelMode: e.target.value as ParallelMode })}
              className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
            >
              <option value="tests">tests (Per Device Block)</option>
              <option value="methods">methods</option>
              <option value="classes">classes</option>
              <option value="none">none (Sequential)</option>
            </select>
          </div>

          <div>
            <label htmlFor="thread-count-input" className="block text-xs font-medium text-slate-700 mb-1.5">
              Thread Count
            </label>
            <input
              id="thread-count-input"
              type="number"
              min={1}
              max={12}
              value={config.threadCount}
              onChange={(e) =>
                onUpdateConfig({ threadCount: Math.max(1, Math.min(12, Number(e.target.value) || 1)) })
              }
              className="w-full px-3 py-2 text-xs font-mono tabular-nums bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
            />
          </div>

          <div>
            <label htmlFor="server-scheme-select" className="block text-xs font-medium text-slate-700 mb-1.5">
              Server Scheme
            </label>
            <select
              id="server-scheme-select"
              value={config.serverScheme}
              onChange={(e) => onUpdateConfig({ serverScheme: e.target.value as 'http' | 'https' })}
              className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
            >
              <option value="http">http</option>
              <option value="https">https</option>
            </select>
          </div>

          <div>
            <label htmlFor="server-host-input" className="block text-xs font-medium text-slate-700 mb-1.5">
              Server / Grid Host
            </label>
            <input
              id="server-host-input"
              type="text"
              value={config.serverHost}
              onChange={(e) => onUpdateConfig({ serverHost: e.target.value })}
              className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
            />
          </div>

          <div>
            <label htmlFor="server-port-input" className="block text-xs font-medium text-slate-700 mb-1.5">
              Server Port
            </label>
            <input
              id="server-port-input"
              type="number"
              min={1}
              max={65535}
              value={config.serverPort}
              onChange={(e) =>
                onUpdateConfig({ serverPort: Math.max(1, Math.min(65535, Number(e.target.value) || 4723)) })
              }
              className="w-full px-3 py-2 text-xs font-mono tabular-nums bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
            />
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-6 items-start">
        {/* Devices Table + Add Form */}
        <div className="space-y-6">
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200">
              <h2 className="text-sm font-semibold text-slate-900">Target Devices &amp; Emulators</h2>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
                    <th className="py-2.5 px-3 font-medium">Device</th>
                    <th className="py-2.5 px-3 font-medium">OS</th>
                    <th className="py-2.5 px-3 font-medium">UDID</th>
                    <th className="py-2.5 px-3 font-medium text-right">Port</th>
                    <th className="py-2.5 px-3 font-medium">State</th>
                    <th className="py-2.5 px-3 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {config.devices.map((device) => {
                    const boundPort =
                      device.platform === 'android' ? device.systemPort : device.wdaLocalPort;
                    return (
                      <tr key={device.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-2">
                            <Smartphone className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                            <div>
                              <div className="font-medium text-slate-900 whitespace-nowrap">{device.name}</div>
                              <div className="text-[11px] font-mono text-slate-500">{device.deviceName}</div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-3 text-slate-700 whitespace-nowrap">
                          {device.platform === 'android' ? 'Android' : 'iOS'} {device.platformVersion}
                        </td>
                        <td
                          title={device.udid}
                          className="py-3 px-3 font-mono text-slate-600 whitespace-nowrap max-w-[140px] truncate"
                        >
                          {device.udid}
                        </td>
                        <td className="py-3 px-3 font-mono tabular-nums text-slate-700 text-right whitespace-nowrap">
                          {boundPort ?? '—'}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span
                            className={`font-medium ${
                              device.enabled ? 'text-emerald-700' : 'text-slate-500'
                            }`}
                          >
                            {device.enabled ? 'Enabled' : 'Disabled'}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => toggleDevice(device.id)}
                              aria-label={`${device.enabled ? 'Disable' : 'Enable'} ${device.name}`}
                              className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors cursor-pointer"
                            >
                              {device.enabled ? 'Disable' : 'Enable'}
                            </button>
                            <button
                              type="button"
                              onClick={() => removeDevice(device.id)}
                              disabled={config.devices.length <= 1}
                              aria-label={`Remove ${device.name}`}
                              className="p-1.5 text-slate-400 hover:text-red-600 disabled:opacity-30 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* Add Custom Device Form */}
          <form
            onSubmit={handleAddDevice}
            className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
          >
            <h2 className="text-sm font-semibold text-slate-900">Add Device Target</h2>

            {formError && (
              <div
                role="alert"
                className="px-3 py-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg"
              >
                {formError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="new-device-label" className="block text-xs font-medium text-slate-700 mb-1">
                  Display Name
                </label>
                <input
                  id="new-device-label"
                  type="text"
                  placeholder="Pixel 9"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
                />
              </div>

              <div>
                <label htmlFor="new-device-platform" className="block text-xs font-medium text-slate-700 mb-1">
                  Platform
                </label>
                <select
                  id="new-device-platform"
                  value={platform}
                  onChange={(e) => {
                    const next = e.target.value as 'android' | 'ios';
                    setPlatform(next);
                    setPlatformVersion(next === 'android' ? '15.0' : '18.0');
                    setPort(next === 'android' ? '8203' : '8102');
                  }}
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
                >
                  <option value="android">Android</option>
                  <option value="ios">iOS</option>
                </select>
              </div>

              <div>
                <label htmlFor="new-device-os-version" className="block text-xs font-medium text-slate-700 mb-1">
                  OS Version
                </label>
                <input
                  id="new-device-os-version"
                  type="text"
                  value={platformVersion}
                  onChange={(e) => setPlatformVersion(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="new-device-cap-name" className="block text-xs font-medium text-slate-700 mb-1">
                  Capability Device Name
                </label>
                <input
                  id="new-device-cap-name"
                  type="text"
                  placeholder="Pixel_9_API_35"
                  value={deviceName}
                  onChange={(e) => setDeviceName(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
                />
              </div>

              <div>
                <label htmlFor="new-device-udid" className="block text-xs font-medium text-slate-700 mb-1">
                  Device UDID
                </label>
                <input
                  id="new-device-udid"
                  type="text"
                  placeholder="emulator-5558"
                  value={udid}
                  onChange={(e) => setUdid(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
                />
              </div>

              <div>
                <label htmlFor="new-device-port" className="block text-xs font-medium text-slate-700 mb-1">
                  {platform === 'android' ? 'systemPort' : 'wdaLocalPort'}
                </label>
                <input
                  id="new-device-port"
                  type="number"
                  value={port}
                  onChange={(e) => setPort(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono tabular-nums bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Add Device to Suite</span>
              </button>
            </div>
          </form>
        </div>

        {/* Live testng.xml Preview */}
        <section className="bg-slate-900 text-slate-100 rounded-xl border border-slate-800 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-2">
            <div>
              <h2 className="font-mono text-xs font-medium text-slate-100">testng.xml</h2>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Live suite XML synchronized with your device matrix
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-400">
              {testngXmlContent.split('\n').length} lines
            </span>
          </div>
          <div className="p-4 overflow-auto max-h-[600px]">
            <pre className="font-mono text-xs leading-6 text-slate-200 whitespace-pre">
              <code>{testngXmlContent}</code>
            </pre>
          </div>
        </section>
      </div>
    </div>
  );
}
