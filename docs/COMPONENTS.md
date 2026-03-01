# Frontend Components Documentation

## Overview

The React frontend uses modern hooks, context API, and Tailwind CSS for a responsive, accessible authentication system.

## Pages

### Login Page (`/login`)

**File:** `client/src/pages/Login.js`

A secure login form with social authentication options and password reset functionality.

**Features:**
- Email/password authentication
- "Remember me" checkbox for extended sessions
- Social login buttons (Google, GitHub, Twitter)
- Forgot password link
- Real-time form validation
- Loading states and error handling
- Responsive design with glassmorphism effects

**Props:** None (uses React Router for navigation)

**State Management:**
- Form data with `react-hook-form`
- Loading states for API calls
- Error messages from authentication attempts

**Example Usage:**
```jsx
// Automatically rendered by React Router
<Route path="/login" element={<Login />} />
```

**Accessibility Features:**
- ARIA labels for form inputs
- Keyboard navigation support
- Screen reader friendly error messages
- Focus management

---

### Register Page (`/register`)

**File:** `client/src/pages/Register.js`

Complete user registration with password strength validation and terms acceptance.

**Features:**
- Full name, email, password, confirm password fields
- Real-time password strength meter
- Terms and conditions checkbox
- Form validation with detailed error messages
- Responsive design
- Loading spinner during registration

**Props:** None

**State Management:**
- Form validation with `react-hook-form`
- Password strength calculation
- Registration loading state
- Success/error message handling

**Example Usage:**
```jsx
<Route path="/register" element={<Register />} />
```

**Password Requirements:**
- Minimum 8 characters
- At least 1 uppercase letter
- At least 1 number
- At least 1 special character

---

### Dashboard Page (`/dashboard`)

**File:** `client/src/pages/Dashboard.js`

Protected user profile page displaying account information and logout functionality.

**Features:**
- User profile display (name, email, verification status)
- Account creation date
- Logout button
- Welcome message
- Responsive card layout

**Props:** None (uses AuthContext for user data)

**Protection:** Wrapped with `ProtectedRoute` component

**Example Usage:**
```jsx
<Route path="/dashboard" element={
  <ProtectedRoute>
    <Dashboard />
  </ProtectedRoute>
} />
```

---

### Forgot Password Page (`/forgot-password`)

**File:** `client/src/pages/ForgotPassword.js`

Email-based password reset request form.

**Features:**
- Email input with validation
- Rate limiting awareness (3 requests per hour)
- Success message with instructions
- Link back to login page
- Loading state during API call

**Props:** None

**Example Usage:**
```jsx
<Route path="/forgot-password" element={<ForgotPassword />} />
```

---

### Reset Password Page (`/reset-password`)

**File:** `client/src/pages/ResetPassword.js`

Secure password reset form using token from email link.

**Features:**
- Token validation from URL parameters
- New password and confirmation fields
- Password strength validation
- Token expiration handling
- Success redirect to login

**Props:** None (reads token from URL params)

**Example Usage:**
```jsx
<Route path="/reset-password" element={<ResetPassword />} />
```

---

### Email Verification Page (`/verify-email`)

**File:** `client/src/pages/VerifyEmail.js`

Email verification confirmation page.

**Features:**
- Automatic token verification on page load
- Success/error message display
- Redirect to login after successful verification
- Loading spinner during verification

**Props:** None (reads token from URL params)

**Example Usage:**
```jsx
<Route path="/verify-email" element={<VerifyEmail />} />
```

## Components

### ProtectedRoute Component

**File:** `client/src/components/ProtectedRoute.js`

Higher-order component that protects routes requiring authentication.

**Features:**
- Checks authentication status from AuthContext
- Redirects to login if not authenticated
- Preserves intended destination for post-login redirect
- Loading state while checking authentication

**Props:**
- `children` - Components to render if authenticated

**Example Usage:**
```jsx
<ProtectedRoute>
  <Dashboard />
</ProtectedRoute>
```

**Implementation:**
```jsx
const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();
  
  if (loading) return <LoadingSpinner />;
  
  return user ? children : <Navigate to="/login" replace />;
};
```

---

### LoadingSpinner Component

**File:** `client/src/components/LoadingSpinner.js`

Reusable loading indicator with smooth animations.

**Features:**
- CSS-based spinning animation
- Consistent styling across the app
- Accessible with proper ARIA attributes
- Tailwind CSS styling

**Props:** None

**Example Usage:**
```jsx
{loading && <LoadingSpinner />}
```

**Implementation:**
```jsx
const LoadingSpinner = () => (
  <div className="flex justify-center items-center p-4">
    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" 
         role="status" 
         aria-label="Loading">
    </div>
  </div>
);
```

---

### PasswordStrengthMeter Component

**File:** `client/src/components/PasswordStrengthMeter.js`

Real-time password strength indicator with visual feedback.

**Features:**
- Real-time strength calculation
- Color-coded strength levels (weak, fair, good, strong)
- Detailed requirements checklist
- Smooth animations and transitions
- Accessible color scheme

**Props:**
- `password` (string) - Password to analyze

**Example Usage:**
```jsx
<PasswordStrengthMeter password={watchPassword} />
```

**Strength Levels:**
- **Weak** (0-25%): Red, basic requirements not met
- **Fair** (26-50%): Orange, some requirements met
- **Good** (51-75%): Yellow, most requirements met  
- **Strong** (76-100%): Green, all requirements met

**Requirements Checked:**
- Minimum 8 characters
- At least 1 uppercase letter
- At least 1 number
- At least 1 special character

## Context

### AuthContext

**File:** `client/src/contexts/AuthContext.js`

Global authentication state management using React Context API.

**Features:**
- User authentication state
- Token management (access/refresh)
- Automatic token refresh
- Login/logout functionality
- Persistent authentication across page reloads
- HTTP interceptors for API calls

**State:**
```javascript
{
  user: null | UserObject,
  loading: boolean,
  login: (credentials) => Promise,
  logout: () => void,
  register: (userData) => Promise
}
```

**Example Usage:**
```jsx
// Wrap app with provider
<AuthProvider>
  <App />
</AuthProvider>

// Use in components
const { user, login, logout, loading } = useAuth();
```

**Token Management:**
- Access tokens stored in memory (15min expiry)
- Refresh tokens in httpOnly cookies (7 days expiry)
- Automatic refresh before expiration
- Secure logout with token blacklisting

## Styling

### Design System

**Framework:** Tailwind CSS with custom configuration

**Theme:**
- **Primary Colors:** Blue gradient (blue-600 to blue-700)
- **Background:** Dark theme with glassmorphism effects
- **Typography:** Inter font family
- **Spacing:** Consistent 4px grid system

**Custom Classes:**
```css
/* Glassmorphism card effect */
.glass-card {
  @apply bg-white/10 backdrop-blur-md border border-white/20 rounded-xl;
}

/* Gradient button */
.btn-primary {
  @apply bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800;
}

/* Input styling */
.form-input {
  @apply w-full px-4 py-3 bg-white/5 border border-white/20 rounded-lg;
}
```

### Responsive Design

**Breakpoints:**
- `sm`: 640px and up
- `md`: 768px and up  
- `lg`: 1024px and up
- `xl`: 1280px and up

**Mobile-First Approach:**
- Base styles for mobile devices
- Progressive enhancement for larger screens
- Touch-friendly button sizes (minimum 44px)
- Readable font sizes (minimum 16px)

### Accessibility

**WCAG 2.1 AA Compliance:**
- Color contrast ratios meet standards
- Keyboard navigation support
- Screen reader compatibility
- Focus indicators
- ARIA labels and descriptions

**Implementation Examples:**
```jsx
// Form input with accessibility
<input
  type="email"
  id="email"
  aria-label="Email address"
  aria-describedby="email-error"
  aria-invalid={errors.email ? 'true' : 'false'}
  className="form-input"
/>

// Error message
<div id="email-error" role="alert" className="text-red-400 text-sm">
  {errors.email?.message}
</div>
```

## State Management

### Form Handling

**Library:** `react-hook-form`

**Benefits:**
- Minimal re-renders
- Built-in validation
- Easy error handling
- TypeScript support

**Example Implementation:**
```jsx
const {
  register,
  handleSubmit,
  watch,
  formState: { errors, isSubmitting }
} = useForm({
  mode: 'onChange',
  defaultValues: {
    email: '',
    password: ''
  }
});

const onSubmit = async (data) => {
  try {
    await login(data);
    navigate('/dashboard');
  } catch (error) {
    toast.error(error.message);
  }
};
```

### Error Handling

**Toast Notifications:** `react-hot-toast`

**Error Types:**
- Validation errors (400)
- Authentication errors (401)
- Rate limiting (429)
- Server errors (500)

**Implementation:**
```jsx
import toast from 'react-hot-toast';

// Success notification
toast.success('Login successful!');

// Error notification
toast.error('Invalid credentials');

// Loading notification
const loadingToast = toast.loading('Signing in...');
toast.dismiss(loadingToast);
```

## Testing

### Component Tests

**Framework:** Jest + React Testing Library

**Test Coverage:**
- Component rendering
- User interactions
- Form validation
- Error states
- Loading states
- Accessibility

**Example Test:**
```javascript
test('renders login form with all fields', () => {
  render(<Login />);
  
  expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
  expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument();
});

test('shows validation error for invalid email', async () => {
  render(<Login />);
  
  const emailInput = screen.getByLabelText(/email/i);
  const submitButton = screen.getByRole('button', { name: /sign in/i });
  
  fireEvent.change(emailInput, { target: { value: 'invalid-email' } });
  fireEvent.click(submitButton);
  
  await waitFor(() => {
    expect(screen.getByText(/please enter a valid email/i)).toBeInTheDocument();
  });
});
```

### Integration Tests

**End-to-End:** Playwright

**Test Scenarios:**
- Complete authentication flow
- Form validation
- Protected route access
- Responsive design
- Keyboard navigation

## Performance Optimization

### Code Splitting

```jsx
// Lazy load pages
const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const Dashboard = lazy(() => import('./pages/Dashboard'));

// Wrap with Suspense
<Suspense fallback={<LoadingSpinner />}>
  <Routes>
    <Route path="/login" element={<Login />} />
    <Route path="/register" element={<Register />} />
    <Route path="/dashboard" element={<Dashboard />} />
  </Routes>
</Suspense>
```

### Memoization

```jsx
// Memoize expensive calculations
const passwordStrength = useMemo(() => {
  return calculatePasswordStrength(password);
}, [password]);

// Memoize callback functions
const handleSubmit = useCallback(async (data) => {
  await login(data);
}, [login]);
```

### Bundle Optimization

- Tree shaking for unused code
- Minification in production
- Gzip compression
- CDN for static assets
- Service worker for caching