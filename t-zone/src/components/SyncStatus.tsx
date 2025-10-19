import React, { useState, useEffect } from 'react';
import { getFirebase } from '../lib/firebase';
import { onAuthStateChanged } from 'firebase/auth';

interface SyncStatusProps {
  onSyncComplete?: () => void;
}

interface SyncStatusData {
  mysql: boolean;
  firestore: boolean;
  fullySynced: boolean;
  user?: any;
}

export const SyncStatus: React.FC<SyncStatusProps> = ({ onSyncComplete }) => {
  const [syncStatus, setSyncStatus] = useState<SyncStatusData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    const { auth } = getFirebase();
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setUser(user);
      if (user) {
        await checkSyncStatus();
      } else {
        setSyncStatus(null);
      }
    });

    return () => unsubscribe();
  }, []);

  const checkSyncStatus = async () => {
    if (!user) return;

    try {
      setLoading(true);
      setError(null);
      
      const token = await user.getIdToken();
      const response = await fetch('/api/sync/status', {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.ok) {
        const data = await response.json();
        setSyncStatus(data.status);
      } else {
        setError('Không thể kiểm tra trạng thái đồng bộ');
      }
    } catch (err) {
      setError('Lỗi kiểm tra trạng thái đồng bộ');
      console.error('Check sync status error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSync = async () => {
    if (!user) return;

    try {
      setLoading(true);
      setError(null);
      
      const token = await user.getIdToken();
      const response = await fetch('/api/sync/user/me', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.ok) {
        await checkSyncStatus();
        onSyncComplete?.();
      } else {
        const errorData = await response.json();
        setError(errorData.message || 'Lỗi đồng bộ dữ liệu');
      }
    } catch (err) {
      setError('Lỗi đồng bộ dữ liệu');
      console.error('Sync error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleFix = async () => {
    if (!user) return;

    try {
      setLoading(true);
      setError(null);
      
      const token = await user.getIdToken();
      const response = await fetch('/api/sync/user/fix', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.ok) {
        await checkSyncStatus();
        onSyncComplete?.();
      } else {
        const errorData = await response.json();
        setError(errorData.message || 'Lỗi sửa dữ liệu');
      }
    } catch (err) {
      setError('Lỗi sửa dữ liệu');
      console.error('Fix error:', err);
    } finally {
      setLoading(false);
    }
  };

  if (!user || !syncStatus) {
    return null;
  }

  const getStatusColor = () => {
    if (syncStatus.fullySynced) return 'text-green-600';
    if (syncStatus.mysql && syncStatus.firestore) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getStatusText = () => {
    if (syncStatus.fullySynced) return 'Đồng bộ hoàn tất';
    if (syncStatus.mysql && syncStatus.firestore) return 'Cần đồng bộ';
    if (syncStatus.mysql) return 'Thiếu Firestore';
    if (syncStatus.firestore) return 'Thiếu MySQL';
    return 'Thiếu dữ liệu';
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-4 mb-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-lg font-semibold text-gray-800">Trạng thái đồng bộ dữ liệu</h3>
        <button
          onClick={checkSyncStatus}
          disabled={loading}
          className="text-sm text-blue-600 hover:text-blue-800 disabled:opacity-50"
        >
          {loading ? 'Đang kiểm tra...' : 'Làm mới'}
        </button>
      </div>

      <div className="space-y-2">
        <div className="flex items-center space-x-2">
          <div className={`w-3 h-3 rounded-full ${syncStatus.mysql ? 'bg-green-500' : 'bg-red-500'}`}></div>
          <span className="text-sm">MySQL: {syncStatus.mysql ? 'Có dữ liệu' : 'Thiếu dữ liệu'}</span>
        </div>
        
        <div className="flex items-center space-x-2">
          <div className={`w-3 h-3 rounded-full ${syncStatus.firestore ? 'bg-green-500' : 'bg-red-500'}`}></div>
          <span className="text-sm">Firestore: {syncStatus.firestore ? 'Có dữ liệu' : 'Thiếu dữ liệu'}</span>
        </div>

        <div className="flex items-center space-x-2">
          <div className={`w-3 h-3 rounded-full ${getStatusColor().replace('text-', 'bg-')}`}></div>
          <span className={`text-sm font-medium ${getStatusColor()}`}>
            {getStatusText()}
          </span>
        </div>
      </div>

      {error && (
        <div className="mt-3 p-2 bg-red-100 border border-red-300 rounded text-red-700 text-sm">
          {error}
        </div>
      )}

      {!syncStatus.fullySynced && (
        <div className="mt-4 flex space-x-2">
          <button
            onClick={handleSync}
            disabled={loading}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Đang đồng bộ...' : 'Đồng bộ dữ liệu'}
          </button>
          
          <button
            onClick={handleFix}
            disabled={loading}
            className="px-4 py-2 bg-orange-600 text-white rounded hover:bg-orange-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Đang sửa...' : 'Sửa dữ liệu'}
          </button>
        </div>
      )}

      {syncStatus.fullySynced && (
        <div className="mt-3 p-2 bg-green-100 border border-green-300 rounded text-green-700 text-sm">
          ✅ Dữ liệu đã được đồng bộ hoàn tất
        </div>
      )}
    </div>
  );
};

export default SyncStatus;
