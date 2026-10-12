import { createSlice } from '@reduxjs/toolkit';
export default createSlice({ name: 'auth', initialState: { user: null, isAuth: false },
  reducers: { setUser: (s,a)=>{s.user=a.payload;s.isAuth=true;},
  logout: s=>{s.user=null;s.isAuth=false;} } }).reducer;
