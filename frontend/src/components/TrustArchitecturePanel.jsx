export default function TrustArchitecturePanel({ data }) {
  if (!data) return null
  const { trust_architecture: ta, audit_trail: trail } = data
  return (
    <div className="bg-gray-900 border border-green-900 rounded-xl p-4 font-mono text-xs">
      <div className="flex items-center gap-2 mb-3">
        <span className="w-2 h-2 rounded-full bg-green-400" />
        <span className="text-green-400 font-bold tracking-widest uppercase">ConstructGuard Trust Architecture</span>
        <span className="text-gray-600 ml-1">Cross-Account · Zero-Write</span>
      </div>

      <div className="grid grid-cols-2 gap-x-6 gap-y-1.5 mb-3">
        <span className="text-gray-500">Assume Role</span>
        <span className="text-gray-200 truncate" title={ta.role_arn}>{ta.role_arn}</span>
        <span className="text-gray-500">ExternalId Guard</span>
        <span className="text-indigo-300">{ta.external_id_protection}</span>
        <span className="text-gray-500">Permission Scope</span>
        <span className="text-yellow-300">{ta.permission_scope.join(', ')}</span>
        <span className="text-gray-500">Write Access</span>
        <span className="text-red-400 font-bold">{ta.write_access_granted}</span>
      </div>

      <div className="border-t border-gray-800 pt-2">
        <div className="text-gray-500 tracking-widest uppercase mb-1.5">
          Recent CloudTrail API Calls — Read-Only Proof
        </div>
        {trail.map((log, i) => (
          <div key={i} className="leading-relaxed">
            <span className="text-gray-600">[{log.time}]</span>{' '}
            <span className="text-green-300">{log.action}</span>
            <span className="text-gray-600"> → {log.resource}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
