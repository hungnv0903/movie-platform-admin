import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { User } from '@types';

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
}

function loadStoredUser() {
  try {
    const raw = localStorage.getItem('user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    localStorage.removeItem('user');
    return null;
  }
}

const storedUser = loadStoredUser();
const storedToken = localStorage.getItem('access_token');

const initial: AuthState = {
  user: storedUser,
  isAuthenticated: Boolean(storedUser && storedToken && storedUser?.role === 'admin'),
};

const authSlice = createSlice({
  name: 'auth',
  initialState: initial,
  reducers: {
    setUser: (s, a: PayloadAction<User>) => {
      s.user = a.payload;
      s.isAuthenticated = true;
      localStorage.setItem('user', JSON.stringify(a.payload));
    },
    logout: (s) => {
      s.user = null;
      s.isAuthenticated = false;
      localStorage.removeItem('user');
      localStorage.removeItem('access_token');
    },
  },
});

export const { setUser, logout } = authSlice.actions;
export default authSlice.reducer;
