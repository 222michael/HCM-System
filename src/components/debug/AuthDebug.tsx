import React from 'react';
import { useAuth } from '../../contexts/AuthContext';

export const AuthDebug: React.FC = () => {
  const { currentUser, userProfile, loading } = useAuth();

  return (
    <div className="p-6 bg-white rounded-lg shadow-md m-4">
      <h2 className="text-xl font-bold mb-4">Authentication Debug Info</h2>
      
      <div className="space-y-3">
        <div>
          <strong>Loading:</strong> {loading ? 'Yes' : 'No'}
        </div>
        
        <div>
          <strong>Current User:</strong> 
          {currentUser ? (
            <pre className="bg-gray-100 p-2 mt-1 rounded text-sm">
              {JSON.stringify({
                uid: currentUser.uid,
                email: currentUser.email,
                emailVerified: currentUser.emailVerified
              }, null, 2)}
            </pre>
          ) : (
            <span className="text-red-500">No user logged in</span>
          )}
        </div>
        
        <div>
          <strong>User Profile:</strong>
          {userProfile ? (
            <pre className="bg-gray-100 p-2 mt-1 rounded text-sm">
              {JSON.stringify(userProfile, null, 2)}
            </pre>
          ) : (
            <span className="text-red-500">No user profile loaded</span>
          )}
        </div>
      </div>
    </div>
  );
};