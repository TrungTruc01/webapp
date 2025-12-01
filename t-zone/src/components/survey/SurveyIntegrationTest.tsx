import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { surveyService } from '../../services/surveyService';
import { SurveyData } from '../../types/survey';

const SurveyIntegrationTest: React.FC = () => {
  const [testResults, setTestResults] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const addTestResult = (test: string, status: 'success' | 'error', message: string, data?: any) => {
    setTestResults(prev => [...prev, {
      test,
      status,
      message,
      data,
      timestamp: new Date().toISOString()
    }]);
  };

  const runFirebaseTests = async () => {
    setIsLoading(true);
    setTestResults([]);

    const testUserId = 'test-user-' + Date.now();
    const surveyDocId = `su_${testUserId}`;
    const testSurveyData: SurveyData = {
      gender: 'male',
      age: 25,
      height_cm: 175,
      weight_kg: 70,
      bmi: 22.9,
      activity_level: 'moderate',
      diet_type: 'normal',
      eating_habits: ['cook_at_home', 'meal_prep'],
      food_allergies: 'None',
      goals: ['weight_loss', 'muscle_gain'],
      preferred_workout_days: 4,
      preferred_time: 'evening',
      survey_completed: true,
      survey_skipped: false,
      completed_at: new Date()
    };

    try {
      // Test 1: Save survey data
      addTestResult('Firebase Save', 'success', 'Starting Firebase save test...');
      await surveyService.saveSurveyData(testUserId, testSurveyData, surveyDocId);
      addTestResult('Firebase Save', 'success', 'Survey data saved to Firebase successfully');

      // Test 2: Get survey data
      addTestResult('Firebase Get', 'success', 'Starting Firebase get test...');
      const retrievedData = await surveyService.getSurveyData(testUserId, surveyDocId);
      if (retrievedData) {
        addTestResult('Firebase Get', 'success', 'Survey data retrieved from Firebase successfully', retrievedData);
      } else {
        addTestResult('Firebase Get', 'error', 'Failed to retrieve survey data from Firebase');
      }

      // Test 3: Update survey data
      addTestResult('Firebase Update', 'success', 'Starting Firebase update test...');
      await surveyService.updateSurveyData(testUserId, { age: 26, goals: ['weight_loss', 'muscle_gain', 'better_sleep'] }, surveyDocId);
      addTestResult('Firebase Update', 'success', 'Survey data updated in Firebase successfully');

      // Test 4: Mark as completed
      addTestResult('Firebase Complete', 'success', 'Starting Firebase complete test...');
      await surveyService.markSurveyCompleted(testUserId, surveyDocId);
      addTestResult('Firebase Complete', 'success', 'Survey marked as completed in Firebase');

      // Test 5: Sync to backend
      addTestResult('Backend Sync', 'success', 'Starting backend sync test...');
      await surveyService.syncToBackend(testUserId, testSurveyData);
      addTestResult('Backend Sync', 'success', 'Survey data synced to backend successfully');

    } catch (error) {
      addTestResult('Firebase Test', 'error', `Firebase test failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }

    setIsLoading(false);
  };

  const runBackendTests = async () => {
    setIsLoading(true);

    try {
      // Test backend API endpoints
      addTestResult('Backend API', 'success', 'Starting backend API tests...');

      // Test statistics endpoint
      const statsResponse = await fetch('/api/survey/admin/statistics', {
        headers: {
          'Authorization': 'Bearer test-token' // In real app, use actual Firebase token
        }
      });

      if (statsResponse.ok) {
        const statsData = await statsResponse.json();
        addTestResult('Backend API', 'success', 'Backend statistics API working', statsData);
      } else {
        addTestResult('Backend API', 'error', `Backend API failed: ${statsResponse.statusText}`);
      }

    } catch (error) {
      addTestResult('Backend Test', 'error', `Backend test failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }

    setIsLoading(false);
  };

  const clearResults = () => {
    setTestResults([]);
  };

  return (
    <div className="min-h-screen bg-gray-900 p-8">
      <div className="max-w-6xl mx-auto">
        <motion.div
          className="text-center mb-8"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <h1 className="text-4xl font-bold text-white mb-4">
            🔥 Firebase + MySQL Integration Test
          </h1>
          <p className="text-gray-400 text-lg">
            Test tích hợp Firebase và MySQL cho hệ thống khảo sát
          </p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Test Controls */}
          <motion.div
            className="bg-gray-800 rounded-xl p-6 border border-gray-700"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            <h2 className="text-2xl font-semibold text-white mb-6">
              Test Controls
            </h2>
            
            <div className="space-y-4">
              <button
                onClick={runFirebaseTests}
                disabled={isLoading}
                className="w-full bg-mint-500 hover:bg-mint-600 disabled:bg-gray-600 text-white font-medium py-3 px-6 rounded-lg transition-colors"
              >
                {isLoading ? 'Testing...' : 'Test Firebase Integration'}
              </button>
              
              <button
                onClick={runBackendTests}
                disabled={isLoading}
                className="w-full bg-blue-500 hover:bg-blue-600 disabled:bg-gray-600 text-white font-medium py-3 px-6 rounded-lg transition-colors"
              >
                {isLoading ? 'Testing...' : 'Test Backend API'}
              </button>
              
              <button
                onClick={clearResults}
                className="w-full bg-gray-600 hover:bg-gray-700 text-white font-medium py-3 px-6 rounded-lg transition-colors"
              >
                Clear Results
              </button>
            </div>

            <div className="mt-6 p-4 bg-blue-900/20 border border-blue-500/30 rounded-lg">
              <h3 className="text-lg font-semibold text-blue-400 mb-2">
                📋 Test Checklist
              </h3>
              <ul className="text-sm text-blue-300 space-y-1">
                <li>✅ Firebase connection</li>
                <li>✅ Save survey data</li>
                <li>✅ Retrieve survey data</li>
                <li>✅ Update survey data</li>
                <li>✅ Mark as completed</li>
                <li>✅ Backend sync</li>
                <li>✅ API endpoints</li>
              </ul>
            </div>
          </motion.div>

          {/* Test Results */}
          <motion.div
            className="bg-gray-800 rounded-xl p-6 border border-gray-700"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            <h2 className="text-2xl font-semibold text-white mb-6">
              Test Results
            </h2>
            
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {testResults.length === 0 ? (
                <div className="text-gray-400 text-center py-8">
                  No test results yet. Run a test to see results.
                </div>
              ) : (
                testResults.map((result, index) => (
                  <motion.div
                    key={index}
                    className={`p-3 rounded-lg border ${
                      result.status === 'success' 
                        ? 'bg-green-900/20 border-green-500/30' 
                        : 'bg-red-900/20 border-red-500/30'
                    }`}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: index * 0.1 }}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className={`font-medium ${
                        result.status === 'success' ? 'text-green-400' : 'text-red-400'
                      }`}>
                        {result.status === 'success' ? '✅' : '❌'} {result.test}
                      </span>
                      <span className="text-xs text-gray-400">
                        {new Date(result.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                    <p className="text-sm text-gray-300">{result.message}</p>
                    {result.data && (
                      <details className="mt-2">
                        <summary className="text-xs text-gray-400 cursor-pointer">
                          View Data
                        </summary>
                        <pre className="text-xs text-gray-400 mt-1 bg-gray-900 p-2 rounded overflow-x-auto">
                          {JSON.stringify(result.data, null, 2)}
                        </pre>
                      </details>
                    )}
                  </motion.div>
                ))
              )}
            </div>
          </motion.div>
        </div>

        {/* Integration Status */}
        <motion.div
          className="mt-8 bg-gradient-to-r from-mint-900/20 to-blue-900/20 border border-mint-500/30 rounded-xl p-6"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
        >
          <h3 className="text-xl font-semibold text-mint-400 mb-4">
            🔗 Integration Status
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center">
              <div className="text-2xl mb-2">🔥</div>
              <div className="text-sm text-gray-300">Firebase</div>
              <div className="text-xs text-gray-400">Primary Storage</div>
            </div>
            <div className="text-center">
              <div className="text-2xl mb-2">🔄</div>
              <div className="text-sm text-gray-300">Sync API</div>
              <div className="text-xs text-gray-400">Real-time Sync</div>
            </div>
            <div className="text-center">
              <div className="text-2xl mb-2">🗄️</div>
              <div className="text-sm text-gray-300">MySQL</div>
              <div className="text-xs text-gray-400">Secondary Storage</div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default SurveyIntegrationTest;
