const { test, expect } = require('@playwright/test');

test.describe('Authentication Flow', () => {
  const testUser = {
    name: 'Test User',
    email: `test${Date.now()}@example.com`,
    password: 'TestPassword123!',
  };

  test('complete authentication flow: register → login → protected page → logout', async ({ page }) => {
    // Navigate to registration page
    await page.goto('/register');
    await expect(page).toHaveTitle(/Create your account/);

    // Fill registration form
    await page.fill('[data-testid="name-input"], input[name="name"]', testUser.name);
    await page.fill('[data-testid="email-input"], input[name="email"]', testUser.email);
    await page.fill('[data-testid="password-input"], input[name="password"]', testUser.password);
    await page.fill('[data-testid="confirm-password-input"], input[name="confirmPassword"]', testUser.password);
    await page.check('[data-testid="terms-checkbox"], input[name="terms"]');

    // Submit registration
    await page.click('button[type="submit"]');

    // Wait for success message or redirect
    await expect(page.locator('text=Registration successful')).toBeVisible({ timeout: 10000 });

    // Navigate to login page
    await page.goto('/login');
    await expect(page).toHaveTitle(/Welcome back/);

    // Fill login form
    await page.fill('input[name="email"]', testUser.email);
    await page.fill('input[name="password"]', testUser.password);

    // Submit login
    await page.click('button[type="submit"]');

    // Wait for redirect to dashboard
    await expect(page).toHaveURL('/dashboard');
    await expect(page.locator('text=Welcome back')).toBeVisible();

    // Verify user is on protected page
    await expect(page.locator(`text=${testUser.name}`)).toBeVisible();

    // Test logout
    await page.click('button:has-text("Logout")');

    // Verify redirect to login page
    await expect(page).toHaveURL('/login');
    await expect(page.locator('text=Welcome back')).toBeVisible();
  });

  test('login with invalid credentials shows error', async ({ page }) => {
    await page.goto('/login');

    await page.fill('input[name="email"]', 'invalid@example.com');
    await page.fill('input[name="password"]', 'wrongpassword');
    await page.click('button[type="submit"]');

    await expect(page.locator('text=Invalid email or password')).toBeVisible();
  });

  test('protected route redirects to login when not authenticated', async ({ page }) => {
    await page.goto('/dashboard');
    
    // Should redirect to login
    await expect(page).toHaveURL('/login');
  });

  test('form validation works correctly', async ({ page }) => {
    await page.goto('/register');

    // Submit empty form
    await page.click('button[type="submit"]');

    // Check for validation errors
    await expect(page.locator('text=Name is required')).toBeVisible();
    await expect(page.locator('text=Email is required')).toBeVisible();
    await expect(page.locator('text=Password is required')).toBeVisible();

    // Test invalid email
    await page.fill('input[name="email"]', 'invalid-email');
    await page.click('button[type="submit"]');
    await expect(page.locator('text=Please enter a valid email address')).toBeVisible();

    // Test weak password
    await page.fill('input[name="email"]', 'test@example.com');
    await page.fill('input[name="password"]', 'weak');
    await page.fill('input[name="confirmPassword"]', 'weak');
    await page.click('button[type="submit"]');
    await expect(page.locator('text=Password must be at least 8 characters long')).toBeVisible();
  });

  test('password visibility toggle works', async ({ page }) => {
    await page.goto('/login');

    const passwordInput = page.locator('input[name="password"]');
    const toggleButton = page.locator('button[aria-label*="password"]').first();

    // Initially password should be hidden
    await expect(passwordInput).toHaveAttribute('type', 'password');

    // Click toggle to show password
    await toggleButton.click();
    await expect(passwordInput).toHaveAttribute('type', 'text');

    // Click toggle to hide password again
    await toggleButton.click();
    await expect(passwordInput).toHaveAttribute('type', 'password');
  });

  test('forgot password flow', async ({ page }) => {
    await page.goto('/login');
    
    // Click forgot password link
    await page.click('text=Forgot password?');
    await expect(page).toHaveURL('/forgot-password');

    // Fill email and submit
    await page.fill('input[name="email"]', 'test@example.com');
    await page.click('button[type="submit"]');

    // Should show success message
    await expect(page.locator('text=Check your email')).toBeVisible();
  });

  test('remember me checkbox works', async ({ page }) => {
    await page.goto('/login');

    const rememberMeCheckbox = page.locator('input[name="rememberMe"]');
    
    // Initially unchecked
    await expect(rememberMeCheckbox).not.toBeChecked();

    // Check the checkbox
    await rememberMeCheckbox.check();
    await expect(rememberMeCheckbox).toBeChecked();

    // Uncheck the checkbox
    await rememberMeCheckbox.uncheck();
    await expect(rememberMeCheckbox).not.toBeChecked();
  });

  test('responsive design works on mobile', async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });
    
    await page.goto('/login');

    // Check that form is still usable on mobile
    await expect(page.locator('input[name="email"]')).toBeVisible();
    await expect(page.locator('input[name="password"]')).toBeVisible();
    await expect(page.locator('button[type="submit"]')).toBeVisible();

    // Check navigation links are accessible
    await expect(page.locator('text=Forgot password?')).toBeVisible();
    await expect(page.locator('text=Sign up for free')).toBeVisible();
  });

  test('keyboard navigation works', async ({ page }) => {
    await page.goto('/login');

    // Tab through form elements
    await page.keyboard.press('Tab'); // Email input
    await expect(page.locator('input[name="email"]')).toBeFocused();

    await page.keyboard.press('Tab'); // Password input
    await expect(page.locator('input[name="password"]')).toBeFocused();

    await page.keyboard.press('Tab'); // Password toggle button
    await page.keyboard.press('Tab'); // Remember me checkbox
    await expect(page.locator('input[name="rememberMe"]')).toBeFocused();

    await page.keyboard.press('Tab'); // Forgot password link
    await page.keyboard.press('Tab'); // Submit button
    await expect(page.locator('button[type="submit"]')).toBeFocused();
  });

  test('loading states are shown during API calls', async ({ page }) => {
    await page.goto('/login');

    await page.fill('input[name="email"]', 'test@example.com');
    await page.fill('input[name="password"]', 'password123');

    // Click submit and immediately check for loading state
    await page.click('button[type="submit"]');
    
    // Should show loading text
    await expect(page.locator('text=Signing in')).toBeVisible();
    
    // Button should be disabled during loading
    await expect(page.locator('button[type="submit"]')).toBeDisabled();
  });
});