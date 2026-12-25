import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import api from '../../services/api';
import { disconnectSocket } from '../../services/socket';
import { isTokenExpired } from '../../services/token';

interface AuthState {
	accessToken: string | null;
	user: { id: string; email?: string; role: 'USER' | 'ADMIN'; name?: string; phone?: string } | null;
	loading: boolean;
	error: string | null;
	success: string | null;
}

const initialState: AuthState = (() => {
	try {
		const stored = localStorage.getItem('auth');
		if (stored) {
			const parsed = JSON.parse(stored) as Partial<AuthState>;
			// A persisted access token may have expired since it was written
			// (access tokens live 1 day). Rehydrating a stale token would make
			// route guards treat the user as logged in and then fire API calls
			// the backend rejects with "Invalid token". Drop it so the user is
			// prompted to log in again instead.
			if (parsed.accessToken && isTokenExpired(parsed.accessToken)) {
				localStorage.removeItem('auth');
				return { accessToken: null, user: null, loading: false, error: null, success: null };
			}
			return { ...parsed, loading: false, error: null } as AuthState;
		}
	} catch {}
	return { accessToken: null, user: null, loading: false, error: null, success: null };
})();

export const loginThunk = createAsyncThunk(
	'auth/login',
	async (payload: { phone: string; password: string }, { rejectWithValue }) => {
		try {
			const res = await api.post('/users/login', payload);
			// Assuming backend sets response structure: { data: { accessToken, refreshToken, user } }
			return res.data?.data ?? res.data;
		} catch (err: any) {
			return rejectWithValue(err?.message || 'Login failed');
		}
	}
);

export const signupThunk = createAsyncThunk(
	'auth/signup',
	async (payload: { name: string; phone: string; email?: string; password: string; confirmPassword: string }, { rejectWithValue }) => {
		try {
			const res = await api.post('/users/create', payload);
			return res.data?.data ?? res.data;
		} catch (err: any) {
			return rejectWithValue(err?.message || 'Signup failed');
		}
	}
);

export const logoutThunk = createAsyncThunk('auth/logout', async () => {
	// Close the real-time transaction socket so it is recreated with a fresh
	// token on the next login.
	disconnectSocket();
	localStorage.removeItem('auth');
});

// Normalize the backend user object into the shape the UI expects.
// Backend uses `_id` and includes `password`; the store wants `id` and no secrets.
const normalizeUser = (raw: any): AuthState['user'] => {
	if (!raw || typeof raw !== 'object') return null;
	const { password, _id, id, __v, refreshToken, ...rest } = raw;
	const userId = id || _id;
	if (!userId) return null;
	return { id: String(userId), ...rest } as AuthState['user'];
};

const authSlice = createSlice({
	name: 'auth',
	initialState,
	reducers: {
		setAuth(state, action: PayloadAction<{ accessToken: string; user: AuthState['user'] }>) {
			state.accessToken = action.payload.accessToken;
			state.user = action.payload.user;
			localStorage.setItem('auth', JSON.stringify({ accessToken: state.accessToken, user: state.user }));
		},
		clearSuccess(state) {
			state.success = null;
		},
		clearError(state) {
			state.error = null;
		},
	},
	extraReducers: (builder) => {
		builder
			.addCase(loginThunk.pending, (state) => {
				state.loading = true;
				state.error = null;
			})
			.addCase(loginThunk.fulfilled, (state, action: PayloadAction<any>) => {
				state.loading = false;
				// Backend returns { accessToken, refreshToken, user }
				// (older/alt shape: { tokens: { accessToken } }) — support both.
				const payload = action.payload || {};
				const tokens = payload.tokens || payload;
				const accessToken = tokens.accessToken || tokens.token || null;
				const user = normalizeUser(payload.user);
				state.accessToken = accessToken;
				state.user = user;
				state.error = accessToken ? null : 'Login failed: no token returned';
				localStorage.setItem('auth', JSON.stringify({ accessToken, user }));
			})
			.addCase(loginThunk.rejected, (state, action: any) => {
				state.loading = false;
				state.error = action.payload || 'Login failed';
			})
			.addCase(signupThunk.pending, (state) => {
				state.loading = true;
				state.error = null;
				state.success = null;
			})
			.addCase(signupThunk.fulfilled, (state, action: PayloadAction<any>) => {
				state.loading = false;
				state.success = 'Registration successful! Welcome to FASTagSeva!';
				// Backend `create` may return just the user (no tokens) or
				// { accessToken, refreshToken, user }. Support both.
				const payload = action.payload || {};
				const tokens = payload.tokens || payload;
				const accessToken = tokens.accessToken || tokens.token || null;
				const user = normalizeUser(payload.user ?? payload);
				state.accessToken = accessToken;
				state.user = user;
				localStorage.setItem('auth', JSON.stringify({ accessToken, user }));
			})
			.addCase(signupThunk.rejected, (state, action: any) => {
				state.loading = false;
				state.error = action.payload || 'Signup failed';
			})
			.addCase(logoutThunk.fulfilled, (state) => {
				state.accessToken = null;
				state.user = null;
				state.loading = false;
				state.error = null;
			});
	},
});

export const { setAuth, clearSuccess, clearError } = authSlice.actions;
export default authSlice.reducer;


