import {
  Check,
  Copy,
  MonitorSmartphone,
  Plus,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import {
  AuthConfig,
  AuthProviderType,
  RemoteClient,
  UserAccount,
} from '../types/vesper';

interface UsersAuthViewProps {
  auth: AuthConfig;
  users: UserAccount[];
  clients: RemoteClient[];
  onAuthChange: (next: AuthConfig) => void;
  onAddUser: (user: UserAccount) => void;
  onDeleteUser: (id: string) => void;
  onToggleUserRole: (id: string) => void;
  onDisconnectClient: (id: string) => void;
}

export function UsersAuthView({
  auth,
  users,
  clients,
  onAuthChange,
  onAddUser,
  onDeleteUser,
  onToggleUserRole,
  onDisconnectClient,
}: UsersAuthViewProps) {
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newRole, setNewRole] = useState<UserAccount['role']>('Member');
  const [pairCode, setPairCode] = useState('VSP-4829');
  const [copiedCode, setCopiedCode] = useState(false);

  function update<K extends keyof AuthConfig>(key: K, value: AuthConfig[K]) {
    onAuthChange({ ...auth, [key]: value });
  }

  function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim() || !newEmail.trim()) return;
    const username = newName.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
    onAddUser({
      id: `usr-${Date.now()}`,
      username: username || 'member',
      displayName: newName.trim(),
      email: newEmail.trim(),
      role: newRole,
      source:
        auth.provider === 'authelia_forward'
          ? 'Authelia'
          : auth.provider === 'authentik_oidc'
          ? 'Authentik'
          : auth.provider === 'generic_oidc'
          ? 'OIDC'
          : 'Local',
      libraries: newRole === 'Guest' ? ['Movies'] : ['Movies', 'Series', 'Music'],
      lastActive: 'Never',
      transcodeAllowed: newRole !== 'Guest',
    });
    setNewName('');
    setNewEmail('');
  }

  function regeneratePairCode() {
    const code = `VSP-${Math.floor(1000 + Math.random() * 9000)}`;
    setPairCode(code);
  }

  function copyPairCode() {
    navigator.clipboard?.writeText(pairCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  }

  return (
    <div className="space-y-6">
      {/* Provider switcher */}
      <section className="rounded-xl border border-[#20252F] bg-[#111419] p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#20252F] pb-3">
          <div>
            <h2 className="inline-flex items-center gap-2 font-display text-lg font-semibold text-[#F1F5F9]">
              <ShieldCheck className="h-5 w-5 text-[#E5A93B]" />
              Identity provider & SSO
            </h2>
            <p className="text-xs text-[#94A3B8]">
              Authenticate web and remote client apps through Authelia, Authentik, or OIDC.
            </p>
          </div>

          <div className="inline-flex flex-wrap rounded-lg border border-[#20252F] bg-[#0B0D10] p-1">
            {(
              [
                ['authelia_forward', 'Authelia'],
                ['authentik_oidc', 'Authentik'],
                ['generic_oidc', 'Generic OIDC'],
                ['local', 'Local only'],
              ] as Array<[AuthProviderType, string]>
            ).map(([id, label]) => (
              <button
                key={id}
                onClick={() => update('provider', id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  auth.provider === id
                    ? 'bg-[#20252F] text-[#F1F5F9]'
                    : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-xs text-[#94A3B8]">Issuer / Verify URL</label>
            <input
              value={auth.issuerUrl}
              onChange={(e) => update('issuerUrl', e.target.value)}
              className="w-full rounded-lg border border-[#20252F] bg-[#0B0D10] px-3 py-2 font-mono text-xs text-[#F1F5F9]"
            />
          </div>
          {auth.provider === 'authelia_forward' ? (
            <>
              <div>
                <label className="mb-1.5 block text-xs text-[#94A3B8]">User header</label>
                <input
                  value={auth.headerUser}
                  onChange={(e) => update('headerUser', e.target.value)}
                  className="w-full rounded-lg border border-[#20252F] bg-[#0B0D10] px-3 py-2 font-mono text-xs text-[#F1F5F9]"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs text-[#94A3B8]">Groups header</label>
                <input
                  value={auth.headerGroups}
                  onChange={(e) => update('headerGroups', e.target.value)}
                  className="w-full rounded-lg border border-[#20252F] bg-[#0B0D10] px-3 py-2 font-mono text-xs text-[#F1F5F9]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs text-[#94A3B8]">
                  Trusted proxy CIDRs (prevents spoofed headers)
                </label>
                <input
                  value={auth.trustedProxies}
                  onChange={(e) => update('trustedProxies', e.target.value)}
                  className="w-full rounded-lg border border-[#20252F] bg-[#0B0D10] px-3 py-2 font-mono text-xs text-[#F1F5F9]"
                />
              </div>
            </>
          ) : (
            <>
              <div>
                <label className="mb-1.5 block text-xs text-[#94A3B8]">OIDC Client ID</label>
                <input
                  value={auth.clientId}
                  onChange={(e) => update('clientId', e.target.value)}
                  className="w-full rounded-lg border border-[#20252F] bg-[#0B0D10] px-3 py-2 font-mono text-xs text-[#F1F5F9]"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs text-[#94A3B8]">Redirect URI</label>
                <input
                  value={auth.redirectUri}
                  onChange={(e) => update('redirectUri', e.target.value)}
                  className="w-full rounded-lg border border-[#20252F] bg-[#0B0D10] px-3 py-2 font-mono text-xs text-[#F1F5F9]"
                />
              </div>
            </>
          )}
          <div>
            <label className="mb-1.5 block text-xs text-[#94A3B8]">Admin group mapping</label>
            <input
              value={auth.adminGroup}
              onChange={(e) => update('adminGroup', e.target.value)}
              className="w-full rounded-lg border border-[#20252F] bg-[#0B0D10] px-3 py-2 font-mono text-xs text-[#F1F5F9]"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-6 border-t border-[#20252F] pt-4 text-xs text-[#CBD5E1]">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={auth.allowLocalFallback}
              onChange={(e) => update('allowLocalFallback', e.target.checked)}
              className="h-4 w-4 accent-[#E5A93B]"
            />
            Allow local break-glass admin login
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={auth.requireMfaForAdmin}
              onChange={(e) => update('requireMfaForAdmin', e.target.checked)}
              className="h-4 w-4 accent-[#E5A93B]"
            />
            Require MFA claim for Admin role
          </label>
        </div>
      </section>

      {/* Users table */}
      <section className="space-y-4">
        <form
          onSubmit={handleCreateUser}
          className="grid grid-cols-1 gap-3 rounded-xl border border-[#20252F] bg-[#111419] p-4 sm:grid-cols-[1fr_1fr_140px_auto]"
        >
          <input
            required
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Full name"
            className="rounded-lg border border-[#20252F] bg-[#0B0D10] px-3 py-2 text-sm text-[#F1F5F9] placeholder-[#64748B]"
          />
          <input
            required
            type="email"
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            placeholder="Email address"
            className="rounded-lg border border-[#20252F] bg-[#0B0D10] px-3 py-2 text-sm text-[#F1F5F9] placeholder-[#64748B]"
          />
          <select
            value={newRole}
            onChange={(e) => setNewRole(e.target.value as UserAccount['role'])}
            className="rounded-lg border border-[#20252F] bg-[#0B0D10] px-3 py-2 text-xs text-[#F1F5F9]"
          >
            <option value="Admin">Admin</option>
            <option value="Member">Member</option>
            <option value="Guest">Guest</option>
          </select>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#E5A93B] px-4 py-2 text-xs font-medium text-[#0B0D10] hover:bg-[#F0B950] whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            Add user
          </button>
        </form>

        <div className="overflow-x-auto rounded-xl border border-[#20252F] bg-[#111419]">
          <table className="w-full min-w-[700px] text-left text-sm">
            <thead className="border-b border-[#20252F] text-xs font-medium text-[#94A3B8]">
              <tr>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Source</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Libraries</th>
                <th className="px-4 py-3">Last active</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#20252F]">
              {users.map((user) => (
                <tr key={user.id} className="hover:bg-[#161A22]">
                  <td className="px-4 py-3">
                    <p className="font-medium text-[#F1F5F9]">{user.displayName}</p>
                    <p className="text-xs text-[#64748B]">{user.email}</p>
                  </td>
                  <td className="px-4 py-3 text-xs text-[#94A3B8]">{user.source}</td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => onToggleUserRole(user.id)}
                      className="rounded-md border border-[#2D3442] bg-[#171B22] px-2.5 py-1 text-xs font-medium text-[#F1F5F9] hover:border-[#E5A93B]"
                    >
                      {user.role}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-xs text-[#CBD5E1]">
                    {user.libraries.join(' · ')}
                  </td>
                  <td className="px-4 py-3 text-xs text-[#94A3B8] tabular-nums">
                    {user.lastActive}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => onDeleteUser(user.id)}
                      aria-label={`Remove ${user.displayName}`}
                      className="rounded-md p-1.5 text-[#94A3B8] hover:bg-[#F87171]/15 hover:text-[#F87171]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Remote clients & pairing */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-[#20252F] bg-[#111419] p-5 lg:col-span-2">
          <div className="flex items-center justify-between border-b border-[#20252F] pb-3">
            <h3 className="inline-flex items-center gap-2 font-display text-lg font-semibold text-[#F1F5F9]">
              <MonitorSmartphone className="h-4 w-4 text-[#94A3B8]" />
              Connected remote clients
            </h3>
          </div>

          <div className="divide-y divide-[#20252F]">
            {clients.length === 0 ? (
              <p className="py-6 text-sm text-[#64748B]">No remote client sessions registered.</p>
            ) : (
              clients.map((cli) => (
                <div key={cli.id} className="flex flex-wrap items-center justify-between gap-4 py-3.5">
                  <div>
                    <p className="text-sm font-medium text-[#F1F5F9]">
                      {cli.name}
                      <span className="ml-2 text-xs font-normal text-[#64748B]">
                        {cli.platform} · {cli.user}
                      </span>
                    </p>
                    <p className="font-mono text-[11px] text-[#64748B] tabular-nums">
                      {cli.ipAddress} · {cli.playbackMode} · {cli.lastSeen}
                    </p>
                  </div>
                  <button
                    onClick={() => onDisconnectClient(cli.id)}
                    className="rounded-lg border border-[#2D3442] px-3 py-1.5 text-xs font-medium text-[#94A3B8] hover:text-[#F87171]"
                  >
                    Revoke
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-[#20252F] bg-[#111419] p-5">
          <div className="space-y-3">
            <h3 className="font-display text-lg font-semibold text-[#F1F5F9]">
              Quick Connect pairing
            </h3>
            <p className="text-xs leading-relaxed text-[#94A3B8]">
              Pair Apple TV, Android TV, or mobile apps without typing passwords.
            </p>
            <div className="flex items-center justify-between rounded-lg border border-[#2D3442] bg-[#0B0D10] px-4 py-3">
              <span className="font-mono text-xl font-semibold tracking-widest text-[#E5A93B] tabular-nums">
                {pairCode}
              </span>
              <button
                onClick={copyPairCode}
                aria-label="Copy pairing code"
                className="rounded-md p-1.5 text-[#94A3B8] hover:text-[#F1F5F9]"
              >
                {copiedCode ? <Check className="h-4 w-4 text-[#34D399]" /> : <Copy className="h-4 w-4" />}
              </button>
            </div>
          </div>
          <button
            onClick={regeneratePairCode}
            className="mt-5 w-full rounded-lg border border-[#2D3442] bg-[#171B22] px-4 py-2 text-xs font-medium text-[#F1F5F9] hover:bg-[#202631]"
          >
            Generate new code
          </button>
        </div>
      </section>
    </div>
  );
}
