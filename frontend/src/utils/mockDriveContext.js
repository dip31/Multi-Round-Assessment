/**
 * Utility functions for detecting and managing Mock Drive context
 * in assessment components (Aptitude, Coding, Interview)
 */

/**
 * Check if the current session is part of a mock drive
 * @param {Object} sessionData - Session data from the backend
 * @returns {boolean} True if this is a mock drive session
 */
export function isMockDriveSession(sessionData) {
    if (!sessionData) return false;
    
    // Check if context mode is mock_drive
    if (sessionData.context?.mode === 'mock_drive') return true;
    if (sessionData.mode === 'mock_drive') return true;
    
    // Check if mock_drive_id exists
    if (sessionData.mock_drive_id) return true;
    if (sessionData.context?.mock_drive_id) return true;
    
    return false;
}

/**
 * Get the mock drive ID from session data
 * @param {Object} sessionData - Session data from the backend
 * @returns {number|null} Mock drive ID or null
 */
export function getMockDriveId(sessionData) {
    if (!sessionData) return null;
    
    return sessionData.mock_drive_id || 
           sessionData.context?.mock_drive_id || 
           null;
}

/**
 * Get the redirect URL after completing a round in mock drive mode
 * @param {number} driveId - Mock drive ID
 * @returns {string} URL to navigate to
 */
export function getMockDriveCompletionUrl(driveId) {
    return `/mock-drive/${driveId}/inter-round`;
}

/**
 * Check if current URL context indicates mock drive
 * Useful for components that don't have session data yet
 */
export function isInMockDriveContext() {
    const path = window.location.pathname;
    return path.includes('/mock-drive/');
}
