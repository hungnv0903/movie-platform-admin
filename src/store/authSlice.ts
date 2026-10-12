import { createSlice, PayloadAction } from '@reduxjs/toolkit';
interface AuthState { user: any; isAuthenticated: boolean; }
const initial: AuthState = { user: null, isAuthenticated: !!localStorage.getItem('user') };
const authSlice = createSlice({
  name: 'auth', initialState: initial,
  reducers: {
    setUser: (s, a: PayloadAction<any>) => { s.user = a.payload; s.isAuthenticated = true; localStorage.setItem('user', JSON.stringify(a.payload)); },
    logout: (s) => { s.user = null; s.isAuthenticated = false; localStorage.removeItem('user'); },
  },
});
export const { setUser, logout } = authSlice.actions;
export default authSlice.reducer;
