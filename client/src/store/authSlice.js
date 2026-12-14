import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api, { errMsg } from '../api';

const save = (token) => localStorage.setItem('annsetu_token', token);

const call = (name, url) =>
  createAsyncThunk(`auth/${name}`, async (body, { rejectWithValue }) => {
    try {
      const { data } = await api.post(url, body);
      save(data.token);
      return data;
    } catch (e) {
      return rejectWithValue(errMsg(e));
    }
  });

export const login = call('login', '/auth/login');
export const register = call('register', '/auth/register');

export const loadMe = createAsyncThunk('auth/me', async (_, { rejectWithValue }) => {
  try {
    const { data } = await api.get('/auth/me');
    return data.user;
  } catch (e) {
    return rejectWithValue(errMsg(e));
  }
});

const slice = createSlice({
  name: 'auth',
  initialState: { user: null, token: localStorage.getItem('annsetu_token'), loading: false, error: null, checked: false },
  reducers: {
    logout(state) {
      localStorage.removeItem('annsetu_token');
      state.user = null;
      state.token = null;
    },
    setUser(state, action) {
      state.user = action.payload;
    },
  },
  extraReducers: (b) => {
    [login, register].forEach((t) => {
      b.addCase(t.pending, (s) => { s.loading = true; s.error = null; });
      b.addCase(t.fulfilled, (s, a) => { s.loading = false; s.user = a.payload.user; s.token = a.payload.token; s.checked = true; });
      b.addCase(t.rejected, (s, a) => { s.loading = false; s.error = a.payload; });
    });
    b.addCase(loadMe.fulfilled, (s, a) => { s.user = a.payload; s.checked = true; });
    b.addCase(loadMe.rejected, (s) => {
      localStorage.removeItem('annsetu_token');
      s.token = null; s.user = null; s.checked = true;
    });
  },
});

export const { logout, setUser } = slice.actions;
export default slice.reducer;
