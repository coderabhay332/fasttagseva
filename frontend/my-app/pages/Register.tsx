import React, { useState } from 'react';
import { CarFront } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../stores';
import { signupThunk } from '../stores/slices/authSlice';
import { Navigate, useLocation } from 'react-router-dom';
import Card, { CardBody, CardHeader } from '../components/ui/Card';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';

interface FormData {
	name: string;
	phone: string;
	email: string;
	password: string;
	confirmPassword: string;
}

interface FormErrors {
	name?: string;
	email?: string;
	phone?: string;
	password?: string;
	confirmPassword?: string;
}

export default function Register() {
	const dispatch = useAppDispatch();
	const auth = useAppSelector(s => s.auth);
	const location = useLocation();
	// A visitor coming from the public /apply page is sent back to onboarding;
	// everyone else lands on "/", which routes to their dashboard.
	const from = (location.state as any)?.from?.pathname || '/';

	const [formData, setFormData] = useState<FormData>({
		name: '',
		phone: '',
		email: '',
		password: '',
		confirmPassword: ''
	});

	const [formErrors, setFormErrors] = useState<FormErrors>({});
	const [showPassword, setShowPassword] = useState(false);
	const [showConfirmPassword, setShowConfirmPassword] = useState(false);

	if (auth.accessToken) {
		return <Navigate to={from} replace />;
	}

	const validateForm = (): boolean => {
		const errors: FormErrors = {};

		// Name validation
		if (!formData.name.trim()) {
			errors.name = 'Name is required';
		} else if (typeof formData.name !== 'string') {
			errors.name = 'Name must be a string';
		}

		// Mobile number is the login ID
		if (!formData.phone.trim()) {
			errors.phone = 'Mobile number is required';
		} else if (!/^\d{10}$/.test(formData.phone.trim())) {
			errors.phone = 'Mobile number must be 10 digits';
		}

		// Email is optional, but must be valid when given
		if (formData.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
			errors.email = 'Email must be valid';
		}

		// Password validation
		if (!formData.password) {
			errors.password = 'Password is required';
		} else if (typeof formData.password !== 'string') {
			errors.password = 'Password must be a string';
		} else if (formData.password.length < 6) {
			errors.password = 'Password must be at least 6 characters';
		}

		// Confirm password validation
		if (formData.password !== formData.confirmPassword) {
			errors.confirmPassword = 'Password confirmation does not match password';
		}

		setFormErrors(errors);
		return Object.keys(errors).length === 0;
	};

	const handleInputChange = (field: keyof FormData, value: string) => {
		setFormData(prev => ({ ...prev, [field]: value }));
		// Clear error when user starts typing
		if (formErrors[field]) {
			setFormErrors(prev => ({ ...prev, [field]: undefined }));
		}
	};

	const onSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		
		if (!validateForm()) {
			return;
		}

		// The backend signs the new user in and returns tokens. Once the store
		// holds the access token, the `auth.accessToken` guard above redirects
		// declaratively (same pattern as Login), so no manual navigate() here.
		await dispatch(signupThunk({
			name: formData.name.trim(),
			phone: formData.phone.trim(),
			email: formData.email.trim() || undefined,
			password: formData.password,
			confirmPassword: formData.confirmPassword,
		}));
	};

	return (
		<div className="min-h-screen flex items-center justify-center bg-amber-50 px-4 py-8">
			<div className="w-full max-w-md">
				{/* Welcome Header */}
				<div className="text-center mb-8">
					<div className="w-16 h-16 bg-yellow-400 border-2 border-slate-900 rounded-2xl mx-auto mb-4 flex items-center justify-center brand-shadow-md">
						<CarFront className="h-8 w-8 text-slate-900" strokeWidth={2.5} />
					</div>
					<h1 className="font-display text-3xl font-extrabold text-slate-900 mb-2">Create Account</h1>
					<p className="text-slate-600">Join <span className="font-bold">Tag<span className="text-blue-600">Seva</span></span> and get started with your applications</p>
				</div>

				<Card>
					<CardHeader className="text-center">
						Sign Up to Continue
					</CardHeader>
					
					{/* Success Message */}
					{auth.success && (
						<div className="mx-6 mb-6 bg-green-50 border border-green-200 rounded-xl p-4">
							<div className="flex items-center space-x-3">
								<svg className="w-6 h-6 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
									<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
								</svg>
								<span className="text-green-800 font-medium">{auth.success}</span>
							</div>
						</div>
					)}
					
					<CardBody>
						<form onSubmit={onSubmit} className="space-y-6">
							<Input 
								label="Full Name"
								placeholder="Enter your full name" 
								type="text" 
								value={formData.name} 
								onChange={e => handleInputChange('name', e.target.value)}
								error={formErrors.name}
								icon={
									<svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
										<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
									</svg>
								}
								required
							/>
							
							<Input 
								label="Mobile Number"
								placeholder="Enter 10-digit mobile number" 
								type="tel" 
								inputMode="numeric"
								value={formData.phone} 
								onChange={e => handleInputChange('phone', e.target.value.replace(/\D/g, '').slice(0, 10))}
								error={formErrors.phone}
								icon={
									<svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
										<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
									</svg>
								}
								required
							/>

							<Input 
								label="Email Address (optional)"
								placeholder="Enter your email" 
								type="email" 
								value={formData.email} 
								onChange={e => handleInputChange('email', e.target.value)}
								error={formErrors.email}
								icon={
									<svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
										<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
									</svg>
								}
							/>
							
							<Input 
								label="Password"
								placeholder="Create a password" 
								type={showPassword ? "text" : "password"}
								value={formData.password} 
								onChange={e => handleInputChange('password', e.target.value)}
								error={formErrors.password}
								icon={
									<svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
										<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
									</svg>
								}
								required
								rightIcon={
									<button
										type="button"
										onClick={() => setShowPassword(!showPassword)}
										className="text-gray-400 hover:text-gray-600 transition-colors"
									>
										{showPassword ? (
											<svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
												<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.878 9.878L3 3m6.878 6.878L21 21" />
											</svg>
										) : (
											<svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
												<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
												<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
											</svg>
										)}
									</button>
								}
							/>
							
							<Input 
								label="Confirm Password"
								placeholder="Confirm your password" 
								type={showConfirmPassword ? "text" : "password"}
								value={formData.confirmPassword} 
								onChange={e => handleInputChange('confirmPassword', e.target.value)}
								error={formErrors.confirmPassword}
								icon={
									<svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
										<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
									</svg>
								}
								required
								rightIcon={
									<button
										type="button"
										onClick={() => setShowConfirmPassword(!showConfirmPassword)}
										className="text-gray-400 hover:text-gray-600 transition-colors"
									>
										{showConfirmPassword ? (
											<svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
												<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.878 9.878L3 3m6.878 6.878L21 21" />
											</svg>
										) : (
											<svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
												<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
												<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
											</svg>
										)}
									</button>
								}
							/>
							
							<Button 
								className="w-full" 
								loading={auth.loading}
								type="submit"
							>
								Create Account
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
						Already have an account? <a href="/login" className="text-blue-600 font-bold hover:underline">Sign in</a>
					</p>
				</div>

				{/* Password Requirements */}
				<div className="mt-6 bg-blue-50 border border-blue-200 rounded-xl p-4">
					<h4 className="text-sm font-medium text-blue-900 mb-2">Password Requirements</h4>
					<ul className="text-xs text-blue-800 space-y-1">
						<li>• At least 6 characters long</li>
						<li>• Must be a valid string</li>
						<li>• Confirm password must match</li>
					</ul>
				</div>
			</div>
		</div>
	);
}
