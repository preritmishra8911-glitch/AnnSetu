import { configureStore } from '@reduxjs/toolkit';
import auth from './authSlice';
import notifications from './notifSlice';
import listings from './listingSlice';

export default configureStore({ reducer: { auth, notifications, listings } });
