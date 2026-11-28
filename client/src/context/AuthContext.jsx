
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState
} from 'react';

import {
  api,
  clearToken,
  getToken,
  setToken
} from '../api/client';

const AuthCtx = createContext(null);

export const useAuth = () => useContext(AuthCtx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [dashboard, setDashboard] = useState(null);
  const [booting, setBooting] = useState(true);

  // Restore the session when the application starts
  useEffect(() => {
    let active = true;

    const restoreSession = async () => {
      const token = getToken();

      if (!token) {
        if (active) setBooting(false);
        return;
      }

      try {
        const data = await api.get('/auth/me');

        if (!data?.user || !data?.dashboard) {
          throw new Error('Invalid authentication response');
        }

        if (active) {
          setUser(data.user);
          setDashboard(data.dashboard);
        }
      } catch (error) {
        clearToken();

        if (active) {
          setUser(null);
          setDashboard(null);
        }
      } finally {
        if (active) {
          setBooting(false);
        }
      }
    };

    restoreSession();

    return () => {
      active = false;
    };
  }, []);

  // Handle expired or invalid authentication
  useEffect(() => {
    const handleAuthExpired = () => {
      clearToken();
      setUser(null);
      setDashboard(null);
    };

<<<<<<< HEAD
    window.addEventListener(
      'auth:expired',
      handleAuthExpired
    );
=======
  const login = useCallback(async (email, password, organizationCode, remember = true) => {
    const data = await api.post('/auth/login', { body: { email, password, organizationCode } })
    setToken(data.token, remember)
    setUser(data.user)
    return data.user
  }, [])
>>>>>>> d7548f2 (DONE PROPER SIGN IN & FIXED ALL SUPER ADMIN ISSUES)

    return () => {
      window.removeEventListener(
        'auth:expired',
        handleAuthExpired
      );
    };
  }, []);

  // Login
  const login = useCallback(
    async (email, password, organizationCode = '') => {
      const cleanEmail = String(email || '')
        .trim()
        .toLowerCase();

      const cleanPassword = String(password || '');

      const cleanOrganizationCode = String(
        organizationCode || ''
      ).trim();

      if (!cleanEmail || !cleanPassword) {
        throw new Error('Email and password are required');
      }

      const data = await api.post('/auth/login', {
        body: {
          email: cleanEmail,
          password: cleanPassword,
          organizationCode: cleanOrganizationCode
        }
      });

      // Validate the backend response before saving the session
      if (
        !data?.success ||
        !data?.token ||
        !data?.user ||
        !data?.dashboard
      ) {
        throw new Error('Invalid login response from server');
      }

      // Save token and update authentication state
      setToken(data.token);
      setUser(data.user);
      setDashboard(data.dashboard);

      return data;
    },
    []
  );

  // Logout
  const logout = useCallback(() => {
    clearToken();
    setUser(null);
    setDashboard(null);
  }, []);

  return (
    <AuthCtx.Provider
      value={{
        user,
        dashboard,
        booting,
        login,
        logout
      }}
    >
      {children}
    </AuthCtx.Provider>
  );
}
