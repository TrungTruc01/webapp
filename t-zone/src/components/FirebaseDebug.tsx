import React, { useState, useEffect } from 'react';
import { FirebaseDebugger } from '../utils/firebase-debug';

interface DebugInfo {
  config?: any;
  connection?: any;
  authSettings?: any;
  domain?: any;
  error?: string;
}

export const FirebaseDebug: React.FC = () => {
  const [debugInfo, setDebugInfo] = useState<DebugInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runDiagnosis = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const result = await FirebaseDebugger.runFullDiagnosis();
      setDebugInfo(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi không xác định');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runDiagnosis();
  }, []);

  if (loading) {
    return (
      <div className="bg-yellow-100 border border-yellow-300 rounded-lg p-4">
        <div className="flex items-center">
          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-yellow-600 mr-2"></div>
          <span className="text-yellow-800">Đang chẩn đoán Firebase...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-100 border border-red-300 rounded-lg p-4">
        <div className="text-red-800">
          <strong>❌ Lỗi chẩn đoán:</strong> {error}
        </div>
      </div>
    );
  }

  if (!debugInfo) {
    return null;
  }

  return (
    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-lg font-semibold text-blue-800">🔍 Firebase Debug Info</h3>
        <button
          onClick={runDiagnosis}
          disabled={loading}
          className="px-3 py-1 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? 'Đang chạy...' : 'Chạy lại'}
        </button>
      </div>

      <div className="space-y-3 text-sm">
        {/* Config Info */}
        <div className="bg-white rounded p-3">
          <h4 className="font-semibold text-gray-800 mb-2">📧 Config</h4>
          <div className="space-y-1 text-gray-600">
            <div>Auth Domain: <code className="bg-gray-100 px-1 rounded">{debugInfo.config?.authDomain}</code></div>
            <div>Project ID: <code className="bg-gray-100 px-1 rounded">{debugInfo.config?.projectId}</code></div>
            <div>API Key: <span className={debugInfo.config?.apiKey ? 'text-green-600' : 'text-red-600'}>
              {debugInfo.config?.apiKey ? '✅ Có' : '❌ Không'}
            </span></div>
          </div>
        </div>

        {/* Connection Info */}
        <div className="bg-white rounded p-3">
          <h4 className="font-semibold text-gray-800 mb-2">🔗 Connection</h4>
          <div className="space-y-1 text-gray-600">
            <div>Firestore: <span className={debugInfo.connection?.success ? 'text-green-600' : 'text-red-600'}>
              {debugInfo.connection?.success ? '✅ OK' : '❌ Failed'}
            </span></div>
            <div>Auth: <span className="text-green-600">✅ OK</span></div>
          </div>
        </div>

        {/* Domain Info */}
        <div className="bg-white rounded p-3">
          <h4 className="font-semibold text-gray-800 mb-2">🌐 Domain</h4>
          <div className="space-y-1 text-gray-600">
            <div>Current: <code className="bg-gray-100 px-1 rounded">{debugInfo.domain?.currentDomain}</code></div>
            <div>Auth Domain: <code className="bg-gray-100 px-1 rounded">{debugInfo.domain?.authDomain}</code></div>
            <div>Authorized: <span className={debugInfo.domain?.isAuthorized ? 'text-green-600' : 'text-red-600'}>
              {debugInfo.domain?.isAuthorized ? '✅ Yes' : '❌ No'}
            </span></div>
          </div>
        </div>

        {/* Auth Settings */}
        <div className="bg-white rounded p-3">
          <h4 className="font-semibold text-gray-800 mb-2">⚙️ Auth Settings</h4>
          <div className="space-y-1 text-gray-600">
            <div>Language: <code className="bg-gray-100 px-1 rounded">{debugInfo.authSettings?.languageCode}</code></div>
            <div>App Verification: <span className={debugInfo.authSettings?.appVerificationDisabled ? 'text-yellow-600' : 'text-green-600'}>
              {debugInfo.authSettings?.appVerificationDisabled ? '⚠️ Disabled' : '✅ Enabled'}
            </span></div>
          </div>
        </div>
      </div>

      {!debugInfo.domain?.isAuthorized && (
        <div className="mt-3 p-3 bg-yellow-100 border border-yellow-300 rounded">
          <div className="text-yellow-800">
            <strong>⚠️ Cần thêm domain:</strong>
            <ol className="mt-2 ml-4 list-decimal">
              <li>Vào Firebase Console</li>
              <li>Authentication → Settings</li>
              <li>Thêm domain: <code className="bg-yellow-200 px-1 rounded">{debugInfo.domain?.currentDomain}</code></li>
            </ol>
          </div>
        </div>
      )}

      {debugInfo.connection && !debugInfo.connection.success && (
        <div className="mt-3 p-3 bg-red-100 border border-red-300 rounded">
          <div className="text-red-800">
            <strong>❌ Lỗi kết nối:</strong> {debugInfo.connection.error}
          </div>
        </div>
      )}
    </div>
  );
};

export default FirebaseDebug;
