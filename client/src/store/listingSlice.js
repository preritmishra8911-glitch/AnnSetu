import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api, { errMsg } from '../api';

export const fetchListings = createAsyncThunk('listings/fetch', async (params, { rejectWithValue }) => {
  try {
    return (await api.get('/listings', { params })).data.listings;
  } catch (e) {
    return rejectWithValue(errMsg(e));
  }
});

const slice = createSlice({
  name: 'listings',
  initialState: { items: [], loading: false, error: null },
  reducers: {
    // live update pushed from the server (someone reserved portions, listing cancelled...)
    listingChanged(state, a) {
      const l = a.payload;
      const live = ['available', 'partially_reserved'].includes(l.status) && l.availableQuantity > 0;
      const i = state.items.findIndex((x) => x._id === l._id);
      if (i >= 0) {
        if (live) state.items[i] = { ...state.items[i], ...l, org: state.items[i].org };
        else state.items.splice(i, 1);
      }
    },
  },
  extraReducers: (b) => {
    b.addCase(fetchListings.pending, (s) => { s.loading = true; s.error = null; });
    b.addCase(fetchListings.fulfilled, (s, a) => { s.loading = false; s.items = a.payload; });
    b.addCase(fetchListings.rejected, (s, a) => { s.loading = false; s.error = a.payload; });
  },
});

export const { listingChanged } = slice.actions;
export default slice.reducer;
