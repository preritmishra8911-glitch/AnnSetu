import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../api';

export const fetchNotifications = createAsyncThunk('notif/fetch', async () => (await api.get('/notifications')).data);
export const markAllRead = createAsyncThunk('notif/readAll', async () => { await api.patch('/notifications/read-all'); });

const slice = createSlice({
  name: 'notifications',
  initialState: { items: [], unread: 0 },
  reducers: {
    addNotification(state, a) {
      state.items.unshift(a.payload);
      state.unread += 1;
    },
  },
  extraReducers: (b) => {
    b.addCase(fetchNotifications.fulfilled, (s, a) => { s.items = a.payload.notifications; s.unread = a.payload.unread; });
    b.addCase(markAllRead.fulfilled, (s) => { s.unread = 0; s.items.forEach((n) => (n.read = true)); });
  },
});

export const { addNotification } = slice.actions;
export default slice.reducer;
