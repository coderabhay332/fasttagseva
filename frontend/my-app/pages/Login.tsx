import React, { useState } from 'react';
import { CarFront } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../stores';
import { loginThunk } from '../stores/slices/authSlice';
import { Navigate, useLocation } from 'react-router-dom';
import Card, { CardBody, CardHeader } from '../components/ui/Card';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';

export default function Login() {
	const dispatch = useAppDispatch();
	const auth = useAppSelector(s => s.auth);
	const [phone, setPhone] = useState('');
	const [password, setPassword] = useState('');
	const location = useLocation();
	const from = (location.state as any)?.from?.pathname || '/onboarding';

	if (auth.accessToken) {
		return <Navigate to={from} replace />;
	}

	const onSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		// Dispatch login. On success the auth slice sets `accessToken` in the store
		// synchronously, which re-renders this component; the `auth.accessToken`
		// guard above then performs the redirect declaratively once the store is
		// consistent for every subscriber (Navbar, route guards, etc.).
		// We intentionally do NOT call navigate() imperatively here: doing so can
		// race the store update and make the destination render while selectors
		// still read a stale `accessToken`, which looked like "logged out, then
		// logged in on the next action".
		await dispatch(loginThunk({ phone: phone.trim(), password }));
	};

	return (
		<div className="min-h-screen flex items-center justify-center bg-amber-50 px-4">
			<div className="w-full max-w-md">
				{/* Welcome Header */}
				<div className="text-center mb-8">
					<div className="w-16 h-16 bg-yellow-400 border-2 border-slate-900 rounded-2xl mx-auto mb-4 flex items-center justify-center brand-shadow-md">
						<CarFront className="h-8 w-8 text-slate-900" strokeWidth={2.5} />
					</div>
					<h1 className="font-display text-3xl font-extrabold text-slate-900 mb-2">Welcome Back</h1>
					<p className="text-slate-600">Sign in to your <span className="font-bold">Tag<span className="text-blue-600">Seva</span></span> account</p>
				</div>

				<Card>
					<CardHeader className="text-center">
						Login to Continue
					</CardHeader>
					<CardBody>
						<form onSubmit={onSubmit} className="space-y-6">
							<Input 
								label="Mobile Number"
								placeholder="Enter your 10-digit mobile number" 
								type="tel" 
								inputMode="numeric"
								pattern="\d{10}"
								title="Enter a 10-digit mobile number"
								value={phone} 
								onChange={e => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
								icon={
									<svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
										<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
									</svg>
								}
								required
							/>
							<Input 
								label="Password"
								placeholder="Enter your password" 
								type="password" 
								value={password} 
								onChange={e => setPassword(e.target.value)}
								icon={
									<svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
										<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
									</svg>
								}
								required
							/>
							<div className="flex justify-end -mt-2">
								<a href="/forgot-password" className="text-sm text-gray-700 hover:underline">Forgot password?</a>
							</div>
							
							<Button 
								className="w-full" 
								loading={auth.loading}
								type="submit"
							>
								Sign In
							</Button>

							{auth.error && (
								<div className="text-center">
									<p className="text-red-600 text-sm bg-red-50 border border-red-200 rounded-lg p-3">
										{auth.error}
									</p>
								</div>
							)}
						</form>
					</CardBody>
				</Card>

				<div className="text-center mt-6">
					<p className="text-gray-500 text-sm">
						Don't have an account? <a href="/register" className="text-blue-600 font-bold hover:underline">Sign up</a>
					</p>
				</div>
			</div>
		</div>
	);
}