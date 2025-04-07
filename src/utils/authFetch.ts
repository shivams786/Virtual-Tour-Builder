/**
 * Utility for making authenticated API requests with automatic token refresh
 */

// Replace with your actual API URL
const API_URL = "https://your-backend-api.com";

// Function to get access token from localStorage
const getAccessToken = (): string | null => {
  return localStorage.getItem('accessToken');
};

// Function to get refresh token from localStorage
const getRefreshToken = (): string | null => {
  return localStorage.getItem('refreshToken');
};

// Function to refresh the token
const refreshToken = async (): Promise<boolean> => {
  const refreshToken = getRefreshToken();
  
  if (!refreshToken) {
    return false;
  }

  try {
    const response = await fetch(`${API_URL}/auth/refresh`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ refreshToken }),
    });

    if (response.ok) {
      const data = await response.json();
      
      // Store new tokens
      localStorage.setItem('accessToken', data.accessToken);
      localStorage.setItem('refreshToken', data.refreshToken);
      
      // Update user info if provided
      if (data.user) {
        localStorage.setItem('tourUser', JSON.stringify(data.user));
      }
      
      return true;
    }
    return false;
  } catch (error) {
    console.error('Error refreshing token:', error);
    return false;
  }
};

/**
 * Make an authenticated fetch request with token refresh capability
 */
export const authFetch = async (
  url: string,
  options: RequestInit = {}
): Promise<Response> => {
  // Get the current access token
  const accessToken = getAccessToken();
  
  // Prepare headers with the access token
  const headers = {
    ...options.headers,
    'Authorization': `Bearer ${accessToken}`,
  };

  // Make the request
  let response = await fetch(url, { ...options, headers });
  
  // If unauthorized, try to refresh the token and retry
  if (response.status === 401) {
    const refreshed = await refreshToken();
    
    if (refreshed) {
      // Get the new access token and retry the request
      const newAccessToken = getAccessToken();
      const newHeaders = {
        ...options.headers,
        'Authorization': `Bearer ${newAccessToken}`,
      };
      
      return fetch(url, { ...options, headers: newHeaders });
    } else {
      // If refresh failed, clear tokens and let the caller handle it
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      localStorage.removeItem('tourUser');
    }
  }
  
  return response;
};

/**
 * Example usage:
 * 
 * // GET request
 * const userData = await authFetch(`${API_URL}/user/profile`).then(res => res.json());
 * 
 * // POST request
 * const result = await authFetch(`${API_URL}/tours`, {
 *   method: 'POST',
 *   headers: {
 *     'Content-Type': 'application/json'
 *   },
 *   body: JSON.stringify({ name: 'New Tour', description: 'Tour description' })
 * }).then(res => res.json());
 */
