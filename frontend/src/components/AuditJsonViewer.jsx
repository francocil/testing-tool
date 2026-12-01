export default function AuditJsonViewer({ data }) {
  if (!data) return <div className="text-gray-500">Sin detalles</div>;

  return (
    <pre className="bg-black text-green-400 p-4 rounded overflow-auto text-sm">
      {JSON.stringify(data, null, 2)}
    </pre>
  );
}
